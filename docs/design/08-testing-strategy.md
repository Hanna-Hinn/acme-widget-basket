# 8. Testing strategy

## The test pyramid

```mermaid
flowchart TB
    e2e["End-to-end — Playwright<br/>~5 tests · real browser + real API + seeded DB<br/>proves the whole stack works"]
    feature["Backend feature — Pest<br/>~12 tests · HTTP + SQLite in memory<br/>proves the API contract and DB-driven rules"]
    component["Frontend component — Vitest + Testing Library<br/>~10 tests · API mocked<br/>proves the UI reacts correctly"]
    unit["Backend unit — Pest<br/>~30 tests · no DB, no HTTP, milliseconds<br/>proves the pricing rules"]
    e2e --- feature
    feature --- component
    component --- unit
```

Most tests sit at the bottom, where they are fastest and point exactly at what broke.

## What each level covers

### Backend unit tests (`backend/tests/Unit`) — no database

| Subject | Cases |
|---------|-------|
| `Money` | add, subtract, times; `percentage` rounds down (3295 × 50% = 1647; 6590 × 50% = 3295); `ofDollars` reads exactly (1.15 → 115, 0.1 + 0.2 → 30), refuses > 2 decimals and `1e3`, round-trips every amount to $10,000; `toDollars` always two decimals ("2.90"); negative amounts rejected |
| `TieredDelivery` | boundaries: 0, 4999, **5000**, 8999, **9000**, 100000; refuses tiers without a 0 tier; tier order in the input doesn't matter |
| `BuyOneGetOneDiscounted` | 0, 1, 2, 3, 4, 5, 6 reds → savings 0, 0, 1648, 1648, **3295**, 3295, **4943** (see the rounding table below); other products ignored; 100% makes the second item free; percent outside 1–100 rejected |

Rounding once per offer (decision D8), worked out for the test cases:

| Reds | Pairs | Full price of the half-price reds | Shopper pays for them (50%, rounded down once) | Saving |
|------|-------|-----------------------------------|-----------------------------------------------|--------|
| 2 or 3 | 1 | 3295 | 1647.5 → 1647 | 1648 |
| 4 or 5 | 2 | 6590 | 3295 → 3295 | 3295 |
| 6 | 3 | 9885 | 4942.5 → 4942 | 4943 |
| `Basket` | **the four example baskets from the brief** (a Pest dataset); empty basket costs $0.00; order of `add` calls doesn't matter; unknown code throws; `total() = subtotal() − discount() + delivery()`; works with a fake delivery rule and a fake offer |

Unit tests build models in memory: `new Product(['code' => 'R01', 'price' => Money::ofCents(3295)])`.
Two rules make that work without a database:

- Models declare `$fillable` (not a partial `$guarded`, which makes Eloquent read the table's
  columns from the database).
- Relations are set by hand — `$offer->setRelation('product', $product)` — because reading
  `$offer->product` would otherwise run a query.

### Backend feature tests (`backend/tests/Feature`) — HTTP + in-memory SQLite

| Subject | Cases |
|---------|-------|
| `GET /api/products` | returns seeded products with codes, names, prices |
| `POST /api/basket/quote` | the four examples via HTTP; response shape; empty `codes` → all zeros; 422 for unknown code, missing `codes`, non-array, non-string entries, over 100 items; **a plain `post()` without a JSON `Accept` header still gets a JSON 422, not a redirect** |
| Data drives pricing | changing a delivery tier row changes the quote; an inactive offer is not applied; a new offer row on another product is applied; one offer of **every** `OfferType` case can be priced (catches a missing `match` arm in `BasketFactory::ruleFor()`) |
| Database rules | seeding twice leaves exactly 3 products, 3 tiers, 1 offer; a second offer for the same product is refused |

### Frontend tests (`frontend/tests/`, mirroring `src/`) — API mocked

| Subject | Cases |
|---------|-------|
| `basketReducer` | add, increment, decrement to zero removes the line, clear |
| `formatMoney` | "54.37" → "$54.37", "0.00" → "$0.00", "1234.50" → "$1,234.50" |
| `App` | shows products; clicking Add sends the right codes and shows the mocked total; − / + / Clear update the basket; error state when the API fails; empty state; Add / + disabled at 100 items |

### End-to-end tests (`e2e/`) — Playwright, real stack

| Case | Expected total |
|------|----------------|
| B01, G01 | $37.85 |
| R01, R01 | $54.37 |
| R01, G01 | $60.85 |
| B01, B01, R01, R01, R01 | $98.27 |
| Add then decrement to empty | empty state shown |

Playwright starts both servers itself against a freshly migrated and seeded SQLite file.

## Manual testing

A checklist the reviewer (or we) can follow in a browser: [manual-test-checklist.md](../manual-test-checklist.md).

## Continuous integration

One workflow, `.github/workflows/ci.yml`, runs on every pull request and every push to `main`
(decision D16).

```mermaid
flowchart LR
    pr[Pull request<br/>or push to main] --> b["backend job<br/>Pint · Pest"]
    pr --> f["frontend job<br/>oxlint · tsc · Vitest · build"]
    b --> e["e2e job<br/>Playwright · 4 examples in Chromium"]
    f --> e
```

The e2e job only starts when both the backend and frontend jobs pass (`needs: [backend, frontend]`).

## Commands

| What | Command |
|------|---------|
| Backend tests | `cd backend && php artisan test` (Pest) |
| Frontend tests | `cd frontend && npm test` |
| End-to-end | `npm run e2e` (root) |
| Everything | `npm test` (root) |
