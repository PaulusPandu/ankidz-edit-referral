# Ankidz Edit POS & Cashback Referral System

**Status:** Product specification  
**Primary users:** Owner, partner, customer-service staff, editors  
**Operating environment:** PC-first web app, responsive fallback  
**Main channel:** WhatsApp deep links; no messaging API

## Goal

Run customer intake, price calculation, order status, referral cashback, GoPay payouts, and revision warranty tracking in one staff-only operations app.

## Final business rules

### Referral discount and cashback

- **Minimum order value:** Rp40,000, measured against subtotal before discount.
- **New customer discount:** Rp5,000 off their first order only, when their normalized WhatsApp number begins with `628`, has no prior order, the referral code is valid, and subtotal is at least Rp40,000.
- **Self-referral check:** The referral code owner and new customer's normalized WhatsApp number must differ.
- **Referrer reward:** Rp10,000 GoPay cashback for each qualifying referred order.
- **Cashback trigger:** Mark cashback `ready_for_payout` only when the order is Paid & Delivered. The flow assumes the customer pays in full after receiving a watermarked preview and receives the final file after payment.
- **Payout schedule:** Group eligible cashback by referrer for Saturday payout via GoPay Merchant. The stated Rp0 transfer fee is an operating assumption to confirm with the account before the first payout.
- **Payout record:** After payment is made externally, staff marks all qualifying cashback for that referrer paid and records the timestamp. The app does not initiate transfers.
- Referral code is auto-generated for customers when their first order is marked Paid & Delivered. Use a unique, shareable code such as `ANKIDZ-RINA42`, with uniqueness enforced by the database.

### Warranty

Each Paid & Delivered order starts a 10-day warranty window from `delivered_at`, covering at most two revisions. Show `0/2`, `1/2`, or `2/2` and the remaining days. Do not allow the app to record a third revision or misrepresent an expired window as active.

## Staff workflow

### New order and price calculator

- Normalize a pasted WhatsApp number from `08...`, `8...`, or `628...` to `628...` and look up the customer.
- For an existing customer, fill name, campus, major, and GoPay number, and default lead source to `Repeat Order`.
- For a new customer, allow staff to record the customer profile and search or add campus and major values.
- Validate the referral code and eligibility. Calculate subtotal from the active service prices, apply the Rp5,000 discount only when every rule passes, and set a Rp10,000 cashback reward only for a qualifying referral order.
- Show a clickable grid for all 19 services with fast quantity controls, editable item quantity, and a live subtotal, discount, and total.
- Save the order and its item price/name snapshots together. Validate financial rules in Postgres as well as in the UI.

### Lead source options

`Repeat Order`, `Referral (Teman)`, `Ankidz Print Pamulang`, `Ankidz Print Pakuan`, `Ankidz Print Bogor`, `Ankidz Print Depok`, `Instagram`, `TikTok`, `Google`, `Shopee`, `Tokopedia`, `Lainnya`.

### Order pipeline and WhatsApp actions

Filterable list or board with `In Progress`, `Preview Sent`, and `Paid & Delivered`. Search by WhatsApp number, customer name, order code, or campus. Show referral status and warranty progress for each order.

- **Send Preview & QRIS Invoice:** Opens a prefilled WhatsApp message with itemized services, discount, amount due, QRIS instruction, and the 10-day / two-revision warranty terms.
- **Deliver Final File + Referral Code:** When staff marks an order Paid & Delivered, assign the customer a referral code if they do not have one, open a final-delivery WhatsApp message, and offer one-click copy of a forwardable Indonesian promo bubble.
- WhatsApp links use `https://wa.me/62...`. The operator attaches files or confirms payment manually in the external WhatsApp and payment apps.

### Saturday GoPay payout queue

Group all `ready_for_payout` orders by referrer. Show referrer, GoPay/WhatsApp number, total owed, and qualifying friend orders. Staff completes the GoPay transfer outside this app, then uses **Mark All Paid for Referrer** to write `cashback_status = paid` and `cashback_paid_at`. **Send GoPay Receipt via WA** opens a prefilled confirmation message.

### Dashboard and settings

Dashboard metrics: gross revenue (subtotal), discounts, cashback paid and queued, net revenue (customer amounts after discounts), order count, average order value, repeat-order share, referral conversion, and top campuses and majors. Define each metric consistently in the app.

Settings manage the 19 services and prices, Rp40,000 MOV, Rp5,000 first-order discount, Rp10,000 referral cashback, business WhatsApp number, QRIS instructions, staff access, campus list, and major list.

## Seeded service price list

| Service | Unit price (IDR) | Unit |
|---|---:|---|
| Ukuran Kertas + Margin | 300 | hlm |
| Nomor Halaman | 300 | hlm |
| Font + Spasi + Paragraf | 800 | hlm |
| Daftar Isi | 8500 | hlm daftar |
| Daftar Tabel | 8500 | hlm daftar |
| Daftar Gambar | 8500 | hlm daftar |
| Daftar Lampiran | 8500 | hlm daftar |
| Daftar Pustaka | 8500 | hlm daftar |
| Hapus Section | 500 | section |
| Buat Jurnal | 40000 | jurnal |
| Ubah 2 Kolom | 20000 | jurnal |
| Ketik | 15000 | hlm |
| Typo | 500 | hlm |
| Scan | 2000 | hlm |
| Edit Form PDF | 2000 | request |
| Penghapusan Karakter | 800 | hlm |
| Pisah File | 7000 | order |
| Referensi Daftar Pustaka | 1500 | referensi |
| Convert PDF ke Word | 2000 | file |

Seed values are the user-provided February 2026 Ankidz Edit price list. Keep them editable in Settings.

## Lookup data

### Campuses

Universitas Pamulang (Unpam), Universitas Pakuan (Unpak), Universitas Gunadarma (UG), STIKes Widya Dharma Husada (WDH), Institut Bisnis dan Informatika Kesatuan (IBIK), IPB University, Universitas Esa Unggul, Universitas Budi Luhur, Universitas Terbuka (UT), Universitas Pasundan, STTIF Bogor.

### Majors

Manajemen, Akuntansi, Farmasi / Apoteker, Ilmu Hukum, Pendidikan Guru SD (PGSD), Psikologi, Ilmu Komputer / IT, Sastra Inggris / Indonesia, Keperawatan / Kebidanan.

## Data and security architecture

- **customers:** UUID, name, unique normalized WhatsApp number, optional GoPay number defaulting to WhatsApp, campus, major, unique referral code, created timestamp.
- **services:** UUID, name, integer IDR unit price, unit label, active flag, sort order.
- **campuses / majors:** searchable lookup data with inline add.
- **orders:** UUID, daily display code, unique order hash, customer, lead source, optional referral code/referrer, JSONB item snapshots, subtotal, discount, total, cashback amount/status/timestamp, status, revision count, delivery timestamp, notes, creator, and created timestamp.
- **app_settings:** MOV, friend discount, referrer cashback, business WhatsApp number, and QRIS note.
- **staff_members:** Auth user membership and role. Owner and partner manage prices, staff, lookups, and settings. Editors operate customers and orders. Keep public sign-up disabled and provision staff accounts by invitation.
- **referral leads:** Capture referred inquiries that do not become orders, so referral conversion has a real denominator. Store only the fields needed to follow up and link converted leads to orders.
- RLS is enabled on every exposed table. Require an active staff membership for any business data. Never put a Supabase service-role key in the browser or GitHub.
- Normalize WhatsApp numbers before lookup and enforce the normalized `628...` format and uniqueness in the database.
- Calculate eligibility and totals in a Postgres transaction when saving an order; the browser's live quote is a preview. Recheck first-order status, minimum subtotal, and self-referral in the database to prevent duplicate discounts.
- Keep customer names, WhatsApp numbers, GoPay details, invoices, and documents out of this public GitHub repository.

## Deployment

- React + TypeScript + Vite + Tailwind CSS.
- Cloudflare Pages on the `master` branch, build command `npm run build`, output `dist`, and `public/_redirects` containing `/* /index.html 200`.
- Supabase Auth email/password, database in the selected Singapore region, and Pages production URL allow-listed in Auth redirect settings.
- `.env.example` contains `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` placeholders. Configure actual public client values as Cloudflare Pages environment variables; never commit credentials.
- Use only free hosting and free-tier Supabase resources. Do not add paid WhatsApp integrations or other paid APIs.

