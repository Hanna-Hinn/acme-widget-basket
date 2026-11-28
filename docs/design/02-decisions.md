# 2. Decisions

Each decision lists the options we compared, what we picked, and why.

## Summary

| ID | Topic | Decision |
|----|-------|----------|
| D1 | Backend framework | Laravel 13 on PHP 8.4 |
| D2 | Frontend placement | Standalone `frontend/` app (Vite + React + TS) next to `backend/`, one repo |
| D3 | Code structure | Laravel's default structure; all business logic in one flat folder, `app/Basket/` (7 files) |
| D4 | Where data lives | Everything in the database: products, delivery tiers, offers |
| D5 | Offer table shape | Typed columns, not a JSON settings column |
| D6 | Per-client delivery rates | Not built, and no room made for them |
| D7 | API style | Stateless: single-purpose reads (`/products`, `/delivery-tiers`, `/offers`) + one `POST /basket/quote` (D31) |
| D8 | Rounding | Add up the exact discounted prices, round down **once per offer** — at most ½¢ per basket goes to the shopper |
| D9 | Offer repetition | Repeats for every pair |
| D10 | Money | Own small `Money` value object (integer cents) for every calculation |
| D11 | PHP tests | Pest |
| D12 | Frontend tests | Vitest + Testing Library, plus Playwright end-to-end |
| D13 | Unknown codes | Rejected by validation with HTTP 422 |
| D14 | UI actions | Add, change quantity (− / +), clear |
| D15 | Styling | Tailwind CSS |
| D16 | CI | GitHub Actions: one `ci.yml` with backend, frontend and e2e jobs |
| D17 | Git flow | One PR per step, **squash and merge**, conventional commits |
| D18 | Clean-code bar | Readable, maintainable, scalable, testable, reusable, balanced abstraction |
| D19 | Two offers on one product | Not allowed: at most one offer per product (unique index) |
| D20 | Empty basket | Total is $0.00 — no delivery charge without items |
| D21 | Over-engineering cuts | Four cuts from the independent review accepted |
| D22 | How reviewers run it | Natively (PHP, Composer, Node), cross-platform root scripts, no Docker |
| D23 | Repo name | `acme-widget-basket` (public) |
| D24 | What goes public | `docs/design` and `docs/plan` are pushed; the discussion log stays local |
| D25 | Frontend HTTP client | Axios; all API code in `frontend/src/api/` |
| D26 | API mocks in Vitest | `vi.mock` the `src/api` module |
| D27 | Static analysis | None (no Larastan); strict types, Pint and tests instead |
| D28 | JSON field names | `snake_case` |
| D29 | Basket persistence | Saved in the shopper's browser (`localStorage`) for 7 days; no login |
| D30 | Logging | Structured logs with a request ID on the backend; a small logger + Axios interceptor on the frontend |
| D31 | API shape | Split the reads into single-purpose endpoints; keep the price calculation in one endpoint |
| D32 | Frontend linter | oxlint (ships with the Vite template), not ESLint |
| D33 | Money in the database | Stored as dollars (`decimal(8,2)`, e.g. `32.95`); read back as whole cents exactly (parsed as text) |
| D34 | Money in the API | Dollars as strings with two decimals (`"32.95"`) |

---

## D1 — Backend framework: Laravel 13

- **Options:** no framework (tiny PHP router) · Laravel · Symfony.
- **Picked:** Laravel 13 (current major), PHP 8.4.
- **Why:** we use the framework for everything it already does well, instead of rebuilding it  
ourselves in plain PHP. That keeps our own code focused on the one thing the assignment is really  
about — the basket rules.

  What Laravel gives us, and what we would otherwise have to build and test by hand:
  | Need | What Laravel provides | Plain PHP would need |
  |------|-----------------------|----------------------|
  | Routing | `routes/api.php`: `Route::post('/basket/quote', …)` | Parsing the URL and method, a router, 404/405 handling |
  | Input validation | Form Requests: declarative rules, automatic 422 JSON with per-field messages | Hand-written checks and error formatting for every field |
  | Database schema | Migrations: versioned, reversible table definitions (`migrate`, `migrate:fresh`) | SQL scripts and our own tracking of which ran |
  | Data access | Eloquent: models, relationships, query scopes, eager loading | PDO queries and mapping rows to objects by hand |
  | Type conversion | Casts: dollars in the database ⇄ `Money` in cents, string ⇄ `OfferType` enum, on every read and write | Converting values by hand at every query |
  | Test and demo data | Seeders and model factories | Fixture scripts |
  | Dependency injection | The service container builds controllers and services and passes their dependencies automatically | Wiring every object by hand, or adding a DI library |
  | JSON responses | API Resources: one class decides the shape of each response | `json_encode` calls with hand-built arrays |
  | Error handling | One exception handler; JSON errors for `/api/*` with one line of config | try/catch in every endpoint |
  | Logging | Monolog channels, log levels, shared context per request (see [09-logging.md](09-logging.md)) | A logger and file rotation |
  | Configuration | `.env` + `config/` files, per-environment settings (dev, testing, e2e) | Loading and validating environment variables |
  | Testing | HTTP test helpers (`postJson`, `assertJsonPath`), `RefreshDatabase`, Pest integration | A test harness that boots the app and resets the database |
  | Developer tools | `artisan serve`, `tinker`, `migrate`, `db:seed` | Separate scripts for each |

  Our own code then stays small: the basket rules (D3) plus thin glue that uses the features above.

## D2 — Frontend: standalone app in the same repo

- **Options:** (A) React inside Laravel via Laravel's Vite plugin · (B) standalone Vite app.
- **Picked:** B — `backend/` and `frontend/` as separate projects in one repository.
- **Why:**
  - *Security:* equal for this proof of concept (no login). In production, serving both from one
  domain through a reverse proxy (`/` → static React files, `/api` → Laravel) gives the same
  protection as A, without CORS or cross-site cookie setup.
  - *Maintainability:* separate dependency trees; a React upgrade never touches PHP. One repo still
  lets a change that touches both ship in one PR.
  - *Readability:* the folder structure *is* the architecture; the API is the only way in.
  - *Cost:* a 5-line Vite dev proxy, trimming Laravel's default frontend files, one root start script.

## D3 — Code structure: Laravel defaults + one `app/Basket/` folder

- **Options:** (1) framework-free domain in `app/Domain` + converters + architecture test ·
(2) separate Composer package · (3) Laravel-native: standard folders, pricing in `app/Basket/` ·
  (4) a generic `app/Business/` folder.
- **Picked:** 3.
- **Why:** with all data in the database (D4), a framework-free domain needs a second copy of every
model plus converters — extra files that add no value here. The Laravel-native layout is what a
Laravel reviewer expects. We still get dependency injection and the strategy pattern, and unit tests
still need no database (Eloquent models can be created in memory without saving).
- **Trade-off accepted:** the pricing classes use Eloquent models. Extracting them later is possible
if pricing ever has to run outside Laravel.
- **Shape (after Hanna's review):** one **flat** folder of 7 files — `Basket`, `BasketFactory`,
  `Money`, `DeliveryRule`, `TieredDelivery`, `OfferRule`, `BuyOneGetOneDiscounted`. No subfolders;
  controllers sit directly in `app/Http/Controllers/`. An earlier draft had 12 files in three
  subfolders; the extra classes (`ProductCatalogue`, `BasketLine`, `BasketQuote`,
  `AppliedDiscount`, a custom exception) were folded into the `Basket` — same rules, less to read.
- **Why `Basket`, not `Business`:** a folder named after *what the code does* stays focused as the
  app grows (a later `Checkout/` gets its own folder); a folder named after a *kind* of code
  (`Business`, `Services`, `Helpers`) tends to become a catch-all. The namespace also reads
  naturally: `App\Basket\Money`.

## D4 — Everything in the database

- **Options:** (1) products in DB, delivery and offers in config · (2) everything in DB · (3) no DB.
- **Picked:** 2.
- **Why:** the business can change prices, delivery tiers and offer settings without a code change or
a deploy. The brief says Acme is "experimenting with special offers", so being able to change and
switch offers fast matters.
- **Trade-off accepted:** about 1 to 1.5 hours more work (three tables, models, seeders) and more
input to validate. A *new kind* of offer (for example "3 for 2") still needs a new class.

## D5 — Offer table: typed columns

- **Options:** `type` + JSON `params` · typed columns (`product_id`, `discount_percent`, …).
- **Picked:** typed columns.
- **Why:** each setting is a real column with a real type and a foreign key, it is easy to read in
any DB tool, and there is no JSON to validate. (SQLite does not enforce ranges such as "1–100", so
the offer class checks that itself when it is built.)
- **Trade-off accepted:** a future offer kind with different settings needs a migration that adds
columns.

## D6 — Per-client delivery rates: not built, no room made

- **Context:** special clients may one day get their own delivery rates.
- **Options:** build it now · design the schema and interfaces so it slots in later · neither.
- **Picked:** neither.
- **Why we picked it:** the brief does not ask for customers or per-client pricing. Building it adds
customers, a customer selector, fallback rules and tests (about 1.5 hours) for a feature nobody
asked for. Even "making room" means guessing at a shape (a column? a price-list table? a rule
resolver?) before we know the real requirement — and a wrong guess is harder to undo than no guess.
Keeping it simple keeps the code honest about what it does today.
- **How it would be added later:** a `customer_id` (or price-list) relation on `delivery_tiers`, and
the code that loads tiers picks the customer's tiers with the default as a fallback. Because the
delivery rule is a strategy behind an interface (D18), the `Basket` would not change.

## D7 — API style: stateless quote

- **Options:** stateless quote · stored baskets on the server (`baskets` + `basket_items` tables, IDs).
- **Picked:** stateless.

**What "stateless" means here.** The server remembers nothing about a shopper between requests.
The *browser* owns the basket (which products, how many). Each time the basket changes, the browser
sends the whole list of codes and the server answers "this is what that basket costs right now":

```
Browser keeps:  { R01: 2, B01: 1 }
       │  POST /api/basket/quote  {"codes": ["R01","R01","B01"]}
       ▼
Server:  load rules from DB → new Basket → add() ×3 → total → reply → forget everything
```

**How it affects the project:**

| Area | Effect |
|------|--------|
| Database | Only read, never written by shoppers. No basket tables, no clean-up job for abandoned baskets. |
| Correctness | Every quote uses the *current* prices, tiers and offers. A basket can never show a stale price. |
| Scaling | Any server can answer any request — no sticky sessions, no shared session store. |
| Security | No basket IDs to guess or steal; a request can only price products, never read someone else's basket. |
| Testing | Each request is independent: same codes in → same quote out. Easy to test and to reproduce from a log line. |
| Brief fit | Maps directly onto the required interface: build the `Basket` with its rules, `add()` each code, call `total()`. |
| Persistence | The basket survives a page refresh because the browser saves it locally (see [D29](#d29--basket-saved-in-the-browser)). It does **not** follow the shopper to another device — that would need accounts and server-side baskets, which the brief doesn't ask for. |
| Cost | Each change resends the full list (at most 100 short codes — negligible). |

## D8 — Rounding: once per offer, never per item

- **The constraint:** the brief's own answer for `R01, R01` is $54.37, which means half of $32.95
  ($16.475) must be charged as $16.47. Some rounding is unavoidable, and the brief says the half cent
  goes to the shopper.
- **The concern:** "lost cents" — every rounding gives a fraction of a cent away.
- **Options compared** (4 red widgets = 2 half-price items):

  | Option | Charged for the 2 half-price items | Lost | Matches the brief? |
  |--------|------------------------------------|------|--------------------|
  | A. Round each half-price item down | 1647 + 1647 = 3294 | **1¢** (½¢ per pair, growing with the basket) | ✅ |
  | **B. Add the exact half-prices, round down once per offer** | 1647.5 + 1647.5 = 3295 | **0¢** — and never more than ½¢ per offer per basket | ✅ |
  | C. Round half up | 1648 per item | 0¢, but the shopper pays the half cent | ❌ example 2 becomes $54.38 |

- **Picked:** B.
- **Why:** it loses the least money possible while still producing every total the brief expects.
  Each offer gives away at most half a cent per basket, no matter how many pairs. All amounts shown
  are still whole cents, and the discount is one line, so the receipt always adds up exactly.
- **How:** `discounted = price × pairs × (100 − X)%`, rounded down once:
  `Money::times(pairs)->percentage(100 − X)`; the saving is `price × pairs − discounted`.
  Integer arithmetic only — `intdiv(cents × percent, 100)`.

## D9 — Offer repetition: every pair

- **Picked:** 4 reds → 2 at half price; 3 reds → 1.
- **Why:** this is how "buy one, get one" offers usually work, and it matches example 4.

## D10 — Money: own value object

- **Options:** own `Money` class · `brick/money` library · plain integers.
- **Picked:** own class (~40 lines, immutable, integer cents).
- **Why:** shows the modelling directly; impossible to mix cents with dollars or add a price to a
quantity; nothing hidden in a library.

## D11 — PHP tests: Pest

- **Why:** the usual choice in Laravel teams; `it()` / `expect()` reads like the Jest/Vitest already
familiar from TypeScript; it runs on PHPUnit underneath.

## D12 — Frontend tests: Vitest + Testing Library + Playwright

- **Why:** component tests (API mocked) give fast, precise feedback; one end-to-end suite proves the
two halves work together by checking the four example totals in a real browser.

## D13 — Unknown product codes: 422

- **Why:** a Form Request validates codes against the `products` table and returns a clear error.
The `Basket` also throws an `InvalidArgumentException` ("Unknown product code") if it is ever given a bad code — that can only
happen through a programming error, so it surfaces as a 500 and is not specially rendered (D21).

## D14 — UI actions: add, change quantity, clear

- **Why:** a shopper who mis-clicks can fix it. The PHP `Basket` stays add-only as the brief
requires, because the UI resends the full list of codes on every change.

## D15 — Styling: Tailwind CSS

- **Why:** quick to make clean and consistent, common in Laravel and React teams, no component
library to learn.

## D16 — CI: one workflow, three jobs

- **First plan:** one workflow per folder with path filters.
- **Picked:** one `.github/workflows/ci.yml` with `backend`, `frontend` and `e2e` jobs, running on
every PR and on pushes to `main` (D21).
- **Why:** one file to read; and with path filters, a PR that only changes workflow files triggers
no checks at all. The full run takes a few minutes, so filtering saves little.

## D17 — Git flow

- **Options:** merge commits (every small commit lands on `main`) · rebase and merge · **squash and
  merge** (each PR lands on `main` as one commit).
- **Picked:** a branch and PR per step (see [plan](../README.md#delivery-plan--one-pr-at-a-time)), small
  conventional commits inside the PR (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `ci:`,
  `refactor:`), and **squash and merge** into `main`.
- **Why squash and merge:**
  - **One PR = one commit = one version of `main`.** Every commit on `main` is a complete, reviewed,
    CI-green change, so every point in the history is a version you can release.
  - **Reverting is one reliable action.** If something fails after a merge, we revert the whole PR
    (`git revert <sha>` or GitHub's "Revert" button) and are back on the previous known-good version —
    instead of digging through old commits to work out which small change broke it, under pressure.
  - **Fewer human errors.** No partial reverts, no half-merged features, no "revert these three commits
    but not that one". Releases and rollbacks always move in whole, tested versions.
- **Where the detail lives:** the small commits and their messages stay visible on each pull request
  on GitHub, and the squash commit's message lists them, so the reasoning is still there when needed.
- **Trade-off accepted:** `git blame` and `git bisect` on `main` point at a whole PR rather than one
  small commit — so PRs are kept small and single-topic.

## D18 — The clean-code bar

The code must be readable, maintainable, scalable, testable, reusable, and abstracted — but not too
abstracted. How each one is met is in
[03-architecture.md → Clean-code rules](03-architecture.md#clean-code-rules).

## D19 — At most one offer per product

- **Context:** with offers in the database, someone could add a second active offer for the same
product; both would apply, and the discount could even exceed the price.
- **Options:** one offer per product (unique index) · best offer wins · stack with a floor at zero.
- **Picked:** a unique index on `offers.product_id`.
- **Why:** the database itself refuses the conflicting row, so the pricing code needs no
conflict-resolution logic. To change a product's offer, edit its row.

## D20 — Empty basket costs $0.00

- **Context:** read literally, "orders under $50 cost $4.95" charges delivery on an empty basket.
- **Picked:** an empty basket's total is $0.00 — there is nothing in it yet, so nothing to charge or
deliver.
- **How:** `Basket::delivery()` returns zero when the basket is empty. The API accepts an empty
`codes` list and returns all zeros. The UI shows "Your basket is empty" without calling the API,
and tells the shopper up front how delivery works — e.g. "Delivery: $4.95 under $50 · $2.95 under
$90 · free from $90" — built from the delivery tiers in the database. Delivery is charged as soon
as something is added.

## D21 — Cuts from the independent review

An independent review (using the over-engineering check from the monorepo's review guides) proposed
four cuts; all were accepted:

| Cut | Why |
|-----|-----|
| `OfferRuleFactory` folded into a private `BasketFactory::ruleFor()` method | A class, a test and an injection for a one-line `match` didn't pay for themselves. Adding an offer kind is still: enum case + class + one `match` arm. |
| No custom 422 rendering for the Basket's unknown-code exception | Validation already rejects unknown codes; the extra mapping could never run. |
| One `ci.yml` instead of three path-filtered workflows | See D16. |
| No temporary `/api/health` route | The proxy is checked with `/api/products` instead. *(The review also suggested dropping `BasketFactoryTest`; when building PR-04 we kept a small one after all — without it `BasketFactory` would have no test until PR-05. It covers the seeded data, inactive offers, a changed delivery tier and every `OfferType`.)* |

## D22 — Run natively, one command at a time

- **Options:** native + scripts · Docker · both.
- **Picked:** native (PHP 8.4, Composer, Node 22) with root scripts that work on Windows, macOS and
Linux: `npm install` → `npm run setup` → `npm run dev`.
- **One command for both servers:** `npm run dev` (root) uses
[`concurrently`](https://www.npmjs.com/package/concurrently) to start `php artisan serve` and
`vite` side by side in one terminal, with coloured `[api]` / `[web]` prefixes; `Ctrl+C` stops both.
It adapts to the OS because npm runs scripts in the platform's own shell (cmd on Windows, sh on
macOS/Linux) and the scripts avoid shell-specific syntax — no `&&`-chains with `cd`, no `cp`,
`rm`, `touch` or `export`. Paths are passed as arguments (`--prefix frontend`, `php backend/artisan`),
and files are created with small `php -r` one-liners.
- **Why:** no Dockerfiles to write and debug; PHP and Node are what a PHP/React reviewer already has.

## D23 — Repo name: `acme-widget-basket`

- **Why:** a neutral public name; the hiring company's name does not appear in public search results.
The local folder name doesn't matter.

## D24 — Design and plan public, discussion log local

- **Picked:** `docs/design/` and `docs/plan/` are pushed; `docs/discussion-log.md` is git-ignored and
stays on the author's machine.
- **Why:** the decisions and diagrams show the engineering thinking the brief asks for; the raw
discussion is personal working notes.

## D25 — Frontend HTTP: Axios, in `src/api/`

- **Options:** plain `fetch` · Axios · TanStack Query.
- **Picked:** Axios, with every backend call inside `frontend/src/api/`.
- **Why Axios over** `fetch`**:**
  | Advantage | Axios | `fetch` |
  |-----------|-------|---------|
  | One shared configuration | `axios.create({ baseURL, headers, timeout })` once; every call inherits it | Repeat options on every call, or write a wrapper |
  | Errors | Any non-2xx status rejects the promise; `axios.isAxiosError(e)` gives typed access to `e.response.status` and the 422 field errors | A 404 or 500 still *resolves*; every call must check `response.ok` by hand |
  | Timeouts | `timeout: 10_000` — a hung server can't freeze the basket forever | No timeout by default; needs `AbortSignal.timeout()` on each call |
  | JSON | Request bodies serialised and responses parsed automatically | `JSON.stringify` / `await res.json()` every time |
  | Interceptors | One place to add the request ID header, log failures, and later attach auth tokens | Must wrap every call |
  | Cancellation | Accepts an `AbortController` `signal`, same as `fetch` | Same |

  **Security — what is and isn't true.** Axios is not "more secure" than `fetch` by itself; both are
  HTTP clients in the same browser sandbox. What Axios adds is safer *defaults and hooks*:
  - **CSRF protection built in:** Axios reads Laravel's `XSRF-TOKEN` cookie and sends it back as the
  `X-XSRF-TOKEN` header on same-origin requests automatically. We don't need it today (no login,
  no cookies), but it is exactly what Laravel expects the day authentication is added.
  - **Timeouts and size limits** stop a slow or misbehaving server from hanging the UI.
  - **Interceptors** give one audited place for headers and tokens, instead of scattered calls.
  - The trade-off: Axios is a third-party dependency, so it must be kept updated (it has had
  security fixes before, e.g. 1.6.0); `npm install` reports known vulnerabilities, and Dependabot
    or an `npm audit` CI step would be the next step in a real project.

  Components and hooks never import Axios — only `src/api/` does — so the HTTP library could be
  swapped by touching one folder.

## D26 — API mocks in component tests: `vi.mock`

- **Options:** `vi.mock` the `src/api` module · MSW (intercepts network requests).
- **Picked:** `vi.mock`.
- **Why:** components only talk to `src/api/`, so replacing that module with fakes is enough; nothing
extra to set up. End-to-end tests cover the real network path.

## D27 — No static analysis tool

- **Options:** Larastan (PHPStan for Laravel) at level 6 · none.
- **Picked:** none.
- **Why:** it would add complexity for little gain here: another tool to configure, a config file,
a baseline of warnings to manage, and Laravel-specific "magic" (facades, Eloquent attributes) that
needs the Larastan extension to understand. `declare(strict_types=1)`, typed properties and return
types, Pint and the test suite cover the same ground for a project this size. Worth adding once the
codebase or the team grows.

## D28 — JSON field names: `snake_case`

- **Why:** Laravel's convention (`unit_price`, `line_total`); the TypeScript types in `src/api/`
mirror it exactly, so there is no mapping layer to maintain.

## D29 — Basket saved in the browser

- **Context:** a visitor who refreshes the page or comes back later should find their basket again,
without logging in.
- **Picked:** the frontend saves the basket in `localStorage`, with a time-to-live (TTL).
- **What is saved:** only product codes and quantities, plus when it was saved —
`{ "version": 1, "items": { "R01": 2 }, "saved_at": "2026-11-28T10:00:00Z" }`.
**Never prices or totals:** on load, the basket is re-quoted by the API, so the shopper always
sees current prices (D7).
- **Limits:**
  - expires **7 days** after it was last changed — an expired basket is discarded on load;
  - at most 100 items (same as the API);
  - codes that no longer exist in the catalogue are dropped when the products load;
  - anything unreadable (edited by hand, old `version`) is discarded instead of crashing the page.
- **Where:** one module, `src/lib/basketStorage.ts`, used only by `useBasket()`.
- **Trade-off:** per browser and per device; clearing site data clears the basket.

## D30 — Logging

- **Picked:** structured logs we can search while testing and debugging. Details in
[09-logging.md](09-logging.md).
- **Why:** when a total looks wrong, one log line per quote shows exactly which codes came in, which
delivery tier and offers applied, and what was returned — enough to reproduce the bug in a test.

## D31 — API shape: single-purpose reads, one calculation

- **Options:**
  - A. Single-purpose read endpoints (`GET /products`, `GET /delivery-tiers`, `GET /offers`) plus
    one `POST /basket/quote` that does the whole price calculation.
  - B. Also split the calculation: `/basket/subtotal`, `/basket/discount`, `/basket/delivery`,
    `/basket/total`.
- **Picked:** A.
- **Why:**
  - Each *read* has one job and fails on its own: if `/offers` breaks, products and prices still
    load; the UI just hides the offer badges.
  - The *calculation* is one chain — delivery depends on subtotal minus discount. Splitting it would
    either make the browser chain four calls (business rules leak into the frontend, four round trips
    per click, and a price could change between calls) or make each endpoint recompute everything
    anyway — so a bug would spread just as far.
  - Bugs are isolated *inside* the quote instead: each step is its own small method with its own
    tests, and the `basket.quoted` log line records every step (subtotal, each offer's discount,
    delivery, total) under one request ID (D30).
- Full reference: [06-api.md](06-api.md).

## D32 — Frontend linter: oxlint

- **Context:** the plan said ESLint, but the current Vite React TypeScript template (create-vite 9.4)
  ships **oxlint** instead, with its config already set up.
- **Picked:** keep oxlint.
- **Why:** it is the template's default (nothing to add or configure), runs in milliseconds, and
  covers the same correctness rules for a project this size. `npm run lint` works the same either
  way, so CI and the README don't care which tool runs.
- **Would change if:** we needed an ESLint-only plugin (e.g. a specific React or accessibility rule
  set) — then swapping the `lint` script is one dev dependency and one config file.

## D33 — Money in the database: dollars

- **First version:** amounts stored as integer cents (`3295`), the usual choice in payment systems.
- **Hanna's review:** in a database viewer `495` doesn't read as money. Store dollars instead
  (`4.95`), accepting the floating-point risk.
- **Picked:** dollar columns — `decimal(8, 2)` for `products.price`, `delivery_tiers.min_order_total`
  and `delivery_tiers.cost` — so the data reads naturally in any DB tool.
- **How the float risk is contained:** the calculations don't change. `MoneyCast` converts each value
  to whole cents **once, at the database boundary**, by reading it as **text** — never by float maths
  (1.15 × 100 is 114.99999999999999 in floating point; "1.15" is simply 1 dollar 15 cents). More than
  two decimal places is refused rather than guessed at. A test round-trips every amount from $0.00 to
  $10,000.00 the way SQLite returns it (a 10-million-value check up to $100,000 also passed). *(First
  version multiplied by 100 and rounded; the review after submission showed sub-cent inputs rounded
  inconsistently — 4.955 → 496 but 1.005 → 100 — so it was replaced.)* Everything after that — subtotal, discounts, delivery, total — is exact integer arithmetic
  in `Money`, so the brief's totals can't drift.
- **Remaining trade-off:** SQLite stores `decimal` as a floating-point `REAL`, so a value written by
  hand with more than two decimals (e.g. `4.955`) is rounded to the cent when read. Prices with
  fractions of a cent aren't meaningful here.
- **The API sends dollars too** (D34): the same `"32.95"` format as the database.

## D34 — Money in the API: dollar strings

- **Context:** after D33, Hanna asked for the API to send dollars too, not cents.
- **Options:** a JSON number (`32.95`) · a string (`"32.95"`).
- **Picked:** a string with exactly two decimals — `"32.95"`, `"2.90"`, `"0.00"`.
- **Why:** a JSON number becomes a floating-point number in JavaScript and loses trailing zeros
  (`2.90` arrives as `2.9`). A string is exact and always displays correctly; the browser only adds the
  `$` sign. PayPal and many other money APIs send amounts this way.
- **How:** the server still calculates in whole cents; API resources call `Money::toDollars()` when
  writing the JSON. The database uses the same format, through the same method (D33), so there is one
  conversion in each direction: `Money::ofDollars()` and `Money::toDollars()`.

---

## Open questions

Raised in the review of this document. Nothing here is changed until answered.

| # | Question | Status |
|---|----------|--------|
| Q12 | Basket time-to-live in the browser | ✅ 7 days → D29 |
| Q13 | Rounding: avoid "lost cents" | ✅ Option B, round once per offer → D8 |
| Q14 | Simpler backend structure | ✅ flat `app/Basket/`, 7 files → D3 |
| Q15 | One quote endpoint vs several single-purpose endpoints | ✅ Option A → D31 |
| Q16 | Abstraction decisions | ✅ Explained in [03-architecture.md](03-architecture.md#abstraction-decisions); no changes requested |
