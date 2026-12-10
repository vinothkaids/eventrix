import { Router } from 'express';
import { getPlatformStats, getPublicCategories } from '../controllers/categoryController.js';
import { submitContactMessage } from '../controllers/userController.js';
import { validate } from '../middleware/validate.js';
import { contactMessageSchema } from '../validators/userValidator.js';

const router = Router();

router.get('/categories', getPublicCategories);
router.get('/stats', getPlatformStats);
router.post('/contact', validate({ body: contactMessageSchema }), submitContactMessage);

export default router;
