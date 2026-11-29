/**
 * Vercel serverless entry: the same /api routes as the local server.
 * Bundled by scripts/build-vercel.mjs into .vercel/output/functions/api.func.
 * The website itself is served by Vercel as static files.
 */
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { createApiRouter, securityHeaders } from './app';
import { createRedisStore, redisConfigFromEnv } from './redisStore';
import { createFileStore } from './store';

const redis = redisConfigFromEnv();
if (!redis) {
  console.warn(
    '[storage] UPSTASH_REDIS_REST_URL / _TOKEN not set — using temporary storage. ' +
      'Bookings WILL be lost. Add Upstash Redis in Vercel → Storage.'
  );
}

const store = redis
  ? createRedisStore(redis.url, redis.token)
  : createFileStore(path.join(os.tmpdir(), 'amardeep', 'bookings.json'));

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true); // Vercel sets X-Forwarded-For
app.use(securityHeaders(true));

const router = createApiRouter({
  store,
  adminToken: process.env.ADMIN_TOKEN,
  webhookUrl: process.env.BOOKING_WEBHOOK_URL,
  storageLabel: redis ? 'redis' : 'temporary (NOT persistent — add Upstash Redis)',
});
app.use('/api', router);

export default app;
