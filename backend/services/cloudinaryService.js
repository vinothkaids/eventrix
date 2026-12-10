import { v2 as cloudinary } from 'cloudinary';
import { configureCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyImageMagicBytes } from '../middleware/upload.js';

export const uploadImageToCloudinary = async (file, folder) => {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'No image file provided.');
  }

  if (!verifyImageMagicBytes(file.buffer)) {
    throw new ApiError(400, 'Invalid image file signature. Only authentic JPEG, PNG, or WebP files are accepted.');
  }

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary image storage is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend .env.'
    );
  }

  configureCloudinary();

  const result = await new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `eventrix/${folder}`,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [
          { quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, res) => {
        if (error) return reject(error);
        return resolve(res);
      }
    );

    uploadStream.end(file.buffer);
  });

  if (!result?.secure_url || !result.secure_url.startsWith('https://')) {
    throw new ApiError(502, 'Cloudinary did not return a valid HTTPS secure_url.');
  }

  return {
    secureUrl: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
};

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    // Non-fatal cleanup error; avoid crashing user flow
    console.warn('Cloudinary image cleanup warning:', err.message);
  }
};
