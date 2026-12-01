## MODIFIED Requirements

### Requirement: Page errors stay inside the layout and clear on navigation
If a page fails to render or its code fails to load, the error SHALL be shown inside the normal layout (navigation still usable), with a Retry action and a "Go to Dashboard" action, and SHALL be cleared when the user navigates to another URL. When the failure is a page-code load failure (e.g. code removed by a newer deploy), the app SHALL first reload itself once automatically (activating a waiting app update first); if the same failure happens again within the same browser session shortly after, it SHALL show the error instead of reloading again.

#### Scenario: Page throws
- **WHEN** the Shows page throws during render
- **THEN** an error message with Retry and Go to Dashboard is shown in the content area and the sidebar / bottom navigation still work

#### Scenario: Navigating away from an error
- **WHEN** an error is shown on one page and the user navigates to another page
- **THEN** the other page renders normally

#### Scenario: Stale page code after a deploy
- **WHEN** navigating to Statistics fails because its code file no longer exists
- **THEN** the app reloads once and, on success, shows Statistics

#### Scenario: No reload loop
- **WHEN** the page code still fails to load right after the automatic reload
- **THEN** the in-layout error is shown and the app does not reload again
