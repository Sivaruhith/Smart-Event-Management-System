"use client"

import type React from "react"
import { useState, useEffect } from "react"
import axios from "axios"
import toast from "react-hot-toast"
import { CheckCircle, XCircle, Clock } from "lucide-react"

interface ODRequest {
  _id: string
  event: {
    _id: string
    name: string
    startTime: string
    endTime: string
  }
  status: "pending" | "approved" | "rejected"
  requestedAt: string
  rejectionReason?: string
}

interface RegisteredEvent {
  _id: string
  name: string
  startTime: string
  endTime: string
}

const ODRequest = () => {
  const [registeredEvents, setRegisteredEvents] = useState<RegisteredEvent[]>([])
  const [odRequests, setODRequests] = useState<ODRequest[]>([])
  const [selectedEvent, setSelectedEvent] = useState("")
  const [formData, setFormData] = useState({
    department: "",
    year: "",
    section: "",
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRegisteredEvents()
    fetchODRequests()
  }, [])

  const fetchRegisteredEvents = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await axios.get("http://localhost:5000/api/students/me/tickets", {
        headers: { Authorization: `Bearer ${token}` },
      })
      setRegisteredEvents(response.data)
    } catch (error) {
      toast.error("Failed to fetch registered events")
    }
  }

  const fetchODRequests = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await axios.get("http://localhost:5000/api/od/student/requests", {
        headers: { Authorization: `Bearer ${token}` },
      })
      setODRequests(response.data)
    } catch (error) {
      toast.error("Failed to fetch OD requests")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await axios.get("http://localhost:5000/api/students/me", {
          headers: { Authorization: `Bearer ${token}` },
        })

        // Pre-fill department from user profile
        if (response.data.department) {
          setFormData((prev) => ({
            ...prev,
            department: response.data.department,
          }))
        }
      } catch (error) {
        console.error("Failed to fetch user profile")
      }
    }

    fetchUserProfile()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("token")
      await axios.post(
        "http://localhost:5000/api/od/submit",
        {
          eventId: selectedEvent,
          ...formData,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      toast.success("OD request submitted successfully")
      fetchODRequests()
      setSelectedEvent("")
      setFormData({ department: "", year: "", section: "" })
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to submit OD request")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-800"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="bg-white shadow-lg rounded-lg overflow-hidden">
        <div className="p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-8">OD Request Management</h1>

          {/* Submit OD Request Form */}
          <div className="mb-12">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Submit New OD Request</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Select Event</label>
                <select
                  value={selectedEvent}
                  onChange={(e) => setSelectedEvent(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
                >
                  <option value="">Choose an event</option>
                  {registeredEvents.map((event) => (
                    <option key={event._id} value={event._id}>
                      {event.name} - {new Date(event.startTime).toLocaleDateString()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Department</label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="Your registered department"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Pre-filled with your registered department, but can be edited if needed
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Year</label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Section</label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-gray-500 focus:ring-gray-500"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Submit OD Request
                </button>
              </div>
            </form>
          </div>

          {/* OD Requests List */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">My OD Requests</h2>
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Event
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Requested On
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {odRequests.map((request) => (
                    <tr key={request._id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {request.event.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(request.event.startTime).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(request.requestedAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            request.status === "approved"
                              ? "bg-gray-200 text-gray-800"
                              : request.status === "rejected"
                                ? "bg-gray-100 text-gray-900"
                                : "bg-gray-50 text-gray-700"
                          }`}
                        >
                          {request.status === "approved" && <CheckCircle className="w-4 h-4 mr-1" />}
                          {request.status === "rejected" && <XCircle className="w-4 h-4 mr-1" />}
                          {request.status === "pending" && <Clock className="w-4 h-4 mr-1" />}
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </span>
                        {request.status === "rejected" && request.rejectionReason && (
                          <p className="mt-1 text-xs text-gray-700">{request.rejectionReason}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                  {odRequests.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">
                        No OD requests found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ODRequest

