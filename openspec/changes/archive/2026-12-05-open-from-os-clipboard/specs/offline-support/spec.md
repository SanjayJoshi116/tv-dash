## ADDED Requirements

### Requirement: Installed app handles CSV files
The installable app's manifest SHALL declare it as a handler for CSV files, at the app's base path.

#### Scenario: Manifest entry
- **WHEN** the manifest is served (at the domain root or a sub-path)
- **THEN** it declares a file handler for `.csv` / `text/csv` whose action is inside the app's base path
