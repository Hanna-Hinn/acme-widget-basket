# PR-01 — Project setup

| | |
|---|---|
| **Branch** | `chore/project-setup` |
| **Depends on** | nothing (first PR) |
| **Estimate** | 45 min |
| **Goal** | An empty but working monorepo: Laravel 13 API in `backend/`, Vite + React + TS + Tailwind in `frontend/`, test tools installed, one command to start both. No business code. |

## Flow

```mermaid
flowchart TD
    a[Enable PHP extensions<br/>fileinfo · pdo_sqlite · sqlite3] --> b[git init · .gitignore · .editorconfig]
    b --> c[Initial commit on main:<br/>docs/ + README stub]
    c --> d[Create GitHub repo, push main]
    d --> e[Branch chore/project-setup]
    e --> f[Scaffold backend/<br/>Laravel 13]
    f --> g[Switch backend to Pest<br/>add Pint config]
    g --> h[Trim Laravel's frontend files<br/>register routes/api.php]
    h --> i[Scaffold frontend/<br/>Vite react-ts]
    i --> j[Tailwind · Vitest · Testing Library<br/>Vite /api proxy]
    j --> k[Root package.json<br/>setup · dev · test]
    k --> l[Verify: both servers start,<br/>both test runners pass]
    l --> m[Push, open PR, merge]
```

## Steps

### 1. Machine prerequisites (not committed)

Enable the extensions Laravel and SQLite need:

```powershell
$phpDir = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\PHP.PHP.8.4_Microsoft.Winget.Source_8wekyb3d8bbwe"
(Get-Content "$phpDir\php.ini") -replace '^;extension=(fileinfo|pdo_sqlite|sqlite3)\s*$', 'extension=$1' | Set-Content "$phpDir\php.ini"
php -m | Select-String 'fileinfo|pdo_sqlite|sqlite3'
```

Check `gh auth status` (GitHub CLI) for creating the repo and PRs.

### 2. Repository bootstrap — directly on `main`

- `git init -b main`
- `.gitignore` (root): OS/editor files, `.playwright-mcp/`, and **`docs/discussion-log.md`** (kept
  local, decision D24); each sub-project keeps its own generated `.gitignore`.
- `.editorconfig`: UTF-8, LF, 4 spaces for PHP, 2 for TS/JSON/YAML/MD.
- `.gitattributes`: `* text=auto eol=lf` (we are on Windows; keeps line endings consistent).
- `README.md` stub: one paragraph + link to `docs/`.
- Commit: `docs: add design and delivery plan`
- Create the public GitHub repo **`acme-widget-basket`** (decision D23) and push `main`.

### 3. Backend scaffold — branch `chore/project-setup`

```powershell
composer create-project laravel/laravel backend
```

- Creates `.env`, the SQLite file and runs the default migrations.
- Commit: `chore(backend): scaffold Laravel 13 application` — **only generated files**, so reviewers
  can skip it.

### 4. Backend tooling

- Replace PHPUnit with Pest:
  `composer require pestphp/pest pestphp/pest-plugin-laravel --dev --with-all-dependencies`, then
  `./vendor/bin/pest --init`. Convert the two example tests.
- `pint.json` with the `laravel` preset. (No static-analysis tool — decision D27.)
- Commit: `chore(backend): switch to Pest and configure Pint`

### 5. Make the backend API-only

- Delete Laravel's frontend files: `package.json`, `vite.config.js`, `resources/js`, `resources/css`,
  and the `welcome` view + its `/` route.
- Edit the `setup` and `dev` scripts in `backend/composer.json`: the skeleton's versions call `npm`,
  which breaks once `package.json` is gone.
- Create `routes/api.php` and register it in `bootstrap/app.php` (`api: __DIR__.'/../routes/api.php'`).
  The file stays empty until PR-05 adds the real routes.
- Commit: `chore(backend): remove frontend scaffolding and register API routes`

### 6. Frontend scaffold

```powershell
npm create vite@latest frontend -- --template react-ts
```

- Commit: `chore(frontend): scaffold Vite React TypeScript app` — generated files only.

### 7. Frontend tooling

- Tailwind CSS v4: `npm i tailwindcss @tailwindcss/vite`, add the Vite plugin,
  `@import "tailwindcss";` in `index.css`. Remove the Vite demo content.
- Vitest + Testing Library:
  `npm i -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom`,
  `test` block in `vite.config.ts` (import `defineConfig` from `vitest/config`, or `tsc` rejects the
  `test` key), a setup file that imports `@testing-library/jest-dom/vitest`, one smoke test.
- Vite proxy in `vite.config.ts`: `server.proxy['/api'] = 'http://127.0.0.1:8000'`.
- Scripts: `dev`, `build`, `lint`, `typecheck` (`tsc -b`), `test` (`vitest run`).
- Commit: `chore(frontend): add Tailwind, Vitest and API proxy`

### 8. Root scripts (decision D22)

Root `package.json` with `concurrently`:

| Script | Does |
|--------|------|
| `npm run setup` | `composer install`, create `.env` and the SQLite file if missing, generate the app key if missing, `migrate` (seeding is added in PR-03), `npm install` in `frontend/` |
| `npm run dev` | starts `php artisan serve` and `vite` together |
| `npm test` | backend tests, then frontend tests |

Every script must work in Windows cmd/PowerShell **and** macOS/Linux shells. No `cp`, `copy` or
`touch`: files are created with PHP, e.g.
`php -r "file_exists('.env') || copy('.env.example', '.env');"`.
The reviewer's steps are therefore: `npm install` (root, installs `concurrently`), `npm run setup`,
`npm run dev`.

- Commit: `chore: add root scripts to set up, run and test both apps`

## Done when

- [ ] `npm run setup` then `npm run dev` starts both apps
- [ ] `http://localhost:5173` shows a blank Tailwind-styled page
- [ ] `http://localhost:5173/api/anything` returns Laravel's JSON 404 (not Vite's app) — proves the
      proxy forwards `/api` to Laravel; the real check with `/api/products` comes in PR-05
- [ ] `php artisan test` and `npm test` (frontend) both pass
- [ ] `vendor/bin/pint --test` passes
- [ ] PR description lists what was generated vs hand-written
