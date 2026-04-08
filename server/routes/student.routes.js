import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Student } from '../models/Student.js';
import { Event } from '../models/Event.js';
import { ODRequest } from '../models/ODRequest.js';
import { transporter } from '../index.js';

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

// Get student's tickets
router.get('/me/tickets', authenticateToken, async (req, res) => {
  try {
    const events = await Event.find({
      'registeredStudents.student': req.user.id
    }).select('name venue startTime endTime registeredStudents');

    // Format the response to include only relevant ticket information
    const tickets = events.map(event => {
      const registration = event.registeredStudents.find(
        reg => reg.student.toString() === req.user.id
      );
      
      return {
        _id: event._id,
        name: event.name,
        venue: event.venue,
        startTime: event.startTime,
        endTime: event.endTime,
        registeredStudents: [{
          ticketId: registration.ticketId,
          registeredAt: registration.registeredAt,
          customFieldValues: registration.customFieldValues
        }]
      };
    });

    res.json(tickets);
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ message: 'Failed to fetch tickets' });
  }
});

// Register student
router.post('/register', async (req, res) => {
  try {
    const { name, rollNo, department, email, password } = req.body;

    // Validate email domain
    if (!email.endsWith('@rajalakshmi.edu.in')) {
      return res.status(400).json({ message: 'Invalid email domain. Use @rajalakshmi.edu.in' });
    }

    // Check if student already exists
    const existingStudent = await Student.findOne({ $or: [{ email }, { rollNo }] });
    if (existingStudent) {
      return res.status(400).json({ message: 'Student already exists' });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new student
    const student = new Student({
      name,
      rollNo,
      department,
      email,
      password: hashedPassword,
      otp: {
        code: otp,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
      }
    });

    await student.save();

    // Send OTP email
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: email,
      subject: 'Email Verification OTP',
      text: `Your OTP for email verification is: ${otp}. This OTP will expire in 10 minutes.`
    });

    res.status(201).json({ message: 'Registration successful. Please check your email for OTP.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    const student = await Student.findOne({ email });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!student.otp || !student.otp.code || new Date() > student.otp.expiresAt) {
      return res.status(400).json({ message: 'OTP expired' });
    }

    if (student.otp.code !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    student.isVerified = true;
    student.otp = undefined;
    await student.save();

    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login student
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const student = await Student.findOne({ email });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!student.isVerified) {
      return res.status(400).json({ message: 'Please verify your email first' });
    }

    const isMatch = await bcrypt.compare(password, student.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: student._id, role: 'student' },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({ token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get student profile
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const student = await Student.findById(req.user.id).select('-password -otp');
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json(student);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get registered events
router.get('/registered-events', authenticateToken, async (req, res) => {
  try {
    const events = await Event.find({
      'registeredStudents.student': req.user.id
    }).select('name startTime endTime');
    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get student's OD requests
router.get('/od-requests', authenticateToken, async (req, res) => {
  try {
    const student = await Student.findById(req.user.id);
    const requests = await ODRequest.find({ studentId: req.user.id })
      .populate('eventId', 'name startTime endTime')
      .populate('studentId', 'name rollNo department')
      .sort({ requestedAt: -1 });

    // Add department info to each request
    const requestsWithDept = requests.map(request => ({
      ...request.toObject(),
      department: student.department
    }));

    res.json(requestsWithDept);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit OD request
router.post('/od-requests', authenticateToken, async (req, res) => {
  try {
    const { eventId } = req.body;
    const student = await Student.findById(req.user.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Check if event exists and student is registered
    const event = await Event.findOne({
      _id: eventId,
      'registeredStudents.student': req.user.id
    });

    if (!event) {
      return res.status(400).json({ message: 'Event not found or not registered' });
    }

    // Check if request already exists
    const existingRequest = await ODRequest.findOne({
      studentId: req.user.id,
      eventId
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'OD request already submitted for this event' });
    }

    const odRequest = new ODRequest({
      studentId: req.user.id,
      eventId,
      department: student.department,
      requestedAt: new Date()
    });

    await odRequest.save();

    // Send email notification to HOD
    const hodEmail = `hod.${student.department.toLowerCase()}@rajalakshmi.edu.in`;
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: hodEmail,
      subject: 'New OD Request',
      text: `A new OD request has been submitted by ${student.name} (${student.rollNo}) for the event "${event.name}".`
    });

    res.status(201).json(odRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export const studentRoutes = router;