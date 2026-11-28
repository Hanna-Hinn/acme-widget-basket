# PR-07 — End-to-end and manual tests

| | |
|---|---|
| **Branch** | `test/e2e` |
| **Depends on** | PR-06 |
| **Estimate** | 40 min |
| **Goal** | Prove the whole stack works: Playwright drives a real browser against the real API and a freshly seeded database, locally and in CI. Plus a written manual checklist. |

## As built

- The end-to-end run uses its **own ports** (API :8100, app :5174) and its own database, so it works
  while `npm run dev` is open. Vite's proxy target comes from `API_URL`.
- `e2e/prepare-backend.mjs` writes `backend/.env.e2e` (git-ignored), empties `database/e2e.sqlite`,
  generates a key if needed and runs `migrate:fresh --seed`.
- **One worker:** `php artisan serve` answers one request at a time, so parallel browsers timed out;
  the 9 tests run one after another in about 20 seconds.
- Every test is recorded as a video locally; CI keeps videos and the report only for failures.
- The manual checklist lives in [`docs/manual-test-checklist.md`](../manual-test-checklist.md),
  linked from the README's Testing section.

## How the end-to-end run works

```mermaid
sequenceDiagram
    autonumber
    participant PW as Playwright
    participant BE as Laravel :8000
    participant DB as e2e.sqlite
    participant FE as Vite :5173
    participant BR as Chromium

    PW->>BE: webServer: migrate:fresh --seed, then serve
    BE->>DB: create tables + brief data
    PW->>FE: webServer: vite
    PW->>BR: open http://localhost:5173
    loop each example basket
        BR->>FE: click Add on each product
        FE->>BE: POST /api/basket/quote
        BE-->>FE: quote
        PW->>BR: expect Total = expected value
    end
```

## Steps

1. Root-level `e2e/` folder; `npm i -D @playwright/test` in the root `package.json`;
   `npx playwright install chromium`.
2. `playwright.config.ts` (root): two `webServer` entries — the backend and the frontend.
   **The backend must not use the dev database.** `php artisan serve` starts a child PHP process that
   only keeps a short list of environment variables (`APP_ENV`, `PATH`, …), so a `DB_DATABASE` set
   by Playwright would be silently dropped. Instead:
   - commit `backend/.env.e2e` with `DB_DATABASE` pointing at `database/e2e.sqlite` (an absolute
     path is built at runtime in `config/database.php` via `database_path()`), and start the backend
     with `APP_ENV=e2e`, which Laravel uses to load `.env.e2e` and which *does* reach the child
     process;
   - before serving: create the file with PHP, then `php artisan migrate:fresh --seed --force`;
   - `reuseExistingServer: false` for the backend, so a running dev server is never reused.
   `e2e.sqlite` is git-ignored.
3. `e2e/basket.spec.ts`: one test per brief example (a data table driving `test()`), plus
   "add then decrement to empty shows the empty state". Selectors use roles and labels
   (`getByRole('button', { name: 'Add Red Widget' })`), not CSS classes.
4. Add an `e2e` job to `.github/workflows/ci.yml` with `needs: [backend, frontend]`: PHP 8.4 + Node 22, install both apps, create `.env` + `key:generate`,
   `npx playwright install --with-deps chromium` (the `--with-deps` part installs the Linux
   libraries Chromium needs), run Playwright, upload the HTML report as an artifact when a test fails.
5. Root script: `npm run e2e`.
6. Write the manual checklist below into the README's testing section.

## Manual test checklist

Run `npm run dev`, open `http://localhost:5173`.

| # | Do | Expect |
|---|----|--------|
| 1 | Load the page | Three products with name, code, price; empty basket message |
| 2 | Add Blue, Green | Total **$37.85**; delivery $4.95 |
| 3 | Clear, add Red twice | Total **$54.37**; a "2nd half price" discount of −$16.48 |
| 4 | Clear, add Red, Green | Total **$60.85**; delivery $2.95 |
| 5 | Clear, add Blue ×2, Red ×3 | Total **$98.27**; delivery free |
| 6 | Add a 4th Red (Blue ×2, Red ×4) | One discount line of **−$32.95** (two half-price reds = 3295 exactly, rounded once — decision D8); total **$114.75** (1590 + 13180 − 3295 = 11475, free delivery) |
| 7 | Press − until a line reaches 0 | The line disappears |
| 8 | Stop the backend, press + | An error appears; quantities are kept; restarting the backend and pressing + again recovers |
| 9 | Narrow the window to phone width | Basket moves below the products; nothing overflows |
| 10 | Use only the keyboard (Tab, Enter) | Every button is reachable with a visible focus ring |
| 11 | In `php artisan tinker`, set the red offer inactive, then re-quote | The discount disappears without a restart |
| 12 | In Git Bash (or macOS/Linux): `curl -X POST localhost:8000/api/basket/quote -H "Content-Type: application/json" -d '{"codes":["X99"]}'` — in PowerShell use `curl.exe` and escape the quotes | HTTP 422 JSON (no `Accept` header needed), "Unknown product code: X99." |

## Commits

- `test(e2e): add Playwright with both servers and a seeded database`
- `test(e2e): check the four example baskets in the browser`
- `ci: run end-to-end tests on every pull request`
- `docs: add manual test checklist`

## Done when

- [ ] `npm run e2e` passes locally from a clean checkout
- [ ] The `e2e` job in `ci.yml` is green on the PR
- [ ] Every row of the manual checklist was done once and ticked in the PR description
