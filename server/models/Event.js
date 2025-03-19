import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  clubId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Club',
    required: true
  },
  poster: {
    type: String,
    required: true
  },
  venue: {
    type: String,
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  checkInTime: {
    type: Date,
    required: true
  },
  checkOutTime: {
    type: Date,
    required: true
  },
  contactEmail: {
    type: String,
    required: true
  },
  contactPhone: {
    type: String,
    required: true
  },
  isPaid: {
    type: Boolean,
    default: false
  },
  price: {
    type: Number,
    default: 0
  },
  maxParticipants: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  customFields: [{
    label: String,
    type: {
      type: String,
      enum: ['text', 'number', 'select', 'checkbox'],
      default: 'text'
    },
    required: Boolean,
    options: [String],
    value: mongoose.Schema.Types.Mixed
  }],
  registeredStudents: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    },
    ticketId: String,
    paymentId: String,
    customFieldValues: mongoose.Schema.Types.Mixed,
    registeredAt: {
      type: Date,
      default: Date.now
    }
  }],
  attendance: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    },
    checkIn: Date,
    checkOut: Date
  }]
}, { timestamps: true });

export const Event = mongoose.model('Event', eventSchema);