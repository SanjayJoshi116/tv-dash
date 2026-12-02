# app-shell-controls Specification

## Purpose

Covers the app shell's own controls: refreshing the data in place, previewing themes in the selector, the bottom navigation's tap-to-top, and the sidebar's logo and collapsed labels.
## Requirements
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

### Requirement: Theme previews in the selector
Each option of the theme selector SHALL show a small preview next to its name: the theme's page background with four of its chart colors. System SHALL preview the theme it currently resolves to; Custom SHALL preview the current custom theme. The previews SHALL be decorative (the option's accessible name is the theme name).

#### Scenario: Open the selector
- **WHEN** the user opens the theme selector
- **THEN** each theme name has a preview swatch row in that theme's colors

### Requirement: Tap the current tab to go to the top
On the mobile bottom navigation, activating the item of the page already shown SHALL scroll the page content to the top (smoothly, or instantly under reduced motion) instead of doing nothing; it SHALL NOT add a history entry. Other items navigate as before.

#### Scenario: Scrolled Shows list
- **WHEN** the user has scrolled down the Shows page on a phone and taps Shows in the bottom navigation
- **THEN** the content scrolls to the top and the URL stays the same

### Requirement: Sidebar logo and collapsed labels
The sidebar SHALL show the app's TV logo as an image in theme colors (not an emoji), with the app name next to it when expanded. When the sidebar is collapsed to icons, each navigation item SHALL show its label in a tooltip on hover and on keyboard focus.

#### Scenario: Collapsed label
- **WHEN** the sidebar is collapsed and the user focuses the Statistics item
- **THEN** a tooltip shows "Statistics"

