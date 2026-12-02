## MODIFIED Requirements

### Requirement: Every skipped row can be listed
The CSV warning banner SHALL show the number of skipped rows and the number of kept rows that look inconsistent (only the counts that are non-zero), and the first three warnings. When there are more, it SHALL offer "Show all N" which lists every warning in place, in a scrollable area of limited height. It SHALL NOT refer users to the browser console.

#### Scenario: Twelve warnings
- **WHEN** 12 rows were skipped and the user chooses "Show all 12"
- **THEN** all 12 warnings are listed in the banner and the page below stays in place

#### Scenario: Skipped and inconsistent rows
- **WHEN** 2 rows were skipped and 3 kept rows look inconsistent
- **THEN** the banner title reads "2 rows in tv_series.csv skipped · 3 rows look inconsistent"

### Requirement: Warnings are summarized by reason
The CSV warning banner SHALL summarize the warnings by reason — wrong field count, invalid TV ID, duplicate TV ID, then episodes watched over total, watched season beyond the season count, negative value, unreadable first air date — with a count per reason that occurs, in that fixed order, singular / plural as appropriate. Each listed and copied warning for a skipped row SHALL keep its existing text, so a dismissed set of warnings stays dismissed as long as no new warning appears.

#### Scenario: Mixed reasons
- **WHEN** the CSV has one row with a wrong field count and two rows with duplicate TV IDs
- **THEN** the banner summary reads "1 wrong field count · 2 duplicate TV IDs"

#### Scenario: Dismissal survives the update
- **WHEN** the user dismissed a set of warnings before this change and reloads with the same CSV, which has no inconsistent rows
- **THEN** the banner stays hidden

## ADDED Requirements

### Requirement: Inconsistent rows are flagged but kept
A row whose values contradict each other or are invalid — episodes watched above total episodes, a watched season above the season count, a negative count, popularity or runtime, a non-empty first air date that is not a valid date — SHALL be kept and shown unchanged everywhere, and SHALL produce a warning naming the record, the show and the problem, without saying the row was skipped. Such warnings SHALL never make the file fail to load. When only such warnings exist, the banner SHALL be informational rather than a warning.

#### Scenario: Over-watched show
- **WHEN** a row has 110 episodes watched and 100 total episodes
- **THEN** the show appears in the library and the banner lists "tv_series.csv: record N (Name) — episodes watched (110) exceed total episodes (100)"

#### Scenario: Only notices
- **WHEN** every row is kept and one row has an unreadable first air date
- **THEN** an informational banner reads "1 row in tv_series.csv looks inconsistent"
