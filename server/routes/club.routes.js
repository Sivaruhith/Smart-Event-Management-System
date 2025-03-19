import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import { Club } from '../models/Club.js';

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
    if (user.role !== 'club') {
      return res.status(403).json({ message: 'Access denied' });
    }
    req.user = user;
    next();
  });
};

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF and DOC files are allowed.'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

// Register club
router.post('/register', upload.single('proofDocument'), async (req, res) => {
  try {
    const { name, coordinator, email, password } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Proof document is required' });
    }

    const existingClub = await Club.findOne({ $or: [{ email }, { name }] });
    if (existingClub) {
      return res.status(400).json({ message: 'Club already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const club = new Club({
      name,
      coordinator,
      email,
      password: hashedPassword,
      proofDocument: req.file.path
    });

    await club.save();
    res.status(201).json({ message: 'Club registration pending approval' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Login club
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const club = await Club.findOne({ email });
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }

    if (club.status !== 'approved') {
      return res.status(400).json({ message: 'Club is not approved yet' });
    }

    const isMatch = await bcrypt.compare(password, club.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: club._id, role: 'club' },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({ token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

export const clubRoutes = router;