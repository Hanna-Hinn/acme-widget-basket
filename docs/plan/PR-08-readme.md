# PR-08 — README and final review

| | |
|---|---|
| **Branch** | `docs/readme` |
| **Depends on** | PR-07 |
| **Estimate** | 20 min |
| **Goal** | A README a reviewer can follow in five minutes, then a last review of the whole repo. |

## README outline

1. **What this is** — two sentences + CI badges + a screenshot.
2. **Quick start** — prerequisites (PHP 8.4 with `pdo_sqlite`, Composer, Node 22), then
   `npm run setup` and `npm run dev`.
3. **How it works** — the architecture diagram, and how a quote is calculated (from
   [03](../design/03-architecture.md) and [05](../design/05-basket-logic.md)).
4. **Where to look** — a table pointing to `app/Basket/`, the four-example test, the API, the UI.
5. **Assumptions** — the list from [01-assignment.md](../design/01-assignment.md#assumptions).
6. **Design decisions** — a short list linking to [02-decisions.md](../design/02-decisions.md).
7. **Testing** — commands for each level, and the manual checklist.
8. **What I'd do next** — e.g. admin screen for rules, per-client delivery rates (D6),
   money in multiple currencies, production deploy behind one domain, rate limiting, and an
   OpenAPI (Swagger) file generated from the API reference.

## Final review

```mermaid
flowchart LR
    a[Self-review<br/>every file in app/Basket] --> b[Reviewer agent pass<br/>bugs · clean code · over-engineering]
    b --> c[Fix findings<br/>in small commits]
    c --> d[Clean clone:<br/>setup → dev → all tests]
    d --> e[Merge · tag v1.0.0]
```

- Review using the approach of the monorepo's code-reviewer agent (bugs, SOLID/DRY, "AI slop",
  and the Ponytail over-engineering check).
- Clone the repo into a fresh folder and follow only the README, as a reviewer would.

## Commits

- `docs: write README with quick start, design and assumptions`
- `refactor: …` / `fix: …` for any review findings

## Done when

- [ ] A fresh clone works by following the README alone
- [ ] All CI checks green on `main`
- [ ] The repo is public and the link works logged out
