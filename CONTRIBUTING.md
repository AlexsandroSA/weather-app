# Contributing

This repo uses **trunk-based development**. `main` is the only long-lived branch and is always releasable. Every change lands through a **small, short-lived PR**, and **guardrails must pass before you commit, push or merge**.

## Workflow

```bash
git switch main && git pull                    # start from the latest trunk
git switch -c fix/denied-geolocation          # short-lived branch: <type>/<short-description>
# …small change + tests…
git commit -m "fix(geo): handle denied permission"   # hooks run lint, types, tests
git push -u origin fix/denied-geolocation            # hook runs check + build
# open a PR into main → CI must be green → squash-merge → delete the branch
```

Rules:

- **Small PRs.** One concern per PR, ideally under 400 changed lines (CI warns above that). Split refactors from behavior changes.
- **Short-lived branches.** Merge within a day, rebase on `main` if it moves, and delete the branch after merge.
- **No direct commits or pushes to `main`.** The local hooks block them.
- **Unfinished work** may be merged only if it is hidden (not reachable in the UI) and doesn't break anything.
- **Squash-merge**, so each PR becomes one Conventional Commit on `main`.
- **Tests come with the change.** Bug fixes start with a failing test; known bugs can be pinned with `it.fails` until fixed.
- **Animations follow [docs/ANIMATIONS.md](docs/ANIMATIONS.md)** (CSS first, motion tokens, reduced motion).

## Guardrails

| When | What runs | Where |
|------|-----------|-------|
| `git commit` | Blocks commits on `main`. Runs `npm run check` (ESLint with zero warnings, `tsc`, Vitest) | `.githooks/pre-commit` |
| `git commit` | Subject must follow [Conventional Commits](https://www.conventionalcommits.org): `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert` | `.githooks/commit-msg` |
| `git push` | Blocks pushes to `main`. Runs `npm run check` and `npm run build` | `.githooks/pre-push` |
| PR into `main` and push to `main` | Lint, type-check, unit tests with a coverage floor (90% lines, 85% branches), build, E2E in Chromium, PR-size warning | `.github/workflows/pull_request.yml` |

The hooks are installed automatically by `npm install` (the `prepare` script sets `git config core.hooksPath .githooks`). To install them manually, run `npm run prepare`.

Run everything yourself at any time:

```bash
npm run check          # lint + type-check + unit tests
npm run test:coverage  # unit tests with the coverage floor
npm run build          # production build
npm run e2e            # E2E (starts the dev server; first run: npx playwright install chromium)
```

Emergency bypass, for exceptional cases only, and say why in the PR: `ALLOW_MAIN=1` (the main-branch block only) or `--no-verify` (skips the hooks). CI still runs.

## Server-side protection (GitHub settings)

Local hooks can be skipped, so `main` must also be protected on GitHub: **Settings → Branches → Add rule** (or Rulesets) for `main`:

- Require a pull request before merging.
- Require the status checks **Guardrails** and **E2E (Chromium)** to pass, and require the branch to be up to date.
- Allow squash merging only, and automatically delete head branches.
- Block force pushes and deletions.

## Setup

See the [README](README.md#-getting-started). Use the Node version in `.nvmrc` (`nvm use`).
