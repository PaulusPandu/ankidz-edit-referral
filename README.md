# Ankidz Edit POS & Cashback Referral System

A desktop-first operations app for Ankidz Edit orders, pricing, customer history, referral discounts, GoPay cashback payouts, and revision warranties.

## Architecture

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, and `@supabase/supabase-js`.
- **Authentication and data:** Supabase Auth and Postgres. Staff use individual email/password accounts. All business tables are protected with row-level security and active staff membership.
- **Hosting:** Cloudflare Pages, built from the `master` branch. `public/_redirects` supports SPA routes.
- **WhatsApp:** `wa.me` deep links and clipboard copy only. The app uses no paid messaging API.
- **Secrets:** Only the Supabase URL and publishable key are used by the browser. Never expose a service-role key in this repository or frontend.

## Main workflow

1. Look up a customer by normalized WhatsApp number and build an order from the service price list.
2. Validate a referral code and apply the first-order rules before saving.
3. Move the order through In Progress, Preview Sent, and Paid & Delivered.
4. Send an itemized WhatsApp invoice, then deliver the final file and the customer's own referral message.
5. Review grouped Saturday GoPay cashback payouts and record completed payments.
6. Track revenue, referrals, outstanding cashback, and the 10-day / two-revision warranty window.

## Local development

1. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and publishable key.
2. Run `npm install`.
3. Run `npm run dev`.
4. Staff accounts are invited by an administrator. The app does not expose public self-registration.

## Deployment

Cloudflare Pages uses `npm run build` with `dist` as the output directory. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Pages build environment variables. These are public client configuration values; never add a service-role key.

## Project files

- [`docs/REFERRAL_PLAN.md`](docs/REFERRAL_PLAN.md) — finalized business rules, screens, and operating workflow.
- `supabase/migrations/` — versioned database schema, policies, functions, and seed data.
- `.env.example` — required local environment variable names.

Keep customer names, phone numbers, payout details, invoices, and documents in the protected Supabase project. Do not commit real customer records or credentials.
