import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { Category } from '../models/Category.js';
import { Booking } from '../models/Booking.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { deleteCloudinaryImage } from '../services/cloudinaryService.js';
import { createNotification } from '../services/notificationService.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PUBLIC_EVENT_STATUSES = ['approved', 'published', 'Approved', 'Published', 'active', 'Active'];
const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80';

const hydrateEventsSafely = async (rawEvents) => {
  if (!Array.isArray(rawEvents) || rawEvents.length === 0) return [];

  const catIds = [];
  const orgIds = [];

  for (const ev of rawEvents) {
    if (ev.category && mongoose.Types.ObjectId.isValid(ev.category)) {
      catIds.push(ev.category);
    }
    if (ev.organizer && mongoose.Types.ObjectId.isValid(ev.organizer)) {
      orgIds.push(ev.organizer);
    }
  }

  const [categories, organizers] = await Promise.all([
    catIds.length > 0
      ? Category.find({ _id: { $in: catIds } }).select('name slug description').lean()
      : [],
    orgIds.length > 0
      ? User.find({ _id: { $in: orgIds } }).select('name organizationName email profileImage bio').lean()
      : [],
  ]);

  const catMap = new Map(categories.map((c) => [c._id.toString(), c]));
  const orgMap = new Map(organizers.map((o) => [o._id.toString(), o]));

  return rawEvents.map((ev) => {
    let categoryObj = null;
    if (ev.category && typeof ev.category === 'object' && ev.category.name) {
      categoryObj = ev.category;
    } else if (ev.category && catMap.has(String(ev.category))) {
      categoryObj = catMap.get(String(ev.category));
    } else if (typeof ev.category === 'string' && !mongoose.Types.ObjectId.isValid(ev.category)) {
      categoryObj = {
        name: ev.category,
        slug: ev.category.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      };
    }

    let organizerObj = null;
    if (ev.organizer && typeof ev.organizer === 'object' && ev.organizer.name) {
      organizerObj = ev.organizer;
    } else if (ev.organizer && orgMap.has(String(ev.organizer))) {
      organizerObj = orgMap.get(String(ev.organizer));
    } else if (typeof ev.organizer === 'string' && !mongoose.Types.ObjectId.isValid(ev.organizer)) {
      organizerObj = { name: ev.organizer };
    }

    const capacity = Number(ev.capacity ?? ev.maxParticipants ?? ev.totalSeats ?? 100);
    const availableSeats = Number(ev.availableSeats ?? ev.seats ?? capacity);
    const ticketPrice = Number(ev.ticketPrice ?? ev.price ?? 0);

    return {
      ...ev,
      category: categoryObj,
      organizer: organizerObj,
      bannerImage: ev.bannerImage || ev.image || ev.banner || FALLBACK_BANNER,
      location: ev.location || ev.venue || 'Venue TBD',
      startTime: ev.startTime || '10:00',
      endTime: ev.endTime || '18:00',
      capacity,
      availableSeats,
      ticketPrice,
    };
  });
};

export const getEvents = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    location,
    dateFrom,
    dateTo,
    priceType,
    minPrice,
    maxPrice,
    sort,
    featured,
    status,
    mine,
    page,
    limit,
  } = req.validatedQuery;

  const filter = {};

  // Visibility enforcement
  if (mine === 'true') {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required to view your events.');
    }
    filter.organizer = req.user._id;
    if (status) {
      filter.status = status;
    }
  } else if (req.user?.role === 'admin' && status) {
    filter.status = status;
  } else {
    filter.status = { $in: PUBLIC_EVENT_STATUSES };
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { location: regex }];
  }

  if (category) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({
        $or: [
          { slug: category.toLowerCase() },
          { name: new RegExp(`^${escapeRegex(category)}$`, 'i') },
        ],
      });
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        // Guaranteed empty result if category doesn't exist
        return res.json({
          success: true,
          events: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
        });
      }
    }
  }

  if (location) {
    filter.location = new RegExp(escapeRegex(location), 'i');
  }

  if (dateFrom || dateTo) {
    filter.date = {};
    if (dateFrom) {
      const from = new Date(dateFrom);
      if (!Number.isNaN(from.getTime())) filter.date.$gte = from;
    }
    if (dateTo) {
      const to = new Date(dateTo);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        filter.date.$lte = to;
      }
    }
    if (Object.keys(filter.date).length === 0) delete filter.date;
  }

  if (priceType === 'free') {
    filter.ticketPrice = 0;
  } else if (priceType === 'paid') {
    filter.ticketPrice = { $gt: 0 };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter = typeof filter.ticketPrice === 'object' ? filter.ticketPrice : {};
    if (minPrice !== undefined) priceFilter.$gte = minPrice;
    if (maxPrice !== undefined) priceFilter.$lte = maxPrice;
    filter.ticketPrice = priceFilter;
  }

  const sortMap = {
    upcoming: { date: 1, createdAt: -1 },
    popular: { bookingsCount: -1, averageRating: -1, date: 1 },
    price_asc: { ticketPrice: 1, date: 1 },
    price_desc: { ticketPrice: -1, date: 1 },
    newest: { createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.upcoming;

  const skip = (page - 1) * limit;

  const [rawEvents, total] = await Promise.all([
    Event.find(filter)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter),
  ]);

  const events = await hydrateEventsSafely(rawEvents);

  res.json({
    success: true,
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

export const getEventById = asyncHandler(async (req, res) => {
  const rawEvent = await Event.findById(req.params.id).lean();

  if (!rawEvent) {
    throw new ApiError(404, 'Event not found.');
  }

  const [event] = await hydrateEventsSafely([rawEvent]);

  const isPublic = [...PUBLIC_EVENT_STATUSES, 'completed', 'Completed'].includes(event.status);
  const orgId = event.organizer?._id || rawEvent.organizer;
  const isOwner = req.user && orgId && String(orgId) === String(req.user._id);
  const isAdmin = req.user?.role === 'admin';

  if (!isPublic && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Event not found or not yet published.');
  }

  const reviews = await Review.find({ event: event._id })
    .populate('user', 'name profileImage')
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.json({
    success: true,
    event,
    reviews,
  });
});

export const createEvent = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    bannerImage,
    bannerPublicId,
    date,
    startTime,
    endTime,
    location,
    ticketPrice,
    capacity,
    status,
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(category)) {
    throw new ApiError(400, 'Please select a valid event category.');
  }
  const categoryDoc = await Category.findById(category);
  if (!categoryDoc) {
    throw new ApiError(404, 'Selected category does not exist.');
  }

  const desiredStatus =
    req.user.role === 'admin'
      ? status || 'published'
      : status === 'draft'
      ? 'draft'
      : 'pending_approval';

  const event = await Event.create({
    title,
    description,
    category: categoryDoc._id,
    bannerImage,
    bannerPublicId: bannerPublicId || '',
    organizer: req.user._id,
    date,
    startTime,
    endTime,
    location,
    ticketPrice,
    capacity,
    availableSeats: capacity,
    status: desiredStatus,
  });

  if (desiredStatus === 'pending_approval') {
    const admins = await User.find({ role: 'admin', accountStatus: 'active' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin._id,
          title: 'New Event Pending Approval',
          message: `"${event.title}" was submitted by ${req.user.name} for review.`,
          type: 'event',
          link: '/admin/dashboard',
        })
      )
    );
  }

  const populated = await Event.findById(event._id)
    .populate('category', 'name slug')
    .populate('organizer', 'name organizationName profileImage');

  res.status(201).json({
    success: true,
    message:
      desiredStatus === 'draft'
        ? 'Event saved as draft.'
        : 'Event created and submitted for approval.',
    event: populated,
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  const isOwner = event.organizer.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to modify this event.');
  }

  const updates = req.body;

  if (updates.category) {
    if (!mongoose.Types.ObjectId.isValid(updates.category)) {
      throw new ApiError(400, 'Invalid category identifier.');
    }
    const catDoc = await Category.findById(updates.category);
    if (!catDoc) {
      throw new ApiError(404, 'Selected category does not exist.');
    }
  }

  if (updates.capacity !== undefined) {
    const bookedSeats = event.capacity - event.availableSeats;
    if (updates.capacity < bookedSeats) {
      throw new ApiError(
        400,
        `Capacity cannot be reduced below already booked seats (${bookedSeats}).`
      );
    }
    event.availableSeats = updates.capacity - bookedSeats;
    event.capacity = updates.capacity;
  }

  if (
    updates.bannerPublicId &&
    event.bannerPublicId &&
    updates.bannerPublicId !== event.bannerPublicId
  ) {
    await deleteCloudinaryImage(event.bannerPublicId);
  }

  const allowedFields = [
    'title',
    'description',
    'category',
    'bannerImage',
    'bannerPublicId',
    'date',
    'startTime',
    'endTime',
    'location',
    'ticketPrice',
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      event[field] = updates[field];
    }
  }

  if (updates.status !== undefined) {
    if (isAdmin) {
      event.status = updates.status;
    } else {
      // Organizers can move between draft/pending_approval, publish an approved event, or mark cancelled/completed
      const allowedOrganizerStatuses = ['draft', 'pending_approval', 'cancelled', 'completed'];
      if (updates.status === 'published' && event.status === 'approved') {
        event.status = 'published';
      } else if (allowedOrganizerStatuses.includes(updates.status)) {
        event.status = updates.status;
      } else if (event.status === 'published' && updates.status === 'published') {
        event.status = 'published';
      } else {
        throw new ApiError(403, 'Only an administrator can approve events.');
      }
    }
  }

  await event.save();

  const populated = await Event.findById(event._id)
    .populate('category', 'name slug')
    .populate('organizer', 'name organizationName profileImage');

  res.json({
    success: true,
    message: 'Event updated successfully.',
    event: populated,
  });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  const isOwner = event.organizer.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to delete this event.');
  }

  const activeBookings = await Booking.countDocuments({
    event: event._id,
    bookingStatus: 'confirmed',
  });

  if (activeBookings > 0) {
    throw new ApiError(
      409,
      'This event has active confirmed bookings. Please cancel the event instead of deleting it.'
    );
  }

  if (event.bannerPublicId) {
    await deleteCloudinaryImage(event.bannerPublicId);
  }

  await Promise.all([
    Review.deleteMany({ event: event._id }),
    Booking.deleteMany({ event: event._id }),
    event.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'Event deleted successfully.',
  });
});

export const getEventReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ event: req.params.id })
    .populate('user', 'name profileImage')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    reviews,
  });
});

export const createEventReview = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event || !['approved', 'published', 'completed'].includes(event.status)) {
    throw new ApiError(404, 'Event not found.');
  }

  const existing = await Review.findOne({ user: req.user._id, event: event._id });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this event.');
  }

  const review = await Review.create({
    user: req.user._id,
    event: event._id,
    rating: req.body.rating,
    comment: req.body.comment,
  });

  const stats = await Review.aggregate([
    { $match: { event: event._id } },
    {
      $group: {
        _id: '$event',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    event.averageRating = Number(stats[0].avgRating.toFixed(1));
    event.reviewsCount = stats[0].count;
    await event.save();
  }

  const populatedReview = await Review.findById(review._id).populate('user', 'name profileImage');

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully.',
    review: populatedReview,
    averageRating: event.averageRating,
    reviewsCount: event.reviewsCount,
  });
});

export const getOrganizerStats = asyncHandler(async (req, res) => {
  const organizerEvents = await Event.find({ organizer: req.user._id }).select(
    '_id title status capacity availableSeats ticketPrice bookingsCount date'
  );
  const eventIds = organizerEvents.map((e) => e._id);

  const [bookingStats, recentBookings] = await Promise.all([
    Booking.aggregate([
      { $match: { event: { $in: eventIds }, bookingStatus: 'confirmed' } },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalTicketsSold: { $sum: '$ticketQuantity' },
          totalRevenue: { $sum: '$totalAmount' },
        },
      },
    ]),
    Booking.find({ event: { $in: eventIds } })
      .populate('user', 'name email phone')
      .populate('event', 'title date location ticketPrice')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const metrics = bookingStats[0] || {
    totalBookings: 0,
    totalTicketsSold: 0,
    totalRevenue: 0,
  };

  res.json({
    success: true,
    stats: {
      totalEvents: organizerEvents.length,
      publishedEvents: organizerEvents.filter((e) => ['approved', 'published'].includes(e.status)).length,
      pendingEvents: organizerEvents.filter((e) => e.status === 'pending_approval').length,
      draftEvents: organizerEvents.filter((e) => e.status === 'draft').length,
      totalBookings: metrics.totalBookings,
      totalTicketsSold: metrics.totalTicketsSold,
      totalRevenue: metrics.totalRevenue,
    },
    recentBookings,
  });
});

export const getOrganizerBookings = asyncHandler(async (req, res) => {
  const { eventId } = req.query;
  const orgEventFilter = { organizer: req.user._id };
  if (eventId && mongoose.Types.ObjectId.isValid(eventId)) {
    orgEventFilter._id = eventId;
  }

  const orgEvents = await Event.find(orgEventFilter).select('_id');
  const eventIds = orgEvents.map((e) => e._id);

  const bookings = await Booking.find({ event: { $in: eventIds } })
    .populate('user', 'name email phone profileImage')
    .populate('event', 'title date startTime location ticketPrice status')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    bookings,
  });
});
