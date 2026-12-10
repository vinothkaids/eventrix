import { Notification } from '../models/Notification.js';

export const createNotification = async ({ userId, title, message, type = 'system', link = '' }) => {
  if (!userId) return null;
  try {
    return await Notification.create({
      user: userId,
      title,
      message,
      type,
      link,
    });
  } catch (err) {
    console.warn('Notification creation skipped:', err.message);
    return null;
  }
};
