import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { Event } from '../models/Event.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
} from '../services/razorpayService.js';
import { createNotification } from '../services/notificationService.js';

export const createBooking = asyncHandler(async (req, res) => {
  const { eventId, ticketQuantity } = req.body;

  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event identifier.');
  }

  const event = await Event.findById(eventId);
  if (!event || !['approved', 'published'].includes(event.status)) {
    throw new ApiError(404, 'Event is not available for booking.');
  }

  if (new Date(event.date) < new Date(new Date().setHours(0, 0, 0, 0))) {
    throw new ApiError(400, 'Cannot book tickets for a past event.');
  }

  if (event.ticketPrice > 0) {
    throw new ApiError(
      400,
      'This is a paid event. Please complete Razorpay checkout to confirm your booking.'
    );
  }

  // Prevent duplicate active bookings for the same free event
  const existingBooking = await Booking.findOne({
    user: req.user._id,
    event: event._id,
    bookingStatus: 'confirmed',
  });
  if (existingBooking) {
    throw new ApiError(409, 'You already have a confirmed registration for this event.');
  }

  // Atomic seat decrement preventing overbooking
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      status: { $in: ['approved', 'published'] },
      availableSeats: { $gte: ticketQuantity },
    },
    {
      $inc: {
        availableSeats: -ticketQuantity,
        bookingsCount: ticketQuantity,
      },
    },
    { returnDocument: 'after' }
  );

  if (!updatedEvent) {
    throw new ApiError(409, 'Insufficient seats available for this event.');
  }

  let booking;
  try {
    booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      ticketQuantity,
      totalAmount: 0,
      paymentStatus: 'free',
      bookingStatus: 'confirmed',
    });
  } catch (err) {
    // Rollback atomic seat decrement on unexpected DB failure
    await Event.findByIdAndUpdate(event._id, {
      $inc: {
        availableSeats: ticketQuantity,
        bookingsCount: -ticketQuantity,
      },
    });
    throw err;
  }

  await Promise.all([
    createNotification({
      userId: req.user._id,
      title: 'Registration Confirmed',
      message: `Your free pass (${ticketQuantity} ticket${ticketQuantity > 1 ? 's' : ''}) for "${event.title}" is confirmed. Booking ID: ${booking.bookingId}.`,
      type: 'booking',
      link: '/user/bookings',
    }),
    createNotification({
      userId: event.organizer,
      title: 'New Event Registration',
      message: `${req.user.name} registered ${ticketQuantity} seat(s) for "${event.title}".`,
      type: 'booking',
      link: '/organizer/dashboard',
    }),
  ]);

  const populatedBooking = await Booking.findById(booking._id)
    .populate('event', 'title date startTime endTime location bannerImage ticketPrice')
    .populate('user', 'name email phone');

  res.status(201).json({
    success: true,
    message: 'Booking confirmed successfully.',
    booking: populatedBooking,
  });
});

export const initiateRazorpayOrder = asyncHandler(async (req, res) => {
  const { eventId, ticketQuantity } = req.body;

  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event identifier.');
  }

  const event = await Event.findById(eventId);
  if (!event || !['approved', 'published'].includes(event.status)) {
    throw new ApiError(404, 'Event is not available for booking.');
  }

  if (new Date(event.date) < new Date(new Date().setHours(0, 0, 0, 0))) {
    throw new ApiError(400, 'Cannot book tickets for a past event.');
  }

  if (event.ticketPrice <= 0) {
    throw new ApiError(400, 'This is a free event. Use standard registration.');
  }

  if (event.availableSeats < ticketQuantity) {
    throw new ApiError(409, `Only ${event.availableSeats} seat(s) remaining.`);
  }

  // Server-computed authoritative price
  const totalAmount = Number((event.ticketPrice * ticketQuantity).toFixed(2));
  const amountInPaise = Math.round(totalAmount * 100);
  const receipt = `evx_${event._id.toString().slice(-8)}_${Date.now().toString(36)}`;

  const { order, keyId } = await createRazorpayOrder({
    amountInPaise,
    receipt,
    notes: {
      eventId: event._id.toString(),
      userId: req.user._id.toString(),
      ticketQuantity: String(ticketQuantity),
    },
  });

  res.status(201).json({
    success: true,
    order,
    keyId,
    totalAmount,
    ticketQuantity,
    event: {
      id: event._id,
      title: event.title,
      ticketPrice: event.ticketPrice,
    },
  });
});

export const verifyRazorpayBooking = asyncHandler(async (req, res) => {
  const {
    eventId,
    ticketQuantity,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event identifier.');
  }

  const isSignatureValid = verifyRazorpaySignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isSignatureValid) {
    throw new ApiError(400, 'Payment verification failed. Invalid Razorpay signature.');
  }

  // Prevent replay / duplicate payment processing
  const existingPayment = await Booking.findOne({ razorpayPaymentId: razorpay_payment_id });
  if (existingPayment) {
    throw new ApiError(409, 'This payment has already been processed.');
  }

  const event = await Event.findById(eventId);
  if (!event || !['approved', 'published'].includes(event.status)) {
    throw new ApiError(404, 'Event is no longer available.');
  }

  // Server-computed authoritative price
  const totalAmount = Number((event.ticketPrice * ticketQuantity).toFixed(2));

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: event._id,
      status: { $in: ['approved', 'published'] },
      availableSeats: { $gte: ticketQuantity },
    },
    {
      $inc: {
        availableSeats: -ticketQuantity,
        bookingsCount: ticketQuantity,
      },
    },
    { returnDocument: 'after' }
  );

  if (!updatedEvent) {
    throw new ApiError(
      409,
      'Seats sold out during checkout. Please contact support for an automatic refund.'
    );
  }

  let booking;
  try {
    booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      ticketQuantity,
      totalAmount,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });
  } catch (err) {
    await Event.findByIdAndUpdate(event._id, {
      $inc: {
        availableSeats: ticketQuantity,
        bookingsCount: -ticketQuantity,
      },
    });
    throw err;
  }

  await Promise.all([
    createNotification({
      userId: req.user._id,
      title: 'Payment & Booking Confirmed',
      message: `Paid booking (${booking.bookingId}) for "${event.title}" confirmed.`,
      type: 'payment',
      link: '/user/bookings',
    }),
    createNotification({
      userId: event.organizer,
      title: 'New Paid Ticket Booking',
      message: `${req.user.name} booked ${ticketQuantity} ticket(s) for "${event.title}".`,
      type: 'booking',
      link: '/organizer/dashboard',
    }),
  ]);

  const populatedBooking = await Booking.findById(booking._id)
    .populate('event', 'title date startTime endTime location bannerImage ticketPrice')
    .populate('user', 'name email phone');

  res.status(201).json({
    success: true,
    message: 'Payment verified and booking confirmed.',
    booking: populatedBooking,
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate({
      path: 'event',
      select: 'title date startTime endTime location bannerImage ticketPrice status category',
      populate: { path: 'category', select: 'name slug' },
    })
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    bookings,
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('event', 'title date startTime endTime location bannerImage ticketPrice organizer status')
    .populate('user', 'name email phone');

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isOwner = booking.user._id.equals(req.user._id);
  const isEventOrganizer = booking.event?.organizer?.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isEventOrganizer && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to view this booking.');
  }

  res.json({
    success: true,
    booking,
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('event');
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isOwner = booking.user.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not authorized to cancel this booking.');
  }

  if (booking.bookingStatus === 'cancelled') {
    throw new ApiError(400, 'This booking has already been cancelled.');
  }

  // Atomic transition to cancelled so concurrent requests cannot double-restore seats
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, bookingStatus: { $ne: 'cancelled' } },
    {
      $set: {
        bookingStatus: 'cancelled',
        paymentStatus: booking.paymentStatus === 'paid' ? 'refunded' : booking.paymentStatus,
        cancelledAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  );

  if (!cancelled) {
    throw new ApiError(400, 'Booking was already cancelled.');
  }

  if (booking.event) {
    await Event.findByIdAndUpdate(booking.event._id, {
      $inc: {
        availableSeats: booking.ticketQuantity,
        bookingsCount: -booking.ticketQuantity,
      },
    });
  }

  await createNotification({
    userId: booking.user,
    title: 'Booking Cancelled',
    message: `Booking ${booking.bookingId} has been cancelled${
      cancelled.paymentStatus === 'refunded' ? ' and marked for refund' : ''
    }.`,
    type: 'booking',
    link: '/user/bookings',
  });

  res.json({
    success: true,
    message: 'Booking cancelled successfully.',
    booking: cancelled,
  });
});
