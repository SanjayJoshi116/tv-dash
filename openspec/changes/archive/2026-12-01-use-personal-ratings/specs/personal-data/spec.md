## ADDED Requirements

### Requirement: Sort by your rating
The Shows sort options SHALL include "My rating", in the menu, as a sortable "My rating" column of the table view, and in the URL like the other sorts. Highest first by default; the direction toggle reverses it. Shows you haven't rated SHALL come last in both directions, in watch order among themselves.

#### Scenario: Your favorites first
- **WHEN** the user rated three shows 9, 6 and 8 and sorts Shows by My rating
- **THEN** the list starts with the 9, then the 8, then the 6, followed by every unrated show

#### Scenario: Shared link
- **WHEN** the user opens a Shows URL sorted by My rating
- **THEN** the list is sorted by the user's own ratings in this browser

### Requirement: Your ratings next to TMDB's
The Statistics Ratings tab SHALL show a "Your rating vs TMDB" chart with one point per show that has both ratings, within the current Statistics scope; activating a point SHALL open that show. Its table view SHALL list the same shows with both ratings. A "Where you disagree most" list SHALL show up to five shows with the largest difference between the two ratings (largest first), each linked to its show, with the difference. When no show in scope has both ratings, both SHALL show an empty state saying so.

#### Scenario: Biggest gap
- **WHEN** the user rated a show 3 that TMDB rates 8.4, and every other gap is smaller
- **THEN** that show heads "Where you disagree most" with a difference of 5.4

#### Scenario: Nothing rated
- **WHEN** the user hasn't rated any show in the current scope
- **THEN** the chart and the list show an empty state instead of an empty plot

### Requirement: Export the list with your notes
The Shows export SHALL offer "Export CSV with my notes" next to the plain export. That file SHALL contain the standard columns followed by Favorite, My Rating, Dropped and Notes for each exported show (empty when not set), in the same order and with the same filters as the plain export. Text in the Notes column SHALL be guarded against spreadsheet formulas like every other text cell. Opening that file in the dashboard SHALL show the same shows as the plain export.

#### Scenario: Export with notes
- **WHEN** the user exports the Drama list with notes and one Drama show is a favorite rated 8 with the note "=SUM(A1)"
- **THEN** that show's row ends with "yes", "8", an empty Dropped cell and the note guarded as text

#### Scenario: Re-open the file
- **WHEN** the user opens the exported-with-notes file through the Data panel
- **THEN** the same shows are listed as with the plain export
