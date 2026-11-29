# Amardeep Cleaning & Service — Sofa Booking Site

Single-page website for sofa cleaning, cushion care and sofa repairs in Surat, with
online slot booking, pay-after-service, and an admin page for the business.

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4
- **Backend:** Express 4 (same process), bookings saved to `data/bookings.json`
- **Tests:** Vitest · **Lint:** oxlint · **Type-check:** TypeScript 7

## Quick start

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
# edit .env — at least set ADMIN_TOKEN
npm run dev                 # http://localhost:3000
```

| Page | URL |
| --- | --- |
| Website + booking | `/` |
| Admin (bookings list, confirm payments) | `/admin` — sign in with `ADMIN_TOKEN` |
| Privacy notice | `/privacy` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (API + Vite hot reload) on `PORT` (default 3000) |
| `npm run build` | Builds the site to `dist/` and the server to `dist-server/` |
| `npm start` | Runs the production build (`node dist-server/index.mjs`) |
| `npm run preview` | `build` + `start` |
| `npm test` | Unit + API tests |
| `npm run typecheck` / `npm run lint` | TypeScript check / oxlint |
| `npm run check` | All three of the above |

## Configuration (`.env`)

See [.env.example](.env.example). Summary:

- **Server (private):** `ADMIN_TOKEN` (admin password), `PORT`, `DATA_DIR`,
  `BOOKING_WEBHOOK_URL` (optional — each new booking is POSTed here as JSON, e.g. to
  Zapier / Make / Google Apps Script to get an email or WhatsApp alert), `TRUST_PROXY`.
- **Website (public, baked in at build time — rebuild after changing):**
  `VITE_BUSINESS_PHONE`, `VITE_BUSINESS_WHATSAPP`, `VITE_BUSINESS_EMAIL`,
  `VITE_BUSINESS_ADDRESS`, `VITE_BUSINESS_UPI_ID`, `VITE_BUSINESS_UPI_NAME`,
  `VITE_SITE_URL`, `VITE_SHOW_TESTIMONIALS`. Empty values are hidden on the site.

## How booking and payment work

1. Customer picks services, size, date and slot. Availability is **live from the server**:
   slot capacity, and each specialist can only be in one job per slot.
2. The server validates everything, **recomputes the price**, and saves the booking.
   The customer's browser keeps a private token so they can reschedule / cancel
   (allowed until 2 hours before arrival) and record payment.
3. After the job the customer pays **cash to the specialist** or **UPI to the business UPI ID**
   (real, scannable UPI QR). Recording a payment marks it **“awaiting confirmation”**.
4. The business confirms on `/admin` (“Confirm received” / “Paid in cash” / “Paid by UPI”),
   which marks the booking **Paid / Completed**.

There is no online card/UPI gateway. To take prepayments later, integrate Razorpay or
Cashfree and confirm payments via their webhooks.

All times are **IST**. Same-day slots close 1 hour before the arrival window.

## Two repos: Arjun's and Abhay's

The live site deploys from **abhay04-09/sofa-and-services**; Arjun's repo
(**arjunchotrani/sofa-and-services**) is kept in step with it.

- **Push:** on Abhay's machine `origin` pushes to *both* repos, so a normal `git push` updates both.
- **Arjun's changes → Abhay's repo:** the [sync workflow](.github/workflows/sync-from-arjun.yml)
  merges Arjun's `main` into Abhay's `main` every 30 minutes (or run it from the *Actions* tab).
  Locally, `npm run sync` pulls Arjun's latest and pushes it to both repos.
- If the sync job fails, both sides changed the same lines — run `npm run sync`, fix the
  conflict, commit, and `git push`.

## Deploying to Vercel

Already configured ([vercel.json](vercel.json) → `npm run vercel-build`, which writes a
[Build Output API](https://vercel.com/docs/build-output-api/v3) bundle: static site + one
`/api` serverless function).

1. **Import the repo** in Vercel (New Project). Leave framework / build settings as detected
   from `vercel.json`.
2. **Storage:** Project → *Storage* → add **Upstash Redis** (free tier) and connect it to the
   project. This sets `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_*`).
   Without it bookings are kept only temporarily and **will be lost**.
3. **Environment variables:** add `ADMIN_TOKEN` and any `VITE_BUSINESS_*` values from
   [.env.example](.env.example). `VITE_*` values are baked in at build time — **redeploy** after changing them.
4. Deploy, then open `https://<your-app>.vercel.app/api/health` — it should say `"storage":"redis"`.

> Preview deployments (non-production branches) are behind Vercel login by default.
> For testing on phones without a Vercel account, use the production deployment or turn off
> *Deployment Protection* for previews in Project → Settings.

## Deploying to a Node server

Any Node 20.11+ host with a **persistent disk** (Render, Railway, a VPS, etc.):

```bash
npm ci && npm run build
ADMIN_TOKEN=... DATA_DIR=/var/data npm start
```

- Mount persistent storage at `DATA_DIR` and **back up `bookings.json`** regularly.
- Set `TRUST_PROXY=1` behind a load balancer.
- Other serverless/static hosts (e.g. Netlify) won't keep the JSON file — use a
  host with a disk, or move storage to a database (the store is isolated in
  [server/store.ts](server/store.ts)).

## Content to confirm with the client before launch

Search the code for `TODO(client)`:

- Specialist names, roles, employee codes, experience — [src/data/catalog.ts](src/data/catalog.ts)
- Warranty / guarantee wording (Standards item 04)
- Testimonials — hidden until real, consented reviews are added and `VITE_SHOW_TESTIMONIALS=true`
- Prices, services and slot capacities — [src/data/catalog.ts](src/data/catalog.ts)
- Privacy notice text — [src/pages/PrivacyPage.tsx](src/pages/PrivacyPage.tsx)
- Real phone / WhatsApp / email / address / UPI ID — `.env`
