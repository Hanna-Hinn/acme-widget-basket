# PR-03 — Database: schema, models, seeds

| | |
|---|---|
| **Branch** | `feat/database` |
| **Depends on** | PR-01 |
| **Estimate** | 30 min |
| **Goal** | The three tables, their Eloquent models with casts, factories for tests, and seeders with the brief's data. Design: [04-data-model.md](../design/04-data-model.md). |

`Money` is needed by `MoneyCast`, so this PR adds `app/Basket/Money.php` with its unit tests first.
The rest of the basket logic comes in PR-04.

## Flow

```mermaid
flowchart TD
    a[Money value object<br/>test first] --> b[MoneyCast]
    b --> c[OfferType enum]
    c --> d[Migrations:<br/>products → delivery_tiers → offers]
    d --> e[Models with casts,<br/>relations, active scope]
    e --> f[Factories]
    f --> g[Seeders, idempotent]
    g --> h[Feature tests:<br/>seeding, casts, scope]
```

## Steps

### 1. `Money` (test first)

Write `tests/Unit/Basket/MoneyTest.php`, watch it fail, then write `app/Basket/Money.php`.
Cases: `ofCents`, `zero`, `add`, `subtract`, `times`, `percentage` rounds down, `isAtLeast`, refuses
negative amounts.

### 2. `MoneyCast`

`app/Casts/MoneyCast.php` implementing `CastsAttributes`: dollars (e.g. `32.95`) → `Money` in cents on read, **rounding** to the nearest cent; `Money` →
a dollar string such as `"32.95"` on write (also accepts plain dollar numbers, for readable seeders).

### 3. `OfferType` enum

`app/Enums/OfferType.php`: `case BuyOneGetOneDiscounted = 'buy_one_get_one_discounted';`

### 4. Migrations

| Migration | Columns |
|-----------|---------|
| `create_products_table` | `code` unique, `name`, `price` decimal(8,2) dollars (D33) |
| `create_delivery_tiers_table` | `min_order_total` decimal(8,2) unique, `cost` decimal(8,2) — dollars (D33) |
| `create_offers_table` | `name`, `type`, `product_id` FK cascade **unique** (one offer per product, decision D19), `discount_percent` unsigned tinyint, `is_active` bool default true |

### 5. Models

`Product`, `DeliveryTier`, `Offer` — each `final`, with `$fillable`, `casts()`, relationships, and
`Offer::scopeActive()`.

### 6. Factories and seeders

- `ProductFactory`, `DeliveryTierFactory`, `OfferFactory`.
- `ProductSeeder`, `DeliveryTierSeeder`, `OfferSeeder` using `updateOrCreate` (keys: `code`,
  `min_order_total`, `product_id`), called from `DatabaseSeeder`.
- Models declare `$fillable` (not a partial `$guarded`) so they can be built in memory in unit tests
  without a database.

### 7. Tests

- `tests/Feature/Database/SeedersTest.php`: seeding twice → 3 products, 3 tiers, 1 offer; values match the brief.
- `tests/Feature/Database/ModelsTest.php`: `price` comes back as `Money`; `type` as `OfferType`;
  `Offer::active()` excludes inactive rows; inserting a second offer for the same product throws a
  unique-constraint error.

## Commits

- `feat(pricing): add Money value object`
- `feat(db): add MoneyCast and OfferType enum`
- `feat(db): add products, delivery_tiers and offers tables`
- `feat(db): add Eloquent models, factories and seeders`
- `test(db): cover seeders, casts and the active scope`

## Done when

- [ ] `php artisan migrate:fresh --seed` works on a clean SQLite file
- [ ] all tests pass in CI
