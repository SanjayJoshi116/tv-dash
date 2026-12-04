## Context

CI pins Node 20 in two jobs; the lock file is written by `npx -y npm@10 install` so a local npm can't produce a lock CI's `npm ci` rejects (the nested `vitest/node_modules/esbuild` entry broke `npm ci` twice).

## Goals / Non-Goals

**Goals:** a supported Node in CI and locally, one place that names the version.
**Non-Goals:** Vite / Vitest upgrades (`dedupe-vite` is next), Python tooling.

## Decisions

- **Node 24 over 22:** 24 is the active LTS (maintained to April 2028); 22 is already in maintenance. The build floor (ES2023 target) needs nothing newer.
- **`.nvmrc` as the single source:** `setup-node` uses `node-version-file: .nvmrc`; local `nvm use` / fnm read the same file. `engines` documents the floor (`>=24`) and npm warns on older Node.
- **Lock rule follows CI's npm:** Node 24 ships npm 11, so the rule becomes `npx -y npm@11 install`; the regenerated lock is checked with `npm ci` locally before committing, plus the esbuild grep.

## Risks / Trade-offs

- [npm 11 rewrites the lock format / optional-dep entries] → regenerate once, run `npm ci` + the full checks; the diff is reviewed for removed optional esbuild entries.
- [Contributors on Node 20/22] → `engines` warns; README states the version.
