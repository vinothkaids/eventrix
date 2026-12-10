import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  initiateRazorpayOrder,
  verifyRazorpayBooking,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import {
  createBookingSchema,
  createRazorpayOrderSchema,
  verifyRazorpayPaymentSchema,
} from '../validators/bookingValidator.js';

const router = Router();

router.use(protect);

router.post('/', validate({ body: createBookingSchema }), createBooking);
router.post('/create-order', validate({ body: createRazorpayOrderSchema }), initiateRazorpayOrder);
router.post('/verify-payment', validate({ body: verifyRazorpayPaymentSchema }), verifyRazorpayBooking);
router.get('/my', getMyBookings);
router.get('/:id', validateObjectIdParam('id'), getBookingById);
router.delete('/:id', validateObjectIdParam('id'), cancelBooking);

export default router;
