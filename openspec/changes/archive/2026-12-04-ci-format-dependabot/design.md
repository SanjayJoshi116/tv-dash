## Context

Prettier 3 is a dev dependency; there is no `.prettierrc` beyond defaults used by `format`.

## Goals / Non-Goals

**Goals:** formatting enforced in CI; small regular dependency PRs.
**Non-Goals:** Renovate, auto-merge.

## Decisions

- **Dependabot over Renovate:** built into GitHub, no app install; groups: `npm-dev` (devDependencies), `npm-prod`, `actions`. Weekly, max 5 open PRs.
- **Lock-file rule still applies to Dependabot PRs:** CI's `npm ci` rejects a broken lock, so the existing gate covers them.
- **Formatting commit separate in history:** the one-off reformat is its own task so the diff is reviewable.

## Risks / Trade-offs

- [Dependabot's npm differs from CI's] → `npm ci` in CI is the gate; a failing Dependabot PR is regenerated locally with the CLAUDE.md lock command.
