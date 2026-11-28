# Acme Widget Co — Basket

[![CI](https://github.com/Hanna-Hinn/acme-widget-basket/actions/workflows/ci.yml/badge.svg)](https://github.com/Hanna-Hinn/acme-widget-basket/actions/workflows/ci.yml)

Proof of concept of a sales basket: a Laravel 13 API with a React/TypeScript UI.
Work in progress — built PR by PR.

The design, the decisions behind it and the delivery plan are in [`docs/`](docs/README.md).

## Quick start

**Prerequisites:** PHP 8.4 with the `pdo_sqlite` and `fileinfo` extensions enabled, Composer 2, Node.js 22.

```bash
npm install        # root tooling (runs both servers together)
npm run setup      # backend: dependencies, .env, SQLite database, migrations · frontend: dependencies
npm run dev        # Laravel API on :8000 + React app on :5173
```

Open <http://localhost:5173>. Stop both servers with `Ctrl+C`.

| Command | What it does |
|---------|--------------|
| `npm test` | Backend tests (Pest), then frontend tests (Vitest) |
| `npm run lint` | Backend (Pint), then frontend (oxlint) |

`npm run setup` is safe to run again: it never overwrites an existing `.env`, app key or database.
