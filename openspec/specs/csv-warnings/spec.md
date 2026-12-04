# csv-warnings Specification

## Purpose

Makes skipped CSV rows visible and actionable for every user: the full list is reachable in the app, it can be copied for a bug report, and dismissing it is remembered until the problems change.
## Requirements
### Requirement: Every skipped row can be listed
The CSV warning banner SHALL show the number of skipped rows and the number of kept rows that look inconsistent (only the counts that are non-zero), and the first three warnings. When there are more, it SHALL offer "Show all N" which lists every warning in place, in a scrollable area of limited height. It SHALL NOT refer users to the browser console.

#### Scenario: Twelve warnings
- **WHEN** 12 rows were skipped and the user chooses "Show all 12"
- **THEN** all 12 warnings are listed in the banner and the page below stays in place

#### Scenario: Skipped and inconsistent rows
- **WHEN** 2 rows were skipped and 3 kept rows look inconsistent
- **THEN** the banner title reads "2 rows in tv_series.csv skipped · 3 rows look inconsistent"

### Requirement: Warnings can be copied
The banner SHALL offer a "Copy" action that copies every warning, one per line, to the clipboard, and confirms it. If the clipboard is unavailable, it SHALL say the copy failed.

#### Scenario: Copy
- **WHEN** the user chooses Copy
- **THEN** the clipboard holds all warnings separated by line breaks and a "Copied" confirmation appears

### Requirement: Dismissal is remembered per set of warnings
Dismissing the banner SHALL keep it hidden — across reloads and later visits — for as long as the CSV produces the same set of warnings. A different set (a new, removed or changed warning) SHALL show the banner again. Resetting saved settings SHALL show it again.

#### Scenario: Reload after dismiss
- **WHEN** the user dismisses the banner and reloads with the same CSV
- **THEN** the banner is not shown

#### Scenario: New problem
- **WHEN** the CSV later produces a warning that wasn't in the dismissed set
- **THEN** the banner is shown with all current warnings

### Requirement: Warnings are summarized by reason
The CSV warning banner SHALL summarize the warnings by reason — wrong field count, invalid TV ID, duplicate TV ID, then episodes watched over total, watched season beyond the season count, negative value, unreadable first air date, unreadable last-watched date, unreadable season in progress, poster URL not allowed — with a count per reason that occurs, in that fixed order, singular / plural as appropriate. Each listed and copied warning for a skipped row SHALL keep its existing text, so a dismissed set of warnings stays dismissed as long as no new warning appears.

#### Scenario: Mixed reasons
- **WHEN** the CSV has one row with a wrong field count and two rows with duplicate TV IDs
- **THEN** the banner summary reads "1 wrong field count · 2 duplicate TV IDs"

#### Scenario: Dismissal survives the update
- **WHEN** the user dismissed a set of warnings before this change and reloads with the same CSV, which has no inconsistent rows
- **THEN** the banner stays hidden

### Requirement: Inconsistent rows are flagged but kept
A row whose values contradict each other or are invalid — episodes watched above total episodes, a watched season or the season in progress above the season count, a negative count, popularity or runtime, a non-empty first air date that is not a valid date — SHALL be kept and shown unchanged everywhere, and SHALL produce a warning naming the record, the show and the problem, without saying the row was skipped. Such warnings SHALL never make the file fail to load. When only such warnings exist, the banner SHALL be informational rather than a warning. The banner SHALL count affected rows, not warnings (one row with several problems is one row). The values behind a problem (counts, the unreadable date) SHALL be listed and copied with the warning but SHALL NOT be part of what a dismissal remembers, so a dismissed banner stays dismissed when only those values change.

#### Scenario: Over-watched show
- **WHEN** a row has 110 episodes watched and 100 total episodes
- **THEN** the show appears in the library and the banner lists "tv_series.csv: record N (Name) — episodes watched exceed total episodes (110 watched, 100 total)"

#### Scenario: Only notices
- **WHEN** every row is kept and one row has an unreadable first air date
- **THEN** an informational banner reads "1 row in tv_series.csv looks inconsistent"

### Requirement: Many notices of one kind are capped
When more than 50 kept rows share one inconsistency reason, the expanded warning list and the copied text SHALL include the first 50 of them followed by one line stating how many more rows have that problem. Warnings for skipped rows SHALL always be listed in full. Counts in the title and summary SHALL still include every row, and dismissing SHALL still apply to the complete set of warnings.

#### Scenario: Every date unreadable
- **WHEN** 1,284 kept rows have an unreadable first air date and the user chooses "Show all"
- **THEN** 50 of those warnings are listed, followed by "+ 1,234 more unreadable first air dates", and the summary reads "1,284 unreadable first air dates"
