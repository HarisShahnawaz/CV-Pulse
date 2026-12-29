import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { scrubExpiredIps } from './services/activityLog.js';
import adminRoutes from './routes/admin.js';
import analyticsRoutes from './routes/analytics.js';
import applicationRoutes from './routes/applications.js';
import authRoutes from './routes/auth.js';
import contactRoutes from './routes/contacts.js';
import feedbackRoutes from './routes/feedback.js';
import gmailRoutes from './routes/gmail.js';
import profileRoutes from './routes/profile.js';
import resumeRoutes from './routes/resumes.js';
import scoreRoutes from './routes/scores.js';
import userRoutes from './routes/users.js';

export function createApp() {
  const app = express();

  const allowedOrigins = env.CLIENT_URL.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length <= 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cv-pulse-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/resumes', resumeRoutes);
  app.use('/api/scores', scoreRoutes);
  app.use('/api/contacts', contactRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/feedback', feedbackRoutes);
  app.use('/api/gmail', gmailRoutes);
  app.use('/api/users', userRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function start() {
  await connectDB(env.MONGO_URI);
  await scrubExpiredIps();
  const cleanupTimer = setInterval(() => {
    scrubExpiredIps();
  }, 24 * 60 * 60 * 1000);
  cleanupTimer.unref?.();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`CV-Pulse server listening on http://localhost:${env.PORT}`);
  });
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  start().catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
}
