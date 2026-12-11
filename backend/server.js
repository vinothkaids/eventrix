import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, validateProductionConfig } from './config/env.js';
import { ensureDefaultCategories, ensureDefaultEvents } from './services/seedService.js';

let server;

const startServer = async () => {
  try {
    validateProductionConfig();
    await connectDB();
    await ensureDefaultCategories();
    await ensureDefaultEvents();

    const app = createApp();
    server = app.listen(env.port, () => {
      console.log(`Eventrix API running in ${env.nodeEnv} mode on port ${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start Eventrix server:', err.message);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`${signal} received. Shutting down Eventrix server gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
