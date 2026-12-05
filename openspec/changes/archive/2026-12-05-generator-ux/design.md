## Decisions

- **Thumbnails via Tk `PhotoImage` from PNG/JPEG bytes:** Tk 8.6 reads PNG natively; JPEG needs Pillow — request TMDB's PNG-free `w92` JPEG and add `Pillow` as a dependency (declared in `pyproject.toml`), loaded in a worker and posted to the UI.
- **Theme from the dashboard's Default Dark tokens**, copied once into a small palette dict (no runtime link to `src/themes.ts`).
- **Key bindings on the window, not global.**

## Notes from apply (0.4.185)

- The poster fetch is `TmdbClient.poster()` in core (all HTTP goes through the client; the image host gets no credential), so core is touched after all.
- Pillow is an optional extra (`pyproject.toml` `preview`), not a dependency; CI runs without it.
- Light / dark follows the OS setting; `TVDASH_GEN_THEME=dark|light` overrides it.

## Risks / Trade-offs

- [Pillow adds a binary dependency] → optional: without it, the preview shows the overview only.
