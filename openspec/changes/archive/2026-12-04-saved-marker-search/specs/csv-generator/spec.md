## ADDED Requirements

### Requirement: Search results show saved shows
The generator's search results SHALL mark each show that is already in the CSV, with the seasons watched as compressed ranges (for example "✓ S1–S3, S5"). The mark SHALL update when the user saves a show from the results.

#### Scenario: Saved show in results
- **WHEN** the user searches and a result is already saved with seasons 1, 2, 3 and 5
- **THEN** its row shows "✓ S1–S3, S5"

#### Scenario: Saving updates the mark
- **WHEN** the user saves a new show from the results
- **THEN** its row shows the saved mark without searching again
