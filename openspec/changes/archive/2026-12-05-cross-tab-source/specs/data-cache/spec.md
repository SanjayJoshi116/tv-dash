## ADDED Requirements

### Requirement: Tabs share a newly saved copy
When one tab saves a new copy of the site's data, other tabs showing the site's data SHALL adopt it from the saved copy without downloading the CSV again, with the same rules as a refresh.

#### Scenario: Refresh in one tab
- **WHEN** tab A refreshes and receives a changed CSV while tab B shows the site's data
- **THEN** tab B shows the new data without its own download
