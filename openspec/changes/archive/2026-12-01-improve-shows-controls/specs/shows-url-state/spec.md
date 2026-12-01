## ADDED Requirements

### Requirement: Show all
The page-size options SHALL include "All", stored in the URL as `size=all` (with no `page` parameter). With "All", every matching show SHALL be listed on one page in the current sort; the grid SHALL stay responsive for a library of several hundred shows by rendering only cards near the visible area, while scrolling, arrow-key navigation (including Ctrl+End to the last card) and the scroll position on Back keep working. "All" SHALL NOT be saved, like other page sizes.

#### Scenario: All in the URL
- **WHEN** the user picks page size "All"
- **THEN** the URL contains `size=all`, no `page`, and every matching show can be reached by scrolling

#### Scenario: Keyboard to the end
- **WHEN** a card has focus in "All" and the user presses Ctrl+End
- **THEN** the last show's card is scrolled into view and focused

#### Scenario: Invalid size
- **WHEN** the URL has `size=everything`
- **THEN** the default page size is used and the URL is corrected
