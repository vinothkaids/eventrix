import { z } from 'zod';
import { strongPasswordSchema } from './authValidator.js';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[0-9\s\-()]{7,20}$/, 'Please provide a valid phone number.')
    .optional(),
  organizationName: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(500).optional(),
  profileImage: z
    .string()
    .trim()
    .refine((val) => !val || val.startsWith('https://'), 'Profile image must use HTTPS.')
    .optional(),
  profileImagePublicId: z.string().trim().max(255).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  });

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(2000),
});
