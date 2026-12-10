import { z } from 'zod';
import { EVENT_STATUSES } from '../models/Event.js';

const httpsUrlSchema = z
  .string()
  .trim()
  .url('Banner image must be a valid URL.')
  .refine((val) => val.startsWith('https://'), {
    message: 'Banner image URL must use HTTPS.',
  });

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(150),
  description: z.string().trim().min(15, 'Description must be at least 15 characters.').max(5000),
  category: z.string().trim().min(1, 'Category is required.'),
  bannerImage: httpsUrlSchema,
  bannerPublicId: z.string().trim().max(255).optional().default(''),
  date: z.coerce.date({ invalid_type_error: 'Please provide a valid event date.' }),
  startTime: z.string().trim().min(2, 'Start time is required.').max(30),
  endTime: z.string().trim().min(2, 'End time is required.').max(30),
  location: z.string().trim().min(3, 'Venue and location are required.').max(200),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative.').max(1000000),
  capacity: z.coerce.number().int().min(1, 'Capacity must be at least 1.').max(100000),
  status: z.enum(['draft', 'pending_approval']).optional().default('pending_approval'),
});

export const updateEventSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().min(15).max(5000).optional(),
  category: z.string().trim().min(1).optional(),
  bannerImage: httpsUrlSchema.optional(),
  bannerPublicId: z.string().trim().max(255).optional(),
  date: z.coerce.date().optional(),
  startTime: z.string().trim().min(2).max(30).optional(),
  endTime: z.string().trim().min(2).max(30).optional(),
  location: z.string().trim().min(3).max(200).optional(),
  ticketPrice: z.coerce.number().min(0).max(1000000).optional(),
  capacity: z.coerce.number().int().min(1).max(100000).optional(),
  status: z.enum(['draft', 'pending_approval', 'published', 'completed', 'cancelled']).optional(),
});

export const eventQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  location: z.string().trim().max(100).optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  priceType: z.enum(['all', 'free', 'paid']).optional().default('all'),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(['upcoming', 'popular', 'price_asc', 'price_desc', 'newest']).optional().default('upcoming'),
  featured: z.enum(['true', 'false']).optional(),
  status: z.enum(EVENT_STATUSES).optional(),
  mine: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(9),
});

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3, 'Review must be at least 3 characters.').max(1000),
});
