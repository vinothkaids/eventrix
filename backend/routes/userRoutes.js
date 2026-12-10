import { Router } from 'express';
import {
  changePassword,
  getNotifications,
  getProfile,
  getSavedEvents,
  getUserDashboard,
  markAllNotificationsRead,
  markNotificationRead,
  toggleSavedEvent,
  updateProfile,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate, validateObjectIdParam } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../validators/userValidator.js';

const router = Router();

router.use(protect);

router.get('/dashboard', getUserDashboard);
router.get('/profile', getProfile);
router.put('/profile', validate({ body: updateProfileSchema }), updateProfile);
router.put('/change-password', validate({ body: changePasswordSchema }), changePassword);
router.get('/saved-events', getSavedEvents);
router.post('/saved-events/:eventId', validateObjectIdParam('eventId'), toggleSavedEvent);
router.get('/notifications', getNotifications);
router.put('/notifications/read-all', markAllNotificationsRead);
router.put('/notifications/:id/read', validateObjectIdParam('id'), markNotificationRead);

export default router;
