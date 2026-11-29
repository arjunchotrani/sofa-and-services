## What changed and why

<!-- One or two sentences. Link the client request if there is one. -->

## How it was tested

- [ ] `npm run check` passes locally (type-check, lint, tests)
- [ ] Tried it in the browser — desktop **and** mobile
- [ ] Booking flow still works end to end (book → My Bookings → admin)

## Audit checklist (reviewer)

- [ ] CI is green (checks + secret-scan)
- [ ] No passwords, API keys, `.env` values or customer data in the diff
- [ ] Server still validates everything it receives (never trust the browser)
- [ ] No new dependency without a reason
- [ ] Prices, business details and wording changes are intended
- [ ] Checked the Vercel preview link on a phone
