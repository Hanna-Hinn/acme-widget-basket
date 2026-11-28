# PR-01 Project Setup — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An empty but working repo: Laravel 13 API in `backend/`, Vite + React + TS + Tailwind in `frontend/`, Pest/Pint/Vitest installed, and one OS-independent command that starts both servers. No business code.

**Architecture:** Two standalone projects in one git repo (decision D2). The backend is trimmed to API-only; the frontend proxies `/api` to Laravel in development, so the browser only ever talks to one origin. A root `package.json` holds the cross-platform `setup` / `dev` / `test` scripts (D22).

**Tech Stack:** PHP 8.4, Laravel 13, Pest, Pint, SQLite · Node 22, Vite, React, TypeScript, Tailwind CSS v4, Vitest, Testing Library · `concurrently` · GitHub CLI.

**Spec:** [docs/plan/PR-01-setup.md](../PR-01-setup.md), decisions in [docs/design/02-decisions.md](../../design/02-decisions.md) (D2, D11, D17, D22, D23, D24, D27).

## Global Constraints

- Repo name **`acme-widget-basket`**, public (D23). Default branch `main`; this PR's branch `chore/project-setup`; merged with a **merge commit** (D17).
- Conventional commit messages (`chore:`, `docs:`, …) (D17).
- `docs/discussion-log.md` is **never committed** (D24).
- Every root script must run unchanged in Windows cmd/PowerShell and macOS/Linux sh: only `&&` between commands, double quotes only, no `cp`/`rm`/`touch`/`export`/`cd` (D22).
- Backend: PHP ≥ 8.4 (`"php": "^8.4"`; Laravel 13's dependencies need 8.4; we run 8.4.28), Pest for tests (D11), Pint `laravel` preset, **no** Larastan (D27).
- Ports are fixed: Laravel `8000`, Vite `5173`; the Vite proxy forwards `/api` → `http://127.0.0.1:8000`.
- Generated scaffolding is committed **on its own**, before any hand edits, so reviewers can skip it.

## Facts checked against the Laravel 13 skeleton (2026-11-28)

- `bootstrap/app.php` already contains `shouldRenderJsonWhen(fn ($r) => $r->is('api', 'api/*') || $r->expectsJson())` — JSON errors for `/api/*` come for free (PR-05 only needs a test for it).
- A `/up` health route is registered by default (`health: '/up'`).
- `composer.json` `setup` runs `npm install` + `npm run build`; `dev` runs `php artisan dev` (which starts Vite). Both break once the backend's `package.json` is removed → replaced in Task 3.
- `post-create-project-cmd` already creates `.env`, the SQLite file, the app key, and migrates.
- The default `DatabaseSeeder` creates a user with a fixed email, so `migrate --seed` is **not** idempotent until PR-03 replaces the seeder → PR-01's setup migrates **without** `--seed`.
- `tests/Feature/ExampleTest.php` requests `/`, which we remove → it is rewritten to request `/up`.

## Review Focus

1. **Running `npm run setup` twice** must succeed and keep the existing `.env` (and its key) and database file. → Task 5, Step 4.
2. **A port already in use** must fail loudly, not silently move: if Laravel drifted to 8001 the proxy would hit nothing. `artisan serve --port=8000` (explicit port disables auto-increment) and Vite `strictPort: true`. → Task 3 Step 6, Task 4 Step 6, Task 5 Step 6.
3. **A reviewer without `pdo_sqlite`** must get a clear error at `composer install`, not a cryptic one at migrate time: `"ext-pdo_sqlite": "*"` in `backend/composer.json` `require`. → Task 3, Step 5.
4. **Stopping with Ctrl+C** must stop both servers; if one crashes, the other stops too (`concurrently --kill-others`). → Task 5, Step 6.
5. **Windows line endings** must not leak into the repo (Pint and CI run on Linux): `.gitattributes` `* text=auto eol=lf`. → Task 1, Step 6.

---

### Task 1: Repository bootstrap on `main` and GitHub repo

**Files:**
- Create: `.gitignore`, `.gitattributes`, `.editorconfig`, `README.md` (repo root)
- Commit as-is: `docs/` (except `docs/discussion-log.md`)

**Interfaces:**
- Produces: a public GitHub repo `acme-widget-basket` with `main` containing the docs; remote `origin`.

- [ ] **Step 1: Enable the PHP extensions Laravel and SQLite need** (machine setup, not committed)

```powershell
$phpDir = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\PHP.PHP.8.4_Microsoft.Winget.Source_8wekyb3d8bbwe"
(Get-Content "$phpDir\php.ini") -replace '^;extension=(fileinfo|pdo_sqlite|sqlite3)\s*$', 'extension=$1' | Set-Content "$phpDir\php.ini"
php -m | Select-String '^(fileinfo|pdo_sqlite|sqlite3)$'
```
Expected: three lines — `fileinfo`, `pdo_sqlite`, `sqlite3`.

- [ ] **Step 2: Check GitHub CLI login**

Run: `gh auth status` — Expected: "Logged in to github.com account Hanna-Hinn".

- [ ] **Step 3: `git init -b main`** in the repo root.

- [ ] **Step 4: Write `.gitignore`** (root) with exactly these entries (each sub-project keeps its own generated `.gitignore`):

```
# OS / editors
.DS_Store
Thumbs.db
.idea/
.vscode/
# Root tooling
/node_modules/
/.playwright-mcp/
# Kept local on purpose (decision D24)
/docs/discussion-log.md
```

- [ ] **Step 5: Write `.editorconfig`**: `root = true`; `[*]` utf-8, `end_of_line = lf`, `insert_final_newline = true`, `trim_trailing_whitespace = true`, `indent_style = space`, `indent_size = 2`; `[*.php]` `indent_size = 4`; `[*.md]` `trim_trailing_whitespace = false`.

- [ ] **Step 6: Write `.gitattributes`**: `* text=auto eol=lf`, plus `*.png binary`, `*.ico binary`, `*.sqlite binary`.

- [ ] **Step 7: Write the `README.md` stub** — title "Acme Widget Co — Basket", one paragraph ("Proof of concept of a sales basket: Laravel 13 API + React/TypeScript UI. Work in progress — built PR by PR."), and a link to [`docs/README.md`](docs/README.md) for the design and plan.

- [ ] **Step 8: Verify the log stays out, then commit**

Run: `git add -A && git status --short`
Expected: `docs/discussion-log.md` is **not** listed; `docs/README.md`, `docs/design/*`, `docs/plan/*` are.

```bash
git commit -m "docs: add design and delivery plan"
```

- [ ] **Step 9: Create the public repo and push** — ⚠️ outward-facing: ask Hanna to confirm before running.

Run: `gh repo create acme-widget-basket --public --source=. --remote=origin --push --description "Acme Widget Co basket — Laravel 13 API + React/TypeScript UI"`
Expected: repo URL printed; `git log origin/main --oneline` shows the docs commit.

- [ ] **Step 10: Create the PR branch** — `git switch -c chore/project-setup`

---

### Task 2: Backend scaffold (generated files only)

**Files:**
- Create (generated): `backend/**`

**Interfaces:**
- Produces: a stock Laravel 13 app in `backend/` with `.env`, `database/database.sqlite`, app key, default migrations run.

- [ ] **Step 1: Scaffold**

Run (repo root): `composer create-project laravel/laravel backend`
Expected: ends with the migrations running against SQLite; no errors.

- [ ] **Step 2: Verify the stock app's tests pass before touching anything**

Run: `cd backend && php artisan test`
Expected: 2 tests pass (Unit + Feature examples).

- [ ] **Step 3: Verify secrets and generated data are ignored**

Run: `git status --short backend | Select-String '\.env$|vendor/|database\.sqlite'` (Git Bash: `git status --short backend | grep -E '\.env$|vendor/|database\.sqlite'`)
Expected: no output (`.env`, `vendor/`, the SQLite file are git-ignored by Laravel's own `.gitignore` files).

- [ ] **Step 4: Commit — generated files only, no edits**

```bash
git add backend
git commit -m "chore(backend): scaffold Laravel 13 application"
```

---

### Task 3: Backend tooling and API-only trim

**Files:**
- Modify: `backend/composer.json` (dev deps, `require`, scripts)
- Create: `backend/tests/Pest.php` (generated by `pest --init`), `backend/pint.json`, `backend/routes/api.php`, `backend/tests/Unit/.gitkeep`
- Modify: `backend/bootstrap/app.php` (register `api:` routes), `backend/routes/web.php`, `backend/tests/Feature/ExampleTest.php` → rename to `backend/tests/Feature/HealthTest.php`
- Delete: `backend/package.json`, `backend/vite.config.js`, `backend/resources/js/`, `backend/resources/css/`, `backend/resources/views/welcome.blade.php`, `backend/tests/Unit/ExampleTest.php`

**Interfaces:**
- Consumes: Task 2's Laravel app.
- Produces (used by Task 5's root scripts — names must match exactly):
  - `composer run setup` — idempotent; creates `.env` and `database/database.sqlite` only if missing, generates a key only if missing, runs `migrate --force` (no `--seed` until PR-03).
  - `composer run dev` — `php artisan serve --port=8000`, no process timeout.
  - `composer run test` — runs Pest.
  - `composer run lint` — `pint --test`; `composer run format` — `pint`.
  - An empty `routes/api.php` registered under the `/api` prefix.

- [ ] **Step 1: Switch to Pest**

Run (in `backend/`):
```bash
composer require pestphp/pest pestphp/pest-plugin-laravel --dev --with-all-dependencies
php vendor/bin/pest --init
```
Expected: `tests/Pest.php` created; `php artisan test` still passes.

- [ ] **Step 2: Write the health test (Pest) replacing the example tests**

Delete `tests/Feature/ExampleTest.php` and `tests/Unit/ExampleTest.php`; add `tests/Unit/.gitkeep` (the `Unit` suite in `phpunit.xml` needs the folder). Create `tests/Feature/HealthTest.php`:

```php
<?php

it('reports the application as healthy', function () {
    $this->get('/up')->assertOk();
});

it('answers unknown API routes with JSON, not an HTML page', function () {
    $this->get('/api/does-not-exist')
        ->assertNotFound()
        ->assertHeader('Content-Type', 'application/json');
});
```

- [ ] **Step 3: Run it** — `php artisan test` — Expected: 2 passed. (Both pass on the stock skeleton: `/up` exists and `/api/*` errors are already JSON — this pins that behaviour before we change routing.)

- [ ] **Step 4: Make the backend API-only**

- Delete the files listed under **Delete** above.
- `routes/web.php` becomes only `<?php` plus the comment `// API-only backend: routes live in routes/api.php. The UI is the separate app in ../frontend.`
- Create `routes/api.php` with `<?php` plus the comment `// Routes are added in PR-05 (see docs/design/06-api.md).`
- In `bootstrap/app.php` `withRouting(...)`, add `api: __DIR__.'/../routes/api.php',` between `web:` and `commands:`. Do **not** run `php artisan install:api` (it installs Sanctum — not needed, see 06-api.md).

- [ ] **Step 5: Rewrite `composer.json` scripts and pin the SQLite extension**

In `require`, add `"ext-pdo_sqlite": "*"` (Review Focus 3). Replace the `setup` and `dev` scripts and add `lint` / `format`; keep `test` and every `post-*` / `pre-*` script as generated:

```json
"setup": [
    "@php -r \"file_exists('.env') || copy('.env.example', '.env');\"",
    "@php -r \"file_exists('database/database.sqlite') || touch('database/database.sqlite');\"",
    "@php -r \"preg_match('/^APP_KEY=.+$/m', file_get_contents('.env')) || exit(1);\" || php artisan key:generate --ansi",
    "@php artisan migrate --force --ansi"
],
"dev": [
    "Composer\\Config::disableProcessTimeout",
    "@php artisan serve --port=8000"
],
"lint": "pint --test",
"format": "pint"
```

`composer install` is **not** inside `setup` (the root script runs it first, so `setup` can run on its own). The key line only generates a key when `.env` has none — so re-running setup never changes an existing key (Review Focus 1).

- [ ] **Step 6: Add `pint.json`** — `{ "preset": "laravel" }` — then run `composer run format` once and `composer run lint`.
Expected: lint reports no issues.

- [ ] **Step 7: Verify**

Run: `composer validate --no-check-publish && composer run setup && composer run setup && php artisan test && composer run lint`
Expected: composer.json valid; setup succeeds **twice**; 2 tests pass; lint clean. Then `php artisan route:list` shows `GET|HEAD up` and no `/` route.

- [ ] **Step 8: Commit in two commits**

```bash
git add backend/composer.json backend/composer.lock backend/tests backend/pint.json
git commit -m "chore(backend): switch to Pest and configure Pint"
git add -A backend
git commit -m "chore(backend): make the backend API-only and add cross-platform scripts"
```

---

### Task 4: Frontend scaffold and tooling

**Files:**
- Create (generated, own commit): `frontend/**` from the Vite `react-ts` template
- Modify: `frontend/vite.config.ts`, `frontend/package.json` (scripts), `frontend/src/index.css`, `frontend/src/App.tsx`, `frontend/src/main.tsx` (only if it imports removed files)
- Create: `frontend/src/test/setup.ts`, `frontend/src/App.test.tsx`
- Delete: `frontend/src/App.css`, `frontend/src/assets/`, `frontend/public/vite.svg` (demo content)

**Interfaces:**
- Produces (used by Task 5): `npm --prefix frontend run dev` (Vite on 5173, strict), `npm --prefix frontend test` (Vitest, single run), plus `lint`, `typecheck`, `build`.

- [ ] **Step 1: Scaffold** (repo root): `npm create vite@latest frontend -- --template react-ts` — if asked whether to install and start now, answer **No**. Then `npm --prefix frontend install`.

- [ ] **Step 2: Commit the untouched template**

```bash
git add frontend
git commit -m "chore(frontend): scaffold Vite React TypeScript app"
```

- [ ] **Step 3: Install tooling** (in `frontend/`)

```bash
npm i tailwindcss @tailwindcss/vite
npm i -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

- [ ] **Step 4: Write the failing smoke test** — `src/App.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('shows the shop name as the page heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Acme Widget Co' })).toBeInTheDocument()
  })
})
```

and `src/test/setup.ts` containing only `import '@testing-library/jest-dom/vitest'`.

- [ ] **Step 5: Run it to see it fail** — `npx vitest run` — Expected: FAIL (no `test` config yet / heading not found).

- [ ] **Step 6: Configure Vite** — `vite.config.ts` imports `defineConfig` from **`vitest/config`** (so `tsc` accepts the `test` key) and sets:
  - `plugins: [react(), tailwindcss()]` (`tailwindcss` from `@tailwindcss/vite`);
  - `server: { port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8000' } }` (Review Focus 2);
  - `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' }`.

- [ ] **Step 7: Replace the demo with a placeholder page**
  - `src/index.css` → only `@import "tailwindcss";`
  - `src/App.tsx` → `export default function App()` (no explicit return type — React 19 removed the global `JSX` namespace) rendering a `<main>` with Tailwind classes (`min-h-screen bg-slate-50 text-slate-900`, centred content) containing `<h1>` **"Acme Widget Co"** (`text-3xl font-semibold`) and a `<p>` "Basket coming soon."
  - Delete `src/App.css`, `src/assets/`, `public/vite.svg`; remove their imports and the `vite.svg` favicon link in `index.html`; set `<title>` to "Acme Widget Co".

- [ ] **Step 8: Set the scripts** in `frontend/package.json`: keep `dev`, `build`, `lint`, `preview` from the template; add `"typecheck": "tsc -b"` and `"test": "vitest run"`.

- [ ] **Step 9: Verify**

Run (in `frontend/`): `npm test && npm run typecheck && npm run lint && npm run build`
Expected: 1 test passed; no type errors; no lint errors; `dist/` built.

- [ ] **Step 10: Commit**

```bash
git add -A frontend
git commit -m "chore(frontend): add Tailwind, Vitest and the API proxy"
```

---

### Task 5: Root scripts, end-to-end check, PR

**Files:**
- Create: `package.json`, `package-lock.json` (repo root)
- Modify: `README.md` (quick start)

**Interfaces:**
- Consumes: Task 3's `composer run setup|dev|test|lint`, Task 4's `npm --prefix frontend run dev|test`.
- Produces: `npm run setup`, `npm run dev`, `npm test` at the repo root (used by every later PR, CI and the README).

- [ ] **Step 1: Create the root `package.json`** — `"private": true`, `"name": "acme-widget-basket"`, `"engines": { "node": ">=22" }`, and:

```json
"scripts": {
  "setup": "composer install --working-dir=backend && composer run setup --working-dir=backend && npm install --prefix frontend",
  "dev": "concurrently --kill-others --names api,web --prefix-colors blue,magenta \"composer run dev --working-dir=backend\" \"npm run dev --prefix frontend\"",
  "test": "composer run test --working-dir=backend && npm test --prefix frontend",
  "lint": "composer run lint --working-dir=backend && npm run lint --prefix frontend"
}
```

- [ ] **Step 2: Install** — `npm i -D concurrently` (root).

- [ ] **Step 3: Write the README quick start** — prerequisites (PHP 8.4 with `pdo_sqlite`, Composer 2, Node 22) and the three commands: `npm install`, `npm run setup`, `npm run dev`; open `http://localhost:5173`.

- [ ] **Step 4: Verify setup is repeatable (Review Focus 1)**

Run: note the `APP_KEY` line in `backend/.env`, then `npm run setup` **twice**.
Expected: both runs succeed; `APP_KEY` unchanged; `backend/database/database.sqlite` still present.

- [ ] **Step 5: Verify tests and lint from the root** — `npm test && npm run lint` — Expected: backend 2 passed, frontend 1 passed, both linters clean.

- [ ] **Step 6: Verify the running stack**

Run: `npm run dev` (leave running), then in a second terminal:
- `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/` → `200`, and the page in a browser shows "Acme Widget Co" in Tailwind styling;
- `curl -s -i http://localhost:5173/api/anything` → `404` with `Content-Type: application/json` — **Laravel** answered through the proxy (Vite alone would return its HTML page);
- `curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/up` → `200`.
Then press Ctrl+C in the first terminal → **both** `[api]` and `[web]` stop (Review Focus 4). Start `npm run dev` twice at once → the second fails loudly on the port instead of moving to 8001/5174 (Review Focus 2).

- [ ] **Step 7: Verify line endings (Review Focus 5)** — `git add -A && git ls-files --eol | Select-String "i/crlf"` (Git Bash: `git ls-files --eol | grep "i/crlf"`) — Expected: no output.

- [ ] **Step 8: Commit and push**

```bash
git add package.json package-lock.json README.md
git commit -m "chore: add root scripts to set up, run and test both apps"
git push -u origin chore/project-setup
```

- [ ] **Step 9: Open the PR** — `gh pr create --base main --title "chore: project setup" --body-file <file>`. The body lists: what is **generated** (the two scaffold commits) vs **hand-written** (the other commits), the verification results from Steps 4–7, and links to `docs/plan/PR-01-setup.md`. Ends with the attribution line from the session's instructions.

- [ ] **Step 10: Hanna reviews; merge with a merge commit** — after approval: `gh pr merge --merge --delete-branch`, then `git switch main && git pull`.
