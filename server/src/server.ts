import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureDemoWorkspaceSeeded } from './services/demoSeed.service.js';

async function bootstrap() {
  const app = createApp();

  // Connect to database
  await connectDB();

  // Seed isolated demo workspace & account when enabled
  if (env.DEMO_MODE_ENABLED) {
    await ensureDemoWorkspaceSeeded();
  }

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 Hire Flow AI Server running on http://localhost:${env.PORT}`);
    console.log(`   - Environment: ${env.NODE_ENV}`);
    console.log(`   - Health check: http://localhost:${env.PORT}/api/health`);
    console.log(`   - Client URL: ${env.CLIENT_URL}`);
  });

  // Graceful shutdown handling
  const shutdown = async (signal: string) => {
    console.log(`\n🛑 Received ${signal}, gracefully shutting down...`);
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Fatal initialization error:', err);
  process.exit(1);
});
