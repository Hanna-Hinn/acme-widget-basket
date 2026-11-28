# PR-05 — API and backend logging

| | |
|---|---|
| **Branch** | `feat/api` |
| **Depends on** | PR-04 |
| **Estimate** | 55 min |
| **Goal** | The four endpoints from [06-api.md](../design/06-api.md) — three single-purpose reads and the quote — plus request IDs and structured logs from [09-logging.md](../design/09-logging.md). |

## Flow

```mermaid
flowchart TD
    a["Feature tests for all four endpoints<br/>written first, failing"] --> b["Reads: Product · DeliveryTier · Offer<br/>controller + resource each"]
    b --> c["QuoteBasketRequest<br/>rules + readable messages"]
    c --> d["BasketQuoteController<br/>BasketQuoteResource"]
    d --> e["routes/api.php<br/>JSON errors for /api/*"]
    e --> f["AssignRequestId middleware<br/>basket.quoted / basket.rejected logs"]
    f --> g["Data-driven feature tests:<br/>change a tier · deactivate the offer · every OfferType"]
```

## Steps

1. **Tests first** — `tests/Feature/Api/ProductsTest.php`, `DeliveryTiersTest.php`, `OffersTest.php`,
   `BasketQuoteTest.php`, using `RefreshDatabase` and the seeders.
2. **The three reads** — one controller (`index()`) and one API resource each; every amount is
   written with `Money::toDollars()` (`"32.95"`, decision D34):
   - `ProductController` + `ProductResource` (`code`, `name`, `price`), sorted by name;
   - `DeliveryTierController` + `DeliveryTierResource` (`min_order_total`, `cost`), lowest first;
   - `OfferController` + `OfferResource` (`name`, `type`, `product_code`, `discount_percent`),
     **active offers only**.
3. **Validation** — `QuoteBasketRequest`: `codes` present, array, max 100; each code a string in
   `Rule::in(Product::pluck('code'))` (one query, not `exists` per code); readable messages
   ("Unknown product code: X99."). JSON errors for `/api/*` are already configured in Laravel 13's `bootstrap/app.php`
   (`shouldRenderJsonWhen`) — nothing to add; a feature test uses plain `post()` to prove it.
4. **Quote** — `BasketQuoteController::__invoke(QuoteBasketRequest, BasketFactory)`: build the
   basket, `add()` each code, return `new BasketQuoteResource($basket)`. The controller stays under
   15 lines (plus the log call).
5. **Routes** — the four routes in `routes/api.php`, controllers directly in
   `app/Http/Controllers/` (no `Api/` subfolder).
6. **Logging** — `AssignRequestId` middleware on the `api` group; `basket.quoted` (info) in the
   controller; `basket.rejected` (notice) in `QuoteBasketRequest::failedValidation()`; JSON-lines
   log format in `config/logging.php`.
7. **Data drives pricing** — feature tests proving that editing a `delivery_tiers` row, deactivating
   the offer, or adding an offer row for G01 changes the quote with no code change; and that one
   offer of every `OfferType` case can be priced (catches a missing `match` arm in
   `BasketFactory::ruleFor()`). These also cover `BasketFactory` end to end, so it needs no separate
   test (decision D21).

## Commits

- `test(api): specify the four endpoints`
- `feat(api): list products, delivery tiers and active offers`
- `feat(api): validate basket quote requests and always answer /api errors in JSON`
- `feat(api): price a basket via POST /api/basket/quote`
- `feat(api): add request IDs and structured quote logs`
- `test(api): prove pricing follows database changes`

## Done when

- [ ] All four brief examples (`"37.85"`, `"54.37"`, `"60.85"`, `"98.27"`), and an empty basket (`"0.00"`), return the right `total` via HTTP
- [ ] Every 422 case in [08-testing-strategy.md](../design/08-testing-strategy.md) is covered
- [ ] Every response has an `X-Request-Id` header; `basket.quoted` appears in the log with all amounts
- [ ] `http://localhost:5173/api/products` returns the products through the Vite proxy
