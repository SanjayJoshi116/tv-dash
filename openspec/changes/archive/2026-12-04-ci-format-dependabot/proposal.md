## Why

`npm run format` only rewrites `src` locally, so formatting drifts; dependency updates arrive in rare big jumps, which is when the lock-file rules bite. 6 of 23 changes for `IDEAS.md` → Outside `src/`.

## What Changes

- New `format:check` script (`prettier --check src e2e`), run in CI's build job; `format` also covers `e2e/`.
- One formatting pass over `e2e/` (and any `src` drift) so the check starts green.
- `.github/dependabot.yml`: npm, GitHub Actions and pip (after `python-project` adds `pyproject.toml`, the pip entry is added there), grouped, weekly.
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `package.json` scripts, `.github/workflows/ci.yml`, new `.github/dependabot.yml`, `.prettierignore` if needed, `e2e/**` (formatting only), `Claude_History.md`.
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P2 "Prettier check + Dependabot"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.170 (`package.json` → the CLAUDE.md lock-file command)
