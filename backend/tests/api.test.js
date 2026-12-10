import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars-long';
process.env.CSRF_SECRET = 'test-csrf-secret-key-at-least-32-chars-long';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.RAZORPAY_KEY_ID = 'rzp_test_unit123456';
process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_unit_987654321';

const { connectDB, disconnectDB } = await import('../config/db.js');
const { createApp } = await import('../app.js');
const { ensureDefaultCategories } = await import('../services/seedService.js');
const { User } = await import('../models/User.js');
const { Event } = await import('../models/Event.js');

let mongod;
let app;

const extractCookiesAndCsrf = (res) => {
  const cookies = res.headers['set-cookie'] || [];
  const csrfToken = res.body?.csrfToken || '';
  return { cookies, csrfToken };
};

before(async () => {
  const candidates = [
    process.env.MONGOMS_SYSTEM_BINARY,
    'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
  ].filter(Boolean);
  const systemBinary = candidates.find((p) => fs.existsSync(p));

  mongod = await MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  );
  await connectDB(mongod.getUri());
  await ensureDefaultCategories();
  app = createApp();
});

after(async () => {
  await disconnectDB();
  if (mongod) {
    await mongod.stop();
  }
});

describe('Eventrix Backend Security & Full-Stack API Integration Tests', () => {
  let userSession;
  let organizerSession;
  let otherOrganizerSession;
  let adminSession;
  let categoryId;
  let freeEventId;
  let paidEventId;
  let freeBookingId;

  test('GET /api/health returns 200 and connected database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  test('CORS blocks untrusted origins while allowing configured CLIENT_URL', async () => {
    const blocked = await request(app)
      .get('/api/categories')
      .set('Origin', 'https://evil-attacker.example.com');
    assert.equal(blocked.status, 403);

    const allowed = await request(app)
      .get('/api/categories')
      .set('Origin', 'http://localhost:5173');
    assert.equal(allowed.status, 200);
    assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.ok(allowed.body.categories.length >= 9);
    categoryId = allowed.body.categories[0]._id;
  });

  test('Registration validates input, blocks admin privilege escalation, and prevents duplicate emails', async () => {
    // Attempt to register with role: 'admin' — must be rejected by Zod validator
    const adminAttempt = await request(app).post('/api/auth/register').send({
      name: 'Mallory Escalation',
      email: 'mallory@example.com',
      phone: '+919876543210',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'admin',
    });
    assert.equal(adminAttempt.status, 400);

    // Register normal attendee
    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Aarav Attendee',
      email: 'aarav@example.com',
      phone: '+919876543211',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'user',
    });
    assert.equal(userRes.status, 201);
    assert.equal(userRes.body.user.role, 'user');
    assert.equal(userRes.body.user.password, undefined);
    userSession = extractCookiesAndCsrf(userRes);

    // Duplicate email rejected
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Aarav Duplicate',
      email: 'aarav@example.com',
      phone: '+919876543211',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
    });
    assert.equal(dupRes.status, 409);

    // Register organizer
    const orgRes = await request(app).post('/api/auth/register').send({
      name: 'Maya Organizer',
      email: 'maya@example.com',
      phone: '+919876543212',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'organizer',
      organizationName: 'Maya Live',
    });
    assert.equal(orgRes.status, 201);
    assert.equal(orgRes.body.user.role, 'organizer');
    organizerSession = extractCookiesAndCsrf(orgRes);

    // Register second organizer for ownership boundary testing
    const org2Res = await request(app).post('/api/auth/register').send({
      name: 'Other Organizer',
      email: 'otherorg@example.com',
      phone: '+919876543213',
      password: 'StrongPassword!123',
      confirmPassword: 'StrongPassword!123',
      role: 'organizer',
    });
    assert.equal(org2Res.status, 201);
    otherOrganizerSession = extractCookiesAndCsrf(org2Res);
  });

  test('Login rejects invalid password and NoSQL injection payloads, and enforces CSRF on cookie mutations', async () => {
    const badPass = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'WrongPassword!1',
    });
    assert.equal(badPass.status, 401);

    const nosqlAttempt = await request(app).post('/api/auth/login').send({
      email: { $ne: null },
      password: { $gt: '' },
    });
    assert.equal(nosqlAttempt.status, 400);

    // Cookie-authenticated POST without CSRF header must fail with 403
    const csrfFail = await request(app)
      .post('/api/events')
      .set('Cookie', organizerSession.cookies)
      .send({ title: 'Blocked' });
    assert.equal(csrfFail.status, 403);
  });

  test('Role-based authorization blocks attendee/organizer from admin routes and enforces event ownership', async () => {
    const userToAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', userSession.cookies);
    assert.equal(userToAdmin.status, 403);

    const orgToAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', organizerSession.cookies);
    assert.equal(orgToAdmin.status, 403);

    // Seed admin directly in DB (never via public register)
    await User.create({
      name: 'Platform Admin',
      email: 'admin@eventrix.test',
      phone: '+919999999999',
      password: 'AdminPassword!123',
      role: 'admin',
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@eventrix.test',
      password: 'AdminPassword!123',
    });
    assert.equal(adminLogin.status, 200);
    adminSession = extractCookiesAndCsrf(adminLogin);
  });

  test('Organizer creates free and paid events, other organizer cannot edit, and Admin approves & publishes', async () => {
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const freeCreate = await request(app)
      .post('/api/events')
      .set('Cookie', organizerSession.cookies)
      .set('X-CSRF-Token', organizerSession.csrfToken)
      .send({
        title: 'Eventrix Developer Meetup',
        description: 'A deep-dive community meetup covering modern cloud-native architecture and React.',
        category: categoryId,
        bannerImage: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        date: futureDate,
        startTime: '10:00',
        endTime: '14:00',
        location: 'Koramangala, Bengaluru',
        ticketPrice: 0,
        capacity: 5,
        status: 'pending_approval',
      });
    assert.equal(freeCreate.status, 201);
    freeEventId = freeCreate.body.event._id;
    assert.equal(freeCreate.body.event.status, 'pending_approval');

    const paidCreate = await request(app)
      .post('/api/events')
      .set('Cookie', organizerSession.cookies)
      .set('X-CSRF-Token', organizerSession.csrfToken)
      .send({
        title: 'Eventrix Leadership Summit',
        description: 'Flagship executive summit featuring founders, architects, and interactive panels.',
        category: categoryId,
        bannerImage: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        date: futureDate,
        startTime: '09:30',
        endTime: '18:00',
        location: 'Taj Lands End, Mumbai',
        ticketPrice: 1500,
        capacity: 10,
        status: 'pending_approval',
      });
    assert.equal(paidCreate.status, 201);
    paidEventId = paidCreate.body.event._id;

    // Cross-organizer update must be forbidden (403)
    const hijackAttempt = await request(app)
      .put(`/api/events/${freeEventId}`)
      .set('Cookie', otherOrganizerSession.cookies)
      .set('X-CSRF-Token', otherOrganizerSession.csrfToken)
      .send({ title: 'Hijacked Title' });
    assert.equal(hijackAttempt.status, 403);

    // Admin approves & publishes both events
    for (const evId of [freeEventId, paidEventId]) {
      const approveRes = await request(app)
        .put(`/api/admin/events/${evId}/status`)
        .set('Cookie', adminSession.cookies)
        .set('X-CSRF-Token', adminSession.csrfToken)
        .send({ status: 'published', isFeatured: true });
      assert.equal(approveRes.status, 200);
      assert.equal(approveRes.body.event.status, 'published');
    }

    // Search & filter public events
    const searchRes = await request(app).get('/api/events?search=Summit&priceType=paid');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.events.length, 1);
    assert.equal(searchRes.body.events[0]._id, paidEventId);
  });

  test('Booking workflow enforces atomic seat limits, prevents duplicate free bookings, verifies Razorpay signatures, and restores seats on cancel', async () => {
    // 1. Free booking succeeds and decrements availableSeats from 5 -> 3
    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Cookie', userSession.cookies)
      .set('X-CSRF-Token', userSession.csrfToken)
      .send({ eventId: freeEventId, ticketQuantity: 2 });
    assert.equal(bookRes.status, 201);
    assert.equal(bookRes.body.booking.totalAmount, 0);
    assert.equal(bookRes.body.booking.bookingStatus, 'confirmed');
    freeBookingId = bookRes.body.booking._id;

    const updatedFreeEvent = await Event.findById(freeEventId);
    assert.equal(updatedFreeEvent.availableSeats, 3);

    // 2. Duplicate free booking for same user is rejected
    const dupFree = await request(app)
      .post('/api/bookings')
      .set('Cookie', userSession.cookies)
      .set('X-CSRF-Token', userSession.csrfToken)
      .send({ eventId: freeEventId, ticketQuantity: 1 });
    assert.equal(dupFree.status, 409);

    // 3. Cannot register for a paid event through free booking endpoint
    const paidBypass = await request(app)
      .post('/api/bookings')
      .set('Cookie', userSession.cookies)
      .set('X-CSRF-Token', userSession.csrfToken)
      .send({ eventId: paidEventId, ticketQuantity: 1 });
    assert.equal(paidBypass.status, 400);

    // 4. Invalid Razorpay signature must be rejected
    const badSig = await request(app)
      .post('/api/bookings/verify-payment')
      .set('Cookie', userSession.cookies)
      .set('X-CSRF-Token', userSession.csrfToken)
      .send({
        eventId: paidEventId,
        ticketQuantity: 2,
        razorpay_order_id: 'order_test_001',
        razorpay_payment_id: 'pay_test_001',
        razorpay_signature: 'invalid_signature',
      });
    assert.equal(badSig.status, 400);

    // 5. Valid Razorpay HMAC-SHA256 signature succeeds and computes authoritative totalAmount server-side
    const orderId = 'order_test_002';
    const paymentId = 'pay_test_002';
    const validSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const paidSuccess = await request(app)
      .post('/api/bookings/verify-payment')
      .set('Cookie', userSession.cookies)
      .set('X-CSRF-Token', userSession.csrfToken)
      .send({
        eventId: paidEventId,
        ticketQuantity: 3,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSignature,
      });
    assert.equal(paidSuccess.status, 201);
    assert.equal(paidSuccess.body.booking.totalAmount, 4500);
    assert.equal(paidSuccess.body.booking.paymentStatus, 'paid');

    // 6. Cancel free booking restores seats back from 3 -> 5
    const cancelRes = await request(app)
      .delete(`/api/bookings/${freeBookingId}`)
      .set('Cookie', userSession.cookies)
      .set('X-CSRF-Token', userSession.csrfToken);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.booking.bookingStatus, 'cancelled');

    const restoredEvent = await Event.findById(freeEventId);
    assert.equal(restoredEvent.availableSeats, 5);
  });

  test('Upload endpoint rejects spoofed / non-image files and invalid ObjectId params return 400', async () => {
    const badId = await request(app).get('/api/events/not-a-valid-object-id');
    assert.equal(badId.status, 400);

    const fakeImage = await request(app)
      .post('/api/uploads/event-banner')
      .set('Cookie', organizerSession.cookies)
      .set('X-CSRF-Token', organizerSession.csrfToken)
      .attach('image', Buffer.from('not-an-image-payload'), {
        filename: 'exploit.png',
        contentType: 'image/png',
      });
    assert.equal(fakeImage.status, 400);
  });

  test('Single-use password reset token resets password and rejects token reuse', async () => {
    const userDoc = await User.findOne({ email: 'aarav@example.com' });
    const rawToken = userDoc.createPasswordResetToken();
    await userDoc.save({ validateBeforeSave: false });

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: rawToken,
      password: 'NewStrongPassword!456',
      confirmPassword: 'NewStrongPassword!456',
    });
    assert.equal(resetRes.status, 200);

    // Reusing same token must fail
    const reuseRes = await request(app).post('/api/auth/reset-password').send({
      token: rawToken,
      password: 'AnotherPassword!789',
      confirmPassword: 'AnotherPassword!789',
    });
    assert.equal(reuseRes.status, 400);

    // Login works with new password
    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'NewStrongPassword!456',
    });
    assert.equal(newLogin.status, 200);
  });
});
