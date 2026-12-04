## ADDED Requirements

### Requirement: Saved views keep their status after the multi-status update
A saved view stored by an earlier version with a single status SHALL, when applied, select exactly that status; a saved view stored without a status SHALL select none.

#### Scenario: Earlier saved view with a status
- **WHEN** the user applies a saved view stored before statuses became multi-select, saved with the status "Canceled"
- **THEN** the Shows page lists the Canceled shows with only "Canceled" selected
