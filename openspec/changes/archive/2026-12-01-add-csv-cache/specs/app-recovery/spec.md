## MODIFIED Requirements

### Requirement: Reset saved settings
The "Reset saved settings" action SHALL clear all dashboard settings stored in the browser (theme, Shows filters, sidebar state) and the saved copy of the show data, and then reload the app.

#### Scenario: Reset from the recovery screen
- **WHEN** the user clicks "Reset saved settings"
- **THEN** saved settings and the saved copy of the data are cleared and the app reloads with default settings, loading the data from the network

### Requirement: URL reset escape hatch
When the app is opened with a `reset` query parameter, it SHALL clear all saved dashboard settings and the saved copy of the show data before rendering, then remove the `reset` parameter from the address bar while keeping the rest of the URL, without adding a history entry. Clearing SHALL NOT fail the load when browser storage is unavailable.

#### Scenario: Opening a reset link
- **WHEN** the user opens `/shows?reset`
- **THEN** the Shows page loads with default filters and theme, its data comes from the network rather than a saved copy, and the address bar shows `/shows`

#### Scenario: Other query parameters are kept
- **WHEN** the user opens `/shows?reset&foo=1`
- **THEN** the address bar afterwards shows `/shows?foo=1`

#### Scenario: Storage blocked
- **WHEN** the app is opened with `?reset` and browser storage access throws
- **THEN** the app still loads normally
