import mongoose from 'mongoose';

export const EVENT_STATUSES = [
  'draft',
  'pending_approval',
  'approved',
  'rejected',
  'published',
  'completed',
  'cancelled',
];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Event title must be at least 3 characters'],
      maxlength: [150, 'Event title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [15, 'Description must be at least 15 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Event category is required'],
    },
    bannerImage: {
      type: String,
      required: [true, 'Event banner image URL is required'],
      validate: {
        validator: (value) => /^https:\/\/.+/i.test(value),
        message: 'Event banner image must use a secure HTTPS URL.',
      },
    },
    bannerPublicId: {
      type: String,
      default: '',
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Organizer reference is required'],
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Event venue and location are required'],
      trim: true,
      maxlength: [200, 'Location cannot exceed 200 characters'],
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: [0, 'Ticket price cannot be negative'],
      default: 0,
    },
    capacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [100000, 'Capacity cannot exceed 100,000'],
    },
    availableSeats: {
      type: Number,
      required: true,
      min: [0, 'Available seats cannot be negative'],
    },
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: 'pending_approval',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Rejection reason cannot exceed 500 characters'],
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    bookingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ title: 'text', description: 'text', location: 'text' });
eventSchema.index({ status: 1, date: 1 });
eventSchema.index({ category: 1, status: 1 });
eventSchema.index({ organizer: 1, status: 1 });
eventSchema.index({ ticketPrice: 1 });
eventSchema.index({ isFeatured: 1, status: 1 });
eventSchema.index({ bookingsCount: -1 });

eventSchema.pre('validate', function () {
  if (this.isNew && (this.availableSeats === undefined || this.availableSeats === null)) {
    this.availableSeats = this.capacity;
  }
  if (this.availableSeats > this.capacity) {
    this.availableSeats = this.capacity;
  }
});

export const Event = mongoose.model('Event', eventSchema);
