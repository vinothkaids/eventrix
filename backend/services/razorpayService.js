import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const isPlaceholder = (value) =>
  !value || value.includes('your_') || value.startsWith('rzp_test_your');

export const isRazorpayConfigured = () =>
  !isPlaceholder(env.razorpay.keyId) && !isPlaceholder(env.razorpay.keySecret);

export const createRazorpayOrder = async ({ amountInPaise, receipt, notes = {} }) => {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'Razorpay test mode is not configured yet. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend .env.'
    );
  }

  const instance = new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });

  const order = await instance.orders.create({
    amount: Math.round(amountInPaise),
    currency: 'INR',
    receipt,
    notes,
  });

  return {
    order,
    keyId: env.razorpay.keyId,
  };
};

export const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  if (!env.razorpay.keySecret || isPlaceholder(env.razorpay.keySecret)) {
    throw new ApiError(503, 'Razorpay secret key is not configured.');
  }

  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(body)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const providedBuf = Buffer.from(String(signature || ''), 'utf8');

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
};
