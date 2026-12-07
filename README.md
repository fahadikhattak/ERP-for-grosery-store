# iQra Traders — Grocery ERP (UI prototype)

A clickable, realistic front-end for a Pakistani grocery / kiryana store. **UI only** — every screen runs on typed mock data; there is no database, no login server and no API yet.

The point of this stage is to lock the design and the information architecture before writing business logic.

---

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000

Production build:

```bash
npm run build
npm start
```

To use it from a phone on the same Wi-Fi, run `npm run dev` (or `npm start`) on the shop PC and open
`http://<shop-pc-ip>:3000` on the phone.

---

## Android APK / mobile app

The same app is packaged as a native Android app (Capacitor). A ready-to-install
**`iQra-Traders.apk`** is in this folder — share it to any Android phone (allow "install unknown apps";
works offline). Rebuild with `npm run build:apk` (needs JDK 21 + Android SDK). See **[MOBILE-APK.md](MOBILE-APK.md)**.

> **Note:** the project lives at `C:\Users\iQra TrADERS\dev\new-shop`, outside OneDrive, so `node_modules` and `.next`
> never sync. Keep the OneDrive folder for backups (e.g. copy the `lib/mock` or database backups there nightly).
> The app itself never touches the network, so it works during load-shedding.

---

## What is inside

| Area | Route | Highlights |
|---|---|---|
| Dashboard | `/` | Money story (sales → profit → bachat → cash), today's KPIs, sales trend, needs-attention list, recent invoices, committee due strip |
| POS | `/pos` | Search + category chips + favourites grid, cart, discount, Cash / JazzCash / Card / Udhaar, 80mm receipt modal with Print and WhatsApp |
| Sales | `/sales` | Invoice list, combined search/payment/cashier/customer/date filters, invoice detail sheet, quantity-based returns, daily summary |
| Items | `/items` | Stock table, Urdu names, margins, status badges, barcode search, nearest-expiry warning, batches & expiry tab, validated add/edit item |
| Purchases | `/purchases` | Supplier invoices, search/supplier/status filters, purchase entry with line items, purchase detail sheet |
| Udhaar | `/udhaar` | Customer khata, search/aging filters, receipts card, running-balance ledger, payment and Roman-Urdu WhatsApp reminder |
| Payables | `/payables` | Supplier balances, supplier aging/search, reconciled total, supplier ledger sheet, reminders |
| Expenses | `/expenses` | Three books — Home / Shop / Other — budgets, recurring strip, owner drawings, date/search filters, category manager |
| Accounts & cash | `/accounts` | Account cards, money in/out, filtered day book with running balance, shared transfers, cash counter with denomination counting and variance, session expected vs counted |
| Reports | `/reports` | Today/Week/Month/Custom presets, data-driven busiest-hours heatmap, cash-flow line, spend split, profit by item and category, payment mix, aging |
| Committees | `/committees` | Custom beesi committees, real member grid, collection grid, payout schedule, mark paid updates totals, WhatsApp reminder |
| Settings | `/settings` | Shop profile, receipt settings, users, backup, prototype notes |

All creation and editing happens in **popups**, never a page change:

- data entry → centred modal
- detail views → right sheet
- confirmations → small modal
- mobile → bottom sheet

---

## Design system

- Primary: deep emerald `#0F6B4F`; surface `#FBFAF7`; text `#1C1F1D`; border `#E6E3DC`
- Amber = low stock / pending, red = overdue / out of stock, sky = information
- Inter for UI, Noto Naskh Arabic for Urdu item names
- Whole-rupee PKR formatting with tabular numerals (`Rs 1,250`)
- Light mode only in v1

---

## Project structure

```
app/                 pages (one folder per screen)
components/
  ui/                Button, Card, Badge, Tabs, Segmented, Modal, Sheet, Toast, Stat…
  layout/            Sidebar, Topbar, MobileNav
  charts/            Hand-rolled SVG/HTML charts (no chart library)
  popups/            Every create/edit/detail flow
  pos/               Receipt modal
lib/
  mock/              All demo data (items, customers, sales, expenses, committees…)
  types.ts           Domain types
  format.ts          Money, dates, PKR formatting
  calc.ts            Profit, cash, aging and reporting maths
  nav.ts             Sidebar navigation
```

---

## How to connect a real backend later

1. **Data** — replace each array in `lib/mock/*` with an API call. `lib/mock/index.ts` is the only import surface, so pages keep working.
2. **Mutations** — forms currently call `toast(...)` and close. Replace those handlers with `fetch('/api/...')` calls, then revalidate.
3. **Maths** — keep `lib/calc.ts`. The same formulas should run server-side so the UI and reports never disagree.
4. **Money** — values are stored as **integer paisa**. Convert once at the edge (`amount * 100`), format once at render (`money()`).
5. **Auth** — add PIN/session auth in the app shell and protect `/accounts`, `/expenses`, `/settings` to owner-only.

### Money model used across screens

```
Gross profit  = Sales − Cost of goods sold
Shop net      = Gross profit − Shop expenses − Other expenses
Bachat        = Shop net − Home drawings

Expected cash = Opening galla + cash sales + cash receipts + transfers in
              − cash expenses − refunds − transfers out
Variance      = Counted cash − Expected cash
Net position  = Cash + Bank + JazzCash + Easypaisa + Receivable − Payable
```

---

## Cash & balances are derived, not hard-coded

The dashboard, accounts screen and cash session all read from the same source of truth:

- `lib/mock/accounts.ts` derives **expected counter cash** from opening cash, cash sales, cash receipts, cash expenses, refunds and transfers.
- Supplier balances in `lib/mock/suppliers.ts` are reconciled to unpaid purchases.
- Customer ledgers in `lib/mock/ledger.ts` end at the customer's current balance.
- Adding a receipt, transfer or refund changes the expected cash everywhere instead of being duplicated per screen.

## Known limits (by design)

- No database — refresh resets the demo data.
- **Committees and expenses use local React state**, so creating a committee, marking a member paid, adding an expense or managing categories works for the session but resets on refresh. Every other create/edit flow validates visually and shows a toast.
- Print works only for the POS receipt; other print/export buttons show a demo toast.
- WhatsApp opens a prefilled `wa.me` link (free, no API keys).
- No barcode scanner required; a USB scanner will work automatically once plugged in because it acts as a keyboard.

---

## Next steps

1. Approve the screens and wording.
2. Replace mock data with a real DB (SQLite + Drizzle is the recommended local-first choice).
3. Wire the mutation handlers from `components/popups/*`.
4. Add nightly backup into the existing OneDrive folder.
