import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const AUTH_COOKIE_NAME = 'eventrix_token';
export const CSRF_COOKIE_NAME = 'eventrix_csrf';

const getJwtSecret = () => {
  if (!env.jwtSecret) {
    if (env.isProduction) {
      throw new Error('JWT_SECRET must be set in production.');
    }
    return 'eventrix-dev-jwt-secret-change-in-production';
  }
  return env.jwtSecret;
};

const getCsrfSecret = () => {
  if (!env.csrfSecret) {
    if (env.isProduction) {
      throw new Error('CSRF_SECRET must be set in production.');
    }
    return 'eventrix-dev-csrf-secret-change-in-production';
  }
  return env.csrfSecret;
};

export const signAuthToken = (user, rememberMe = false) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
    },
    getJwtSecret(),
    {
      expiresIn: rememberMe ? '30d' : env.jwtExpiresIn || '7d',
      issuer: 'eventrix-api',
      audience: 'eventrix-client',
    }
  );
};

export const generateCsrfPair = () => {
  const nonce = crypto.randomBytes(24).toString('hex');
  const signature = crypto
    .createHmac('sha256', getCsrfSecret())
    .update(nonce)
    .digest('hex');
  return {
    nonce,
    token: `${nonce}.${signature}`,
  };
};

export const verifyCsrfTokenPair = (nonceCookie, headerToken) => {
  if (!nonceCookie || !headerToken || typeof headerToken !== 'string') {
    return false;
  }
  const parts = headerToken.split('.');
  if (parts.length !== 2) return false;
  const [nonce, providedSig] = parts;

  if (nonce !== nonceCookie) return false;

  const expectedSig = crypto
    .createHmac('sha256', getCsrfSecret())
    .update(nonce)
    .digest('hex');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
};

export const getCookieOptions = (rememberMe = false) => {
  const base = {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  };

  if (rememberMe) {
    base.maxAge = 30 * 24 * 60 * 60 * 1000;
  }
  return base;
};

export const issueAuthCookies = (res, user, rememberMe = false) => {
  const token = signAuthToken(user, rememberMe);
  const { nonce, token: csrfToken } = generateCsrfPair();

  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(rememberMe));
  res.cookie(CSRF_COOKIE_NAME, nonce, getCookieOptions(true));

  return { csrfToken };
};

export const issueCsrfCookie = (res) => {
  const { nonce, token: csrfToken } = generateCsrfPair();
  res.cookie(CSRF_COOKIE_NAME, nonce, getCookieOptions(true));
  return csrfToken;
};

export const clearAuthCookies = (res) => {
  const clearOpts = {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  };
  res.clearCookie(AUTH_COOKIE_NAME, clearOpts);
  res.clearCookie(CSRF_COOKIE_NAME, clearOpts);
};

const extractToken = (req) => {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return { token: req.cookies[AUTH_COOKIE_NAME], fromCookie: true };
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return { token: authHeader.slice(7).trim(), fromCookie: false };
  }
  return { token: null, fromCookie: false };
};

export const protect = asyncHandler(async (req, _res, next) => {
  const { token, fromCookie } = extractToken(req);

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please sign in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, getJwtSecret(), {
      issuer: 'eventrix-api',
      audience: 'eventrix-client',
    });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Session expired. Please sign in again.');
    }
    throw new ApiError(401, 'Invalid authentication token.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'Account associated with this session no longer exists.');
  }

  if (user.accountStatus !== 'active') {
    throw new ApiError(403, `Your account is currently ${user.accountStatus}. Please contact support.`);
  }

  if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
    throw new ApiError(401, 'Session invalidated. Please sign in again.');
  }

  req.user = user;
  req.authFromCookie = fromCookie;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const { token } = extractToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      issuer: 'eventrix-api',
      audience: 'eventrix-client',
    });
    const user = await User.findById(decoded.sub);
    if (user && user.accountStatus === 'active' && (decoded.tokenVersion || 0) === (user.tokenVersion || 0)) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens on public routes
  }
  next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  return next();
};

export const verifyCsrf = (req, _res, next) => {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Require CSRF validation whenever cookie-based auth or browser origin is used
  const hasAuthCookie = Boolean(req.cookies && req.cookies[AUTH_COOKIE_NAME]);
  const hasCsrfCookie = Boolean(req.cookies && req.cookies[CSRF_COOKIE_NAME]);
  const csrfHeader = req.headers['x-csrf-token'];

  // Allow non-cookie Bearer token clients (if any) without CSRF cookie, otherwise enforce CSRF
  const usesBearer = req.headers.authorization?.startsWith('Bearer ') && !hasAuthCookie;
  if (usesBearer) {
    return next();
  }

  // Exempt public unauthenticated endpoints that initiate sessions only if no auth cookie is set
  const publicAuthPaths = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/forgot-password',
    '/api/auth/reset-password',
    '/api/contact',
  ];
  if (!hasAuthCookie && !hasCsrfCookie && publicAuthPaths.includes(req.originalUrl.split('?')[0])) {
    return next();
  }

  if (!verifyCsrfTokenPair(req.cookies?.[CSRF_COOKIE_NAME], csrfHeader)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token. Please refresh and try again.'));
  }

  return next();
};
