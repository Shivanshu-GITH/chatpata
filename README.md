# Chatpata · चटपटा

A storefront for regional Indian snacks, built for the Quickeee engineering assignment. It covers the
full purchase flow: **listing → bag → coupons → checkout → order success**. Everything runs in the
browser: the catalogue is a mocked API, payments are simulated, and nothing is sent to a server.

**Live demo:** [chatpata.vercel.app](https://chatpata.vercel.app) · **Walkthrough video:** [watch on Google Drive](https://drive.google.com/file/d/1UqWP5e9tztWkT2AOcG7bgcOYwq3alnDA/view?usp=sharing) (2:55)

![Chatpata product listing on desktop](docs/screenshots/desktop-1-listing.png)

---

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Try it: test data](#try-it-test-data)
- [Tech stack and why](#tech-stack-and-why)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Quality](#quality)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)
- [Further reading](#further-reading)

---

## Screenshots

Captured from the live site at 1440 × 900 (desktop) and 390 × 844 (mobile).

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Listing | <img src="docs/screenshots/desktop-1-listing.png" width="420" alt="Listing on desktop"> | <img src="docs/screenshots/mobile-1-listing.png" width="160" alt="Listing on mobile"> |
| Bag | <img src="docs/screenshots/desktop-2-bag.png" width="420" alt="Bag on desktop"> | <img src="docs/screenshots/mobile-2-bag.png" width="160" alt="Bag on mobile"> |
| Coupons | <img src="docs/screenshots/desktop-3-coupons.png" width="420" alt="Coupons on desktop"> | <img src="docs/screenshots/mobile-3-coupons.png" width="160" alt="Coupons on mobile"> |
| Checkout | <img src="docs/screenshots/desktop-4-checkout.png" width="420" alt="Checkout on desktop"> | <img src="docs/screenshots/mobile-4-checkout.png" width="160" alt="Checkout on mobile"> |
| Success | <img src="docs/screenshots/desktop-5-success.png" width="420" alt="Order success on desktop"> | <img src="docs/screenshots/mobile-5-success.png" width="160" alt="Order success on mobile"> |

---

## Features

### 1. Product listing (`/`)

- 16 snacks in four categories (Namkeen, Crisps, Mithai, Chai & sips). Every brand is made up.
- Each card shows packet art, brand, name, pack size, rating, price, MRP struck through and discount %.
- Sort by most loved, price (both ways) or biggest discount. Filter by category, with counts. Search
  across name, brand, town and category.
- Filters live in the URL (`?q=&cat=&sort=`), so a refresh or a shared link keeps them.
- Adding to the bag opens a variant picker: a bottom sheet on phones, a dialog on desktop. Sold-out
  variants are shown but can't be picked. Each line is capped at 10.
- Skeleton cards while loading, an empty state with a reset button, a wishlist, and a live bag count
  in the header.

### 2. Bag (`/bag`)

- Change variant, quantity or remove each item. **Undo** after removing, and **Save for later**.
- Price breakdown: total MRP, product discount, coupon discount, delivery fee and amount payable.
- Free delivery from ₹999 (otherwise ₹49), with an "Add ₹X more for free delivery" progress bar.
- If the bag drops below an applied coupon's minimum, the bag says why instead of silently dropping it.
- "You're saving ₹X" banner, empty state, and a saved-for-later shelf.

### 3. Coupons (`/bag/coupons`)

- Six coupons split into **Available** (biggest saving first, best offer tagged) and **Unavailable**
  (closest to unlocking first), each with its reason, e.g. "Add ₹433 more to unlock".
- Flat and percentage coupons, one category-only coupon and one expired coupon.
- Manual code entry, case and space insensitive, with specific errors.
- Copy code, expandable terms, and a shop link on locked coupons.

### 4. Checkout (`/checkout`)

- Saved addresses, change address, or add a new one with validation (mobile number, pincode, state).
- Delivery slot picker: three windows on each of the next three days.
- **UPI** (Google Pay, PhonePe, Paytm or a UPI ID), **card** (saved masked card or a new card with
  brand detection), **net banking** (quick picks plus a full list) and **cash on delivery** (only under
  ₹5,000).
- The Pay button shows the exact amount, stays disabled with a reason until the chosen method is valid,
  and blocks double taps while processing.
- The order summary is a sticky side panel on desktop and a sticky bar with expandable details on phones.
- Remembers the last payment method used.

### 5. Order success (`/order/:id`)

- Stamp animation (calmer with reduced motion), order ID, amount, method, and date and time.
- Delivery date and window, progress timeline, address, items and the final bill.
- Download the receipt as text, or share it (falls back to copying).
- **Continue shopping** empties the bag and returns to the listing.
- A failed payment stays on checkout with a clear message and **Try again**.

### Across the app

- Bag, coupon and totals come from one function, so every screen shows the same numbers.
- The bag and checkout choices survive a refresh, and stay in step across open tabs.
- Responsive from 360px to 1440px. Keyboard and screen-reader friendly: labels, visible focus rings,
  44px tap targets, live regions for toasts, and reduced-motion support.

---

## Try it: test data

Payments are mocked. No real money moves and card details are never saved.

| Input | Result |
| --- | --- |
| Card `4111 1111 1111 1111` (Visa), any future expiry, any 3-digit CVV | Succeeds |
| Card `5555 5555 5555 4444` (Mastercard) or `6521 5000 0000 0006` (RuPay) | Succeeds |
| Card `4000 0000 0000 0002` | **Declined**, to demo the failure path |
| UPI ID `fail@upi` | **Declined** |
| Any other valid UPI ID, e.g. `aarav@okhdfc` | Succeeds |
| Saved card Visa •••• 1111 | Needs only a CVV |

| Coupon | Deal | Minimum | Notes |
| --- | --- | --- | --- |
| `PEHLIBITE` | ₹100 off | ₹499 | Flat |
| `CHATPATA200` | ₹200 off | ₹1,499 | Flat |
| `TEEKHA15` | 15% off, up to ₹300 | ₹999 | Percentage |
| `MITHAAS20` | 20% off mithai, up to ₹250 | ₹600 of mithai | Counts mithai only |
| `BADABAG` | 10% off, up to ₹500 | ₹2,999 | Percentage |
| `DIWALI25` | 25% off, up to ₹400 | ₹799 | Expired, always unavailable |

---

## Tech stack and why

| Choice | Why |
| --- | --- |
| **React 19 + TypeScript** | Strong typing for money, coupon rules and payment states, where a wrong type means a wrong total. |
| **Vite** | Fast dev server and a small, static production build that deploys anywhere. |
| **React Router** | Each screen has its own URL, so refresh, back button and deep links all work. |
| **Zustand** (with `persist`) | A small store for the bag and checkout, saved to `localStorage` with no boilerplate. |
| **CSS Modules + design tokens** | Scoped styles per component and one set of colours, type and spacing in `global.css`. No UI kit, so the look is original. |
| **Vitest + Testing Library** | Fast tests that run in the same toolchain as the app, and test screens the way a user uses them. |
| **oxlint** | Very fast linting, including React hooks rules. |
| **Fontsource** | Self-hosted fonts (Bricolage Grotesque, IBM Plex Mono, Tiro Devanagari Hindi), no third-party requests. |

There is no backend. Product images are SVG packets drawn in code, so the app has no image hosting
dependency and every packet matches the brand palette.

---

## Getting started

**Requirements:** Node.js 20.19+ or 22.12+ (Vite 8's minimum; built on 22) and npm.

```bash
git clone <repository-url>
cd chatpata
npm install
npm run dev
```

Open http://localhost:5173.

> **Windows note:** if your machine has `NODE_ENV=development` set globally, Vite production builds
> break. The `build` script sets `NODE_ENV=production` itself (via `cross-env`), so `npm run build`
> works either way.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload. |
| `npm test` | Run all tests once (88 tests in 12 files). |
| `npm run test:watch` | Run tests in watch mode. |
| `npm run lint` | Lint with oxlint. |
| `npm run build` | Type-check, then build to `dist/`. |
| `npm run preview` | Serve the production build locally. |

---

## Project structure

```
src/
├── data/           Mock data and the mock API
│   ├── products.ts     16 products, categories, variants and packet palettes
│   ├── coupons.ts      6 coupons and their terms
│   └── api.ts          fetchProducts(), with a simulated 700 ms delay
├── domain/         Pure business rules: no React, fully unit-tested
│   ├── pricing.ts      Totals, coupons, delivery fee: the single source of truth
│   ├── payment.ts      UPI and card validation, mock payment processor
│   ├── checkout.ts     Addresses, delivery slots, order snapshot, receipt text
│   ├── catalog.ts      Search, filter and sort
│   ├── money.ts        ₹ formatting and discount %
│   └── types.ts        Shared types
├── store/          App state (Zustand)
│   ├── bag.ts          Bag lines, applied coupon, wishlist (saved, synced across tabs)
│   ├── checkout.ts     Addresses, slot, last payment method, last order (saved)
│   └── toast.ts        One toast at a time, with an optional action such as Undo
├── components/     Reusable UI: product card, packet art, price summary, coupon ticket…
│   └── checkout/       Address, delivery slot and payment sections
├── screens/        One component per route, each with its own tests
├── styles/         Design tokens and global styles
├── router.tsx      Routes
└── main.tsx        Entry point
```

Data, rules, state and UI are kept apart: screens read state from the stores, and the stores call the
pure functions in `domain/`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the details.

---

## How it works

**One source of truth for money.** `computeTotals(lines, couponCode, now)` in
[`src/domain/pricing.ts`](src/domain/pricing.ts) turns the bag into every number on screen. The bag,
coupons, checkout and success screens all use its result, so totals can't drift apart.

**Pricing rules**

- Prices are whole rupees. Percentage discounts round down, and never exceed the coupon's cap or the
  amount they apply to.
- Coupon minimums are checked against the bag after product discounts. A category coupon looks only at
  that category.
- Free delivery is judged **before** the coupon, so applying a coupon never adds a delivery fee.
- An applied coupon is re-checked on every change, and expiry runs to the end of its last day.

**State that survives a refresh.** The bag (`chatpata-bag`) and checkout choices
(`chatpata-checkout`) are saved to `localStorage`. Card numbers and CVVs are never stored. Saved data
is checked when loaded, so a renamed product can't break the bag.

**Orders.** Paying freezes a snapshot of the items, totals, address and slot. The success screen reads
that snapshot, so it still works after the bag is cleared or the page is reloaded.

---

## Quality

- **88 automated tests** across business rules (pricing, coupons, payments, checkout), the bag store,
  all five screens and the crash page. See [docs/TESTING.md](docs/TESTING.md).
- Strict TypeScript, and lint clean.
- Accessibility: every input has a label, errors are linked to their fields, focus rings are visible,
  tap targets are at least 44px, toasts are announced, and motion respects `prefers-reduced-motion`.
  An [axe](https://github.com/dequelabs/axe-core) audit of every screen and state (open sheet, forms,
  errors, empty bag) reports no violations; text colours meet WCAG AA contrast.
- Responsive layouts checked at 360px and 1440px with no sideways scrolling.
- Only the listing ships in the first download (about 114 kB gzipped, mostly React). The bag, coupons,
  checkout and success screens load when first opened (2–7 kB each).
- If a screen ever crashes, a friendly error page offers a reload or a clean start instead of a blank
  page.

---

## Deployment

The app is a static site. Any static host works.

**Vercel:** import the repository. Vite is detected automatically (build `npm run build`, output
`dist`). [`vercel.json`](vercel.json) rewrites every path to `index.html`, so deep links such as
`/bag/coupons` work on refresh.

---

## Known limitations

- No backend: the catalogue, coupons, addresses and payments are all mocked.
- Only the most recent order is kept, so older order links show a friendly "can't show this order" page.
- Accessibility has been audited with axe (no violations on any screen) and checked by keyboard, but
  not yet tested end to end with a screen reader such as NVDA or TalkBack.
- There's no end-to-end browser test of the full flow yet; screens are tested one at a time.

More in [docs/THOUGHT_PROCESS.md](docs/THOUGHT_PROCESS.md#what-id-improve-with-more-time).

---

## Further reading

- [Thought process](docs/THOUGHT_PROCESS.md): design direction, key decisions and trade-offs
- [Architecture](docs/ARCHITECTURE.md): layers, state, data flow and routes
- [Testing](docs/TESTING.md): what is tested and a manual QA checklist

---

Made with ❤️ by Shivanshu Tiwari
