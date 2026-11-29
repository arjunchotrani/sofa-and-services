import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import { createApiRouter, securityHeaders } from './app';
import { createFileStore } from './store';

declare const __PRODUCTION__: boolean | undefined;

// The bundled server (npm run build) defines __PRODUCTION__; `npm run dev` does not.
const production = typeof __PRODUCTION__ !== 'undefined' && __PRODUCTION__;
const rootDir = path.resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || (production ? '0.0.0.0' : 'localhost');
const dataFile = path.resolve(rootDir, process.env.DATA_DIR || 'data', 'bookings.json');

if (production && !process.env.ADMIN_TOKEN) {
  console.warn('[warn] ADMIN_TOKEN is not set — the /admin page will not work.');
}
if (process.env.ADMIN_TOKEN && process.env.ADMIN_TOKEN.length < 12) {
  console.warn('[warn] ADMIN_TOKEN is short. Use at least 12 random characters.');
}

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);
app.use(securityHeaders(production));

app.use(
  '/api',
  createApiRouter({
    store: createFileStore(dataFile),
    adminToken: process.env.ADMIN_TOKEN,
    webhookUrl: process.env.BOOKING_WEBHOOK_URL,
  })
);

if (production) {
  const distDir = path.join(rootDir, 'dist');
  app.use(
    '/assets',
    express.static(path.join(distDir, 'assets'), { immutable: true, maxAge: '1y' })
  );
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  // SPA fallback for /, /admin, /privacy …
  app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    root: rootDir,
    appType: 'spa',
    server: { middlewareMode: true },
  });
  app.use(vite.middlewares);
}

app.listen(port, host, () => {
  console.log(
    `Amardeep booking server (${production ? 'production' : 'development'}) on http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`
  );
  console.log(`Bookings file: ${dataFile}`);
});
