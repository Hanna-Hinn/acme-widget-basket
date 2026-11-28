# 6. API reference

Four endpoints. Three **read** endpoints each return one kind of data; one **calculation**
endpoint prices a basket (decision D31). The server keeps no basket between requests (decision D7).

| # | Method | Path | Purpose | Used by the UI for |
|---|--------|------|---------|--------------------|
| 1 | `GET` | `/api/products` | List the product catalogue | Product cards |
| 2 | `GET` | `/api/delivery-tiers` | List the delivery charge rules | "Delivery: $4.95 under $50 · …" banner |
| 3 | `GET` | `/api/offers` | List the active special offers | Offer badge on product cards |
| 4 | `POST` | `/api/basket/quote` | Price a basket: subtotal, discounts, delivery, total | The basket drawer |

```mermaid
flowchart LR
    subgraph reads ["Reads — one job each, fail independently"]
        p["GET /api/products"]
        d["GET /api/delivery-tiers"]
        o["GET /api/offers"]
    end
    subgraph calc ["Calculation — one consistent answer"]
        q["POST /api/basket/quote"]
    end
    p --> ui1[Product cards]
    o --> ui1
    d --> ui2[Delivery banner]
    q --> ui3[Basket drawer]
```

## Conventions (all endpoints)

| Topic | Rule |
|-------|------|
| Base URL | Development: `http://localhost:5173/api` (through the Vite proxy) or `http://localhost:8000/api` (Laravel directly) |
| Format | JSON in, JSON out. Success bodies are wrapped in `data` (Laravel API resource default) |
| Money | Always **dollars as a string with exactly two decimals**: `"32.95"`, `"2.90"`, `"0.00"` (decision D34). Exact — no floating point in transit; the client only adds the `$` sign and formatting |
| Field names | `snake_case` (decision D28) |
| Identifiers | Products are identified by `code` (e.g. `R01`). Database ids are never exposed |
| Authentication | None — the shop is public and nothing is stored per shopper |
| Query parameters | None. Each list is small (a handful of rows) and returned whole, in a fixed order. If the catalogue grows, `?page=` and `?per_page=` would be added to `/products` |
| Errors | Always JSON for `/api/*`, even if the client doesn't send `Accept: application/json` (see [Errors](#errors)) |

### Headers

| Header | Direction | Required | Meaning |
|--------|-----------|----------|---------|
| `Accept: application/json` | request | recommended | Asks for JSON (the API answers JSON anyway) |
| `Content-Type: application/json` | request | for `POST` | The body is JSON |
| `X-Request-Id` | request | optional | A UUID chosen by the client. If missing, the server generates one |
| `X-Request-Id` | response | always | The ID this request was logged under — quote it when reporting a bug (see [09-logging.md](09-logging.md)) |

---

## 1. `GET /api/products`

**Purpose:** return every product the shop sells, so the UI can show product cards.

**Request:** no body, no query parameters.

```http
GET /api/products HTTP/1.1
Accept: application/json
```

**Response `200 OK`** — sorted by `name`:

```json
{
  "data": [
    { "code": "B01", "name": "Blue Widget",  "price": "7.95" },
    { "code": "G01", "name": "Green Widget", "price": "24.95" },
    { "code": "R01", "name": "Red Widget",   "price": "32.95" }
  ]
}
```

| Field | Type | Meaning |
|-------|------|---------|
| `code` | string | Unique product code — what the basket uses |
| `name` | string | Display name |
| `price` | string (dollars) | Unit price, e.g. `"32.95"` |

**Errors:** `500` only (unexpected server error).
**Code:** `ProductController::index()` → `ProductResource`.
**Logs:** none beyond errors (reads are not logged individually).

---

## 2. `GET /api/delivery-tiers`

**Purpose:** return the delivery charge rules, so the UI can explain delivery before anything is in
the basket (decision D20).

**Request:** no body, no query parameters.

**Response `200 OK`** — sorted by `min_order_total`, lowest first:

```json
{
  "data": [
    { "min_order_total": "0.00",  "cost": "4.95" },
    { "min_order_total": "50.00", "cost": "2.95" },
    { "min_order_total": "90.00", "cost": "0.00" }
  ]
}
```

| Field | Type | Meaning |
|-------|------|---------|
| `min_order_total` | string (dollars) | This tier applies to orders worth **at least** this much (after discounts), until the next tier starts |
| `cost` | string (dollars) | Delivery charge; `"0.00"` = free |

The UI turns this into "Delivery: $4.95 under $50 · $2.95 under $90 · free from $90".

**Errors:** `500` only.
**Code:** `DeliveryTierController::index()` → `DeliveryTierResource`.

---

## 3. `GET /api/offers`

**Purpose:** return the special offers that are **active right now**, so the UI can badge the
products they apply to. Inactive offers are never returned.

**Request:** no body, no query parameters.

**Response `200 OK`:**

```json
{
  "data": [
    {
      "name": "Red Widget: buy one, get the second half price",
      "type": "buy_one_get_one_discounted",
      "product_code": "R01",
      "discount_percent": 50
    }
  ]
}
```

| Field | Type | Meaning |
|-------|------|---------|
| `name` | string | Shopper-facing description |
| `type` | string | The kind of offer (an `OfferType` value) — tells the client how to describe it |
| `product_code` | string | The product it applies to (at most one offer per product, decision D19) |
| `discount_percent` | integer | 1–100. For this type: how much the second item of each pair is reduced |

This endpoint is for **display only**. The client never calculates discounts from it — the quote
endpoint is the only source of prices.

**Errors:** `500` only. If this endpoint fails, the UI still works; it just hides the badges.
**Code:** `OfferController::index()` → `OfferResource`.

---

## 4. `POST /api/basket/quote`

**Purpose:** price a basket. This is the brief's `Basket` over HTTP: the server builds a `Basket`
with the current catalogue, delivery rules and active offers, calls `add()` once per code, and
returns the full breakdown including `total()`.

**Request body:**

```http
POST /api/basket/quote HTTP/1.1
Content-Type: application/json
Accept: application/json
X-Request-Id: 1b4e28ba-2fa1-11d2-883f-0016d3cca427

{ "codes": ["R01", "R01"] }
```

| Field | Type | Rules |
|-------|------|-------|
| `codes` | list of strings | Must be present and a list (not an object); 0–100 entries. One entry per item — `["R01","R01"]` means two red widgets. Order doesn't matter. A longer list is refused before any code is checked, so a huge request stays cheap |
| `codes.*` | string, at most 16 characters | Must be a product code that exists (checked against all codes with one query, `Rule::in`). An overlong value is refused without being echoed back |

`codes` may be empty: the answer is then a quote with no lines and every amount `"0.00"` (decision D20).

**Response `200 OK`:**

```json
{
  "data": {
    "lines": [
      { "code": "R01", "name": "Red Widget", "quantity": 2, "unit_price": "32.95", "line_total": "65.90" }
    ],
    "discounts": [
      { "name": "Red Widget: buy one, get the second half price", "amount": "16.48" }
    ],
    "subtotal": "65.90",
    "discount": "16.48",
    "delivery": "4.95",
    "total": "54.37"
  }
}
```

| Field | Type | Meaning |
|-------|------|---------|
| `lines[]` | array | One entry per distinct product, sorted by code |
| `lines[].quantity` | integer | How many of this product |
| `lines[].unit_price` | string (dollars) | Price per item |
| `lines[].line_total` | string (dollars) | `unit_price × quantity` |
| `discounts[]` | array | One entry per offer that applied; empty if none did |
| `discounts[].amount` | string (dollars) | Amount taken off (rounded once per offer, decision D8) |
| `subtotal` | string (dollars) | Sum of `line_total` |
| `discount` | string (dollars) | Sum of `discounts[].amount` |
| `delivery` | string (dollars) | Delivery charge for `subtotal − discount` |
| `total` | string (dollars) | `subtotal − discount + delivery` |

Every response satisfies `total = subtotal − discount + delivery` exactly — the server calculates in whole cents and only converts to dollar strings when writing the JSON (`Money::toDollars()`). A feature test checks it.

**More examples** (the brief's baskets):

| `codes` | `subtotal` | `discount` | `delivery` | `total` |
|---------|-----------:|-----------:|-----------:|--------:|
| `["B01","G01"]` | "32.90" | "0.00" | "4.95" | **"37.85"** |
| `["R01","R01"]` | "65.90" | "16.48" | "4.95" | **"54.37"** |
| `["R01","G01"]` | "57.90" | "0.00" | "2.95" | **"60.85"** |
| `["B01","B01","R01","R01","R01"]` | "114.75" | "16.48" | "0.00" | **"98.27"** |
| `[]` | "0.00" | "0.00" | "0.00" | **"0.00"** |

**Errors:**

| Status | When | Example `message` |
|--------|------|-------------------|
| `422` | `codes` missing or not an array | "The codes field must be present." |
| `422` | more than 100 entries | "A basket can hold at most 100 items." |
| `422` | an entry isn't a string, is longer than 16 characters, or isn't a known code | "Unknown product code: X99." (or the length message) |
| `500` | unexpected error, e.g. no delivery tier starts at 0 | "Server Error" |

**Code:** `QuoteBasketRequest` (validation) → `BasketQuoteController::__invoke()` →
`BasketFactory::make()` → `Basket` → `BasketQuoteResource`.

**Logs:** `basket.quoted` (info) with codes, every step's amount, delivery tier and duration;
`basket.rejected` (notice) on 422. See [09-logging.md](09-logging.md).

### How a quote request flows

```mermaid
flowchart LR
    a[POST /api/basket/quote] --> b{QuoteBasketRequest<br/>valid?}
    b -- no --> e[422 + errors<br/>log basket.rejected]
    b -- yes --> c[BasketQuoteController<br/>builds Basket, adds codes]
    c --> d[BasketQuoteResource]
    d --> f[200 + quote<br/>log basket.quoted]
```

The full sequence is in [03-architecture.md](03-architecture.md#a-quote-request-step-by-step).

---

## Errors

All errors under `/api/*` are JSON, whatever the client sends.

By default Laravel answers a failed validation with JSON only when the request says it expects JSON;
otherwise it *redirects* (a 302 meant for HTML forms). Not every client sends that header (plain
`fetch` and `curl` don't). Two guards:

1. `bootstrap/app.php`: `$exceptions->shouldRenderJsonWhen(fn ($request) => $request->is('api', 'api/*') || $request->expectsJson())` — Laravel 13's skeleton ships this line already.
2. The frontend's Axios instance (`src/api/http.ts`) sends `Accept: application/json` anyway.

A feature test sends a plain `post()` (no JSON header) to prove guard 1 works.

**Validation error shape (`422`)** — Laravel's standard:

```json
{
  "message": "Unknown product code: X99.",
  "errors": { "codes.0": ["Unknown product code: X99."] }
}
```

**Other statuses:** `404` unknown path, `405` wrong method (e.g. `GET /api/basket/quote`),
`500` unexpected error. In production, `500` bodies never include stack traces (`APP_DEBUG=false`);
the `X-Request-Id` header links the response to the full error in the logs.

## Not included, and why

| Not included | Why |
|--------------|-----|
| Authentication | Nothing is stored per shopper (D7) |
| Rate limiting | Not needed for a local proof of concept; in production, Laravel's `throttleApi()` would add it in one line |
| Pagination | Lists have 1–3 rows |
| Write endpoints for products, tiers, offers | No admin screen in scope; data changes through the database or seeders (see [04-data-model.md](04-data-model.md#how-the-business-changes-things-no-deploy)) |

## Files

```
backend/
├── routes/api.php                                    the four routes
├── bootstrap/app.php                                 registers routes/api.php; JSON errors for /api/*
└── app/Http/
    ├── Middleware/AssignRequestId.php                X-Request-Id + log context
    ├── Controllers/ProductController.php         index()
    ├── Controllers/DeliveryTierController.php    index()
    ├── Controllers/OfferController.php           index()
    ├── Controllers/BasketQuoteController.php     __invoke()  (single-action controller)
    ├── Requests/QuoteBasketRequest.php
    └── Resources/ProductResource.php, DeliveryTierResource.php, OfferResource.php, BasketQuoteResource.php
```

`routes/api.php` is registered by hand in `bootstrap/app.php` instead of with
`php artisan install:api`, because that command also installs Sanctum (token auth) — which we
don't need since there is no login.

## Development and production setup

```mermaid
flowchart LR
    subgraph dev [Development]
        b1[Browser] --> v[Vite dev server :5173]
        v -- "/api/* proxied" --> l1[php artisan serve :8000]
    end
    subgraph prod [Production — recommended]
        b2[Browser] --> p[Reverse proxy, one domain]
        p -- "/" --> s[Static React build]
        p -- "/api/*" --> l2[Laravel]
    end
```

In both, the browser only ever talks to one origin, so no CORS rules or cross-site cookies are
needed. The README documents the production setup; we don't build it.
