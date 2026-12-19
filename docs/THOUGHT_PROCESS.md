# Thought process

A short write-up of the design direction, the decisions that shaped the build, the trade-offs I made,
and what I'd do with more time.

## Design direction

The brief asked for something that doesn't look like every other template store, so I picked a
subject with a personality: **regional Indian snacks**. Bikaneri bhujia, Ratlami sev, Kozhikode banana
chips, Kolkata rosogolla. Every product has a town, which gave the copy and the visuals something to
hold on to.

The look borrows from a **kirana shop counter and its paper packets**:

- **Newsprint palette:** warm paper background, near-black ink, and three accent colours named after
  the kitchen: chilli red, haldi yellow and mint green. Accents are used for meaning (red for action
  and price cuts, green for savings and success, yellow for highlights), not decoration.
- **Type:** Bricolage Grotesque for headings, condensed and loud like packet printing; IBM Plex Mono
  for prices, codes and labels, like a printed bill; and a Devanagari face for the Hindi words on the
  logo and category chips.
- **Hard offset shadows and 2px ink borders** make cards feel like printed objects rather than floating
  glass.
- **Packets drawn in code.** Instead of stock photos, each product is an SVG pouch with its own colours,
  pattern and motif. That kept the catalogue visually consistent, removed any dependency on image
  hosting, and let sold-out and variant states share one look.
- **Small, purposeful motion:** the bag count bumps when items are added, coupon tickets have a
  tear-off stub, the bill has a torn edge, and the success stamp thumps down. All of it calms down
  under `prefers-reduced-motion`.

## Key decisions

**One function owns every number.** All totals come from `computeTotals()` in `domain/pricing.ts`.
Screens never add up prices themselves. This was the most important decision for correctness: the
bag, coupons, checkout and success screens can't disagree because they read the same result.

**Store choices, derive prices.** The bag only stores product ID, variant ID and quantity. Prices,
discounts and coupon results are recalculated on every change, so nothing can go stale after a
refresh.

**Free delivery is judged before the coupon.** Otherwise applying a coupon could push a ₹1,050 bag
under ₹999 and suddenly add ₹49, so the coupon would feel like a penalty. I chose the rule that never
punishes the shopper for saving.

**A coupon that stops qualifying is explained, not removed.** If you remove items and fall below a
coupon's minimum, the bag keeps the code and says "add ₹X more to unlock". Add the items back and it
works again. Silently dropping it felt like the app was hiding something.

**Locked coupons point somewhere.** An unavailable coupon shows exactly what's missing and links to the
shop (or to mithai, for the mithai coupon), instead of a disabled Apply button.

**Orders are frozen snapshots.** Paying saves the items, totals, address and slot as they were. The
success screen reads that snapshot, so it survives a refresh and isn't affected by the bag being
cleared.

**Payments are honest mocks.** Validation is real (Luhn check, card brand detection, expiry to the end
of the month, UPI format), but nothing is charged and card numbers never leave the form's local state.
The saved card only ever shows its brand and last four digits. `fail@upi` and a specific test card
always decline, so the failure and retry path can be demonstrated.

**Rules live outside React.** Pricing, payment validation and checkout logic are plain functions that
take `now` as an argument. That made them easy to unit test, including expiry boundaries and month
rollovers, without mocking the clock.

## Trade-offs

- **Zustand over Redux or Context.** The state is small (bag, checkout, toast). Zustand gave
  persistence and selectors with very little code. With a real backend I'd add a data-fetching layer
  such as TanStack Query for server state.
- **CSS Modules over a component library.** It took longer to build buttons, sheets and form fields by
  hand, but the result looks like this product rather than like a UI kit, which is what the brief
  scores highest.
- **Native `<dialog>` for the variant sheet.** It gives focus trapping, Escape to close and a backdrop
  for free, at the cost of slightly less control over animation.
- **Only the latest order is kept.** Enough for the success screen. An order history would need a
  backend or a larger local store.
- **The listing loads up front, the rest on demand.** The landing page is in the first download, so it
  appears without a second request; the other four screens are fetched the first time they're opened.
  The cost is a brief blank moment when one of those pages is opened directly by URL.
- **Delivery starts tomorrow.** The snacks are "packed fresh", so there are no same-day slots. That
  keeps slot logic simple, but a real store would want same-day cut-off times.

## Edge cases handled

- Quantity capped at 10 per line, with a message when the cap is hit.
- Switching a bag line to a variant that's already in the bag merges the two lines.
- Sold-out variants are visible but can't be chosen; the card shows the cheapest in-stock variant.
- Percentage coupons round down and never exceed their cap or the amount they apply to.
- Category coupons count only that category; an expired coupon is valid until the end of its last day.
- Cash on delivery disappears if the bag grows past ₹5,000 while checkout is open.
- Pay ignores repeated taps, and a failed payment keeps everything the shopper entered.
- Saved bag data is checked on load, so a removed product can't break the app.
- An empty bag can't reach checkout, and an unknown order link gets a friendly page.

## What I'd improve with more time

1. **Screen reader testing.** axe reports no violations, but I'd still walk the whole flow with NVDA
   and TalkBack, because an automated audit can't judge whether the experience makes sense.
2. **Performance.** Measure with Lighthouse on a mid-range phone, and load only the Devanagari letters
   the app actually uses.
3. **An end-to-end test** (Playwright) for the full flow, listing to success, in a real browser.
4. **Product images that move.** A hover tilt and a swipeable back-of-pack view on the cards.
5. **A real backend:** products, coupons and stock from an API, server-side coupon validation, and a
   real payment gateway in test mode.
6. **Order history** and order tracking, instead of only the latest order.
