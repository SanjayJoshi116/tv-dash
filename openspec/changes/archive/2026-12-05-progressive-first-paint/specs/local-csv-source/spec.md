## ADDED Requirements

### Requirement: Big libraries paint before the parse ends
For a library large enough that parsing takes noticeably long, the app SHALL show the first shows before the whole file is parsed, marked as still loading, and SHALL replace them with the full data when the parse ends. Statistics and totals SHALL only be shown for the full data. A parse that fails after partial data was shown SHALL follow the same error rules as a failed load.

#### Scenario: Very large CSV
- **WHEN** the app loads a CSV with tens of thousands of shows
- **THEN** the Shows page lists the first shows with a "Loading more…" hint before the parse ends, and the full list once it ends

#### Scenario: Totals wait
- **WHEN** partial data is shown
- **THEN** library totals and statistics show their loading state until the full data is in, export waits for the full data, and the list's filters and page in the address are kept as they are
