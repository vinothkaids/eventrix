import { z } from 'zod';
import { EVENT_STATUSES } from '../models/Event.js';

export const updateEventStatusSchema = z.object({
  status: z.enum(EVENT_STATUSES),
  rejectionReason: z.string().trim().max(500).optional().default(''),
  isFeatured: z.boolean().optional(),
});

export const updateUserStatusSchema = z.object({
  accountStatus: z.enum(['active', 'suspended', 'pending']),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional().default(''),
  image: z
    .string()
    .trim()
    .refine((val) => !val || val.startsWith('https://'), 'Category image must use HTTPS.')
    .optional()
    .default(''),
  isActive: z.boolean().optional().default(true),
});
