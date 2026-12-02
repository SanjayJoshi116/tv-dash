## MODIFIED Requirements

### Requirement: Big files don't freeze the page
Parsing a CSV of 1 MB or more SHALL NOT block the page: the dashboard SHALL stay responsive to input while it is parsed and SHALL show that the file is being loaded. While a local file of 1 MB or more is being parsed in the background, the loading indication SHALL show the file's name and the share of the file processed so far as a whole percentage, updated at least once per second while parsing continues and never decreasing; it SHALL disappear when the data is shown or the open fails or is overtaken. The parse result — shows, skipped-row warnings and their order, and errors — SHALL be the same as without progress reporting. Smaller files and environments that can't parse in the background SHALL parse as before, with the same result.

#### Scenario: Large export
- **WHEN** the user opens a 5 MB CSV
- **THEN** a loading indication is shown, the page still reacts to scrolling and clicks, and the data appears when parsing finishes

#### Scenario: Progress shown
- **WHEN** the user opens a 5 MB CSV named `export.csv`
- **THEN** the loading indication reads "Reading export.csv…" with a percentage that increases until the data appears

#### Scenario: Same warnings
- **WHEN** a 2 MB CSV with a wrong-field-count row and a duplicate TV ID is opened as a local file, and the same text is parsed without progress reporting
- **THEN** both list the same shows and the same warnings in the same order

#### Scenario: Small file
- **WHEN** the user opens a 50 KB CSV
- **THEN** the data appears without a percentage being shown
