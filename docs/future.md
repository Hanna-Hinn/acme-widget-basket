# Future work

Open ideas for taking this proof of concept towards production, grouped by theme and roughly ordered
by value within each group. None of them are needed for the brief; each notes why it would matter
and where it would go. Decisions referenced as Dxx are in [design/02-decisions.md](design/02-decisions.md).

## Money and pricing

- **Exact money storage everywhere.** SQLite stores `decimal` columns as floating-point `REAL`. The
  app is exact today (amounts are parsed from text to whole cents and limited to two decimals), but a
  production database should store money exactly: integer cents, or `DECIMAL(10,2)` on MySQL/Postgres.
- **Multiple currencies.** `Money` gains a currency and refuses to add different ones; formatting and
  rounding rules per currency; prices per currency in the catalogue.
- **Tax.** A `TaxRule` strategy applied after discounts (and before or after delivery, depending on
  the country), shown as its own line.
- **More offer kinds.** 3-for-2, bundles (red + blue = 10% off), percentage off a category, minimum
  spend offers. Each is one `OfferRule` class + an `OfferType` case. When kinds need different
  settings, move from typed columns to a settings table or JSON with a validated schema (D5).
- **Offer scheduling and targeting.** `starts_at` / `ends_at`, customer segments, usage limits.
- **Offer stacking rules.** Today a product has at most one offer (D19). If marketing wants several,
  add an explicit policy: best offer wins, or stack with a floor at zero.
- **Delivery options.** Express vs standard, delivery by region, free-delivery days — each a
  `DeliveryRule`. Per-customer rates (D6) once customers exist.

## Product and data

- **Admin screen** for products, delivery tiers and offers, with validation and an audit log of who
  changed which price and when. Today changes go through the database or `php artisan tinker`.
- **Price history.** Keep old prices so past orders can be explained; never edit a price in place.
- **Checkout and orders.** Re-price at checkout and store the final breakdown with the order, so a
  quote is only ever a preview (D7).
- **Stock levels** and "out of stock" in the catalogue.

## API

- **OpenAPI (Swagger) spec** generated from [design/06-api.md](design/06-api.md), with contract tests
  in CI and a generated TypeScript client for the frontend.
- **Versioning** (`/api/v1`) before outside clients depend on it.
- **Caching** of the catalogue, tiers and offers (they change rarely), invalidated when they change.
- **Pagination and search** on `/api/products` once the catalogue grows.

## Security and operations

- **Before hosting anywhere:** set `APP_ENV=production` and `APP_DEBUG=false` (the local defaults return
  stack traces and file paths in error responses), and cap request bodies at the web server (e.g. nginx
  `client_max_body_size 16k`) — the API already refuses oversized baskets cheaply, but parsing a huge
  body still costs memory.
- **Rate limiting** on `/api` (`throttleApi()`), especially the quote endpoint.
- **Restrict CORS** to the shop's own domain(s); add security headers (CSP, `X-Content-Type-Options`,
  `Referrer-Policy`).
- **Authentication** when there are customer accounts or an admin screen (Sanctum, cookie-based for
  the SPA).
- **Dependency checks in CI**: `npm audit`, `composer audit`, Dependabot/Renovate; pin GitHub Actions
  to commit SHAs.
- **Production runtime**: PHP-FPM or Octane behind nginx (the dev server answers one request at a
  time), one domain serving the static React build at `/` and Laravel at `/api` (D2).
- **Observability**: ship the JSON logs to a log platform, alert on `request.slow` and 5xx, a
  dashboard of quote latency and error rate; trace IDs end to end. Register the request-ID middleware
  globally so 404/405 responses carry an `X-Request-Id` too (today only matched `/api` routes do).

## Frontend

- **"Spend $X more for cheaper delivery"** hint, computed from the delivery tiers and the quote.
- **Product images and details**, quantity input, and a checkout button.
- **Internationalisation** of text and money formatting.
- **Offline-friendly basket sync** across devices once customers can log in (server-side basket).
- **Visual regression tests** (Playwright screenshots) for the drawer and product grid.
- **Recover when the catalogue changes while the page is open.** If a product is removed on the
  server, the next quote gets a 422; refetch the products (or drop the codes named in the error) instead
  of asking the shopper to retry a request that can never succeed.
- **Debounce quote requests** (e.g. 150 ms) so rapid clicking sends one quote instead of one per click —
  the browser already cancels stale ones, but the server still processes each.

## Engineering process

- **Static analysis**: Larastan/PHPStan on the backend (D27 left it out to keep the toolchain small).
- **Mutation testing** (Infection for PHP, Stryker for TS) on the pricing rules.
- **Enforce the merge strategy** in the repository settings: allow only squash merges (D17), require
  CI to pass and a review before merging, and tag releases so a rollback is one revert to a known tag.
- **Preview environments** per pull request.
