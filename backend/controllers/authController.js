import crypto from 'crypto';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  clearAuthCookies,
  issueAuthCookies,
  issueCsrfCookie,
} from '../middleware/auth.js';
import { sendEmail } from '../utils/email.js';
import { env } from '../config/env.js';
import { createNotification } from '../services/notificationService.js';

export const getCsrfToken = asyncHandler(async (_req, res) => {
  const csrfToken = issueCsrfCookie(res);
  res.json({
    success: true,
    csrfToken,
  });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, organizationName } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  // Strictly restrict public registration to 'user' or 'organizer'
  const safeRole = role === 'organizer' ? 'organizer' : 'user';

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: safeRole,
    organizationName: safeRole === 'organizer' ? organizationName || `${name} Events` : '',
  });

  const { csrfToken } = issueAuthCookies(res, user, false);

  await createNotification({
    userId: user._id,
    title: 'Welcome to Eventrix',
    message:
      safeRole === 'organizer'
        ? 'Your organizer workspace is ready. Create your first event and submit it for approval.'
        : 'Your account is active. Explore upcoming events and book seamlessly.',
    type: 'system',
    link: safeRole === 'organizer' ? '/organizer/dashboard' : '/explore',
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    user: user.toSafeJSON(),
    csrfToken,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.accountStatus !== 'active') {
    throw new ApiError(403, `Your account is ${user.accountStatus}. Please contact support.`);
  }

  const { csrfToken } = issueAuthCookies(res, user, Boolean(rememberMe));

  res.json({
    success: true,
    message: 'Signed in successfully.',
    user: user.toSafeJSON(),
    csrfToken,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  res.json({
    success: true,
    message: 'Signed out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const csrfToken = issueCsrfCookie(res);
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
    csrfToken,
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (user && user.accountStatus === 'active') {
    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const clientBase = env.allowedOrigins[0] || 'http://localhost:5173';
    const resetUrl = `${clientBase}/reset-password?token=${encodeURIComponent(rawToken)}`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Eventrix — Password Reset Request',
        text: `Reset your Eventrix password using this link (valid for 15 minutes): ${resetUrl}`,
        html: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #0b1120; color: #f8fafc; border-radius: 12px;">
            <h2 style="margin: 0 0 12px; color: #ffffff;">Reset your Eventrix password</h2>
            <p style="color: #cbd5e1; line-height: 1.6;">We received a request to reset the password for your Eventrix account. This link expires in 15 minutes and can only be used once.</p>
            <a href="${resetUrl}" style="display: inline-block; margin: 20px 0; padding: 12px 24px; background: #6366f1; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600;">Reset Password</a>
            <p style="color: #94a3b8; font-size: 13px;">If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
      });
    } catch {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      throw new ApiError(500, 'Unable to send password reset email. Please try again later.');
    }
  }

  res.json({
    success: true,
    message: 'If an active account exists for that email, a password reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: new Date() },
  }).select('+password +resetPasswordToken +resetPasswordExpire');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  clearAuthCookies(res);

  res.json({
    success: true,
    message: 'Password has been reset successfully. Please sign in with your new password.',
  });
});
