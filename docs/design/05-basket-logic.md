# 5. Basket logic

## Why this part exists

The brief asks for one thing above all: a **basket** that is given the product catalogue, the
delivery rules and the offers, lets you `add()` products, and tells you the `total()`. This folder
*is* that basket. Everything else in the backend (models, controllers, the API) only exists to feed
it data from the database and to send its answer to the browser.

**In three sentences (the interview version):**

> The `Basket` adds up its items, asks each offer how much it takes off, and asks the delivery rule
> what delivery costs. Offers and delivery are swappable strategies, loaded from the database by a
> factory. All money is whole cents in a `Money` object, so there are no rounding surprises.

## The folder: 7 files, no subfolders

```
backend/app/Basket/
├── Basket.php                   the basket: add(), subtotal(), discount(), delivery(), total()
├── BasketFactory.php            builds a Basket from the database rows
├── Money.php                    whole cents; the only place rounding happens
├── DeliveryRule.php             interface: "what does delivery cost for this order value?"
├── TieredDelivery.php           $4.95 under $50 · $2.95 under $90 · free from $90
├── OfferRule.php                interface: "how much do you take off this basket?"
└── BuyOneGetOneDiscounted.php   buy one, get the second X% off (red widgets, 50%)
```

The two interfaces are the **strategy pattern**: the `Basket` knows *that* there is a delivery rule
and some offers, not *which* ones. Why these two are interfaces and nothing else is:
[03-architecture.md → Abstraction decisions](03-architecture.md#abstraction-decisions).

## How the files fit together

```mermaid
classDiagram
    direction LR
    class Basket {
        +add(string code) void
        +lines() array
        +subtotal() Money
        +discounts() array
        +discount() Money
        +delivery() Money
        +total() Money
    }
    class DeliveryRule {
        <<interface>>
        +costFor(Money orderValue) Money
    }
    class TieredDelivery {
        +costFor(Money orderValue) Money
    }
    class OfferRule {
        <<interface>>
        +name() string
        +discount(array quantities) Money
    }
    class BuyOneGetOneDiscounted {
        +name() string
        +discount(array quantities) Money
    }
    class BasketFactory {
        +make() Basket
        -ruleFor(Offer offer) OfferRule
    }
    class Money {
        +int cents
        +add(Money) Money
        +subtract(Money) Money
        +times(int) Money
        +percentage(int) Money
        +isAtLeast(Money) bool
    }

    Basket --> DeliveryRule
    Basket --> "0..*" OfferRule
    TieredDelivery ..|> DeliveryRule
    BuyOneGetOneDiscounted ..|> OfferRule
    BasketFactory ..> Basket : creates
    BasketFactory ..> TieredDelivery : creates
    BasketFactory ..> BuyOneGetOneDiscounted : creates
```

## The Basket

```php
$basket = new Basket($products, $deliveryRule, ...$offerRules); // initialised with catalogue, rules, offers
$basket->add('R01');                                            // add by product code
$basket->add('R01');
$basket->total();                                               // Money(5437) → $54.37
```

| Method | Returns | How |
|--------|---------|-----|
| `add($code)` | — | Looks the code up in the catalogue (throws `InvalidArgumentException` "Unknown product code: X99" if missing) and adds 1 to its quantity |
| `lines()` | each product with its quantity | For the API's line items |
| `subtotal()` | `Money` | Σ price × quantity |
| `discounts()` | each offer's name + amount | Asks every `OfferRule`; keeps only the ones that took something off |
| `discount()` | `Money` | Σ of `discounts()` |
| `delivery()` | `Money` | **$0 if the basket is empty** (D20); otherwise `DeliveryRule::costFor(subtotal − discount)` |
| `total()` | `Money` | `subtotal − discount + delivery` |

Each step is its own small method, so each can be tested and logged on its own, and a wrong total
can be traced to the exact step that caused it (decision D31).

The `Basket` holds the quantities as a plain `['R01' => 2, 'B01' => 1]` array — no extra classes
for lines.

## How the total is calculated

```mermaid
flowchart TD
    start([total]) --> empty{"Any items?"}
    empty -- no --> zero(["$0.00 — nothing to deliver"])
    empty -- yes --> subtotal["subtotal = Σ price × quantity"]
    subtotal --> offers["discount = Σ every OfferRule's discount"]
    offers --> value["order value = subtotal − discount"]
    value --> delivery["delivery = DeliveryRule costFor order value"]
    delivery --> total(["total = order value + delivery"])
```

Delivery is charged on the order value **after** discounts (assumption A1).

## The offer: buy one, get the second X% off

`BuyOneGetOneDiscounted` is built with a product, a percent (1–100, checked in the constructor
because SQLite doesn't enforce ranges) and a display name.

```mermaid
flowchart TD
    a(["discount(quantities)"]) --> b{"quantity of my product<br/>(looked up by code)"}
    b --> c["pairs = quantity ÷ 2, rounded down"]
    c --> d{"pairs = 0?"}
    d -- yes --> n(["$0 — no discount"])
    d -- no --> e["full = price × pairs"]
    e --> f["shopper pays = full × (100 − X)%<br/>rounded DOWN once"]
    f --> g(["discount = full − shopper pays"])
```

```php
$full = $this->product->price->times($pairs);                    // price of the half-price items
$paid = $full->percentage(100 - $this->percent);                  // rounded down ONCE (D8)
return $full->subtract($paid);
```

**Rounding — once per offer, not per item (decision D8).** The brief's $54.37 means half of $32.95
($16.475) is charged as $16.47, so half a cent must go to the shopper. Rounding the *whole offer*
once (instead of each item) means that half cent is lost at most once per basket:

| Reds | Pairs | Full price of the half-price reds | Shopper pays (50%, rounded down once) | Discount |
|------|-------|-----------------------------------|---------------------------------------|----------|
| 1 | 0 | — | — | 0 |
| 2 or 3 | 1 | 3295 | 1647.5 → **1647** | **1648** |
| 4 or 5 | 2 | 6590 | 3295 → **3295** | **3295** |
| 6 | 3 | 9885 | 4942.5 → **4942** | **4943** |

The offer finds its product **by code** in the quantities array. It never compares model objects:
the offer's product and the basket's products come from different queries, so they are different
PHP objects for the same row.

## When are offer objects created — and is it conditional?

Yes, but the condition is **"is this offer active in the database?"**, not "does the basket contain
red widgets?". There are two separate moments:

```mermaid
flowchart TD
    subgraph build ["1 · Building the basket (before any add)"]
        q["Offer::active()->with('product')->get()"] --> rows{"active offer rows?"}
        rows -- none --> noOffers["Basket gets no offers"]
        rows -- "one or more" --> each["for each row: match on type"]
        each --> obj["new BuyOneGetOneDiscounted(<br/>product R01, 50%, name)"]
    end
    subgraph price ["2 · Pricing (after the adds)"]
        ask["Basket asks each offer:<br/>discount(quantities)"] --> has{"2+ of the<br/>offer's product?"}
        has -- no --> none2["$0"]
        has -- yes --> disc["discount for the pairs"]
    end
    obj --> ask
```

```php
// BasketFactory::make() — runs once per quote request
$offers = Offer::active()->with('product')->get()       // condition 1: only ACTIVE offers
    ->map(fn (Offer $offer) => $this->ruleFor($offer))  // turn each row into its strategy object
    ->all();

return new Basket(Product::all(), new TieredDelivery(DeliveryTier::all()), ...$offers);

private function ruleFor(Offer $offer): OfferRule
{
    return match ($offer->type) {                       // condition 2: which KIND of offer
        OfferType::BuyOneGetOneDiscounted => new BuyOneGetOneDiscounted(
            $offer->product, $offer->discount_percent, $offer->name,
        ),
    };
}
```

**Why not create the offer only when the basket contains red widgets?**

1. **The basket is built before anything is added.** The brief's interface is "initialise with the
   catalogue, delivery rules and offers, *then* `add()`". At that moment the contents are unknown.
2. **The offer is the expert on its own rule.** "Two or more of my product" is the offer's logic. If
   the factory decided when to create it, that rule would live in two places.
3. **It's cheap.** An offer that doesn't apply simply returns $0.

## Delivery: tiers

`TieredDelivery` is built from the `delivery_tiers` rows.

```mermaid
flowchart TD
    a(["costFor(order value)"]) --> b["tiers sorted by min_order_total, highest first"]
    b --> c["first tier where order value ≥ min_order_total"]
    c --> d(["that tier's cost"])
```

| Order value | Tier | Delivery |
|-------------|------|----------|
| $0.00 – $49.99 | from 0 | $4.95 |
| $50.00 – $89.99 | from 5000 | $2.95 |
| $90.00 and up | from 9000 | free |

`TieredDelivery` refuses to be created without a tier starting at 0, so a misconfigured database
fails loudly instead of quietly charging nothing.

## Money

```php
final readonly class Money
{
    private function __construct(public int $cents) {}   // never negative

    public static function ofCents(int $cents): self;
    public static function ofDollars(string|int|float $dollars): self;  // "32.95" → 3295, read as text; > 2 decimals refused
    public static function zero(): self;
    public function add(Money $other): self;
    public function subtract(Money $other): self;
    public function times(int $quantity): self;
    public function percentage(int $percent): self;    // intdiv(cents × percent, 100): rounds DOWN
    public function isAtLeast(Money $other): bool;
    public function toDollars(): string;               // 3295 → "32.95"
}
```

All calculations happen in whole cents. Two kinds of rounding exist, each in exactly one place:

- `percentage()` rounds **down** — a pricing rule the brief's example totals require (D8).
- `ofDollars()` doesn't round at all: it reads the dollar amount as text (`"1.15"` → 115, never
  `1.15 × 100`), and refuses more than two decimal places (D33).

Dollars appear only at the edges: `ofDollars()` when reading the database, `toDollars()` when
writing the database (through `MoneyCast`) and when the API sends amounts (`"54.37"`, D34).

## Errors

| Situation | What happens |
|-----------|--------------|
| `add('X99')` | `InvalidArgumentException("Unknown product code: X99")`. Through the API this can't happen — validation rejects unknown codes with a 422 first — so if it does, it's a programming error → 500 (D21) |
| No delivery tier starts at 0 | `TieredDelivery` throws when the basket is built → 500, logged with the stack trace and request ID |
| An `offers.type` value that isn't in `OfferType` | The enum cast throws when the row is read → 500, logged |
| A second offer for the same product | The database refuses the row (unique `product_id`, D19) |
| Negative money | `Money` throws. With one offer per product and a percent of at most 100, a discount can never exceed the subtotal |

## Adding a new kind of offer

Example: "3 for the price of 2".

1. Add a case to `OfferType`: `ThreeForTwo = 'three_for_two'`.
2. Write `ThreeForTwo implements OfferRule` (one file in `app/Basket/`) with its unit tests.
3. Add one `match` arm in `BasketFactory::ruleFor()`.
4. Only if it needs new settings: a migration adding columns to `offers`.

The `Basket`, controllers and frontend don't change. If step 3 is forgotten, `match` throws an
`UnhandledMatchError` — and the feature test that prices one offer of every `OfferType` case catches
it in CI.
