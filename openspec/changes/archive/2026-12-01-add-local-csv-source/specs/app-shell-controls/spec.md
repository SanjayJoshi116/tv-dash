## MODIFIED Requirements

### Requirement: Refresh data in place
The header SHALL offer a "Refresh data" action on every page. It SHALL reload the data file while the current page stays visible and usable; on success the page SHALL show the new data without losing the current URL (filters, page, scope, tab); on failure it SHALL keep showing the previous data and display a short "Couldn't refresh the data" message. While a refresh runs, the action SHALL indicate progress and not start a second one. Its tooltip SHALL say how long ago the data was loaded (e.g. "Loaded 2 min ago"). While a local file or demo data is the data source, the action SHALL be disabled with a tooltip explaining that local data is updated with "Open again" in the Data control.

#### Scenario: New rows picked up
- **WHEN** rows are added to the CSV and the user activates Refresh data on the Shows page
- **THEN** the new shows appear in the list without a page reload and the URL is unchanged

#### Scenario: Refresh fails
- **WHEN** the data request fails during a refresh
- **THEN** the previous data stays on screen and a "Couldn't refresh the data" message appears

#### Scenario: Data age
- **WHEN** the data was loaded two minutes ago and the user hovers Refresh data
- **THEN** the tooltip reads "Loaded 2 min ago"

#### Scenario: Local file in use
- **WHEN** a local file is the data source
- **THEN** Refresh data is disabled and its tooltip points to "Open again"
