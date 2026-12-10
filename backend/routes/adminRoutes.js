import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getAdminBookings,
  getAdminDashboard,
  getAdminEvents,
  getAdminUsers,
  updateAdminEventStatus,
  updateAdminUserStatus,
  updateCategory,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import {
  categorySchema,
  updateEventStatusSchema,
  updateUserStatusSchema,
} from '../validators/adminValidator.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.put('/users/:id/status', validateObjectIdParam('id'), validate({ body: updateUserStatusSchema }), updateAdminUserStatus);
router.get('/events', getAdminEvents);
router.put('/events/:id/status', validateObjectIdParam('id'), validate({ body: updateEventStatusSchema }), updateAdminEventStatus);
router.get('/bookings', getAdminBookings);

router.post('/categories', validate({ body: categorySchema }), createCategory);
router.put('/categories/:id', validateObjectIdParam('id'), validate({ body: categorySchema.partial() }), updateCategory);
router.delete('/categories/:id', validateObjectIdParam('id'), deleteCategory);

export default router;
