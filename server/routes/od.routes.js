import express from 'express';
import { ODRequest } from '../models/ODRequest.js';
import { Event } from '../models/Event.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Get all OD requests for a student
router.get('/student/requests', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const requests = await ODRequest.find({ student: req.user.id })
      .populate('event', 'name startTime endTime')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit new OD request
router.post('/submit', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { eventId, department, year, section } = req.body;

    // Check if student is registered for the event
    const event = await Event.findOne({
      _id: eventId,
      'registeredStudents.student': req.user.id
    });

    if (!event) {
      return res.status(400).json({ message: 'You are not registered for this event' });
    }

    // Get ticket information
    const registration = event.registeredStudents.find(
      reg => reg.student.toString() === req.user.id
    );

    if (!registration) {
      return res.status(400).json({ message: 'Registration not found' });
    }

    // Check if OD request already exists
    const existingRequest = await ODRequest.findOne({
      student: req.user.id,
      event: eventId
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'OD request already submitted for this event' });
    }

    const odRequest = new ODRequest({
      student: req.user.id,
      event: eventId,
      department,
      year,
      section,
      ticketId: registration.ticketId
    });

    await odRequest.save();
    res.status(201).json(odRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

// Get all OD requests for department approval
router.get('/department/requests', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const requests = await ODRequest.find({ status: 'pending' })
      .populate('student', 'name rollNo department')
      .populate('event', 'name startTime endTime')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update OD request status
router.put('/requests/:id/status', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { status, rejectionReason } = req.body;
    const odRequest = await ODRequest.findById(req.params.id);

    if (!odRequest) {
      return res.status(404).json({ message: 'OD request not found' });
    }

    odRequest.status = status;
    if (status === 'approved') {
      odRequest.approvedAt = new Date();
    } else if (status === 'rejected') {
      odRequest.rejectedAt = new Date();
      odRequest.rejectionReason = rejectionReason;
    }

    await odRequest.save();
    res.json(odRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export const odRoutes = router;