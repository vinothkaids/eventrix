import { Router } from 'express';
import { uploadEventBanner, uploadProfileImage } from '../controllers/uploadController.js';
import { authorize, protect } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/security.js';
import { uploadSingleImage } from '../middleware/upload.js';

const router = Router();

router.use(protect, uploadLimiter);

router.post('/event-banner', authorize('organizer', 'admin'), uploadSingleImage, uploadEventBanner);
router.post('/profile-image', uploadSingleImage, uploadProfileImage);

export default router;
