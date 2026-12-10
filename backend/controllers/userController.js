import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Booking } from '../models/Booking.js';
import { Event } from '../models/Event.js';
import { Notification } from '../models/Notification.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { deleteCloudinaryImage } from '../services/cloudinaryService.js';
import { issueAuthCookies } from '../middleware/auth.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const { name, phone, organizationName, bio, profileImage, profileImagePublicId } = req.body;

  if (
    profileImagePublicId &&
    user.profileImagePublicId &&
    profileImagePublicId !== user.profileImagePublicId
  ) {
    await deleteCloudinaryImage(user.profileImagePublicId);
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (organizationName !== undefined) user.organizationName = organizationName;
  if (bio !== undefined) user.bio = bio;
  if (profileImage !== undefined) user.profileImage = profileImage;
  if (profileImagePublicId !== undefined) user.profileImagePublicId = profileImagePublicId;

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toSafeJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  const { csrfToken } = issueAuthCookies(res, user, false);

  res.json({
    success: true,
    message: 'Password updated successfully.',
    csrfToken,
  });
});

export const getSavedEvents = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'savedEvents',
    match: { status: { $in: ['approved', 'published', 'completed'] } },
    populate: [
      { path: 'category', select: 'name slug' },
      { path: 'organizer', select: 'name organizationName profileImage' },
    ],
  });

  res.json({
    success: true,
    savedEvents: user?.savedEvents || [],
  });
});

export const toggleSavedEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event identifier.');
  }

  const event = await Event.findById(eventId);
  if (!event || !['approved', 'published'].includes(event.status)) {
    throw new ApiError(404, 'Event not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.savedEvents.some((id) => id.equals(event._id));

  if (exists) {
    user.savedEvents = user.savedEvents.filter((id) => !id.equals(event._id));
  } else {
    user.savedEvents.push(event._id);
  }

  await user.save();

  res.json({
    success: true,
    saved: !exists,
    savedEvents: user.savedEvents,
    message: !exists ? 'Event saved to your bookmarks.' : 'Event removed from saved events.',
  });
});

export const getUserDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const [bookings, userDoc, unreadNotifications] = await Promise.all([
    Booking.find({ user: req.user._id })
      .populate({
        path: 'event',
        select: 'title date startTime location bannerImage ticketPrice status category',
        populate: { path: 'category', select: 'name slug' },
      })
      .sort({ createdAt: -1 })
      .lean(),
    User.findById(req.user._id).select('savedEvents').lean(),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  const confirmedBookings = bookings.filter((b) => b.bookingStatus === 'confirmed');
  const upcomingBookings = confirmedBookings.filter(
    (b) => b.event && new Date(b.event.date) >= new Date(now.setHours(0, 0, 0, 0))
  ).length;
  const completedEvents = confirmedBookings.filter(
    (b) => b.event && new Date(b.event.date) < new Date(new Date().setHours(0, 0, 0, 0))
  ).length;

  res.json({
    success: true,
    stats: {
      upcomingBookings,
      completedEvents,
      savedEvents: userDoc?.savedEvents?.length || 0,
      totalBookings: bookings.length,
    },
    recentBookings: bookings.slice(0, 5),
    unreadNotifications,
  });
});

export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.json({
    success: true,
    notifications,
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { isRead: true } },
    { returnDocument: 'after' }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  res.json({
    success: true,
    notification,
  });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.json({
    success: true,
    message: 'All notifications marked as read.',
  });
});

export const submitContactMessage = asyncHandler(async (req, res) => {
  const message = await ContactMessage.create(req.body);

  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out. Our team will respond shortly.',
    id: message._id,
  });
});
