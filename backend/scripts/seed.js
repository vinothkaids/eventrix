import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ensureDefaultCategories, ensureDefaultEvents } from '../services/seedService.js';

const seedDatabase = async () => {
  try {
    await connectDB(env.mongodbUri);
    await ensureDefaultCategories();
    console.log('Default event categories verified.');

    const { seeded } = await ensureDefaultEvents({ forceMissing: true });
    console.log(`Sample events verified (${seeded} newly added).`);

    const adminEmail = process.env.ADMIN_SEED_EMAIL;
    const adminPassword = process.env.ADMIN_SEED_PASSWORD;
    const adminName = process.env.ADMIN_SEED_NAME || 'Eventrix Admin';
    const adminPhone = process.env.ADMIN_SEED_PHONE || '+10000000000';

    if (adminEmail && adminPassword && !adminPassword.includes('ChangeMe!')) {
      const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
      if (!existingAdmin) {
        await User.create({
          name: adminName,
          email: adminEmail.toLowerCase(),
          phone: adminPhone,
          password: adminPassword,
          role: 'admin',
          accountStatus: 'active',
        });
        console.log(`Admin account created for ${adminEmail}`);
      } else {
        console.log(`Admin account already exists for ${adminEmail}`);
      }
    } else {
      console.log(
        'Skipped admin user creation: set ADMIN_SEED_EMAIL and a custom ADMIN_SEED_PASSWORD in backend/.env to seed an admin account.'
      );
    }
  } catch (err) {
    console.error('Database seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

seedDatabase();
