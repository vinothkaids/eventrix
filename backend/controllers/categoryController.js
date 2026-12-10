import { Category } from '../models/Category.js';
import { Event } from '../models/Event.js';
import { Booking } from '../models/Booking.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPublicCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();

  const counts = await Event.aggregate([
    { $match: { status: { $in: ['approved', 'published'] } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  const enriched = categories.map((cat) => ({
    ...cat,
    eventCount: countMap.get(cat._id.toString()) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

export const getPlatformStats = asyncHandler(async (_req, res) => {
  const [totalEvents, totalOrganizers, totalBookings, totalCategories] = await Promise.all([
    Event.countDocuments({ status: { $in: ['approved', 'published', 'completed'] } }),
    User.countDocuments({ role: 'organizer', accountStatus: 'active' }),
    Booking.countDocuments({ bookingStatus: 'confirmed' }),
    Category.countDocuments({ isActive: true }),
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
