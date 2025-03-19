import mongoose from 'mongoose';

const odRequestSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  requestedAt: {
    type: Date,
    default: Date.now
  },
  approvedAt: Date,
  rejectedAt: Date,
  rejectionReason: String,
  department: {
    type: String,
    required: true
  },
  year: {
    type: String,
    required: true
  },
  section: {
    type: String,
    required: true
  },
  ticketId: {
    type: String,
    required: true
  }
}, { timestamps: true });

// Validate that OD request is made at least one day before the event
odRequestSchema.pre('save', async function(next) {
  if (this.isNew) {
    const event = await mongoose.model('Event').findById(this.event);
    if (!event) {
      throw new Error('Event not found');
    }

    const eventDate = new Date(event.startTime);
    const today = new Date();
    const diffTime = eventDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 1) {
      throw new Error('OD requests must be submitted at least one day before the event');
    }
  }
  next();
});

export const ODRequest = mongoose.model('ODRequest', odRequestSchema);