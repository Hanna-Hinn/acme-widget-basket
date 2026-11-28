# Acme Widget Co — Basket

[![CI](https://github.com/Hanna-Hinn/acme-widget-basket/actions/workflows/ci.yml/badge.svg)](https://github.com/Hanna-Hinn/acme-widget-basket/actions/workflows/ci.yml)

A proof of concept of Acme Widget Co's sales basket: a **Laravel 13** API that prices baskets, and a
**React + TypeScript** shop page that uses it. Products, delivery charges and offers live in the
database, so the business can change them without a code change.

![The shop page](docs/images/shop.png)

![The basket: B01 ×2 and R01 ×3 come to $98.27 with free delivery](docs/images/basket.png)

## Quick start

**Prerequisites:** PHP 8.4 with the `pdo_sqlite` and `fileinfo` extensions enabled, Composer 2, Node.js 22.

```bash
npm install        # root tooling (runs both servers together)
npm run setup      # backend: dependencies, .env, SQLite database, migrations + seed data · frontend: dependencies
npm run dev        # Laravel API on :8000 + React app on :5173
```

Open <http://localhost:5173>. Stop both servers with `Ctrl+C`. `npm run setup` is safe to run again:
it never overwrites an existing `.env`, app key or data.

## How it works

```mermaid
flowchart LR
    ui["React app<br/>frontend/"] -- "GET /api/products · /delivery-tiers · /offers<br/>POST /api/basket/quote" --> api["Laravel API<br/>backend/app/Http"]
    api --> factory["BasketFactory"]
    factory --> db[("SQLite<br/>products · delivery_tiers · offers")]
    factory --> basket["Basket<br/>+ DeliveryRule + OfferRules"]
```

1. The browser keeps the shopper's basket (codes and quantities, saved for 7 days) and **never
   calculates prices**. On every change it sends the codes to `POST /api/basket/quote`.
2. The API validates them, then `BasketFactory` builds a fresh `Basket` from what's in the database
   right now: the catalogue, the delivery tiers and the active offers.
3. The controller calls `add()` once per code — exactly the brief's interface — and returns the
   breakdown:

```php
$basket = new Basket($products, $deliveryRule, ...$offerRules); // catalogue, delivery rules, offers
$basket->add('R01');
$basket->add('R01');
$basket->total();   // Money: 5437 cents → "$54.37"
```

**Total = subtotal − discounts + delivery**, where delivery is charged on the value *after*
discounts. Delivery and offers are **strategies**: `Basket` only knows the `DeliveryRule` and
`OfferRule` interfaces, so a new kind of offer is one new class plus one line in `BasketFactory`.
All arithmetic is integer cents inside a `Money` value object; dollars (`"54.37"`) appear only in the
database and the API.

## Where to look

| What | Where |
|------|-------|
| The basket logic (7 files, the heart of the assignment) | [`backend/app/Basket/`](backend/app/Basket/) |
| The brief's four example baskets as a test | [`backend/tests/Unit/Basket/BasketTest.php`](backend/tests/Unit/Basket/BasketTest.php) |
| The API: routes, thin controllers, validation, JSON resources | [`backend/routes/api.php`](backend/routes/api.php), [`backend/app/Http/`](backend/app/Http/) |
| Database tables and seed data | [`backend/database/`](backend/database/) |
| The shop page: API layer, hooks, components | [`frontend/src/`](frontend/src/) |
| End-to-end tests in a real browser | [`e2e/basket.spec.ts`](e2e/basket.spec.ts) |
| Design, decisions and the PR-by-PR plan | [`docs/`](docs/README.md) |

## Assumptions

| | Assumption |
|---|---|
| A1 | Delivery is charged on the order value **after** discounts (the only reading that gives the brief's $54.37) |
| A2 | Half of $32.95 is charged as $16.47: half-price amounts are added up exactly, then rounded **down once per offer**, so at most ½¢ per basket goes to the shopper |
| A3 | The offer repeats for every pair: 4 reds → 2 at half price, 3 reds → 1 |
| A4 | Unknown product codes are rejected (HTTP 422), never silently ignored |
| A5 | One currency, USD |
| A6 | A product has at most one offer (the database refuses a second) |
| A7 | An empty basket costs $0.00 — no delivery charge without items |
| A8 | Prices, tiers and offers are read from the database each time a basket is priced |

## Design decisions

The main ones — every decision, the options compared and why, is in
[`docs/design/02-decisions.md`](docs/design/02-decisions.md).

- **Laravel for what it already does well** (routing, validation, migrations, Eloquent, casts, the
  service container, API resources); our own code stays small and focused on the basket.
- **Everything in the database** — products, delivery tiers, offers — so pricing changes need no deploy.
- **Strategy pattern only where it pays:** offers and delivery. No interfaces or repositories where
  only one version will ever exist.
- **Stateless API:** the browser keeps the basket; any server can price any request.
- **Money in whole cents** in a `Money` value object; dollars as strings (`"32.95"`) in the database
  and API, converted exactly (as text, never float maths) in one place.
- **Standalone React app** next to the API, talking to it through a Vite proxy (same origin, no CORS).
- **Observable:** every API request has an `X-Request-Id` that appears in the browser's error log and
  in the server's JSON log lines.

## Testing

| Command | What it runs |
|---------|--------------|
| `npm test` | Backend: Pest, 125 unit + feature tests. Frontend: Vitest, 55 tests (API mocked) |
| `npm run e2e` | Playwright: 9 tests in a real Chromium against the real stack, on its own ports and its own seeded database. Run `npx playwright install chromium` once first |
| `npm run lint` | Pint (PHP) and oxlint (TypeScript) |

The end-to-end run never touches the development database and can run while `npm run dev` is open;
each test is recorded as a video in `test-results/`. GitHub Actions runs all three on every pull
request. To check the app by hand, follow the [manual test checklist](docs/manual-test-checklist.md).

## What I'd do next

- An admin screen for products, delivery tiers and offers (today: the database or `php artisan tinker`).
- Per-customer delivery rates (decision D6 explains why it isn't built yet and how it would slot in).
- Several currencies (`Money` would gain a currency).
- Production deploy behind one domain (static React build at `/`, Laravel at `/api`), with rate limiting.
- An OpenAPI (Swagger) file generated from the [API reference](docs/design/06-api.md).
