import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import { Booking } from '../models/Booking.js';
import { Category } from '../models/Category.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../services/notificationService.js';

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalOrganizers,
    totalEvents,
    pendingApprovals,
    totalBookings,
    revenueAgg,
    recentEvents,
    recentBookings,
    recentContacts,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'organizer' }),
    Event.countDocuments(),
    Event.countDocuments({ status: 'pending_approval' }),
    Booking.countDocuments({ bookingStatus: 'confirmed' }),
    Booking.aggregate([
      { $match: { bookingStatus: 'confirmed', paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]),
    Event.find()
      .populate('organizer', 'name email organizationName')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Booking.find()
      .populate('user', 'name email')
      .populate('event', 'title ticketPrice')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    ContactMessage.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  res.json({
    success: true,
    stats: {
      totalUsers,
      totalOrganizers,
      totalEvents,
      pendingApprovals,
      totalBookings,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    },
    recentEvents,
    recentBookings,
    recentContacts,
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { role, status, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (role && ['user', 'organizer', 'admin'].includes(role)) {
    filter.role = role;
  }
  if (status && ['active', 'suspended', 'pending'].includes(status)) {
    filter.accountStatus = status;
  }
  if (search) {
    const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }, { organizationName: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-savedEvents')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    users,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const updateAdminUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user._id.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot change your own account status.');
  }

  user.accountStatus = req.body.accountStatus;
  if (req.body.accountStatus !== 'active') {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }
  await user.save();

  res.json({
    success: true,
    message: `User account marked as ${user.accountStatus}.`,
    user: user.toSafeJSON(),
  });
});

export const getAdminEvents = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (status) {
    filter.status = status;
  }
  if (search) {
    const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { location: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('category', 'name slug')
      .populate('organizer', 'name email organizationName')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Event.countDocuments(filter),
  ]);

  res.json({
    success: true,
    events,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const updateAdminEventStatus = asyncHandler(async (req, res) => {
  const { status, rejectionReason, isFeatured } = req.body;
  const event = await Event.findById(req.params.id);

  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  event.status = status;
  if (status === 'rejected') {
    event.rejectionReason = rejectionReason || 'Event did not meet platform guidelines.';
  } else if (status === 'approved' || status === 'published') {
    event.rejectionReason = '';
  }

  if (typeof isFeatured === 'boolean') {
    event.isFeatured = isFeatured;
  }

  await event.save();

  await createNotification({
    userId: event.organizer,
    title: `Event ${status.replace('_', ' ')}`,
    message:
      status === 'rejected'
        ? `Your event "${event.title}" was rejected: ${event.rejectionReason}`
        : `Your event "${event.title}" status was updated to ${status}.`,
    type: 'event',
    link: '/organizer/dashboard',
  });

  const populated = await Event.findById(event._id)
    .populate('category', 'name slug')
    .populate('organizer', 'name email organizationName');

  res.json({
    success: true,
    message: `Event status updated to ${status}.`,
    event: populated,
  });
});

export const getAdminBookings = asyncHandler(async (req, res) => {
  const { page = 1, limit = 25, status } = req.query;
  const filter = {};
  if (status) filter.bookingStatus = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 25));

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('user', 'name email phone')
      .populate('event', 'title date location ticketPrice')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    bookings,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, image, isActive } = req.body;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const existing = await Category.findOne({ $or: [{ name }, { slug }] });
  if (existing) {
    throw new ApiError(409, 'Category with this name already exists.');
  }

  const category = await Category.create({ name, slug, description, image, isActive });
  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const { name, description, image, isActive } = req.body;
  if (name !== undefined) {
    category.name = name;
    category.slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  if (description !== undefined) category.description = description;
  if (image !== undefined) category.image = image;
  if (isActive !== undefined) category.isActive = isActive;

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const eventCount = await Event.countDocuments({ category: category._id });
  if (eventCount > 0) {
    throw new ApiError(
      409,
      'Cannot delete category while events are assigned to it. Deactivate it instead.'
    );
  }

  await category.deleteOne();

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});
