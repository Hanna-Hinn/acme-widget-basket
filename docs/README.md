# Acme Widget Co — Design & Delivery Plan

This folder holds the design and the step-by-step delivery plan for the Acme Widget Co basket
proof of concept. Read it before reading the code: every decision in the code is explained here.

> **Viewing the diagrams:** they are written in [Mermaid](https://mermaid.js.org/). GitHub renders
> them automatically. In VS Code, install the *Markdown Preview Mermaid Support* extension and open
> the Markdown preview (`Ctrl+Shift+V`).

## How to read this folder

Read the design first (what and why), then the plan (how, PR by PR).

| # | Document | What it answers |
|---|----------|-----------------|
| 1 | [design/01-assignment.md](design/01-assignment.md) | What was asked, the rules hidden in the examples, and our assumptions |
| 2 | [design/02-decisions.md](design/02-decisions.md) | Every decision we made, the options we compared, and why we picked one |
| 3 | [design/03-architecture.md](design/03-architecture.md) | The big picture: repo layout, layers, request flow, clean-code rules |
| 4 | [design/04-data-model.md](design/04-data-model.md) | Database tables, Eloquent models, seed data |
| 5 | [design/05-basket-logic.md](design/05-basket-logic.md) | The basket: how it adds items, applies offers and delivery (7 files) |
| 6 | [design/06-api.md](design/06-api.md) | The HTTP contract between React and Laravel |
| 7 | [design/07-frontend.md](design/07-frontend.md) | The React UI: screens, components, state |
| 8 | [design/08-testing-strategy.md](design/08-testing-strategy.md) | What we test, at which level, and how CI runs it |
| — | [manual-test-checklist.md](manual-test-checklist.md) | Checking the app by hand, step by step |
| 9 | [design/09-logging.md](design/09-logging.md) | What we log, with a request ID that follows each request from browser to server |

## Delivery plan — one PR at a time

Each PR is small, has one topic, and is **squash-merged** into `main` (decision D17): every commit on
`main` is one complete, reviewed, CI-green PR, so any release can be rolled back by reverting one
commit. The small conventional commits stay visible on each PR.

| PR | Plan | Topic | Estimate |
|----|------|-------|----------|
| 1 | [plan/PR-01-setup.md](plan/PR-01-setup.md) | Repo, Laravel 13 backend, Vite + React + TS frontend, tooling | 45 min |
| 2 | [plan/PR-02-ci.md](plan/PR-02-ci.md) | GitHub Actions (`ci.yml`): lint and tests on every PR | 20 min |
| 3 | [plan/PR-03-database.md](plan/PR-03-database.md) | Migrations, models, casts, seeders | 30 min |
| 4 | [plan/PR-04-basket-logic.md](plan/PR-04-basket-logic.md) | Basket, delivery and offer strategies (test-first) | 50 min |
| 5 | [plan/PR-05-api.md](plan/PR-05-api.md) | Four endpoints (3 reads + quote), request IDs, logs | 55 min |
| 6 | [plan/PR-06-frontend.md](plan/PR-06-frontend.md) | React UI: product grid, basket drawer, saved basket, tests | 80 min |
| 7 | [plan/PR-07-e2e-and-manual-tests.md](plan/PR-07-e2e-and-manual-tests.md) | Playwright end-to-end tests and the manual test checklist | 40 min |
| 8 | [plan/PR-08-readme.md](plan/PR-08-readme.md) | Final README: how it works, how to run, assumptions | 20 min |

**Total: about 5½ hours.** The brief suggests 2–4 hours; storing all rules in the database, the
end-to-end tests, CI, logging and the saved basket are deliberate additions (see [decisions](design/02-decisions.md)).

```mermaid
gitGraph
  commit id: "docs: design and plan"
  branch chore/project-setup
  commit id: "chore: scaffold backend"
  commit id: "chore: scaffold frontend"
  checkout main
  merge chore/project-setup
  branch ci/github-actions
  commit id: "ci: lint and tests"
  checkout main
  merge ci/github-actions
  branch feat/database
  commit id: "feat(db): schema + seeds"
  checkout main
  merge feat/database
  branch feat/basket-logic
  commit id: "feat(basket): Basket"
  checkout main
  merge feat/basket-logic
  branch feat/api
  commit id: "feat(api): quote endpoint"
  checkout main
  merge feat/api
  branch feat/frontend
  commit id: "feat(ui): basket page"
  checkout main
  merge feat/frontend
  branch test/e2e
  commit id: "test(e2e): examples"
  checkout main
  merge test/e2e
  branch docs/readme
  commit id: "docs: readme"
  checkout main
  merge docs/readme
```

## Status

| Item | Status |
|------|--------|
| Design | Approved; built in PRs 1–8 |
| Open questions | None — all answered in [design/02-decisions.md](design/02-decisions.md) |
