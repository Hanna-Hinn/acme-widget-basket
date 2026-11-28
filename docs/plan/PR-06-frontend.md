# PR-06 — Frontend

| | |
|---|---|
| **Branch** | `feat/frontend` |
| **Depends on** | PR-05 (the API contract) |
| **Estimate** | 80 min |
| **Goal** | The shop page from [07-frontend.md](../design/07-frontend.md): product grid with offer badges, delivery banner, basket drawer (opens from the header icon and automatically on add), add / − / + / clear, saved basket (7 days), loading/empty/error states, frontend logging. |

## Build order

```mermaid
flowchart TD
    a["src/api/<br/>http.ts · types.ts · catalogue.ts · basket.ts · errors.ts<br/>+ request-ID and logging interceptors"] --> b["lib/<br/>money.ts · logger.ts · basketStorage.ts"]
    b --> c["basketReducer + useBasket<br/>tests first; saves to basketStorage"]
    c --> d["useApiResource → useProducts · useDeliveryTiers · useOffers<br/>useQuote with AbortController"]
    d --> e["Presentational components<br/>Header · BasketButton · DeliveryInfo · ProductList · ProductCard<br/>BasketDrawer · BasketLine · PriceSummary · EmptyBasket"]
    e --> f["App: layout, drawer state, auto-open on add<br/>ErrorBoundary"]
    f --> g["App tests with mocked API"]
    g --> h["Polish: phone layout, focus handling, accessibility"]
```

## Steps

1. **API layer (`src/api/`, decision D25)** — `npm i axios`.
   - `http.ts`: the single Axios instance (`baseURL: '/api'`, `Accept: application/json`,
     `timeout: 10000`), a request interceptor adding `X-Request-Id`, a response interceptor logging
     `api.failed` (D30).
   - `types.ts`: mirrors the JSON in [06-api.md](../design/06-api.md), in `snake_case`.
   - `catalogue.ts` → `getProducts()`, `getDeliveryTiers()`, `getOffers()`;
     `basket.ts` → `quoteBasket(codes, signal)`.
   - `errors.ts` → `toApiError(e)`: uses `axios.isAxiosError` to turn network errors and 422 field
     errors into one typed shape the hooks can show.
   - Nothing outside `src/api/` imports Axios.
2. **`lib/`** — `formatMoney` (dollar string → `"$54.37"` with `Intl.NumberFormat`); `logger` (console, quieter in production);
   `basketStorage` — load/save `{ version, items, saved_at }` in `localStorage`, discard if older
   than **7 days**, unreadable, or of an unknown `version` (D29).
3. **Basket state** — `basketReducer` (pure, unit-tested) and `useBasket()`, which restores from
   `basketStorage` on start, saves on every change, returns quantities, the flattened `codes` and
   the four actions, and caps the basket at 100 items (the API's limit). Codes unknown to the
   catalogue are dropped once products load.
4. **Data hooks** — `useApiResource(fetcher)` holds loading/success/error once; `useProducts`,
   `useDeliveryTiers`, `useOffers` are one line each and fail independently (D31). `useQuote(codes)`
   re-fetches on change, aborts the previous request, and skips the request when the basket is empty.
5. **Components** — display only; each receives data and callbacks as props.
6. **App** — header with the basket button and count badge; delivery banner; product grid; the
   drawer (open/close state lives in `App`; adding a widget opens it; `Esc`, ✕, "Keep shopping" or
   a click on the dimmed page closes it; focus moves into the drawer and back). An `ErrorBoundary`
   wraps everything.
7. **Tests** — `vi.mock` the `src/api` module (D26):
   - `tests/App.test.tsx` (all tests live in `frontend/tests/`, mirroring `src/`): products and offer badges render; delivery banner shows; Add opens the drawer
     and shows the mocked total; − / + / Clear; `Esc` closes the drawer; API error state; empty
     state; Add / + disabled at 100 items; a saved basket is restored.
   - `basketStorage.test.ts`: saves, restores, expires after 7 days (fake timers), discards bad data.
   - `errors.test.ts`: `toApiError` handles a 422, a 500 and a network error.
   - `http.test.ts`: the interceptor adds `X-Request-Id`; a failed call is logged and still rejected.
8. **Polish** — full-screen drawer at phone width; run through
   [07-frontend.md → Accessibility basics](../design/07-frontend.md#accessibility-basics).

## Commits

- `feat(ui): add Axios-based API layer with request IDs`
- `feat(ui): add money formatting, logger and basket storage`
- `feat(ui): add basket state with 7-day saved basket`
- `feat(ui): add catalogue and quote data hooks`
- `feat(ui): add product grid, delivery banner and basket drawer`
- `feat(ui): compose the shop page with auto-opening basket`
- `test(ui): cover basket interactions with a mocked API`
- `feat(ui): phone layout and focus handling`

## Done when

- [ ] With both servers running, the four brief baskets show the right totals by hand
- [ ] Refreshing the page keeps the basket; changing `saved_at` to 8 days ago empties it
- [ ] oxlint, `tsc`, Vitest and `vite build` pass in CI
- [ ] Screenshots of the page with the drawer closed and open in the PR description
