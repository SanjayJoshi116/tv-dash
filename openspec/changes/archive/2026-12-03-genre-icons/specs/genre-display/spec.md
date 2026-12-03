## ADDED Requirements

### Requirement: Genre tags carry an icon
A genre tag for a common TV genre SHALL show a small icon for that genre before its name, the same icon wherever the genre appears. The icon SHALL be hidden from screen readers. A genre without an icon (rare or unknown) SHALL show its name only.

#### Scenario: Show Detail genres
- **WHEN** Show Detail lists the genres "Drama" and "Crime"
- **THEN** each tag shows its genre's icon before the name

#### Scenario: Screen reader
- **WHEN** a screen reader reads a "Comedy" tag
- **THEN** it announces "Comedy" with no icon name

#### Scenario: Unknown genre
- **WHEN** a show lists "Telenovela"
- **THEN** its tag shows "Telenovela" with no icon
