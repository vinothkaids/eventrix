import { z } from 'zod';

export const createBookingSchema = z.object({
  eventId: z.string().trim().min(1, 'Event ID is required.'),
  ticketQuantity: z.coerce.number().int().min(1, 'At least 1 ticket is required.').max(20, 'Maximum 20 tickets per booking.'),
});

export const createRazorpayOrderSchema = z.object({
  eventId: z.string().trim().min(1, 'Event ID is required.'),
  ticketQuantity: z.coerce.number().int().min(1).max(20),
});

export const verifyRazorpayPaymentSchema = z.object({
  eventId: z.string().trim().min(1, 'Event ID is required.'),
  ticketQuantity: z.coerce.number().int().min(1).max(20),
  razorpay_order_id: z.string().trim().min(1, 'Razorpay order ID is required.'),
  razorpay_payment_id: z.string().trim().min(1, 'Razorpay payment ID is required.'),
  razorpay_signature: z.string().trim().min(1, 'Razorpay signature is required.'),
});
