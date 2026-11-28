# PR-04 — Basket logic

| | |
|---|---|
| **Branch** | `feat/basket-logic` |
| **Depends on** | PR-03 (models, `Money`, `MoneyCast`, `OfferType`) |
| **Estimate** | 50 min |
| **Goal** | The `Basket` with `add()` and `total()`, the delivery and offer strategies, and the factory that builds a `Basket` from the database — the 7 files in `app/Basket/`. Design: [05-basket-logic.md](../design/05-basket-logic.md). |

This is the PR the reviewers care most about. It is built **test-first**: each class starts with a
failing test. (`Money` already exists from PR-03.)

## Build order

```mermaid
flowchart TD
    a["DeliveryRule (interface)<br/>TieredDelivery"] --> b["OfferRule (interface)<br/>BuyOneGetOneDiscounted"]
    b --> c["Basket<br/>the 4 brief examples go green here"]
    c --> d["BasketFactory<br/>incl. private ruleFor()"]
```

## Test-first loop for every class

```mermaid
flowchart LR
    r[Write one failing test] --> g[Write the least code to pass]
    g --> f[Refactor, tests stay green]
    f --> r
```

## Steps

### 1. `DeliveryRule` + `TieredDelivery`

- `interface DeliveryRule { public function costFor(Money $orderValue): Money; }`
- `TieredDelivery` is built from `DeliveryTier` models; sorts them by `min_order_total`, highest
  first; returns the first tier's cost where the order value reaches its minimum. Throws if no tier
  starts at 0.
- Tests (`tests/Unit/Basket/TieredDeliveryTest.php`): 0, 4999, **5000**, 8999, **9000**, 100000;
  tiers given in any order; missing 0 tier rejected.

### 2. `OfferRule` + `BuyOneGetOneDiscounted`

- `interface OfferRule { public function name(): string; public function discount(array $quantities): Money; }`
- `BuyOneGetOneDiscounted(Product $product, int $percent, string $name)`: rejects a percent outside
  1–100; looks its product up **by code** in `$quantities`; applies the flow and rounding from the
  design doc (`times($pairs)` then `percentage(100 − $percent)`, rounded down once — decision D8).
  A short comment above the rounding line says why.
- Tests: 0–6 reds → 0, 0, 1648, 1648, 3295, 3295, 4943; other products ignored; 100% makes the
  second item free; invalid percent rejected.

### 3. `Basket`

- `__construct(iterable $products, DeliveryRule $delivery, OfferRule ...$offers)` — keys the products
  by code.
- `add(string $code)`: unknown code → `InvalidArgumentException("Unknown product code: …")`;
  otherwise +1 to that code's quantity.
- `lines()`, `subtotal()`, `discounts()`, `discount()`, `delivery()` (zero when empty), `total()` —
  each a few lines, as in the design doc.
- `tests/Unit/Basket/BasketTest.php`:
  - a **Pest dataset with the four brief examples** — the most important test in the project;
  - empty basket → $0.00;
  - order of `add()` calls doesn't matter;
  - `total() == subtotal() − discount() + delivery()`;
  - unknown code throws;
  - a fake "always $5" `DeliveryRule` and a fake offer, to test the basket's arithmetic on its own.

### 4. `BasketFactory`

- `make(): Basket` — `Product::all()`, `new TieredDelivery(DeliveryTier::all())`,
  `Offer::active()->with('product')` mapped through the private `ruleFor()` (`match` on `OfferType`).
- `tests/Feature/Basket/BasketFactoryTest.php` (kept after all, see D21): the seeded data prices
  `R01, R01` at $54.37; an inactive offer is left out; a changed delivery tier changes the total;
  one offer of every `OfferType` case can be built.

Unit tests build models in memory (`new Product([...])`, `setRelation()` for relations) — no
database. Models use `$fillable` so this works (see [08-testing-strategy.md](../design/08-testing-strategy.md)).

## Commits

- `feat(basket): add tiered delivery rule`
- `feat(basket): add buy-one-get-one-discounted offer`
- `feat(basket): add Basket with add and total`
- `feat(basket): build a Basket from the database`

Each `feat` commit includes its tests.

## Done when

- [ ] The four brief examples and the empty basket pass as unit tests (no database)
- [ ] `app/Basket/` has exactly 7 files, no subfolders
- [ ] No class in `app/Basket/` reads the request or returns JSON
- [ ] Every class is `final`, uses `declare(strict_types=1)`, and has typed properties and returns
