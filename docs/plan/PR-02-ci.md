# PR-02 — Continuous integration

| | |
|---|---|
| **Branch** | `ci/github-actions` |
| **Depends on** | PR-01 |
| **Estimate** | 20 min |
| **Goal** | Every later PR shows green checks for lint and tests. Done early so PRs 3–8 are all checked. |

## The workflow

One file, `.github/workflows/ci.yml`, runs on every pull request and every push to `main`
(decision D16). This PR adds the `backend` and `frontend` jobs; PR-07 adds the `e2e` job.

```mermaid
flowchart LR
    subgraph be [backend job]
        b1[checkout] --> b2["setup PHP 8.4<br/>+ composer cache"] --> b3[composer install] --> b4[".env + key:generate"] --> b5["Pint --test"] --> b6[Pest]
    end
    subgraph fe [frontend job]
        f1[checkout] --> f2["setup Node 22<br/>+ npm cache"] --> f3[npm ci] --> f4[ESLint] --> f5[tsc] --> f6[Vitest] --> f7[vite build]
    end
```

| Setting | Value | Why |
|---------|-------|-----|
| Triggers | `pull_request`, and `push` to `main` | No path filters: every change is checked, including changes to the workflow itself |
| PHP setup | `shivammathur/setup-php` with extensions `pdo_sqlite`, `mbstring` | The standard PHP setup action |
| Backend env | `cp .env.example .env && php artisan key:generate` before tests | `phpunit.xml` sets no `APP_KEY`; Laravel refuses to boot without one |
| Concurrency | cancel in-progress runs of the same branch | No wasted runs on quick re-pushes |
| Working directory | per job: `defaults.run.working-directory: backend` / `frontend` | Each job stays in its own folder |

## Steps

1. Add `.github/workflows/ci.yml` with the two jobs.
2. Push the branch, open the PR, confirm both jobs run and pass.
3. Add a CI status badge to the README stub.

## Commits

- `ci: run backend lint and tests`
- `ci: run frontend lint, type check, tests and build`
- `docs: add CI badge to README`

## Done when

- [ ] Both jobs are green on the PR
- [ ] Breaking a test on purpose (then reverting) turns the check red — proves the check is real
