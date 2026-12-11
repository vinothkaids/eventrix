import { Category } from '../models/Category.js';
import { Event } from '../models/Event.js';
import { Booking } from '../models/Booking.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const PUBLIC_EVENT_STATUSES = ['approved', 'published', 'Approved', 'Published', 'active', 'Active'];

export const getPublicCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: { $ne: false } }).sort({ name: 1 }).lean();

  const counts = await Event.aggregate([
    { $match: { status: { $in: PUBLIC_EVENT_STATUSES } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(
    counts.filter((c) => c._id !== null && c._id !== undefined).map((c) => [String(c._id), c.count])
  );
  const enriched = categories.map((cat) => ({
    ...cat,
    eventCount: countMap.get(cat._id.toString()) || countMap.get(cat.name) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

export const getPlatformStats = asyncHandler(async (_req, res) => {
  const [totalEvents, totalOrganizers, totalBookings, totalCategories] = await Promise.all([
    Event.countDocuments({ status: { $in: [...PUBLIC_EVENT_STATUSES, 'completed', 'Completed'] } }),
    User.countDocuments({ role: 'organizer', accountStatus: 'active' }),
    Booking.countDocuments({ bookingStatus: 'confirmed' }),
    Category.countDocuments({ isActive: { $ne: false } }),
  ]);

  res.json({
    success: true,
    stats: {
      totalEvents,
      totalOrganizers,
      totalBookings,
      totalCategories,
    },
  });
});
