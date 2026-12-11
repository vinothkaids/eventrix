import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const parseAllowedOrigins = (raw) => {
  if (!raw || typeof raw !== 'string') {
    return ['http://localhost:5173'];
  }
  const origins = raw
    .split(',')
    .map((origin) => origin.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, ''))
    .filter(Boolean);
  return origins.length > 0 ? origins : ['http://localhost:5173'];
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  csrfSecret: process.env.CSRF_SECRET || '',
  allowedOrigins: parseAllowedOrigins(
    [process.env.CLIENT_URL, process.env.FRONTEND_URL, process.env.ALLOWED_ORIGINS]
      .filter(Boolean)
      .join(',')
  ),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'Eventrix <no-reply@eventrix.app>',
  },
};

export const validateProductionConfig = () => {
  if (!env.isProduction) return;

  const missing = [];
  if (!env.mongodbUri) missing.push('MONGODB_URI');
  if (!env.jwtSecret || env.jwtSecret.length < 32 || env.jwtSecret.includes('replace_with')) {
    missing.push('JWT_SECRET (must be at least 32 characters)');
  }
  if (!env.csrfSecret || env.csrfSecret.length < 32 || env.csrfSecret.includes('replace_with')) {
    missing.push('CSRF_SECRET (must be at least 32 characters)');
  }
  if (!process.env.CLIENT_URL && !process.env.FRONTEND_URL && !process.env.ALLOWED_ORIGINS) {
    missing.push('CLIENT_URL');
  } else {
    for (const origin of env.allowedOrigins) {
      const isLocalDevOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
      if (origin === '*' || (!origin.startsWith('https://') && !isLocalDevOrigin)) {
        throw new Error(
          `Invalid production CLIENT_URL origin "${origin}". Must be an explicit https:// origin.`
        );
      }
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing or insecure production environment configuration: ${missing.join(', ')}`);
  }
};
