# 3. Architecture

## The big picture

```mermaid
flowchart LR
    shopper([Shopper])
    subgraph browser [Browser]
        ui[React + TypeScript UI<br/>frontend/]
    end
    subgraph server [Laravel 13 API — backend/]
        api[HTTP layer<br/>routes · controllers · requests · resources]
        pricing[Basket logic<br/>app/Basket/]
        models[Eloquent models<br/>app/Models/]
    end
    db[(SQLite<br/>products · delivery_tiers · offers)]

    shopper --> ui
    ui -- "GET /api/products<br/>POST /api/basket/quote" --> api
    api --> pricing
    pricing --> models
    models --> db
```

- **React never calculates prices.** It shows products, keeps the list of codes the shopper picked,
  and displays the quote the API returns. The PHP side is the single source of truth for money.
- **The server keeps no basket.** Each quote request builds a fresh `Basket` from the current
  database rows, adds the codes, and returns the breakdown (decision D7).

## Repository layout

```
thrivecart-acme-widget/
├── backend/                     Laravel 13 API (standard Laravel structure)
│   ├── app/
│   │   ├── Basket/              ← ALL business logic: 7 files, no subfolders
│   │   ├── Casts/               MoneyCast (DB dollars ⇄ Money in cents)
│   │   ├── Enums/               OfferType
│   │   ├── Http/                Controllers, Requests, Resources, Middleware
│   │   ├── Models/              Product, DeliveryTier, Offer
│   │   └── Providers/
│   ├── database/                migrations, seeders, factories
│   ├── routes/api.php
│   └── tests/                   Unit/ (no DB) · Feature/ (HTTP + DB)
├── frontend/                    Vite + React + TypeScript + Tailwind
│   ├── src/                     api/ · hooks/ · components/ · lib/ (production code only)
│   └── tests/                   Vitest tests, mirroring src/ (like backend/tests/)
├── e2e/                         Playwright tests across the whole stack
├── docs/                        this design and plan
├── .github/workflows/ci.yml     backend · frontend · e2e jobs
├── package.json                 root scripts: setup, dev, test, e2e
└── README.md
```

## Backend layers

Each layer only talks to the layer below it.

```mermaid
flowchart TB
    subgraph http [HTTP layer — thin, no business rules]
        route[routes/api.php]
        req[QuoteBasketRequest<br/>validates input → 422]
        ctrl[BasketQuoteController<br/>ProductController]
        res[BasketQuoteResource<br/>ProductResource<br/>shapes the JSON]
    end
    subgraph pricing [Basket logic — app/Basket]
        factory[BasketFactory<br/>loads rows, builds a Basket]
        basket[Basket<br/>add · total · quote]
        rules[DeliveryRule · OfferRule<br/>strategies]
        money[Money]
    end
    subgraph data [Data]
        models[Product · DeliveryTier · Offer<br/>Eloquent models]
        db[(SQLite)]
    end

    route --> req --> ctrl
    ctrl --> factory --> basket
    basket --> rules
    basket --> money
    factory --> models --> db
    ctrl --> res
```

| Layer | Knows about | Never does |
|-------|-------------|------------|
| HTTP | the request, the `BasketFactory`, resources | price anything |
| Pricing | models (as data), `Money`, strategies | read the request, write JSON |
| Data | the database | calculate prices |

## A quote request, step by step

```mermaid
sequenceDiagram
    autonumber
    participant UI as React UI
    participant R as QuoteBasketRequest
    participant C as BasketQuoteController
    participant F as BasketFactory
    participant DB as Database
    participant B as Basket
    participant J as BasketQuoteResource

    UI->>R: POST /api/basket/quote {"codes": ["R01","R01"]}
    R->>DB: do all codes exist?
    alt an unknown code
        R-->>UI: 422 {"message": ..., "errors": {...}}
    end
    R->>C: validated codes
    C->>F: make()
    F->>DB: products, delivery tiers, active offers
    F->>B: new Basket(products, deliveryRule, offerRules)
    loop each code
        C->>B: add(code)
    end
    C->>J: new BasketQuoteResource(basket)
    J->>B: lines(), discounts(), subtotal(), discount(), delivery(), total()
    J-->>UI: 200 {"data": {..., "total": 5437}}
```

## How dependency injection is used

Laravel's service container builds objects and passes them their dependencies through the
constructor. Nothing reaches out for its own dependencies.

| Class | Receives (injected) | Built by |
|-------|---------------------|----------|
| `BasketQuoteController::__invoke()` | `QuoteBasketRequest`, `BasketFactory` (method injection) | Laravel container (automatic) |
| `BasketFactory` | nothing (it reads the models) | Laravel container (automatic) |
| `Basket` | the products, `DeliveryRule`, `OfferRule ...$offers` | `BasketFactory` |
| `TieredDelivery` | the delivery tier rows | `BasketFactory` |
| `BuyOneGetOneDiscounted` | the product, discount percent and name | `BasketFactory::ruleFor()` |

Because the `Basket` receives its rules instead of loading them, a unit test can hand it any rules it
wants — no database, no Laravel boot.

`AppServiceProvider` needs no bindings: every class the container builds is a concrete class it can
build on its own. We only add a binding if we ever need to choose between implementations.

## Clean-code rules

How each of the six goals is met in practice.

| Goal | What we do |
|------|------------|
| **Readable** | Laravel's standard folders, so a Laravel developer knows where everything is. Names say what things are (`TieredDelivery`, `BuyOneGetOneDiscounted`). Small classes (most under 60 lines), one job each. Comments explain *why* (e.g. the rounding rule), never *what*. |
| **Maintainable** | Each rule in one place: delivery logic only in `TieredDelivery`, the offer only in its class. Business numbers live in the database, not in code. Strict types, readonly properties and `final` classes so behaviour can't drift. |
| **Scalable** | A new offer kind = one new class + one enum case + one `match` arm in `BasketFactory`; nothing else changes. Stateless API, so any number of servers can answer quotes. A quote costs five small queries no matter how many items are in it (one for validation, four to build the basket). |
| **Testable** | Pricing classes receive their dependencies, so unit tests pass in-memory models and need no database. The HTTP layer is covered by feature tests; the whole stack by Playwright. |
| **Reusable** | `Money` and the strategies don't know about HTTP. `BuyOneGetOneDiscounted` works for any product and any percent (50% = half price, 100% = free). The `Basket` can be used from a controller, a console command or a test. |
| **Balanced abstraction** | See [Abstraction decisions](#abstraction-decisions) below. |

## Abstraction decisions

### What "abstraction" means here

An abstraction hides *how* something works behind a description of *what* it does. The most common
kind is an **interface** — exactly like a TypeScript `interface`:

```php
interface OfferRule                                   // TS: interface OfferRule {
{                                                     //       name(): string
    public function name(): string;                   //       discount(quantities: Record<string, number>): Money
    public function discount(array $quantities): Money; // }
}

final class BuyOneGetOneDiscounted implements OfferRule { /* the actual rule */ }
```

The `Basket` only knows "I have some `OfferRule`s and I can ask each one for a discount". It never
knows *which* offers exist. That's the **strategy pattern**: the rule is a plug-in.

### Every abstraction has a price

| Benefit | Cost |
|---------|------|
| Swap or add behaviour without touching the code that uses it | One more file and one more name to learn |
| Tests can plug in a simple fake | To understand a call, a reader must jump from the interface to the real class |
| The calling code reads at a higher level ("apply the offers") | Abstractions nobody needs make code *harder* to follow, not easier |

So we don't add an abstraction "just in case". **Our rule:** an interface earns its place only if
the answer to at least one of these is **yes**:

1. Do we *already* have, or does the brief *explicitly expect*, more than one interchangeable version?
2. Does it hide something that changes for different reasons than the code using it?
3. Does it make an important test meaningfully simpler?

### The decisions, one by one

#### 1. Offers → interface `OfferRule` ✅

- **Rule check:** (1) yes — the brief says Acme is "experimenting with special offers", so new kinds
  (3-for-2, bundle deals, % off) are the *expected* next change; (2) yes — offers change for marketing
  reasons, the basket's arithmetic doesn't; (3) yes.
- **What it buys:** adding "3 for 2" is a new class that implements `OfferRule`. The `Basket`, the
  API and the UI don't change. This is the extensibility the brief grades.
- **Without it:** the `Basket` would hold an `if/else` (or `switch`) per offer kind that grows with
  every experiment — the opposite of what the brief asks for.

#### 2. Delivery → interface `DeliveryRule` ✅

- **Rule check:** (1) partly — today there is one kind (tiers by order value), but the brief says the
  basket is initialised with "delivery charge rules", i.e. delivery is a *rule passed in*, which is
  exactly a strategy; (2) yes — delivery pricing is a business lever changed independently of the
  basket; (3) yes — a basket test can pass a one-line "always $5" rule and test the basket's
  arithmetic without caring about tiers.
- **Honest note:** this is the weaker of the two. If you only count implementations, there is one. We
  keep it because the brief explicitly asks for delivery rules to be passed in, and it costs one small
  file.
- **Example of a second kind it allows:** "free delivery on Fridays" or "flat $3.95 for members" — a
  new class, no change to the `Basket`.

#### 3. `Basket` → concrete class ❌ (no interface)

- **Rule check:** (1) no — there is one basket and no second kind is foreseen; (2) no — the basket *is*
  the thing using the rules; (3) no — tests use the real basket.
- **Without the interface:** the controller and tests use `Basket` directly; one less file and one
  less jump when reading.
- **Would change if:** we needed a second, different kind of basket (e.g. a B2B basket with quotes and
  approvals).

#### 4. `Money` → concrete value object ❌ (no interface)

- **Why it is still an abstraction:** `Money` hides *integer cents* behind a type. Nobody can add a
  price to a quantity, pass dollars where cents are expected, or accidentally use floats. It's the
  same idea as a branded type in TypeScript (`type Cents = number & { __brand: 'cents' }`), but
  enforced at runtime.
- **Why no interface:** a value has one correct behaviour — there is no "other kind" of addition.
- **Would change if:** we needed several currencies (then `Money` would gain a currency field, still
  without an interface).

#### 5. `BasketFactory` → concrete class ❌

- **Its job:** the *only* place that reads products, delivery tiers and offers from the database and
  turns them into a ready `Basket`. This keeps database access out of the `Basket` (so the `Basket`
  can be unit-tested without a database) and out of the controller (which stays tiny).
- **Why no interface:** there is one way to build a basket. The pricing rules are already pluggable
  (decisions 1 and 2); the factory doesn't need to be.
- **Would change if:** baskets had to be built from another source too (e.g. a CSV import, or
  per-customer price lists — decision D6).

#### 6. Data access → Eloquent models directly, no repository layer ❌

- **The alternative:** a `ProductRepository` interface with an `EloquentProductRepository`
  implementation, used instead of `Product::all()`.
- **Why not:** Eloquent already *is* the data-access abstraction — it hides SQL and the database
  engine (SQLite today, MySQL tomorrow, with no code change). A repository on top would wrap one
  abstraction in another: more files, same capabilities. It's a common source of "Laravel
  over-engineering" that reviewers notice.
- **Testability is not lost:** unit tests build models in memory (`new Product([...])`) without a
  database; feature tests use a real in-memory SQLite database.
- **Would change if:** data came from somewhere Eloquent can't reach (an external product API).

#### 7. No "service" or "action" layer between controller and basket ❌

- **The alternative:** a `BasketService::quote(array $codes)` that the controller calls.
- **Why not:** the controller's whole job is three lines — build the basket, add the codes, return
  the resource. A service would be a fourth file that just forwards the same three lines.
- **Would change if:** the same "quote" flow were needed from several places (a CLI command, a queue
  job), at which point it moves into one reusable class.

#### 8. Laravel's HTTP pieces → used as designed

`FormRequest` (validation), API `Resource` (JSON shape), thin controllers, middleware (request ID).
These are Laravel's own abstractions; we use them exactly as intended and add none of our own.

#### 9. Frontend → module boundaries, not interfaces

| Boundary | What it hides | Why |
|----------|---------------|-----|
| `src/api/` | Axios, URLs, headers, error formats | Components never know HTTP exists; swapping Axios touches one folder; tests `vi.mock` one module (D25, D26) |
| Hooks (`useBasket`, `useQuote`, …) | State, requests, `localStorage` | Components stay simple and only display props |
| `useApiResource` | Loading / success / error state | Written once instead of three times |
| Components | Nothing — they only display | Easy to read, easy to test |

No TypeScript interfaces with multiple implementations, no dependency-injection container, no state
library (Redux, Zustand) — React's own hooks and context cover a single-page basket.

### Summary

| | Abstraction | Kind | Why |
|---|-------------|------|-----|
| ✅ | `OfferRule` | interface (strategy) | New offer kinds are expected |
| ✅ | `DeliveryRule` | interface (strategy) | The brief passes delivery rules in; easy fakes in tests |
| ✅ | `Money` | value object | Makes money mistakes impossible |
| ✅ | `BasketFactory` | one class | Keeps database access in one place |
| ✅ | `src/api/` and hooks | module boundaries | Keep HTTP and state out of components |
| ❌ | interface for `Basket`, `Money`, `BasketFactory` | — | Only one version will ever exist |
| ❌ | repositories | — | Eloquent already is the data-access layer |
| ❌ | service / action classes | — | Would only forward three lines |
