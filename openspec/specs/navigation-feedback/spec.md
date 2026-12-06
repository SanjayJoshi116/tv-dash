# navigation-feedback Specification

## Purpose

Defines what users see while moving between pages and when a page fails, so navigation feels continuous and a single broken page never takes down the rest of the app.
## Requirements
### Requirement: Current page stays visible while the next page loads
When the user navigates to a page whose code is not loaded yet, the current page SHALL remain on screen and a progress indicator SHALL be shown at the top of the content area until the new page renders. The very first page load SHALL still show the loading state.

#### Scenario: Navigating to an unloaded page
- **WHEN** the Statistics page code is not loaded and the user clicks "Statistics" on the Dashboard
- **THEN** the Dashboard stays visible with a progress indicator until the Statistics page appears

#### Scenario: Page already loaded
- **WHEN** the user navigates to a page whose code is loaded
- **THEN** the page appears without a progress indicator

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

### Requirement: Switching between shows keeps page state
Navigating from one show's detail page to another's SHALL update the content without remounting the page or showing a loading state, and the content area SHALL scroll to the top.

#### Scenario: Show to show
- **WHEN** the user opens `/shows/1` and then navigates to `/shows/2`
- **THEN** show 2's details appear without a loading state, scrolled to the top

### Requirement: Back to the list is instant and keeps its state
When the user opens a show from the Shows or Dashboard page and returns with Back (the browser's or Show Detail's own), that page SHALL appear again in the state it was left in — filters, sort, view, page, scroll position and keyboard focus target — without showing a loading placeholder. This SHALL also hold after moving between shows on Show Detail. The kept page SHALL NOT react to keys, change the address or run timers while Show Detail is shown. Opening Show Detail directly (a deep link or a reload) and then going Back SHALL behave as an ordinary navigation.

#### Scenario: Back to a filtered, scrolled list
- **WHEN** the user filters Shows by a genre, scrolls down, opens a show and presses Back
- **THEN** the same filtered list is shown at the same scroll position with no skeleton

#### Scenario: Several shows in between
- **WHEN** the user opens a show from Shows, moves to the next show with `]`, then presses Back twice
- **THEN** the second Back shows the Shows list as it was left

#### Scenario: Hidden list stays quiet
- **WHEN** Show Detail is open over a kept Shows list and the user presses `/`
- **THEN** only Show Detail's or the global handling applies; the hidden list does not react

#### Scenario: Elsewhere drops it
- **WHEN** the user opens a show from Shows and then goes to Statistics with `g` `t`
- **THEN** the Shows list is no longer kept, and opening Shows later loads it normally

