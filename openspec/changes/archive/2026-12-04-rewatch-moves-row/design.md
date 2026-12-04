## Context

`CsvStore.update(tv_id, row)` replaces the row in place and writes atomically.

## Decisions

- **`update(tv_id, row, move_to_end=True)`**: remove + append inside the same atomic write.
- **Checkbox state is per save, default off** (the default action is "move"), not persisted.

## Risks / Trade-offs

- [A metadata refresh moving rows] → `bulk-refresh` calls `update(..., move_to_end=False)` explicitly (its spec says row order is untouched).
