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
  registrationCloseTime: {
    type: Date,
    required: true,
    default: function() {
      return this.startTime;
    }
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
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending'
  },
  registrationStatus: {
    type: String,
    enum: ['open', 'closed'],
    default: 'open'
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
    checkOut: Date,
    present: {
      type: Boolean,
      default: false
    }
  }],
  analytics: {
    totalRegistrations: {
      type: Number,
      default: 0
    },
    totalAttendees: {
      type: Number,
      default: 0
    },
    checkInRate: {
      type: Number,
      default: 0
    },
    checkOutRate: {
      type: Number,
      default: 0
    },
    revenue: {
      type: Number,
      default: 0
    },
    departmentWise: {
      type: Map,
      of: {
        registered: Number,
        attended: Number
      },
      default: new Map()
    },
    yearWise: {
      type: Map,
      of: {
        registered: Number,
        attended: Number
      },
      default: new Map()
    }
  }
}, { timestamps: true });

// Auto-close registration middleware
eventSchema.pre('save', function(next) {
  const now = new Date();
  
  // Close registration if current time is past registration close time
  if (now >= this.registrationCloseTime && this.registrationStatus === 'open') {
    this.registrationStatus = 'closed';
  }
  
  // Mark event as completed if it's past end time
  if (now >= this.endTime && this.status === 'approved') {
    this.status = 'completed';
  }
  
  next();
});

// Update analytics middleware
eventSchema.pre('save', function(next) {
  if (this.isModified('registeredStudents') || this.isModified('attendance')) {
    // Update basic analytics
    this.analytics.totalRegistrations = this.registeredStudents.length;
    const totalPresent = this.attendance.filter(a => a.present).length;
    this.analytics.totalAttendees = totalPresent;
    this.analytics.checkInRate = this.registeredStudents.length ? 
      (this.attendance.filter(a => a.checkIn).length / this.registeredStudents.length) : 0;
    this.analytics.checkOutRate = this.registeredStudents.length ? 
      (totalPresent / this.registeredStudents.length) : 0;
    
    // Update revenue for paid events
    if (this.isPaid) {
      this.analytics.revenue = this.price * this.registeredStudents.length;
    }
  }
  next();
});

export const Event = mongoose.model('Event', eventSchema);