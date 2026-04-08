import { transporter } from '../index.js';
import { Event } from '../models/Event.js';

// Schedule reminder emails
export const scheduleEventReminders = async () => {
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

// Export other closure functions here if needed