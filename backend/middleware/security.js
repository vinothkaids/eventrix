import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const enforceHttps = (req, res, next) => {
  if (!env.isProduction) return next();

  const forwardedProto = req.headers['x-forwarded-proto'];
  const isSecure = req.secure || forwardedProto === 'https';

  if (isSecure) {
    return next();
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    const host = req.headers.host;
    if (host) {
      return res.redirect(301, `https://${host}${req.originalUrl}`);
    }
  }

  return res.status(403).json({
    success: false,
    message: 'HTTPS is required in production.',
  });
};

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow non-browser / same-origin requests with no Origin header (e.g. health checks, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/+$/, '');
    if (env.allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    return callback(new ApiError(403, `CORS policy blocked origin: ${origin}`), false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86400,
});

export const helmetMiddleware = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://res.cloudinary.com', 'https://images.unsplash.com'],
      scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
      connectSrc: ["'self'", ...env.allowedOrigins, 'https://api.razorpay.com'],
    },
  },
  hsts: env.isProduction
    ? { maxAge: 31536000, includeSubDomains: true, preload: true }
    : false,
});

const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      if (typeof obj[i] === 'string') {
        obj[i] = obj[i].replace(/\0/g, '');
      } else if (obj[i] && typeof obj[i] === 'object') {
        sanitizeObject(obj[i]);
      }
    }
    return obj;
  }

  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') {
      delete obj[key];
      continue;
    }
    const val = obj[key];
    if (typeof val === 'string') {
      obj[key] = val.replace(/\0/g, '');
    } else if (val && typeof val === 'object') {
      sanitizeObject(val);
    }
  }
  return obj;
};

export const sanitizeInput = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') sanitizeObject(req.body);
  if (req.params && typeof req.params === 'object') sanitizeObject(req.params);
  if (req.query && typeof req.query === 'object') sanitizeObject(req.query);
  next();
};

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 10000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again shortly.',
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Upload rate limit exceeded. Please wait before uploading more images.',
  },
});
