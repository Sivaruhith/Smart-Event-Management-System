import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Student } from '../models/Student.js';
import { Event } from '../models/Event.js';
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
    if (user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }
    req.user = user;
    next();
  });
};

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

// Get student profile and tickets
router.get('/me/tickets', authenticateToken, async (req, res) => {
  try {
    const events = await Event.find({
      'registeredStudents.student': req.user.id
    }).select('name venue startTime endTime registeredStudents');

    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export const studentRoutes = router;