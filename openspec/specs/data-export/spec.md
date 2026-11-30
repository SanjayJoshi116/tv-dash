# data-export Specification

## Purpose

Lets users take the shows list and statistics they are looking at out of the dashboard as files.

## Requirements

### Requirement: Export the filtered shows list as CSV
The Shows page SHALL offer an export that downloads every show matching the current filters, in the current sort order and regardless of pagination, as a CSV file with the same columns and list formatting as the dashboard's data file. Unknown values SHALL be written as empty cells. Importing the exported file as the dashboard's data file SHALL show the same shows with the same values.

#### Scenario: Filtered export
- **WHEN** 26 shows match the current filters across 2 pages and the user exports
- **THEN** the downloaded CSV contains a header row and 26 show rows in the displayed order

#### Scenario: Round trip
- **WHEN** an exported file is used as the dashboard's data file
- **THEN** the Shows page lists the same shows with the same names, ratings, genres and progress

### Requirement: CSV is safe to open in spreadsheets
Any exported cell whose text starts with `=`, `+`, `-`, `@`, a tab or a carriage return SHALL be prefixed with an apostrophe so spreadsheet programs don't treat it as a formula. Numeric cells SHALL be written as plain numbers.

#### Scenario: Formula-like title
- **WHEN** a show's name is `=HYPERLINK("http://x")`
- **THEN** the exported cell reads `'=HYPERLINK("http://x")`

### Requirement: Export statistics as JSON
The Statistics page SHALL offer an export that downloads a JSON file with the export date, the active scope (or none), the summary numbers and the data of every chart, computed for the shows in the current scope.

#### Scenario: Scoped stats export
- **WHEN** Statistics is scoped to Crime and the user exports
- **THEN** the JSON names the Crime scope and its numbers describe only Crime shows

### Requirement: Dated file names
Exported files SHALL be named with the kind and the local date, as `tv-shows-YYYY-MM-DD.csv` and `tv-stats-YYYY-MM-DD.json`.

#### Scenario: File name
- **WHEN** the user exports shows on 25 November 2026
- **THEN** the file is named `tv-shows-2026-11-25.csv`
