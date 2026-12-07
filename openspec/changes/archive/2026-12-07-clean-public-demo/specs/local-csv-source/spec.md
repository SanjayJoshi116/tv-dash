## MODIFIED Requirements

### Requirement: Demo data in development
In a development build, opening the app with `?data=demo` SHALL display a bundled synthetic dataset for that visit, without saving it as the source and without fetching the site's CSV. `?data=demo-edge` SHALL do the same with a second bundled dataset that adds rows the parser skips or flags (at least one skipped record and one row per notice reason), so the warning banner and its notices can be checked. Production builds SHALL ignore both parameters.

#### Scenario: Demo in dev
- **WHEN** a developer opens `/?data=demo` on the dev server
- **THEN** the dashboard shows the demo shows, and opening `/` afterwards shows the usual data

#### Scenario: Edge cases in dev
- **WHEN** a developer opens `/?data=demo-edge` on the dev server
- **THEN** the demo shows load and the data warning banner reports the skipped record and the notices

#### Scenario: Production
- **WHEN** a user opens `/?data=demo` or `/?data=demo-edge` on a production build
- **THEN** the site's CSV is loaded as usual
