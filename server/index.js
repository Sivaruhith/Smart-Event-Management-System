import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { studentRoutes } from './routes/student.routes.js';
import { clubRoutes } from './routes/club.routes.js';
import { adminRoutes } from './routes/admin.routes.js';
import { eventRoutes } from './routes/event.routes.js';
import { odRoutes } from './routes/od.routes.js';
import { hodRoutes } from './routes/hod.routes.js';
import bcrypt from 'bcryptjs';
import { HOD } from './models/HOD.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Create default HOD accounts if they don't exist
    const departments = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'];
    for (const dept of departments) {
      const existingHOD = await HOD.findOne({ department: dept });
      if (!existingHOD) {
        const password = await bcrypt.hash(`${dept.toLowerCase()}hod123`, 10);
        await HOD.create({
          name: `${dept} HOD`,
          department: dept,
          email: `${dept.toLowerCase()}hod@rajalakshmi.edu.in`,
          password
        });
        console.log(`Created default HOD account for ${dept}`);
      }
    }
  })
  .catch((err) => console.error('MongoDB connection error:', err));

// Email transporter setup
export const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
});

// Routes
app.use('/api/students', studentRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/od', odRoutes);
app.use('/api/hod', hodRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});