# 4. Data model

All business data lives in the database (decision D4): products, delivery tiers and offers.
The database is SQLite — one file, Laravel's default, nothing for a reviewer to install.

## Tables

```mermaid
erDiagram
    PRODUCTS ||--o{ OFFERS : "is discounted by"

    PRODUCTS {
        bigint id PK
        string code UK "R01, G01, B01"
        string name "Red Widget"
        decimal price "dollars, e.g. 32.95"
        timestamp created_at
        timestamp updated_at
    }

    DELIVERY_TIERS {
        bigint id PK
        decimal min_order_total UK "dollars, inclusive lower bound"
        decimal cost "dollars"
        timestamp created_at
        timestamp updated_at
    }

    OFFERS {
        bigint id PK
        string name "shown to the shopper"
        string type "OfferType enum value"
        bigint product_id FK,UK "one offer per product"
        int discount_percent "1 to 100"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
```

### `products`

| Column | Type | Rules |
|--------|------|-------|
| `code` | string | unique, e.g. `R01` |
| `name` | string | |
| `price` | decimal(8, 2) | in **dollars**, e.g. `32.95` |

#### Why both an `id` primary key and a unique `code`?

They do two different jobs:

| | `id` (primary key) | `code` (unique key) |
|---|---|---|
| **Is** | A meaningless number the database assigns: 1, 2, 3 | The business's name for the product: `R01` |
| **Used by** | The database: foreign keys (`offers.product_id`) and joins | People and the API: the brief's `add('R01')`, the request body, the UI |
| **Can it change?** | Never | Yes — the business may rename `R01` to `RED-01` one day |

- **Relationships stay stable.** Offers point at `products.id`. If the business renames a code, one
  row changes and every offer still points at the right product. If offers pointed at the code,
  every related row would have to change too.
- **Small, fast keys.** Integer keys are compact and fast to join; Eloquent and Laravel's
  relationships, factories and `foreignId()` all assume an integer `id` by default.
- **The code is still guaranteed unique.** The unique index means two products can never share a
  code, and finding a product by code is fast (the index is used for the lookup).
- **Internal IDs stay internal.** The API only exposes `code`; database ids never leave the server,
  so clients can't guess or depend on them.

This "surrogate key + natural key" pattern is the Laravel default and the usual choice in
relational databases.

### `delivery_tiers`

Each row says "orders worth **at least** `min_order_total` pay `cost` for delivery". The tier with
the highest `min_order_total` that the order reaches wins.

| Column | Type | Rules |
|--------|------|-------|
| `min_order_total` | decimal(8, 2) | dollars, unique; one row **must** be 0 so every order has a tier |
| `cost` | decimal(8, 2) | dollars; 0 = free |

Why "at least" lower bounds instead of "under" upper bounds: the brief's last tier ("$90 or more")
has no upper limit. With lower bounds every tier is the same shape — no special "else" row, and
no `null` column.

### `offers`

| Column | Type | Rules |
|--------|------|-------|
| `name` | string | e.g. "Red Widget: buy one, get the second half price" |
| `type` | string | an `OfferType` enum value; today only `buy_one_get_one_discounted` |
| `product_id` | foreign key → `products.id`, **unique** | the product the offer applies to; cascade on delete; at most one offer per product (decision D19) |
| `discount_percent` | unsigned tiny integer | 1–100; 50 = half price, 100 = free |
| `is_active` | boolean | inactive offers are ignored when pricing |

Typed columns (decision D5): a new offer kind that needs different settings adds columns through a
migration.

## Seed data

| products | | |
|---|---|---|
| R01 | Red Widget | 32.95 |
| G01 | Green Widget | 24.95 |
| B01 | Blue Widget | 7.95 |

| delivery_tiers | |
|---|---|
| min_order_total 0.00 | cost 4.95 |
| min_order_total 50.00 | cost 2.95 |
| min_order_total 90.00 | cost 0.00 |

| offers | | | | |
|---|---|---|---|---|
| Red Widget: buy one, get the second half price | `buy_one_get_one_discounted` | R01 | 50 | active |

Seeders use `updateOrCreate` keyed on a natural key — `code` for products, `min_order_total` for
tiers, `product_id` for offers — so running `db:seed` twice never creates duplicates.

SQLite has no range checks (and ignores `unsigned`), so value rules (prices ≥ 0, percent 1–100) are
enforced in code: `Money` refuses negatives, the offer class checks its percent.

## Eloquent models

```mermaid
classDiagram
    class Product {
        +string code
        +string name
        +Money price
        +offers() HasMany
    }
    class DeliveryTier {
        +Money min_order_total
        +Money cost
    }
    class Offer {
        +string name
        +OfferType type
        +int discount_percent
        +bool is_active
        +product() BelongsTo
        +scopeActive(query)
    }
    class OfferType {
        <<enum>>
        BuyOneGetOneDiscounted = "buy_one_get_one_discounted"
    }
    class MoneyCast {
        +get(dollars) Money
        +set(Money money) dollars
    }
    Product "1" --> "*" Offer
    Offer --> OfferType
    Product ..> MoneyCast : price
    DeliveryTier ..> MoneyCast : min_order_total, cost
```

Laravel features used, and why:

| Feature | Where | Why |
|---------|-------|-----|
| **Custom cast** `MoneyCast` | `Product::price`, `DeliveryTier::min_order_total`, `cost` | The database stores readable dollars (`32.95`); the code always gets a `Money` object in whole cents. The conversion happens only here, reading the amount as text (no float maths), and refuses more than two decimals (decision D33). |
| **Enum cast** `OfferType` | `Offer::type` | An unknown type fails loudly when the row is read; `match` over the enum is checked by static analysis. |
| **Query scope** `active()` | `Offer` | `Offer::active()->get()` reads like the business rule. |
| **Relationships** | `Offer::product()`, `Product::offers()` | Eager-loaded with `with('product')` so pricing does one query per table. |
| **Model factories** | `database/factories/` | Feature tests create exactly the rows they need. |

## How the business changes things (no deploy)

| Change | What to do |
|--------|------------|
| Change a price | Update `products.price` |
| Add a product | Insert a `products` row |
| Change delivery thresholds | Update or insert `delivery_tiers` rows |
| Pause the red-widget offer | Set `offers.is_active = false` |
| Change the red-widget offer to 30% | Update its row's `discount_percent` (one offer per product) |
| Same offer on green widgets at 30% | Insert an `offers` row: `product_id` = G01, `discount_percent` = 30 |
| A new *kind* of offer (e.g. 3 for 2) | Needs code: see [05-basket-logic.md → Adding a new offer kind](05-basket-logic.md#adding-a-new-offer-kind) |

There is no admin screen in this proof of concept; changes are made with `php artisan tinker`, a DB
tool, or by editing the seeders. A feature test proves that changing a row changes the quote.
