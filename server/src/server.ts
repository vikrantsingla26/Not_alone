import http from 'http';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { initSocket } from './socket.js';

const app = createApp();
const server = http.createServer(app);

// Initialize authenticated Socket.IO instance and attach to app
export const io = initSocket(server, app);

const startServer = async () => {
  try {
    await connectDB();

    server.listen(env.PORT, () => {
      console.log(`🚀 NotAlone Server running on port ${env.PORT} [${env.NODE_ENV}]`);
      console.log(`🌐 API base: http://localhost:${env.PORT}/api/v1`);
      console.log(`🔒 Allowed college domains: ${env.ALLOWED_EMAIL_DOMAINS.join(', ')}`);
    });
  } catch (err) {
    console.error('Fatal error during server startup:', err);
    process.exit(1);
  }
};

const handleGracefulShutdown = async (signal: string) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    console.log('HTTP server closed.');
    await disconnectDB();
    process.exit(0);
  });

  // Force close if graceful shutdown hangs
  setTimeout(() => {
    console.error('Forcefully exiting server.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
