import { Router } from 'express';
import {
  createEvent,
  createEventReview,
  deleteEvent,
  getEventById,
  getEventReviews,
  getEvents,
  getOrganizerBookings,
  getOrganizerStats,
  updateEvent,
} from '../controllers/eventController.js';
import { authorize, optionalAuth, protect } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import {
  createEventSchema,
  createReviewSchema,
  eventQuerySchema,
  updateEventSchema,
} from '../validators/eventValidator.js';

const router = Router();

router.get('/organizer/stats', protect, authorize('organizer', 'admin'), getOrganizerStats);
router.get('/organizer/bookings', protect, authorize('organizer', 'admin'), getOrganizerBookings);

router.get('/', optionalAuth, validate({ query: eventQuerySchema }), getEvents);
router.get('/:id', optionalAuth, validateObjectIdParam('id'), getEventById);
router.post('/', protect, authorize('organizer', 'admin'), validate({ body: createEventSchema }), createEvent);
router.put(
  '/:id',
  protect,
  authorize('organizer', 'admin'),
  validateObjectIdParam('id'),
  validate({ body: updateEventSchema }),
  updateEvent
);
router.delete('/:id', protect, authorize('organizer', 'admin'), validateObjectIdParam('id'), deleteEvent);

router.get('/:id/reviews', validateObjectIdParam('id'), getEventReviews);
router.post(
  '/:id/reviews',
  protect,
  validateObjectIdParam('id'),
  validate({ body: createReviewSchema }),
  createEventReview
);

export default router;
