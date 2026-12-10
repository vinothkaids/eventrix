import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const isSmtpConfigured = () =>
  Boolean(
    env.smtp.host &&
      env.smtp.host !== 'smtp.example.com' &&
      env.smtp.user &&
      !env.smtp.user.startsWith('your_') &&
      env.smtp.pass &&
      !env.smtp.pass.startsWith('your_')
  );

export const sendEmail = async ({ to, subject, html, text }) => {
  if (!isSmtpConfigured()) {
    return { delivered: false, reason: 'SMTP is not configured' };
  }

  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true };
};
