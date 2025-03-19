import express from "express"
import { HOD } from "../models/HOD.js"
import { ODRequest } from "../models/ODRequest.js"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import { Parser } from "json2csv"

const router = express.Router()

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"]
  const token = authHeader && authHeader.split(" ")[1]

  if (!token) {
    return res.status(401).json({ message: "Authentication required" })
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Invalid or expired token" })
    }
    if (user.role !== "hod") {
      return res.status(403).json({ message: "Access denied" })
    }
    req.user = user
    next()
  })
}

// HOD login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body

    const hod = await HOD.findOne({ email })
    if (!hod) {
      return res.status(404).json({ message: "HOD not found" })
    }

    const isMatch = await bcrypt.compare(password, hod.password)
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" })
    }

    const token = jwt.sign({ id: hod._id, role: "hod", department: hod.department }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    })

    res.json({ token, department: hod.department })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get department OD requests
router.get("/od-requests", authenticateToken, async (req, res) => {
  try {
    const requests = await ODRequest.find({
      department: req.user.department,
      status: "pending",
    })
      .populate("student", "name rollNo department")
      .populate("event", "name startTime endTime")
      .sort({ createdAt: -1 })

    res.json(requests)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get OD analytics
router.get("/od-analytics", authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query
    const dateFilter = {
      department: req.user.department,
      createdAt: {},
    }

    if (startDate) {
      dateFilter.createdAt.$gte = new Date(startDate)
    }
    if (endDate) {
      dateFilter.createdAt.$lte = new Date(endDate)
    }

    // Total requests
    const totalRequests = await ODRequest.countDocuments(dateFilter)

    // Status breakdown
    const statusCounts = await ODRequest.aggregate([
      { $match: dateFilter },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ])

    // Year-wise breakdown
    const yearWiseStats = await ODRequest.aggregate([
      { $match: dateFilter },
      { $group: { _id: "$year", count: { $sum: 1 } } },
    ])

    // Section-wise breakdown
    const sectionWiseStats = await ODRequest.aggregate([
      { $match: dateFilter },
      { $group: { _id: "$section", count: { $sum: 1 } } },
    ])

    // Monthly trend
    const monthlyTrend = await ODRequest.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ])

    // Average response time
    const avgResponseTime = await ODRequest.aggregate([
      { $match: { ...dateFilter, status: { $in: ["approved", "rejected"] } } },
      {
        $project: {
          responseTime: {
            $subtract: [{ $ifNull: ["$approvedAt", "$rejectedAt"] }, "$createdAt"],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgTime: { $avg: "$responseTime" },
        },
      },
    ])

    res.json({
      totalRequests,
      statusBreakdown: statusCounts,
      yearWiseStats,
      sectionWiseStats,
      monthlyTrend,
      averageResponseTime: avgResponseTime[0]?.avgTime || 0,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
})

// Export OD data
router.get("/export-od-data", authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate } = req.query
    const dateFilter = {
      department: req.user.department,
      createdAt: {},
    }

    if (startDate) {
      dateFilter.createdAt.$gte = new Date(startDate.string)
    }
    if (endDate) {
      dateFilter.createdAt.$lte = new Date(endDate.string)
    }

    const requests = await ODRequest.find(dateFilter)
      .populate("student", "name rollNo department")
      .populate("event", "name startTime endTime")
      .lean()

    const fields = [
      "Student Name",
      "Roll Number",
      "Year",
      "Section",
      "Event Name",
      "Event Date",
      "Request Date",
      "Status",
      "Response Date",
      "Rejection Reason",
    ]

    const data = requests.map((request) => ({
      "Student Name": request.student.name,
      "Roll Number": request.student.rollNo,
      Year: request.year,
      Section: request.section,
      "Event Name": request.event.name,
      "Event Date": new Date(request.event.startTime).toLocaleDateString(),
      "Request Date": new Date(request.createdAt).toLocaleDateString(),
      Status: request.status,
      "Response Date":
        request.approvedAt || request.rejectedAt
          ? new Date(request.approvedAt || request.rejectedAt).toLocaleDateString()
          : "-",
      "Rejection Reason": request.rejectionReason || "-",
    }))

    const json2csv = new Parser({ fields })
    const csv = json2csv.parse(data)

    res.header("Content-Type", "text/csv")
    res.attachment(`od-requests-${new Date().toISOString().split("T")[0]}.csv`)
    res.send(csv)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
})

// Update OD request status
router.put("/od-requests/:id/status", authenticateToken, async (req, res) => {
  try {
    const { status, rejectionReason } = req.body
    const odRequest = await ODRequest.findById(req.params.id)

    if (!odRequest) {
      return res.status(404).json({ message: "OD request not found" })
    }

    if (odRequest.department !== req.user.department) {
      return res.status(403).json({ message: "Access denied" })
    }

    odRequest.status = status
    if (status === "approved") {
      odRequest.approvedAt = new Date()
    } else if (status === "rejected") {
      odRequest.rejectedAt = new Date()
      odRequest.rejectionReason = rejectionReason
    }

    await odRequest.save()
    res.json(odRequest)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Server error" })
  }
})

export const hodRoutes = router

