## ADDED Requirements

### Requirement: Warnings are summarized by reason
The CSV warning banner SHALL summarize the skipped rows by reason — wrong field count, invalid TV ID, duplicate TV ID — with a count per reason that occurs, in that fixed order (e.g. "2 duplicate TV IDs · 1 wrong field count"), singular / plural as appropriate. Each listed and copied warning SHALL keep its existing text, so a dismissed set of warnings stays dismissed after this change.

#### Scenario: Mixed reasons
- **WHEN** the CSV has one row with a wrong field count and two rows with duplicate TV IDs
- **THEN** the banner summary reads "1 wrong field count · 2 duplicate TV IDs"

#### Scenario: Dismissal survives the update
- **WHEN** the user dismissed a set of warnings before this change and reloads with the same CSV
- **THEN** the banner stays hidden
