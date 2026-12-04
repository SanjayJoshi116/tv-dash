## ADDED Requirements

### Requirement: Status filter takes several statuses
The Shows page status filter SHALL allow selecting several statuses at once. A show SHALL match when its status is any of the selected statuses; with none selected the filter SHALL be inactive. Each selected status SHALL appear among the active filters with its own way to remove it. The status filter SHALL combine with the other filters (all must match), SHALL be saved with the other filters, and SHALL be cleared by resetting filters. Previously saved filters with a single status SHALL load with that status selected.

#### Scenario: Two statuses
- **WHEN** the user selects "Returning Series" and "In Production"
- **THEN** every show with either status is listed and no other show

#### Scenario: Removing one status
- **WHEN** two statuses are selected and the user removes the "In Production" chip
- **THEN** only the "Returning Series" filter remains active

#### Scenario: Older saved filters
- **WHEN** saved filters from an earlier version select the status "Ended"
- **THEN** the status filter shows "Ended" selected and only Ended shows are listed (unless the URL has filters)
