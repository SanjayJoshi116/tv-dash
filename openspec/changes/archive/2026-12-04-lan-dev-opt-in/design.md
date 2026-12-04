## Context

Playwright's dev server URL is `http://localhost:${PORT}`; nothing else needs LAN access.

## Decisions

- **Remove `server.host` from config** rather than an env switch: the CLI flag is the documented Vite way and visible in the script.

## Risks / Trade-offs

- [Someone relied on LAN access] → `dev:lan` named in README and the CHANGELOG.
