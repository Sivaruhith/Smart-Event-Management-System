import express from 'express';
import { Event } from '../models/Event.js';
import { Club } from '../models/Club.js';

const router = express.Router();

// Get analytics for all clubs
router.get('/', async (req, res) => {
  try {
    const clubs = await Club.find({ status: 'approved' });
    const analytics = {};

    for (const club of clubs) {
      const events = await Event.find({ clubId: club._id });
      
      const completedEvents = events.filter(event => event.status === 'completed');
      const totalRegistrations = events.reduce((sum, event) => 
        sum + event.registeredStudents.length, 0);
      const totalRevenue = events.reduce((sum, event) => 
        sum + (event.analytics?.revenue || 0), 0);
      
      const checkInRates = events.map(event => event.analytics?.checkInRate || 0);
      const avgCheckInRate = checkInRates.length ? 
        checkInRates.reduce((a, b) => a + b) / checkInRates.length : 0;
      
      const checkOutRates = events.map(event => event.analytics?.checkOutRate || 0);
      const avgCheckOutRate = checkOutRates.length ? 
        checkOutRates.reduce((a, b) => a + b) / checkOutRates.length : 0;

      analytics[club._id] = {
        clubName: club.name,
        totalEvents: events.length,
        completedEvents: completedEvents.length,
        totalRegistrations,
        totalRevenue,
        checkInRate: avgCheckInRate,
        checkOutRate: avgCheckOutRate
      };
    }

    res.json(analytics);
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch analytics' });
  }
});

// Get analytics for a specific club
router.get('/club/:clubId', async (req, res) => {
  try {
    const { clubId } = req.params;
    const club = await Club.findById(clubId);
    
    if (!club) {
      return res.status(404).json({ message: 'Club not found' });
    }

    const events = await Event.find({ clubId });
    const completedEvents = events.filter(event => event.status === 'completed');

    const analytics = {
      clubName: club.name,
      totalEvents: events.length,
      completedEvents: completedEvents.length,
      totalRegistrations: events.reduce((sum, event) => 
        sum + event.registeredStudents.length, 0),
      totalRevenue: events.reduce((sum, event) => 
        sum + (event.analytics?.revenue || 0), 0),
      checkInRate: events.reduce((sum, event) => 
        sum + (event.analytics?.checkInRate || 0), 0) / (events.length || 1),
      checkOutRate: events.reduce((sum, event) => 
        sum + (event.analytics?.checkOutRate || 0), 0) / (events.length || 1),
      eventDetails: events.map(event => ({
        id: event._id,
        name: event.name,
        status: event.status,
        registrations: event.registeredStudents.length,
        revenue: event.analytics?.revenue || 0,
        checkInRate: event.analytics?.checkInRate || 0,
        checkOutRate: event.analytics?.checkOutRate || 0
      }))
    };

    res.json(analytics);
  } catch (error) {
    console.error('Club analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch club analytics' });
  }
});

// Get analytics for a specific event
router.get('/event/:eventId', async (req, res) => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId)
      .populate('registeredStudents.student', 'name email department')
      .populate('attendance.student', 'name email department');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const analytics = {
      eventName: event.name,
      status: event.status,
      totalRegistrations: event.registeredStudents.length,
      totalRevenue: event.analytics?.revenue || 0,
      checkInRate: event.analytics?.checkInRate || 0,
      checkOutRate: event.analytics?.checkOutRate || 0,
      departmentWise: {},
      timeWiseAttendance: [],
      participantDetails: event.registeredStudents.map(reg => ({
        student: reg.student,
        registeredAt: reg.registeredAt,
        attendance: event.attendance.find(a => 
          a.student._id.toString() === reg.student._id.toString()
        )
      }))
    };

    // Calculate department-wise statistics
    event.registeredStudents.forEach(reg => {
      const dept = reg.student.department;
      if (!analytics.departmentWise[dept]) {
        analytics.departmentWise[dept] = {
          total: 0,
          attended: 0
        };
      }
      analytics.departmentWise[dept].total++;
      
      const attended = event.attendance.some(a => 
        a.student._id.toString() === reg.student._id.toString() && a.present
      );
      if (attended) {
        analytics.departmentWise[dept].attended++;
      }
    });

    // Calculate time-wise attendance
    if (event.status === 'completed') {
      const timeSlots = [];
      let currentTime = new Date(event.startTime);
      const endTime = new Date(event.endTime);
      
      while (currentTime <= endTime) {
        timeSlots.push({
          time: new Date(currentTime),
          count: event.attendance.filter(a => 
            a.checkIn && new Date(a.checkIn) <= currentTime
          ).length
        });
        currentTime.setHours(currentTime.getHours() + 1);
      }
      
      analytics.timeWiseAttendance = timeSlots;
    }

    res.json(analytics);
  } catch (error) {
    console.error('Event analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch event analytics' });
  }
});

export const analyticsRoutes = router;