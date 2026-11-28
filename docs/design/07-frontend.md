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
│   ├── http.ts            the one Axios instance: baseURL "/api", JSON, 10 s timeout, request-ID + failure-logging interceptors
│   ├── catalogue.ts       getProducts(), getDeliveryTiers(), getOffers()
│   ├── basket.ts          quoteBasket(codes, signal)
│   ├── errors.ts          toApiError(): any failure → one typed shape with a message for the shopper
│   └── types.ts           Product, BasketQuote, … mirroring the API JSON (snake_case, dollar strings)
├── hooks/
│   ├── useApiResource.ts  shared loading/success/error/retry for a one-off GET
│   ├── useCatalogue.ts    useProducts · useDeliveryTiers · useOffers (one line each)
│   ├── basketReducer.ts   pure basket state: add, decrement, clear, retainOnly; 100-item cap
│   ├── useBasket.ts       the reducer + saving to the browser (D29)
│   └── useQuote.ts        re-prices on every change; cancels stale requests
├── components/            Header pieces, ProductList/Card, BasketDrawer/Line, PriceSummary, EmptyBasket,
│                          DeliveryInfo, WidgetMark (the coloured gear), ErrorBoundary
├── lib/
│   ├── money.ts           formatMoney("54.37") → "$54.37" (the API sends dollar strings, D34)
│   ├── delivery.ts        describeDelivery(tiers) → "Delivery: $4.95 on orders under $50, …"
│   ├── offers.ts          describeOffer(offer) → "Second one half price"
│   ├── widgetColour.ts    R01 → red, G01 → green, B01 → blue
│   ├── basketStorage.ts   load/save the basket in localStorage, forgotten after 7 days (D29)
│   └── logger.ts          small console logger (D30, 09-logging.md)
├── App.tsx                the page: wires hooks to components; opens the drawer on "Add to basket"
├── main.tsx               mounts App inside the ErrorBoundary
└── index.css              Tailwind + design tokens (palette, Bricolage Grotesque font, drawer animation)

frontend/tests/            all tests, in their own folder, mirroring src/ (api/, hooks/, lib/, App.test.tsx, setup.ts)
```

## Styling

Tailwind CSS (decision D15), no component library. One memorable element: each widget is drawn as a
gear in its own colour (red `#D8343B`, green `#1F9D6B`, blue `#2F6BE8`), so the products carry the
colour and everything else stays quiet — a cool workshop grey background (`#EEF2F6`), slate ink
(`#1C2533`) for text and buttons, hairline borders (`#D5DCE4`). One typeface, *Bricolage Grotesque*,
bundled locally (no external font requests); prices use tabular figures so they line up. Visible focus
rings everywhere; the drawer's slide-in respects "reduce motion".

## Accessibility basics

- Real `<button>` elements with labels such as "Add Red Widget" and "Remove one Red Widget".
- The total sits in an `aria-live="polite"` region so screen readers announce changes.
- Colour is never the only signal (codes and names are always shown).
