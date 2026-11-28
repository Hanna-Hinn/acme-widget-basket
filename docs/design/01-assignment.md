# 1. The assignment

## What Acme asked for

Acme Widget Co wants a proof of concept for a new sales system.

**Products**

| Product | Code | Price |
|---------|------|-------|
| Red Widget | `R01` | $32.95 |
| Green Widget | `G01` | $24.95 |
| Blue Widget | `B01` | $7.95 |

**Delivery** — cheaper the more you spend:

| Order value | Delivery |
|-------------|----------|
| under $50 | $4.95 |
| under $90 | $2.95 |
| $90 or more | free |

**Offer** — "buy one red widget, get the second half price".

**The Basket must:**

1. be initialised with the product catalogue, the delivery rules and the offers (format is ours);
2. have an `add` method that takes a product code;
3. have a `total` method that returns the total cost, including delivery and offers.

**Deliverables:** modern PHP, a simple React/TypeScript UI ("can't be ugly"), a README with how it
works and our assumptions, a public GitHub repo.

**What the reviewers grade** (from the email): separation of concerns, small accurate classes and
components, dependency injection, strategy pattern / extensible code, meaningful commits, essential
comments, tests runnable from the command line. It is a *data-modelling* exercise first.

## Rules hidden in the examples

The brief gives four example baskets. Working them out by hand shows three rules the text never
states. All amounts below are in **cents**.

| Basket | Items | Discount | After discount | Delivery | Total | Expected |
|--------|-------|----------|----------------|----------|-------|----------|
| B01, G01 | 795 + 2495 = 3290 | 0 | 3290 | 495 (< 5000) | **3785** | $37.85 ✅ |
| R01, R01 | 3295 × 2 = 6590 | 1648 | 4942 | 495 (< 5000) | **5437** | $54.37 ✅ |
| R01, G01 | 3295 + 2495 = 5790 | 0 | 5790 | 295 (< 9000) | **6085** | $60.85 ✅ |
| B01, B01, R01, R01, R01 | 1590 + 9885 = 11475 | 1648 | 9827 | 0 (≥ 9000) | **9827** | $98.27 ✅ |

### Rule 1 — Delivery is based on the value *after* the discount

For `R01, R01` the value before discount is $65.90. Using it would mean $2.95 delivery and a total
of $49.42 + $2.95 = **$52.37**, not the expected $54.37. Only the after-discount value
($49.42 → under $50 → $4.95 delivery) gives $54.37.

### Rule 2 — The half-price item is rounded *down* to the cent

Half of $32.95 is $16.475. The expected total ($54.37, not $54.38) only works if the half-price red
widget costs **$16.47** (1647 cents) — the half cent goes to the shopper. So the discount is
3295 − 1647 = **1648 cents**. (With more pairs we round once for the whole offer, not per item, so
no further half cents are lost — decision D8.) The
last example confirms it ($98.27).

### Rule 3 — Calculate in whole cents, never floats

`0.1 + 0.2 !== 0.3` in floating point. The database stores readable **dollar** amounts (`32.95`,
decision D33), but every calculation happens in integer cents inside a `Money` value object. The
conversion happens in one place (`Money::ofDollars()`, used by `MoneyCast`), reading the amount as
text so no float arithmetic is involved, and refusing more than two decimals; amounts become dollar strings again (`"54.37"`) only when the API sends them (D34).

## Assumptions

These go into the final README.

| # | Assumption | Source |
|---|------------|--------|
| A1 | Delivery is charged on the order value after discounts | Rule 1, examples |
| A2 | Half-price amounts are added up exactly, then rounded down to the whole cent **once per offer** — so at most ½¢ per basket goes to the shopper | Rule 2, examples, decision D8 |
| A3 | The offer repeats for every pair: 4 reds → 2 at half price, 3 reds → 1 | Decision D9 |
| A4 | Unknown product codes are rejected (HTTP 422), never silently ignored | Decision D13 |
| A5 | One currency (USD) | Brief |
| A6 | A product has at most one offer; the database refuses a second one | Decision D19 |
| A7 | An empty basket costs $0.00 — no delivery charge without items | Decision D20 |
| A8 | Prices, tiers and offers are read from the database at the moment the basket is priced | Decision D4 |
