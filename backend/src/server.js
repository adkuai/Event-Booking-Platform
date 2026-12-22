const env = require('./config/env');
const connectDatabase = require('./config/db');
const app = require('./app');

let server;

async function startServer() {
  try {
    await connectDatabase();
    server = app.listen(env.port, () => {
      console.log(
        `[Event Booking Platform] Server listening on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });
  } catch (err) {
    console.error('[Event Booking Platform] Failed to start server:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[Event Booking Platform] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await connectDatabase.disconnectDatabase().catch(() => {});
      process.exit(0);
    });
  } else {
    await connectDatabase.disconnectDatabase().catch(() => {});
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => {
  console.error('[Event Booking Platform] Unhandled Rejection:', err?.message || err);
});

startServer();
