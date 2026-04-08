import express from 'express';
import multer from 'multer';
import path from 'path';
import jwt from 'jsonwebtoken';
import Razorpay from 'razorpay';
import shortid from 'shortid';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { Event } from '../models/Event.js';
import { Student } from '../models/Student.js';

const router = express.Router();

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID|| "rzp_test_RVKFS8WX756Anx",
  key_secret: process.env.RAZORPAY_KEY_SECRET||"kpUZ6zd9t5q7VRM2c76xnqdo"
});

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

// Configure multer for poster upload
const posterStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/posters/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: posterStorage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPG and PNG files are allowed.'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

// Get analytics data
router.get('/analytics', authenticateToken, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Get all events for the club
    const events = await Event.find({
      clubId: req.user.id,
      createdAt: { $gte: startDate }
    }).populate('registeredStudents.student');

    // Calculate attendance stats
    const totalRegistrations = events.reduce((sum, event) => 
      sum + event.registeredStudents.length, 0);
    const totalAttendees = events.reduce((sum, event) => 
      sum + event.attendance.length, 0);
    const checkInRate = totalRegistrations > 0 ? totalAttendees / totalRegistrations : 0;

    // Calculate daily attendance
    const dailyAttendance = [];
    for (let i = 0; i < parseInt(days); i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);

      const registrations = events.reduce((sum, event) => 
        sum + event.registeredStudents.filter(reg => 
          new Date(reg.registeredAt) >= date && 
          new Date(reg.registeredAt) < nextDate
        ).length, 0);

      const attendance = events.reduce((sum, event) => 
        sum + event.attendance.filter(att => 
          att.checkIn && new Date(att.checkIn) >= date && 
          new Date(att.checkIn) < nextDate
        ).length, 0);

      dailyAttendance.unshift({
        date: date.toISOString().split('T')[0],
        registrations,
        attendance
      });
    }

    // Calculate demographic stats
    const departmentWise = {};
    const yearWise = {};
    events.forEach(event => {
      event.registeredStudents.forEach(reg => {
        const student = reg.student;
        departmentWise[student.department] = (departmentWise[student.department] || 0) + 1;
        const year = student.rollNo.substring(0, 2);
        yearWise[year] = (yearWise[year] || 0) + 1;
      });
    });

    // Calculate event stats
    const popularEvents = events.map(event => ({
      name: event.name,
      registrations: event.registeredStudents.length
    })).sort((a, b) => b.registrations - a.registrations).slice(0, 5);

    // Calculate payment stats
    const totalRevenue = events.reduce((sum, event) => {
      if (event.isPaid) {
        return sum + (event.price * event.registeredStudents.length);
      }
      return sum;
    }, 0);

    const successfulPayments = events.reduce((sum, event) => {
      if (event.isPaid) {
        return sum + event.registeredStudents.filter(reg => reg.paymentId).length;
      }
      return sum;
    }, 0);

    const totalPaymentAttempts = events.reduce((sum, event) => {
      if (event.isPaid) {
        return sum + event.registeredStudents.length;
      }
      return sum;
    }, 0);

    const successRate = totalPaymentAttempts > 0 ? 
      successfulPayments / totalPaymentAttempts : 0;

    const revenueByEvent = events
      .filter(event => event.isPaid)
      .map(event => ({
        event: event.name,
        revenue: event.price * event.registeredStudents.length
      }));

    // Calculate engagement stats
    const uniqueAttendees = new Set();
    const repeatAttendees = new Set();
    events.forEach(event => {
      event.registeredStudents.forEach(reg => {
        const studentId = reg.student._id.toString();
        if (uniqueAttendees.has(studentId)) {
          repeatAttendees.add(studentId);
        } else {
          uniqueAttendees.add(studentId);
        }
      });
    });

    res.json({
      attendanceStats: {
        totalRegistrations,
        totalAttendees,
        checkInRate,
        dailyAttendance
      },
      demographicStats: {
        departmentWise: Object.entries(departmentWise).map(([department, count]) => ({
          department,
          count
        })),
        yearWise: Object.entries(yearWise).map(([year, count]) => ({
          year: '20' + year,
          count
        }))
      },
      eventStats: {
        totalEvents: events.length,
        popularEvents,
        bookingTrends: dailyAttendance
      },
      paymentStats: {
        totalRevenue,
        successRate,
        revenueByEvent
      },
      engagementStats: {
        averageRating: 4.5, // Placeholder - implement actual ratings
        repeatAttendees: repeatAttendees.size,
        socialShares: 0 // Placeholder - implement social sharing tracking
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Download reports
router.get('/reports/:type', authenticateToken, async (req, res) => {
  try {
    const { type } = req.params;
    const events = await Event.find({ clubId: req.user.id })
      .populate('registeredStudents.student');

    let csvContent = '';

    switch (type) {
      case 'attendance':
        csvContent = 'Event Name,Student Name,Roll No,Department,Check-in Time,Check-out Time\n';
        events.forEach(event => {
          event.registeredStudents.forEach(reg => {
            const attendance = event.attendance.find(a => 
              a.student.toString() === reg.student._id.toString()
            );
            csvContent += `${event.name},${reg.student.name},${reg.student.rollNo},` +
              `${reg.student.department},` +
              `${attendance?.checkIn ? new Date(attendance.checkIn).toLocaleString() : 'N/A'},` +
              `${attendance?.checkOut ? new Date(attendance.checkOut).toLocaleString() : 'N/A'}\n`;
          });
        });
        break;

      case 'revenue':
        csvContent = 'Event Name,Total Registrations,Price,Total Revenue\n';
        events.filter(event => event.isPaid).forEach(event => {
          csvContent += `${event.name},${event.registeredStudents.length},` +
            `${event.price},${event.price * event.registeredStudents.length}\n`;
        });
        break;

      case 'engagement':
        csvContent = 'Event Name,Total Registrations,Check-in Rate\n';
        events.forEach(event => {
          const checkInRate = event.registeredStudents.length > 0 ?
            (event.attendance.length / event.registeredStudents.length * 100).toFixed(1) : 0;
          csvContent += `${event.name},${event.registeredStudents.length},${checkInRate}%\n`;
        });
        break;

      case 'all':
        // Combine all reports
        csvContent = 'Report: Attendance\n\n';
        csvContent += 'Event Name,Student Name,Roll No,Department,Check-in Time,Check-out Time\n';
        events.forEach(event => {
          event.registeredStudents.forEach(reg => {
            const attendance = event.attendance.find(a => 
              a.student.toString() === reg.student._id.toString()
            );
            csvContent += `${event.name},${reg.student.name},${reg.student.rollNo},` +
              `${reg.student.department},` +
              `${attendance?.checkIn ? new Date(attendance.checkIn).toLocaleString() : 'N/A'},` +
              `${attendance?.checkOut ? new Date(attendance.checkOut).toLocaleString() : 'N/A'}\n`;
          });
        });

        csvContent += '\n\nReport: Revenue\n\n';
        csvContent += 'Event Name,Total Registrations,Price,Total Revenue\n';
        events.filter(event => event.isPaid).forEach(event => {
          csvContent += `${event.name},${event.registeredStudents.length},` +
            `${event.price},${event.price * event.registeredStudents.length}\n`;
        });

        csvContent += '\n\nReport: Engagement\n\n';
        csvContent += 'Event Name,Total Registrations,Check-in Rate\n';
        events.forEach(event => {
          const checkInRate = event.registeredStudents.length > 0 ?
            (event.attendance.length / event.registeredStudents.length * 100).toFixed(1) : 0;
          csvContent += `${event.name},${event.registeredStudents.length},${checkInRate}%\n`;
        });
        break;

      default:
        return res.status(400).json({ message: 'Invalid report type' });
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${type}-report.csv`);
    res.send(csvContent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all approved events
router.get('/', async (req, res) => {
  try {
    const events = await Event.find({ status: 'approved' })
      .populate('clubId', 'name email');
    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});
// Update the create event route to auto-approve events
router.post('/', authenticateToken, upload.single('poster'), async (req, res) => {
  try {
    if (req.user.role !== 'club') {
      return res.status(403).json({ message: 'Only clubs can create events' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Event poster is required' });
    }

    const event = new Event({
      ...req.body,
      clubId: req.user.id,
      poster: req.file.path,
      customFields: JSON.parse(req.body.customFields || '[]'),
      isPaid: req.body.isPaid === 'true',
      price: Number(req.body.price) || 0,
      maxParticipants: Number(req.body.maxParticipants),
      status: 'approved' // Auto-approve events
    });

    await event.save();
    res.status(201).json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});


// Get a single event by ID
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('clubId', 'name email');
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get events for a specific club
router.get('/club/me', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'club') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const events = await Event.find({ clubId: req.user.id })
      .populate('registeredStudents.student', 'name email rollNo department');
    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get registered participants for an event
router.get('/:id/participants', authenticateToken, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('registeredStudents.student', 'name email rollNo department');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user is admin or the club that created the event
    if (req.user.role !== 'admin' && event.clubId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(event.registeredStudents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new event
router.post('/', authenticateToken, upload.single('poster'), async (req, res) => {
  try {
    if (req.user.role !== 'club') {
      return res.status(403).json({ message: 'Only clubs can create events' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Event poster is required' });
    }

    const event = new Event({
      ...req.body,
      clubId: req.user.id,
      poster: req.file.path,
      customFields: JSON.parse(req.body.customFields || '[]'),
      isPaid: req.body.isPaid === 'true',
      price: Number(req.body.price) || 0,
      maxParticipants: Number(req.body.maxParticipants)
    });

    await event.save();
    res.status(201).json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update event
router.put('/:id', authenticateToken, upload.single('poster'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user is admin or the club that created the event
    if (req.user.role !== 'admin' && event.clubId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update fields
    const updates = { ...req.body };
    if (req.file) {
      updates.poster = req.file.path;
    }
    if (req.body.customFields) {
      updates.customFields = JSON.parse(req.body.customFields);
    }
    if (req.body.isPaid !== undefined) {
      updates.isPaid = req.body.isPaid === 'true';
    }
    if (req.body.price !== undefined) {
      updates.price = Number(req.body.price) || 0;
    }
    if (req.body.maxParticipants !== undefined) {
      updates.maxParticipants = Number(req.body.maxParticipants);
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    res.json(updatedEvent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete event
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user is admin or the club that created the event
    if (req.user.role !== 'admin' && event.clubId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if event has registered participants
    if (event.registeredStudents.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete event with registered participants' 
      });
    }

    await Event.findByIdAndDelete(req.params.id);
    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update registration status
router.put('/:id/registration-status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['open', 'closed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid registration status' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if the user is the club that created the event
    if (event.clubId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this event' });
    }

    event.registrationStatus = status;
    await event.save();

    res.json({ message: `Registration ${status}`, event });
  } catch (error) {
    console.error('Error updating registration status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create event route
router.post('/', authenticateToken, upload.single('poster'), async (req, res) => {
  try {
    if (req.user.role !== 'club') {
      return res.status(403).json({ message: 'Only clubs can create events' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Event poster is required' });
    }

    const event = new Event({
      ...req.body,
      clubId: req.user.id,
      poster: req.file.path,
      customFields: JSON.parse(req.body.customFields || '[]'),
      isPaid: req.body.isPaid === 'true',
      price: Number(req.body.price) || 0,
      maxParticipants: Number(req.body.maxParticipants),
      status: 'approved', // Auto-approve events
      registrationStatus: 'open' // Default to open registration
    });

    await event.save();
    res.status(201).json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});


// Create payment order
router.post('/payment/create', authenticateToken, async (req, res) => {
  try {
    const event = await Event.findById(req.body.eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event is full
    if (event.registeredStudents.length >= event.maxParticipants) {
      return res.status(400).json({ message: 'Event is full' });
    }

    const options = {
      amount: event.price * 100, // Amount in paise
      currency: 'INR',
      receipt: shortid.generate(),
      payment_capture: 1
    };

    const order = await razorpay.orders.create(options);
    res.json({
      orderId: order.id,
      amount: order.amount
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Payment initiation failed' });
  }
});

// Verify payment and register
router.post('/payment/verify', authenticateToken, async (req, res) => {
  try {
    const {
      eventId,
      paymentId,
      orderId,
      signature,
      customFields
    } = req.body;

    // Verify payment signature
    const shasum = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET||"kpUZ6zd9t5q7VRM2c76xnqdo");
    shasum.update(`${orderId}|${paymentId}`);
    const digest = shasum.digest('hex');

    if (digest !== signature) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event is full
    if (event.registeredStudents.length >= event.maxParticipants) {
      return res.status(400).json({ message: 'Event is full' });
    }

    const student = await Student.findById(req.user.id);
    const ticketId = `${event._id}-${shortid.generate()}`;

    // Generate QR code
    const qrCode = await QRCode.toDataURL(ticketId);

    // Register student for event
    event.registeredStudents.push({
      student: req.user.id,
      ticketId,
      paymentId,
      customFieldValues: customFields,
      registeredAt: new Date()
    });

    await event.save();

    res.json({
      ticket: {
        ticketId,
        eventName: event.name,
        studentName: student.name,
        venue: event.venue,
        date: event.startTime,
        qrCode
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Payment verification failed' });
  }
});

// Register for free event
router.post('/:id/register', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can register for events' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event is full
    if (event.registeredStudents.length >= event.maxParticipants) {
      return res.status(400).json({ message: 'Event is full' });
    }

    if (event.registeredStudents.some(reg => reg.student.toString() === req.user.id)) {
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    const student = await Student.findById(req.user.id);
    const ticketId = `${event._id}-${shortid.generate()}`;

    // Generate QR code
    const qrCode = await QRCode.toDataURL(ticketId);

    // Register student for event
    event.registeredStudents.push({
      student: req.user.id,
      ticketId,
      customFieldValues: req.body.customFields,
      registeredAt: new Date()
    });

    await event.save();

    res.json({
      ticket: {
        ticketId,
        eventName: event.name,
        studentName: student.name,
        venue: event.venue,
        date: event.startTime,
        qrCode
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Registration failed' });
  }
});

// Record attendance
router.post('/:id/attendance', authenticateToken, async (req, res) => {
  try {
    const { ticketId, type } = req.body; // type can be 'checkIn' or 'checkOut'
    
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user is admin or the club that created the event
    if (req.user.role !== 'admin' && event.clubId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const registration = event.registeredStudents.find(reg => reg.ticketId === ticketId);
    if (!registration) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    const attendance = event.attendance.find(a => a.student.toString() === registration.student.toString());
    
    if (type === 'checkIn') {
      if (attendance && attendance.checkIn) {
        return res.status(400).json({ message: 'Already checked in' });
      }
      
      if (!attendance) {
        event.attendance.push({
          student: registration.student,
          checkIn: new Date()
        });
      } else {
        attendance.checkIn = new Date();
      }
    } else if (type === 'checkOut') {
      if (!attendance || !attendance.checkIn) {
        return res.status(400).json({ message: 'Must check in first' });
      }
      
      if (attendance.checkOut) {
        return res.status(400).json({ message: 'Already checked out' });
      }
      
      attendance.checkOut = new Date();
    }

    await event.save();
    res.json({ message: `${type === 'checkIn' ? 'Check-in' : 'Check-out'} recorded successfully` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to record attendance' });
  }
});

// Update event registration status
// Update registration status
router.put('/:id/registration-status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['open', 'closed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid registration status' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if the user is the club that created the event
    if (event.clubId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this event' });
    }

    event.registrationStatus = status;
    await event.save();

    res.json({ message: `Registration ${status}`, event });
  } catch (error) {
    console.error('Error updating registration status:', error);
    res.status(500).json({ message: 'Server error' });
  }
});
// Close event and generate analytics
router.put('/:id/complete', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    event.status = 'completed';
    await event.save();

    // Send completion notification to admin
    const adminEmail = 'admin@rajalakshmi.edu.in';
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: adminEmail,
      subject: `Event Completed - ${event.name}`,
      text: `
        Event: ${event.name}
        Total Registrations: ${event.analytics.totalRegistrations}
        Total Attendees: ${event.analytics.totalAttendees}
        Check-in Rate: ${(event.analytics.checkInRate * 100).toFixed(1)}%
        Check-out Rate: ${(event.analytics.checkOutRate * 100).toFixed(1)}%
        Revenue: ₹${event.analytics.revenue}
      `
    });

    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Schedule reminder emails
const scheduleEventReminders = async () => {
  try {
    const upcomingEvents = await Event.find({
      startTime: { 
        $gt: new Date(),
        $lt: new Date(Date.now() + 24 * 60 * 60 * 1000) // Next 24 hours
      },
      status: 'approved'
    }).populate('registeredStudents.student');

    for (const event of upcomingEvents) {
      for (const registration of event.registeredStudents) {
        const student = registration.student;
        await transporter.sendMail({
          from: process.env.GMAIL_USER,
          to: student.email,
          subject: `Reminder: ${event.name} starts tomorrow`,
          text: `
            Dear ${student.name},
            
            This is a reminder that ${event.name} starts tomorrow at ${new Date(event.startTime).toLocaleString()}.
            Venue: ${event.venue}
            Your Ticket ID: ${registration.ticketId}
            
            Don't forget to bring your ticket for check-in!
          `
        });
      }
    }
  } catch (error) {
    console.error('Failed to send reminder emails:', error);
  }
};

// Schedule reminder emails to run every hour
setInterval(scheduleEventReminders, 60 * 60 * 1000);

export const eventRoutes = router;

