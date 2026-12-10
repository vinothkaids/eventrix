import { asyncHandler } from '../utils/asyncHandler.js';
import {
  deleteCloudinaryImage,
  uploadImageToCloudinary,
} from '../services/cloudinaryService.js';
import { User } from '../models/User.js';

export const uploadEventBanner = asyncHandler(async (req, res) => {
  const uploaded = await uploadImageToCloudinary(req.file, 'events');

  res.status(201).json({
    success: true,
    message: 'Event banner uploaded securely.',
    imageUrl: uploaded.secureUrl,
    secureUrl: uploaded.secureUrl,
    publicId: uploaded.publicId,
  });
});

export const uploadProfileImage = asyncHandler(async (req, res) => {
  const uploaded = await uploadImageToCloudinary(req.file, 'profiles');

  if (req.query.apply === 'true') {
    const user = await User.findById(req.user._id);
    if (user) {
      if (user.profileImagePublicId && user.profileImagePublicId !== uploaded.publicId) {
        await deleteCloudinaryImage(user.profileImagePublicId);
      }
      user.profileImage = uploaded.secureUrl;
      user.profileImagePublicId = uploaded.publicId;
      await user.save();
    }
  }

  res.status(201).json({
    success: true,
    message: 'Profile image uploaded securely.',
    imageUrl: uploaded.secureUrl,
    secureUrl: uploaded.secureUrl,
    publicId: uploaded.publicId,
  });
});
