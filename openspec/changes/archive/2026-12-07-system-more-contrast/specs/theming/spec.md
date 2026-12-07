## MODIFIED Requirements

### Requirement: System theme option
The theme selector SHALL offer a "System" option, listed first, alongside the named themes. While "System" is selected, the active theme SHALL be High Contrast when the operating system asks for more contrast; otherwise it SHALL be Default Dark when the operating system prefers a dark color scheme and Default Light otherwise. The System option SHALL name the theme it currently resolves to.

#### Scenario: OS prefers dark
- **WHEN** "System" is selected and the OS color-scheme preference is dark
- **THEN** the dashboard renders with the Default Dark theme

#### Scenario: OS prefers light
- **WHEN** "System" is selected and the OS color-scheme preference is light
- **THEN** the dashboard renders with the Default Light theme

#### Scenario: OS asks for more contrast
- **WHEN** "System" is selected, the OS asks for more contrast and prefers a light color scheme
- **THEN** the dashboard renders with the High Contrast theme and the System option reads "System (High Contrast)"

### Requirement: System theme follows OS changes live
While "System" is selected, the dashboard SHALL switch to the theme System resolves to when the OS color-scheme or contrast preference changes, without a reload. While a named theme is selected, OS changes SHALL have no effect.

#### Scenario: OS switches while System is selected
- **WHEN** "System" is selected and the OS preference changes from light to dark
- **THEN** the dashboard switches to Default Dark without reloading

#### Scenario: OS switches while a named theme is selected
- **WHEN** "Dracula" is selected and the OS preference changes
- **THEN** the dashboard stays on Dracula

#### Scenario: OS contrast turned on
- **WHEN** "System" is selected and the user turns on the OS more-contrast setting
- **THEN** the dashboard switches to High Contrast without reloading, and back when it is turned off

### Requirement: First paint matches the theme
Before the application script has loaded, the document SHALL already show the color scheme and background of the theme that will be active (the saved theme, or the OS-resolved theme for "System", including the more-contrast preference). Unreadable or invalid saved settings SHALL fall back to the "System" resolution rather than failing.

#### Scenario: Saved light theme with slow app load
- **WHEN** Default Light is saved and the application script is delayed
- **THEN** the page background is already Default Light's content background before the app mounts

#### Scenario: Storage unavailable
- **WHEN** reading saved settings throws (storage blocked)
- **THEN** the page still loads, using the OS-resolved theme for first paint

#### Scenario: More contrast at first paint
- **WHEN** "System" is saved, the OS asks for more contrast and the application script is delayed
- **THEN** the page background is already High Contrast's content background before the app mounts
