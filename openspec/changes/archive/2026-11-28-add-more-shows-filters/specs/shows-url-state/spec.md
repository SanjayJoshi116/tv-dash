## ADDED Requirements

### Requirement: Extra filters are part of the URL
The Shows URL SHALL carry the rating range, year range, languages, networks and genre match mode alongside the other filters, each omitted when inactive or default. Out-of-range, reversed or non-numeric range values and unknown match modes SHALL fall back to inactive / default, and languages or networks not in the data SHALL be dropped, with the URL corrected without adding a history entry.

#### Scenario: Shared decade view
- **WHEN** the user opens a Shows URL with a year range of 1990–1999
- **THEN** only shows first aired in the 1990s are listed and the year range shows 1990–1999

#### Scenario: Reversed range
- **WHEN** the user opens a Shows URL with a rating range from 9 to 3
- **THEN** the rating filter is inactive and the range is removed from the URL
