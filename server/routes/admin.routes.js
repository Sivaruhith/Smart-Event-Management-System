import express from 'express';
import jwt from 'jsonwebtoken';
import { Club } from '../models/Club.js';
import { Event } from '../models/Event.js';
import { ODRequest } from '../models/ODRequest.js';
import { transporter } from '../index.js';

const router = express.Router();

const ADMIN_EMAIL = 'admin@rajalakshmi.edu.in';
const ADMIN_PASSWORD = 'admin123';

// Admin login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({ token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get pending club requests
router.get('/clubs/pending', async (req, res) => {
  try {
    const clubs = await Club.find({ status: 'pending' });
    res.json(clubs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get pending events
router.get('/events/pending', async (req, res) => {
  try {
    const events = await Event.find({ status: 'pending' })
      .populate('clubId', 'name email');
    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve or reject event
router.put('/events/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const event = await Event.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve or reject club
router.put('/clubs/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const club = await Club.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }

    // Send email notification
    const emailSubject = status === 'approved' 
      ? 'Club Registration Approved'
      : 'Club Registration Rejected';
    
    const emailText = status === 'approved'
      ? `Your club registration for ${club.name} has been approved. You can now login and start creating events.`
      : `Your club registration for ${club.name} has been rejected. Please contact the administrator for more information.`;

    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: club.email,
      subject: emailSubject,
      text: emailText
    });

    res.json(club);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get OD requests
router.get('/od-requests', async (req, res) => {
  try {
    const odRequests = await ODRequest.find()
      .populate('studentId', 'name rollNo department')
      .populate('eventId', 'name startTime endTime')
      .sort({ requestedAt: -1 });
    res.json(odRequests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update OD request status
router.put('/od-requests/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const odRequest = await ODRequest.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate('studentId eventId');

    if (!odRequest) {
      return res.status(404).json({ message: 'OD request not found' });
    }

    // Send email notification
    if (status === 'approved') {
      await transporter.sendMail({
        from: process.env.GMAIL_USER,
        to: odRequest.studentId.email,
        subject: 'OD Request Approved',
        text: `Your OD request for ${odRequest.eventId.name} has been approved.`
      });
    }

    res.json(odRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get analytics
router.get('/analytics', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const clubs = await Club.find({ status: 'approved' });
    const analytics = {};

    for (const club of clubs) {
      const events = await Event.find({
        clubId: club._id,
        createdAt: { $gte: startDate }
      }).populate('registeredStudents.student');

      analytics[club._id] = {
        clubName: club.name,
        totalEvents: events.length,
        completedEvents: events.filter(e => e.status === 'completed').length,
        totalRegistrations: events.reduce((sum, e) => sum + e.registeredStudents.length, 0),
        totalRevenue: events.reduce((sum, e) => sum + (e.analytics?.revenue || 0), 0),
        checkInRate: events.reduce((sum, e) => sum + (e.analytics?.checkInRate || 0), 0) / (events.length || 1),
        checkOutRate: events.reduce((sum, e) => sum + (e.analytics?.checkOutRate || 0), 0) / (events.length || 1),
        
        departmentWiseParticipation: events.reduce((acc, event) => {
          event.registeredStudents.forEach(reg => {
            const dept = reg.student.department;
            acc[dept] = (acc[dept] || 0) + 1;
          });
          return acc;
        }, {}),

        monthlyEventCounts: Array.from({ length: 12 }, (_, i) => {
          const month = new Date();
          month.setMonth(month.getMonth() - i);
          return {
            month: month.toLocaleString('default', { month: 'short' }),
            count: events.filter(e => 
              new Date(e.startTime).getMonth() === month.getMonth() &&
              new Date(e.startTime).getFullYear() === month.getFullYear()
            ).length
          };
        }).reverse(),

        popularTimeSlots: events.reduce((acc, event) => {
          const hour = new Date(event.startTime).getHours();
          const slot = `${hour}:00 - ${hour + 1}:00`;
          const existing = acc.find(s => s.timeSlot === slot);
          if (existing) {
            existing.count++;
          } else {
            acc.push({ timeSlot: slot, count: 1 });
          }
          return acc;
        }, []).sort((a, b) => b.count - a.count),

        studentEngagement: {
          totalUniqueStudents: new Set(
            events.flatMap(e => e.registeredStudents.map(r => r.student._id.toString()))
          ).size,
          repeatAttendees: events.reduce((acc, event) => {
            event.registeredStudents.forEach(reg => {
              const studentId = reg.student._id.toString();
              acc[studentId] = (acc[studentId] || 0) + 1;
            });
            return acc;
          }, {}),
          averageAttendanceRate: events.reduce((sum, e) => 
            sum + (e.attendance.length / (e.registeredStudents.length || 1)), 0
          ) / (events.length || 1)
        }
      };
    }

    res.json(analytics);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to fetch analytics' });
  }
});

// Export analytics
router.get('/analytics/:clubId/export', async (req, res) => {
  try {
    const { clubId } = req.params;
    const events = await Event.find({ clubId })
      .populate('registeredStudents.student')
      .sort({ startTime: -1 });

    const csvContent = [
      'Event Name,Date,Total Registrations,Check-in Rate,Revenue,Department Distribution',
      ...events.map(event => {
        const deptDistribution = event.registeredStudents.reduce((acc, reg) => {
          const dept = reg.student.department;
          acc[dept] = (acc[dept] || 0) + 1;
          return acc;
        }, {});

        return `"${event.name}",${new Date(event.startTime).toLocaleDateString()},` +
          `${event.registeredStudents.length},` +
          `${((event.analytics?.checkInRate || 0) * 100).toFixed(1)}%,` +
          `₹${event.analytics?.revenue || 0},` +
          `"${Object.entries(deptDistribution).map(([dept, count]) => 
            `${dept}: ${count}`).join('; ')}"`;
      })
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=club-analytics.csv`);
    res.send(csvContent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to export analytics' });
  }
});

export const adminRoutes = router;