## Purpose

Lets the user keep their own view of each show — favorite, own rating, dropped, notes — in the browser next to the CSV, use it to filter and declutter the dashboard, and back it up.

## ADDED Requirements

### Requirement: Personal entries per show
For each show, the user SHALL be able to mark it as a favorite, give their own rating from ½ to 5 stars in half steps (displayed as 1–10), clear that rating, mark it as dropped, and write notes of up to 2,000 characters. These SHALL be stored in the browser keyed by the show's TV ID, SHALL never be written into the CSV, and SHALL apply to whichever data source is in use. Entries for TV IDs not in the current data SHALL be kept.

#### Scenario: Rate and favorite
- **WHEN** the user marks a show as favorite and gives it 4 stars on its Show Detail page, then reloads
- **THEN** the show is still a favorite and its rating reads "You 8"

#### Scenario: Source switch keeps entries
- **WHEN** the user switches to a local CSV that contains the same TV ID
- **THEN** that show shows the same personal entry

### Requirement: Your take on Show Detail
Show Detail SHALL show a "Your take" card with the favorite toggle, the rating control, the dropped toggle and the notes field, each labelled for assistive technology. When both ratings are known it SHALL show them side by side ("You 8 · TMDB 7.6"). Notes SHALL save automatically shortly after typing stops and when leaving the page, without a save button.

#### Scenario: Notes save while typing
- **WHEN** the user types a note and navigates to another show within a second
- **THEN** returning to the first show shows the full note

### Requirement: Personal marks on show lists
Show cards and Shows table rows SHALL mark favorite shows with a heart and dropped shows with "Dropped"; the accessible name of a show link SHALL include "favorite" and "dropped" when they apply.

#### Scenario: Favorite card
- **WHEN** a favorite show appears in the Shows grid
- **THEN** its card shows a heart and its link name includes "favorite"

### Requirement: Mine filter on Shows
The Shows filters SHALL include "Mine" with the options Favorites, Rated by me and Dropped, combined with all other filters, shown as a removable chip and counted in the filter badges.

#### Scenario: Rated by me
- **WHEN** the user selects Mine → Rated by me
- **THEN** only shows with a personal rating are listed and a "Rated by me" chip is shown

### Requirement: Dropped shows leave the to-watch lists
Shows marked as dropped SHALL NOT appear in the Dashboard's Continue Watching and Not Started lists or as a "What should I watch?" suggestion. They SHALL still count in statistics, milestones, insights and progress filters.

#### Scenario: Drop an in-progress show
- **WHEN** the user marks a show that is in Continue Watching as dropped
- **THEN** the show no longer appears in Continue Watching and the In progress filter on Shows still lists it

### Requirement: Export, import and delete
The Data panel SHALL offer "Export my notes", downloading every personal entry as a JSON file; "Import", merging a previously exported file where, per show, the more recently edited entry wins, and reporting how many shows were added or updated; and "Delete my notes…", which removes every entry after a confirmation. An invalid import file SHALL change nothing and say why.

#### Scenario: Restore on another browser
- **WHEN** the user imports an export file into a browser with no personal data
- **THEN** every show from the file has its favorite, rating, dropped flag and notes, and a message reports the number of shows added

#### Scenario: Newer edit wins
- **WHEN** a show's note was edited in this browser after the export was made, and the user imports that export
- **THEN** the show keeps the newer note

### Requirement: Personal data is not reset with settings
Resetting saved settings (from the recovery screen or with `?reset`) SHALL NOT remove personal entries. Unreadable personal data SHALL be ignored entry by entry without preventing the app from loading.

#### Scenario: Reset link
- **WHEN** the user opens the app with `?reset`
- **THEN** theme and filters are back to defaults and the favorites are still marked

### Requirement: Personal data syncs across tabs
A personal change in one tab SHALL appear in other open tabs of the dashboard without a reload. A note being typed in a tab SHALL NOT be overwritten by another tab's change to the same show while its save is pending.

#### Scenario: Favorite in another tab
- **WHEN** the user marks a show as favorite in one tab
- **THEN** the same show shows the heart in another open tab
