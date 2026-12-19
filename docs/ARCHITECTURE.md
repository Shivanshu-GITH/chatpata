# Architecture

Chatpata is a single-page React app with no backend. The code is split into four layers, and each
layer only depends on the ones below it.

```mermaid
flowchart TD
  S["screens/<br/>one component per route"] --> C["components/<br/>reusable UI"]
  S --> ST["store/<br/>Zustand state, saved to localStorage"]
  C --> ST
  ST --> D["domain/<br/>pure business rules"]
  S --> D
  C --> D
  D --> DATA["data/<br/>mock catalogue, coupons, mock API"]
```

| Layer | Folder | Knows about React? | Tested by |
| --- | --- | --- | --- |
| Data | `src/data` | No | Used by domain tests |
| Domain | `src/domain` | No | Unit tests next to each file |
| State | `src/store` | Hooks only | `bag.test.ts`, screen tests |
| UI | `src/components`, `src/screens` | Yes | Screen tests with Testing Library |

The rule that matters most: **every number the shopper sees comes from `domain/`**. Components format
and display values; they never calculate prices.

---

## Routes

Defined in [`src/router.tsx`](../src/router.tsx). Every route renders inside `Layout`, which provides
the header with the bag count, the offers ticker, the footer and the toast area.

The listing is bundled with the app because it's the landing page. The other screens use the
router's `lazy` option, so each is downloaded the first time it's opened. If any screen throws while
rendering, the route's `errorElement` shows `ErrorPage`, which offers a reload or clears saved data
and starts over.

| Path | Screen | Notes |
| --- | --- | --- |
| `/` | `Listing` | Search, category and sort are read from `?q=`, `?cat=`, `?sort=` |
| `/bag` | `Bag` | |
| `/bag/coupons` | `Coupons` | Applying a coupon navigates back to `/bag` |
| `/checkout` | `Checkout` | An empty bag redirects to `/bag` |
| `/order/:orderId` | `Success` | Shows the saved last order if the ID matches |
| `*` | `NotFound` | |

---

## Domain layer

Pure TypeScript functions. They take plain data (and `now` where dates matter, so tests can pin the
clock) and return plain data.

### `pricing.ts`: the single source of truth for money

```ts
computeTotals(lines: BagLine[], couponCode: string | null, now: Date): Totals
```

`Totals` holds the resolved items, item count, total MRP, product discount, subtotal, coupon (or the
reason it no longer applies), delivery fee, shortfall to free delivery, amount payable and total
savings.

Order of calculation:

1. **Resolve lines** against the catalogue. Unknown products or variants are dropped.
2. **Subtotal** is the sum of selling prices after product discounts.
3. **Delivery** is decided on the subtotal: free from ₹999, otherwise ₹49.
4. **Coupon** is checked (exists, not expired, category present, minimum met) against its base: the
   whole bag, or just its category. The discount is floored, capped at its maximum, and never larger
   than its base.
5. **Payable** = subtotal − coupon discount + delivery fee.

Other helpers: `checkCoupon` (returns the discount or a human-readable reason with the shortfall),
`couponOptions` (splits coupons into available and unavailable and picks the best),
`validateCouponCode` (for the typed code box).

### `payment.ts`

Validation for UPI IDs and cards (grouping, Visa/Mastercard/RuPay detection, Luhn check, expiry to the
end of the month, CVV, name), plus `mockCharge()`. The mock waits 1.8 seconds and declines
`fail@upi` and card `4000 0000 0000 0002`, so the failure path can be shown.

### `checkout.ts`

Address validation, delivery slots (next three days, three windows each), payment method metadata,
bank lists, the mock saved card, `buildOrder()` and `receiptText()`.

### `catalog.ts` and `money.ts`

Search, category filter and sort for the listing; `formatINR` (Indian grouping, `−₹200` for negatives)
and `discountPercent` (rounded down so a badge never overstates a discount).

---

## State layer

Three small Zustand stores in [`src/store`](../src/store).

| Store | Saved as | Holds |
| --- | --- | --- |
| `useBag` | `chatpata-bag` | Bag lines (`productId`, `variantId`, `qty`), applied coupon code, wishlist |
| `useCheckout` | `chatpata-checkout` | Saved addresses, chosen address and slot, last payment method, last order |
| `useToast` | Not saved | The current toast and its optional action |

Design points:

- **Store raw choices, derive everything else.** The bag stores IDs and quantities, never prices. The
  `useTotals()` hook runs `computeTotals` on every change, so prices can't go stale.
- **The coupon code stays in the bag even when it stops applying.** `Totals.couponIssue` explains why,
  and the coupon starts working again if the shopper adds items back. The shopper removes it
  explicitly.
- **Saved data is checked on load.** The bag's `merge` step drops lines whose product or variant no
  longer exists, and clamps quantities to 1–10.
- **Tabs stay in sync.** A `storage` event listener reloads the bag when another tab changes it.
- **Sensitive data is never stored.** Card numbers and CVVs live only in the payment form's local
  component state. The saved card is a mock that shows only its brand and last four digits.

---

## Key flows

### Add to bag

`ProductCard` → `VariantSheet` (choose variant and quantity) → `useBag.add()` merges into an existing
line for the same variant and caps at 10 → the header count and toast update.

### Apply a coupon

`Coupons` screen → `validateCouponCode()` or a tap on an available ticket → `useBag.applyCoupon()` →
navigate to `/bag`. Every screen that shows totals picks up the change through `useTotals()`.

### Pay

```mermaid
sequenceDiagram
  participant U as Shopper
  participant C as Checkout
  participant P as mockCharge
  participant S as Stores
  U->>C: Tap Pay
  C->>C: Guard against a second tap (ref), lock the form
  C->>P: Charge method + detail
  alt declined
    P-->>C: { ok: false, message }
    C-->>U: "Payment failed" + Try again, details kept
  else approved
    P-->>C: { ok: true }
    C->>S: buildOrder() → placeOrder(), remember method
    C->>S: clear bag
    C-->>U: Navigate to /order/:id
  end
```

The success screen reads the frozen order snapshot from `useCheckout`, not the bag, so it survives a
reload and is unaffected by the bag being cleared.

---

## Styling

- **Design tokens** in [`src/styles/global.css`](../src/styles/global.css): paper, ink, chilli, haldi
  and mint colours, three font families, radii, hard offset shadows and layout sizes such as header,
  footer and sticky-bar heights.
- **CSS Modules** for each component. Shared button classes (`.btn`, `.btn-primary`, …) are global.
- **Main breakpoints:** 640px (the variant bottom sheet becomes a dialog) and 900px (two-column bag and
  checkout with a sticky summary). A few components add their own small breakpoints for grid columns.
- **Motion** is short and purposeful, and disabled or reduced under `prefers-reduced-motion`.

---

## Adding things

- **A product:** add an entry to `PRODUCTS` in `src/data/products.ts` with its variants and packet
  palette. No other change is needed.
- **A coupon:** add it to `src/data/coupons.ts`. Flat or percentage rules, an optional category and an
  expiry date are already supported; add a test in `pricing.test.ts`.
- **A real backend:** replace `fetchProducts` in `src/data/api.ts` and `mockCharge` in
  `src/domain/payment.ts`. Screens and stores don't need to change.
