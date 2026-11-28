# 7. Frontend

A single page built with Vite, React, TypeScript and Tailwind CSS. It never calculates prices
(decision D7): it keeps the shopper's quantities and shows the quote from the API.

## What the shopper sees

The products fill the page. The basket is a **drawer** that slides in from the right. It opens from
a basket icon in the top-right corner, and **opens automatically when a widget is added**.

**Drawer closed — browsing:**

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Acme Widget Co                                                [🛒 3]      │ ← icon + item count
├────────────────────────────────────────────────────────────────────────────┤
│  Delivery: $4.95 under $50 · $2.95 under $90 · free from $90               │ ← delivery info
│                                                                            │
│   ┌──────────────────┐   ┌──────────────────┐   ┌──────────────────┐       │
│   │ ● Red Widget     │   │ ● Green Widget   │   │ ● Blue Widget    │       │
│   │   R01            │   │   G01            │   │   B01            │       │
│   │   $32.95         │   │   $24.95         │   │   $7.95          │       │
│   │   [ Add to basket ]  │   [ Add to basket ]  │   [ Add to basket ]      │
│   └──────────────────┘   └──────────────────┘   └──────────────────┘       │
└────────────────────────────────────────────────────────────────────────────┘
```

**Drawer open — after "Add":**

```
┌──────────────────────────────────────────┬─────────────────────────────────┐
│  Acme Widget Co                          │  Your basket (3)            [✕] │
├─────────────────────────────── dimmed ───┤                                 │
│                                          │  Red Widget   [−] 2 [+]  $65.90 │
│   ┌──────────────┐  ┌──────────────┐     │  Blue Widget  [−] 1 [+]   $7.95 │
│   │ ● Red Widget │  │ ● Green …    │     │  ─────────────────────────────  │
│   │   …          │  │   …          │     │  Subtotal                $73.85 │
│   └──────────────┘  └──────────────┘     │  Red Widget: buy one,   −$16.48 │
│                                          │   get the second half price     │
│                                          │  Delivery                 $2.95 │
│                                          │  ─────────────────────────────  │
│                                          │  Total                   $60.32 │
│                                          │                                 │
│                                          │  [ Clear basket ]  [ Keep shopping ] │
└──────────────────────────────────────────┴─────────────────────────────────┘
```

Sketch numbers: 6590 + 795 = 7385 subtotal; − 1648 discount = 5737, which is under $90 →
$2.95 delivery; total 6032 = **$60.32**.

**Drawer behaviour:**

| Action | Result |
|--------|--------|
| Click a product's "Add to basket" | Item added; drawer slides open showing the updated basket |
| Click the basket icon | Drawer opens (or closes if open) |
| Click ✕, "Keep shopping", the dimmed page, or press `Esc` | Drawer closes |
| Drawer opens | Keyboard focus moves into the drawer and stays there until it closes, then returns to the button that opened it |
| Phone width | The drawer becomes full-screen |

The icon shows the item count as a badge, so the shopper sees the basket change even while it's
closed.

States the page handles:

| State | What the shopper sees |
|-------|-----------------------|
| Loading products | Skeleton cards |
| Products failed to load | An error message with a Retry button |
| Empty basket | Drawer says "Your basket is empty" plus the delivery info; no API call (an empty basket costs $0.00, decision D20) |
| Quote loading | The previous numbers stay visible, slightly faded |
| Quote failed | An error in the drawer; the shopper's quantities are kept |
| Basket restored from a previous visit | The badge shows the count straight away; the totals are re-quoted (D29) |

## Components

```mermaid
flowchart TD
    App --> Header
    Header --> BasketButton["BasketButton<br/>icon + count badge"]
    App --> DeliveryInfo
    App --> ProductList
    ProductList --> ProductCard
    App --> BasketDrawer["BasketDrawer<br/>slide-in panel"]
    BasketDrawer --> BasketLine
    BasketDrawer --> PriceSummary
    BasketDrawer --> EmptyBasket
```

| Component | Job | Props in, events out |
|-----------|-----|----------------------|
| `App` | Page layout; wires hooks to components; owns `isDrawerOpen` | — |
| `Header` | Shop name and the basket button | `itemCount`, `onOpenBasket` |
| `BasketButton` | Basket icon with a count badge | `count`, `onClick` |
| `DeliveryInfo` | "Delivery: $4.95 under $50 · …" | `tiers` |
| `ProductList` | Grid of products | `products`, `onAdd(code)` |
| `ProductCard` | One product: name, code, price, offer badge (if any), Add button | `product`, `offer?`, `onAdd` |
| `BasketDrawer` | The slide-in panel: lines, summary, Clear, close | `open`, `onClose`, `lines`, `quote`, `onIncrement`, `onDecrement`, `onClear` |
| `BasketLine` | One line with − / + | `line`, `onIncrement`, `onDecrement` |
| `PriceSummary` | Subtotal, each discount, delivery, total | `quote` |
| `EmptyBasket` | Empty state | `tiers` |

Components only display things and report clicks. All logic is in hooks.

The drawer is built with plain React + Tailwind (a fixed panel with a CSS transition) and the native
`inert` attribute on the page behind it to keep focus inside — no UI library.

## State and data flow

```mermaid
flowchart LR
    action[Shopper clicks<br/>Add / − / + / Clear] --> basket[useBasket<br/>quantities by code]
    basket -- "codes list<br/>R01, R01, B01" --> quote[useQuote]
    quote --> client["src/api/<br/>Axios instance"]
    products[useProducts] --> client
    client -- "POST /api/basket/quote<br/>GET /api/products" --> api[(Laravel API)]
    api -- JSON --> client
    client --> quote
    client --> products
    quote --> ui[BasketPanel re-renders]
    products --> list[ProductList]
```

Hooks and components never import Axios. Everything that knows about HTTP lives in `src/api/`
(decision D25), so swapping the HTTP library means touching one folder.

| Hook | Holds | Notes |
|------|-------|-------|
| `useProducts()` | `products`, `status`, `error` | Fetches `GET /api/products` once on mount |
| `useDeliveryTiers()` | `tiers`, `status`, `error` | Fetches `GET /api/delivery-tiers` once; if it fails the banner is hidden |
| `useOffers()` | `offers`, `status`, `error` | Fetches `GET /api/offers` once; if it fails the badges are hidden |

The three read hooks are one line each on top of a shared `useApiResource(fetcher)` hook (loading /
success / error states written once). The three requests run in parallel and fail independently
(decision D31).
| `useBasket()` | `quantities: Record<code, number>` | A `useReducer` with `add`, `increment`, `decrement`, `clear`; returns the `codes` list for the API. Refuses to go above 100 items in total (the API's limit), and the Add / + buttons are disabled at that point. |
| `useQuote(codes)` | `quote`, `status`, `error` | Re-fetches when `codes` change; cancels the previous request with an `AbortController` (passed to Axios as `signal`) so a slow old answer can never overwrite a newer one |

The reducer is a pure function, so it is unit-tested without React.

## Folder structure

```
frontend/src/
├── api/                   everything that talks to the backend — nothing else imports Axios
│   ├── http.ts            the one Axios instance: baseURL "/api", Accept: application/json
│   ├── catalogue.ts       getProducts(), getDeliveryTiers(), getOffers()
│   ├── basket.ts          quoteBasket(codes, signal)
│   ├── errors.ts          toApiError(): turns Axios errors (incl. 422 field errors) into one typed shape
│   └── types.ts           Product, BasketQuote, … mirroring the API JSON (snake_case)
├── hooks/
│   ├── useApiResource.ts  shared loading/success/error state for a one-off GET
│   ├── useProducts.ts · useDeliveryTiers.ts · useOffers.ts
│   ├── useBasket.ts       + basketReducer
│   └── useQuote.ts
├── components/            one file per component above
├── lib/
│   ├── money.ts           formatMoney("54.37") → "$54.37" with Intl.NumberFormat (the API sends dollar strings, D34)
│   ├── basketStorage.ts   load/save the basket in localStorage with a TTL (D29)
│   └── logger.ts          small console logger (D30, 09-logging.md)
├── App.tsx
├── main.tsx
└── index.css              @import "tailwindcss";
```

## Styling

Tailwind CSS (decision D15): neutral greys, one accent colour, a coloured dot per widget, clear type
hierarchy, visible focus rings. No component library.

## Accessibility basics

- Real `<button>` elements with labels such as "Add Red Widget" and "Remove one Red Widget".
- The total sits in an `aria-live="polite"` region so screen readers announce changes.
- Colour is never the only signal (codes and names are always shown).
