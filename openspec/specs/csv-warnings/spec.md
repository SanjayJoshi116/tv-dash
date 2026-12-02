# csv-warnings Specification

## Purpose

Makes skipped CSV rows visible and actionable for every user: the full list is reachable in the app, it can be copied for a bug report, and dismissing it is remembered until the problems change.
## Requirements
### Requirement: Every skipped row can be listed
The CSV warning banner SHALL show the number of skipped rows and the first three warnings. When there are more, it SHALL offer "Show all N" which lists every warning in place, in a scrollable area of limited height. It SHALL NOT refer users to the browser console.

#### Scenario: Twelve warnings
- **WHEN** 12 rows were skipped and the user chooses "Show all 12"
- **THEN** all 12 warnings are listed in the banner and the page below stays in place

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
The CSV warning banner SHALL summarize the skipped rows by reason — wrong field count, invalid TV ID, duplicate TV ID — with a count per reason that occurs, in that fixed order (e.g. "2 duplicate TV IDs · 1 wrong field count"), singular / plural as appropriate. Each listed and copied warning SHALL keep its existing text, so a dismissed set of warnings stays dismissed after this change.

#### Scenario: Mixed reasons
- **WHEN** the CSV has one row with a wrong field count and two rows with duplicate TV IDs
- **THEN** the banner summary reads "1 wrong field count · 2 duplicate TV IDs"

#### Scenario: Dismissal survives the update
- **WHEN** the user dismissed a set of warnings before this change and reloads with the same CSV
- **THEN** the banner stays hidden

