## ADDED Requirements

### Requirement: A shrunken library is confirmed before it replaces the data
When a background reload (a refresh, a followed file's re-read, the check after an instant start from the saved copy) would replace the current data with one that has at least 30 % and at least 10 fewer shows, or at least 10 more skipped records, the app SHALL keep the current data and ask whether to load the new data, stating both show counts. Until the user answers, the saved copy SHALL NOT be overwritten. A file the user opens, the first load of a visit and switching to the site's data SHALL NOT be guarded.

#### Scenario: Broken save
- **WHEN** a followed file is re-read and now has 200 shows instead of 590
- **THEN** the 590 shows stay on screen and the app asks "The new file has 200 shows instead of 590 — load it anyway?"

#### Scenario: Load anyway
- **WHEN** the user chooses to load it
- **THEN** the new data replaces the current data and, for the site's CSV, becomes the saved copy

#### Scenario: Keep current
- **WHEN** the user keeps the current data
- **THEN** nothing changes, and the same new text is not asked about again during the visit

#### Scenario: Opened on purpose
- **WHEN** the user opens a smaller file from disk
- **THEN** it loads without asking

#### Scenario: Normal growth
- **WHEN** a refresh brings 5 fewer shows out of 590
- **THEN** it loads without asking
