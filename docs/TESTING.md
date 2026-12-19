# Testing

```bash
npm test             # run everything once
npm run test:watch   # re-run on save
```

**88 tests in 12 files**, run with [Vitest](https://vitest.dev) in a jsdom browser environment.
Screen tests use [Testing Library](https://testing-library.com) and find elements the way a person
would: by role, label and visible text.

## What is covered

| File | Tests | Covers |
| --- | --- | --- |
| `domain/pricing.test.ts` | 21 | Catalogue and coupon data sanity, totals, product discounts, flat and percentage coupons, caps and rounding, category coupons, minimums and shortfall messages, expiry (inclusive), free-delivery boundary at ₹998 / ₹999, coupon ordering and best offer, typed-code validation |
| `domain/payment.test.ts` | 10 | UPI ID format, card grouping, Visa / Mastercard / RuPay detection, Luhn check, expiry (end of month), CVV, name on card, masking |
| `domain/checkout.test.ts` | 10 | Address validation, delivery slots (including month rollover), COD limit, order ID format, order snapshot, receipt text |
| `domain/catalog.test.ts` | 6 | Cheapest in-stock variant, price and discount sorts, category filter, search, category counts |
| `domain/money.test.ts` | 4 | Indian number formatting, negative amounts, discount % rounding |
| `store/bag.test.ts` | 7 | Adding and merging lines, the 10-per-item cap, variant switching, undo restore, coupon apply and clear, loading stale saved data |
| `screens/Bag.test.tsx` | 5 | Empty state, price breakdown and delivery nudge, totals updating with quantity, coupon that stopped applying, remove and undo |
| `screens/Coupons.test.tsx` | 5 | Available / unavailable split with reasons, apply and return to bag, typed-code errors, already-applied code, terms toggle |
| `screens/Checkout.test.tsx` | 8 | Empty-bag redirect, Pay disabled until valid, UPI validation then decline then success, card brand detection and auto-advance, saved card CVV, COD limit, remembered method, adding an address |
| `screens/Listing.test.tsx` | 6 | Loading every product, price sort, category filter, filters read from the URL, empty search and reset, adding a variant (sold-out disabled) |
| `screens/ErrorPage.test.tsx` | 1 | A crashing screen is replaced by the recovery page with its error details |
| `screens/Success.test.tsx` | 5 | Order facts and delivery date, COD wording, Continue shopping clears the bag, share fallback to clipboard, unknown order link |

## How the tests are written

- **Dates are pinned.** Domain functions take `now` as an argument, so expiry and slot tests don't
  depend on the day they run.
- **The mock payment delay is removed in tests.** `Checkout.test.tsx` wraps `mockCharge` with a 0 ms
  delay instead of using fake timers, so the real decline rules still run.
- **Stores are reset before each test** with `setState`, and `localStorage` is cleared.
- **Rendered screens are unmounted after each test** (`src/test/setup.ts`), so nothing leaks between
  tests.

## Not covered by automated tests

- The mock payment processor has no unit test of its own; its approve and decline rules run in
  `Checkout.test.tsx`.
- Visual layout and animation. These are checked by hand (below).
- The full flow in a real browser (an end-to-end test). Each screen is tested on its own.
- Accessibility is audited with axe by hand in the browser, not in the test suite.

jsdom doesn't support `<dialog>.showModal()` yet, so `src/test/setup.ts` adds a small stand-in that
opens and closes the dialog. Real browsers use their own.

## Manual QA checklist

Run `npm run dev` and work through this at **360px**, **768px** and **1440px** wide.

### Listing

- [ ] Skeleton cards show briefly, then 16 products.
- [ ] Sort by price low→high, high→low and discount; prices reorder correctly.
- [ ] Category chips filter and show counts; search for "bikaner" finds the bhujia.
- [ ] Search "pizza": the empty state appears and **Show all snacks** brings everything back.
- [ ] Refresh with filters on: they're still applied.
- [ ] Add Roasted Makhana: the variant sheet opens, Kolhapuri is shown as sold out.
- [ ] The header bag count updates and a toast appears with **View bag**.

### Bag

- [ ] Change a quantity: every total updates. The stepper stops at 10.
- [ ] Switch a variant to one already in the bag: the lines combine and a toast explains.
- [ ] Remove an item, then **Undo**: it returns to the same place.
- [ ] Below ₹999 the delivery nudge shows the exact shortfall; at ₹999 or more delivery is free.
- [ ] Apply `CHATPATA200`, then remove items until the bag is under ₹1,499: a warning explains why.
- [ ] Refresh: the bag and coupon are still there.

### Coupons

- [ ] Available coupons show "You save ₹X", the best is tagged.
- [ ] Unavailable coupons show their reason; `DIWALI25` shows "Expired on…".
- [ ] Type `badabag` on a small bag: a clear "add ₹X more" error.
- [ ] Type an unknown code: a clear "couldn't find" error.
- [ ] Apply a coupon: you return to the bag with the discount applied.

### Checkout

- [ ] Pay is disabled and says what's missing until a method is valid.
- [ ] Add a new address with a bad pincode: the field shows an error.
- [ ] Type card `4111111111111111`: it groups in fours, shows Visa, and focus moves to expiry.
- [ ] Pay with `fail@upi`: a decline message and **Try again**; details are kept.
- [ ] Tap Pay several times quickly: only one payment starts.
- [ ] On a bag of ₹5,000 or more, cash on delivery is disabled with its reason.
- [ ] Phones: the sticky bar shows the total, and **View details** opens the breakdown.

### Success

- [ ] The stamp animation plays (and is calm with reduced motion turned on).
- [ ] Order ID, amount, method, date and time, delivery date and items are correct.
- [ ] Refresh: the order is still shown.
- [ ] **Download receipt** saves a `.txt` file; **Share receipt** shares or copies.
- [ ] **Continue shopping** returns to the listing with an empty bag.

### Keyboard and screen reader

- [ ] Tab through every screen: focus is always visible and in a sensible order.
- [ ] The skip link jumps to the main content.
- [ ] The variant sheet traps focus and closes with Escape.
- [ ] Form errors are read out with their field.
