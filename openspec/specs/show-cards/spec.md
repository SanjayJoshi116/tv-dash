# show-cards Specification

## Purpose

Defines how show cards and rows across the dashboard behave as links, what they tell sighted and screen-reader users, how their poster images are loaded, and the hover preview on the Shows grid.

## Requirements

### Requirement: Show cards are links
Every element that opens a show's page (Shows grid cards, Dashboard show cards and Not Started rows, Show Detail suggestions) SHALL be a link to that show's page, so browser link actions (open in new tab, middle-click, Ctrl/⌘-click, copy link address) work. Enter SHALL open the show. The link address SHALL contain only the app path and the show's numeric id.

#### Scenario: Ctrl-click a card
- **WHEN** the user Ctrl-clicks a card in the Shows grid
- **THEN** the show opens in a new tab and the current tab stays on the Shows page

#### Scenario: Keyboard
- **WHEN** a card has focus and the user presses Enter
- **THEN** the show's page opens

#### Scenario: Grid navigation unchanged
- **WHEN** a Shows grid card has focus and the user presses the arrow keys
- **THEN** focus moves between cards as before and the grid is still a single Tab stop

### Requirement: Progress on grid cards
Each Shows grid card SHALL show episodes watched out of the total (e.g. "12 / 62 eps"), a progress bar along the bottom edge of the poster colored by the completion tier, and a visible "Completed" mark when the show is completed. A show with an unknown or zero total SHALL show the watched count only and no bar.

#### Scenario: In progress
- **WHEN** a show has 12 of 62 episodes watched
- **THEN** its card shows "12 / 62 eps" and a bar about one fifth full

#### Scenario: Completed
- **WHEN** all episodes of a show are watched
- **THEN** the card shows a full bar and a "Completed" mark

### Requirement: Descriptive card names
The accessible name of every show card and row SHALL include the show's name and, when known, its first-air year, its rating as displayed, and its progress as "N of M episodes watched". Unknown values SHALL be omitted, not read as placeholders.

#### Scenario: Full card name
- **WHEN** a screen reader focuses the Breaking Bad card (2008, rated 8.9, 62 of 62 watched)
- **THEN** it announces "Breaking Bad, 2008, rated 8.9, 62 of 62 episodes watched"

#### Scenario: Unknown rating
- **WHEN** a show has no rating
- **THEN** its accessible name contains no rating part

### Requirement: Right-sized poster images
Poster images hosted by TMDB SHALL be requested in a rendition close to their displayed size (offering the browser several sizes), so small thumbnails don't download the large poster. Poster URLs from other hosts SHALL be used unchanged. A failed image SHALL still fall back to the placeholder.

#### Scenario: Dashboard thumbnail
- **WHEN** a 48px-wide Dashboard thumbnail shows a TMDB poster
- **THEN** the browser can choose a small rendition instead of the 500px one

#### Scenario: Other host
- **WHEN** a poster URL is not a TMDB sized URL
- **THEN** the image uses that URL as is

### Requirement: Hover preview on the Shows grid
On devices with a hovering pointer, resting the pointer on a Shows grid card for about half a second SHALL show a preview with the show's tagline (if any), the start of its overview and its status. Moving away SHALL hide it. Touch devices and keyboard focus SHALL NOT open the preview. The preview SHALL render show text as text only.

#### Scenario: Hover
- **WHEN** the mouse rests on a card for half a second
- **THEN** a preview with the overview excerpt appears next to the card

#### Scenario: Touch
- **WHEN** the user taps a card on a touch screen
- **THEN** the show opens and no preview appears
