import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

const isPlaceholder = (value) =>
  !value ||
  value.startsWith('your_') ||
  value.includes('replace_with') ||
  value === 'changeme';

export const isCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  return !isPlaceholder(cloudName) && !isPlaceholder(apiKey) && !isPlaceholder(apiSecret);
};

export const configureCloudinary = () => {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
  }
  return cloudinary;
};

export default configureCloudinary();
