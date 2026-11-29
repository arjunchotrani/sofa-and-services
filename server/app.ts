import { createHash, timingSafeEqual } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { BookingRecord } from '../src/types/booking';
import {
  adminUpdate,
  ApiError,
  cancelBooking,
  createBooking,
  getAvailability,
  listAllBookings,
  lookupBookings,
  reportPayment,
  rescheduleBooking,
} from './bookings';
import type { BookingStore } from './store';

export interface AppOptions {
  store: BookingStore;
  /** Required for /api/admin. If unset, admin endpoints are disabled. */
  adminToken?: string;
  /** Optional: POST each new booking as JSON here (Zapier, Make, Apps Script, Slack…). */
  webhookUrl?: string;
  /** Max new bookings per IP per hour. */
  bookingRateLimit?: number;
  now?: () => number;
  /** Shown by /api/health, e.g. 'redis' or 'file'. */
  storageLabel?: string;
}

function rateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, _res: Response, next: NextFunction) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      return next(new ApiError(429, 'Too many bookings from this network. Please call us instead.'));
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

function safeEqual(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

function notifyWebhook(url: string, booking: BookingRecord) {
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event: 'booking.created', booking }),
    signal: AbortSignal.timeout(5000),
  }).catch((err) => console.error('[webhook] failed:', String(err)));
}

export function createApiRouter(opts: AppOptions) {
  const { store } = opts;
  const now = opts.now ?? Date.now;
  const api = express.Router();
  api.use(express.json({ limit: '20kb' }));
  // Remote stores (Redis on Vercel) must be re-read on every request.
  api.use((_req, _res, next) => {
    if (!store.refresh) return next();
    store.refresh().then(() => next(), next);
  });
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  const wrap =
    (fn: (req: Request, res: Response) => Promise<unknown> | unknown) =>
    (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req, res)).catch(next);
    };

  api.get('/health', (_req, res) => {
    res.json({ ok: true, storage: opts.storageLabel ?? 'file' });
  });

  api.get('/availability', (_req, res) => {
    res.json(getAvailability(store, now()));
  });

  api.post(
    '/bookings',
    rateLimiter(opts.bookingRateLimit ?? 10, 60 * 60 * 1000),
    wrap(async (req, res) => {
      const result = await createBooking(store, req.body, now());
      console.log(`[booking] created ${result.booking.id} for ${result.booking.dateIso} ${result.booking.slotId}`);
      if (opts.webhookUrl) notifyWebhook(opts.webhookUrl, result.booking);
      res.status(201).json(result);
    })
  );

  api.post('/bookings/lookup', (req, res) => {
    res.json({ bookings: lookupBookings(store, req.body?.refs) });
  });

  api.post(
    '/bookings/:id/reschedule',
    wrap(async (req, res) => {
      res.json({ booking: await rescheduleBooking(store, String(req.params.id), req.body ?? {}, now()) });
    })
  );

  api.post(
    '/bookings/:id/cancel',
    wrap(async (req, res) => {
      res.json({ booking: await cancelBooking(store, String(req.params.id), req.body ?? {}, now()) });
    })
  );

  api.post(
    '/bookings/:id/payment',
    wrap(async (req, res) => {
      res.json({ booking: await reportPayment(store, String(req.params.id), req.body ?? {}, now()) });
    })
  );

  /* ----------------------------- Admin ----------------------------- */
  const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
    if (!opts.adminToken) return next(new ApiError(503, 'Admin access is not configured (set ADMIN_TOKEN).'));
    const header = req.get('authorization') ?? '';
    const given = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!given || !safeEqual(given, opts.adminToken)) return next(new ApiError(401, 'Wrong admin password.'));
    next();
  };

  api.get('/admin/bookings', requireAdmin, (_req, res) => {
    res.json({ bookings: listAllBookings(store) });
  });

  api.post(
    '/admin/bookings/:id',
    requireAdmin,
    wrap(async (req, res) => {
      res.json({ booking: await adminUpdate(store, String(req.params.id), req.body ?? {}, now()) });
    })
  );

  api.use((_req, _res, next) => next(new ApiError(404, 'Not found.')));

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  api.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid request.' });
      return;
    }
    console.error('[api] unexpected error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again or call us.' });
  });

  return api;
}

export function securityHeaders(production: boolean) {
  return (_req: Request, res: Response, next: NextFunction) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    if (production) {
      res.set(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "img-src 'self' data:",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          'font-src https://fonts.gstatic.com',
          "connect-src 'self'",
          "frame-ancestors 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ')
      );
    }
    next();
  };
}
