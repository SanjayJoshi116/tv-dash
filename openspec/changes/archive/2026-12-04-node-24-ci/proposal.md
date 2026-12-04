## Why

CI runs `node-version: 20`, which reached end of life in April 2026: no security fixes, and newer tooling is starting to drop it. The CLAUDE.md lock-file rule (`npx -y npm@10 install` as "CI's npm") is tied to it. 1 of 23 changes for `IDEAS.md` → Outside `src/`; first, so every later change runs on a supported toolchain.

## What Changes

- CI (`ci.yml`, both jobs) moves to **Node 24** (active LTS); `actions/setup-node` reads the version from a new `.nvmrc`.
- `package.json` gets `"engines": { "node": ">=24" }`.
- The lock file is regenerated with Node 24's bundled npm (11); the CLAUDE.md lock-file rule becomes `npx -y npm@11 install` and keeps the nested-esbuild check.
- No app behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `.github/workflows/ci.yml`, new `.nvmrc`, `package.json` (`engines`), `package-lock.json` (regenerated), `CLAUDE.md` lock-file section, `Claude_History.md` (toolchain), README setup (Node version).
- Docs: `Claude_History.md`, `IDEAS.md` (remove Outside `src/` P1 "Node 20 is EOL (April 2026)"), `CHANGELOG.md`, `features.txt` header, `BUG_BACKLOG.md` header, `IDEAS.md` "Last updated", version 0.4.164 (`package.json` → the CLAUDE.md lock-file command)
