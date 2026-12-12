# personal-data Specification

## Purpose
Lets the user keep their own view of each show — favorite, own rating, dropped, notes — in the browser next to the CSV, use it to filter and declutter the dashboard, and back it up.
## Requirements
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
The Shows filters SHALL include "Mine" with the options Favorites, Rated by me, Dropped and Not dropped, combined with all other filters, shown as a removable chip and counted in the filter badges. Not dropped SHALL list every show the user has not marked as dropped, including shows with no personal entry.

#### Scenario: Rated by me
- **WHEN** the user selects Mine → Rated by me
- **THEN** only shows with a personal rating are listed and a "Rated by me" chip is shown

#### Scenario: Not dropped
- **WHEN** the library has 10 shows, 2 of them marked dropped and 5 with no personal entry, and the user selects Mine → Not dropped
- **THEN** the 8 shows not marked dropped are listed and a "Not dropped" chip is shown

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

### Requirement: An imported export counts as a backup
Importing an export file SHALL record the file's export time as the last backup only when that time is not in the future, is later than the last recorded backup, and every entry stored in this browser that was last edited before that time is in the file at least as recently edited. Otherwise the import SHALL merge as usual and leave the last backup unchanged. A file without a readable export time SHALL never count as a backup.

#### Scenario: Restore in a fresh browser
- **WHEN** the user imports an export file into a browser with no personal data and no recorded backup
- **THEN** the Data panel shows the last backup as the file's export date and the backup reminder does not appear

#### Scenario: File from another browser
- **WHEN** this browser has a note edited yesterday that is not in an export file made today in another browser, and the user imports that file
- **THEN** the entries are merged and the last backup is unchanged

#### Scenario: Older file
- **WHEN** the user imports an export file older than the last recorded backup
- **THEN** the last backup is unchanged

### Requirement: Personal data is not reset with settings
Resetting saved settings (from the recovery screen or with `?reset`) SHALL NOT remove personal entries or the record of the last backup. Unreadable personal data SHALL be ignored entry by entry without preventing the app from loading. "Delete my notes…" SHALL remove the record of the last backup together with the entries.

#### Scenario: Reset link
- **WHEN** the user opens the app with `?reset`
- **THEN** theme and filters are back to defaults and the favorites are still marked

#### Scenario: Backup record kept by reset
- **WHEN** the user exported their notes and then opens the app with `?reset`
- **THEN** the Data panel still shows the last backup date

### Requirement: Personal data syncs across tabs
A personal change in one tab SHALL appear in other open tabs of the dashboard without a reload. A note being typed in a tab SHALL NOT be overwritten by another tab's change to the same show while its save is pending.

#### Scenario: Favorite in another tab
- **WHEN** the user marks a show as favorite in one tab
- **THEN** the same show shows the heart in another open tab

### Requirement: Failed note saves are reported
When a note cannot be saved in the browser (storage full or blocked), the dashboard SHALL say "Couldn't save your note" and keep the typed text on screen for the visit. Favorites, own ratings and dropped marks SHALL be available on the first render of every page, before any asynchronous storage has been read.

#### Scenario: Storage full
- **WHEN** the browser refuses to store a note
- **THEN** a "Couldn't save your note" message appears and the note stays in the field

#### Scenario: Marks at first paint
- **WHEN** the user opens the Shows page with favorites saved
- **THEN** the favorite hearts are on the cards in the first rendered frame, without waiting for notes to load

### Requirement: Existing notes are migrated
Notes saved by an earlier version SHALL still be present after the update, on the first visit and every later one, and SHALL NOT be duplicated or lost if two tabs perform the update at the same time. If moving them fails, they SHALL stay where they were and the move SHALL be retried on a later visit.

#### Scenario: First visit after the update
- **WHEN** the user had notes on three shows before the update and opens the dashboard
- **THEN** all three shows still show their notes, and the export contains them

#### Scenario: Move fails
- **WHEN** the browser blocks the new storage during the first visit after the update
- **THEN** the notes are still shown from where they were stored before, and nothing is deleted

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

### Requirement: Dropped shows say so on Show Detail
When a show is marked dropped, Show Detail SHALL show a "Dropped" mark in the hero next to the status, and Watch History SHALL begin with "Dropped at N %", N being the show's current episode completion. Time left and the next season SHALL still be shown, after that line and visually secondary. Unmarking the show SHALL remove both at once, without a reload. A show that is not dropped SHALL look as it does today.

#### Scenario: Dropped show
- **WHEN** the user opens a dropped show with 40 % of its episodes watched and 12 hours left
- **THEN** the hero shows "Dropped" next to the status, Watch History begins with "Dropped at 40 %", and "Time left · 12 h" follows it

#### Scenario: Toggle in Your take
- **WHEN** the user turns the Dropped switch on, then off
- **THEN** the hero mark and the Watch History line appear, then disappear

#### Scenario: Not dropped
- **WHEN** the show is not dropped
- **THEN** no Dropped mark or line is shown

### Requirement: Your take from the keyboard
On Show Detail, pressing `f` SHALL toggle the show's favorite mark, pressing `1` to `5` SHALL set the user's rating to that many whole stars, and pressing `n` SHALL move focus to the notes field. Each favorite or rating change made by key SHALL be confirmed by a short message ("Favorite on", "Favorite off", "Rated 4 ★") and SHALL be saved exactly like the same change made with the mouse. There SHALL be no key for Dropped. While notes are still loading, `n` SHALL do nothing. These keys SHALL follow the shortcut rules for typing, modifier keys and open dialogs.

#### Scenario: Favorite by key
- **WHEN** the user presses `f` on a show that is not a favorite
- **THEN** the show becomes a favorite, the Your take card shows it, and "Favorite on" is announced

#### Scenario: Rating by key
- **WHEN** the user presses `4`
- **THEN** the user's rating becomes 4 stars and "Rated 4 ★" is announced

#### Scenario: Notes by key
- **WHEN** the user presses `n`
- **THEN** focus moves to the notes field, and typing `f` there adds the letter to the note without changing the favorite

#### Scenario: No Dropped key
- **WHEN** the user presses `d` on Show Detail
- **THEN** the show's dropped mark is unchanged

### Requirement: Ask the browser to keep personal data
The first time the user changes personal data (favorite, rating, dropped or a note) in a browser where the app's storage is not yet kept, the app SHALL ask the browser to keep it, and SHALL NOT ask again automatically after that. Where the browser offers no way to ask, nothing SHALL be asked and nothing SHALL fail.

#### Scenario: First edit
- **WHEN** the user marks a first show as favorite and the browser does not yet keep the app's storage
- **THEN** the app asks the browser to keep it, once

#### Scenario: Unsupported browser
- **WHEN** the browser has no storage-persistence API
- **THEN** editing works as before and no error is shown

### Requirement: Backup status in the Data panel
The Data panel's notes section SHALL show whether the browser keeps the data: "Kept by the browser" when it does, otherwise "May be cleared — export a backup" with a control to ask the browser again; nothing when the browser cannot tell. It SHALL show when the notes were last exported and how many shows changed since ("Last backup 40 days ago · 23 shows changed since"), or "No backup yet" when they were never exported in this browser. A show counts as changed when it was edited after the last export. Exporting SHALL update this at once, in every open tab.

#### Scenario: After an export
- **WHEN** the user exports their notes
- **THEN** the panel shows "Last backup today" with no changed shows

#### Scenario: Edits since
- **WHEN** 3 shows were edited after the last export
- **THEN** the panel shows "· 3 shows changed since"

#### Scenario: Not kept
- **WHEN** the browser reports that it does not keep the app's storage
- **THEN** the panel shows "May be cleared — export a backup" and a control to ask again

### Requirement: Backup reminder
When there is no backup or the last one is more than 30 days old, and at least 10 shows changed since, the app SHALL show a quiet notice offering "Export now", once per backup period: after it was shown, it SHALL NOT appear again until the user exports again and the conditions are met anew. "Export now" SHALL download the same file as "Export my notes" and record the export. Dismissing the notice SHALL change nothing else.

#### Scenario: Reminder due
- **WHEN** the last backup was 40 days ago and 12 shows changed since
- **THEN** a notice offers "Export now"

#### Scenario: Shown once
- **WHEN** the notice was shown and dismissed, and the app is opened again with no export in between
- **THEN** the notice is not shown

#### Scenario: Not due
- **WHEN** the last backup was 10 days ago
- **THEN** no notice is shown, whatever the number of changes

### Requirement: Saved notes survive a slow storage start
When the browser storage that holds notes is slow to open, Show Detail SHALL wait a few seconds for it before treating it as unavailable, so notes saved earlier are shown rather than an empty field. Only when the storage stays unavailable SHALL the visit fall back to keeping notes where it can for that visit.

#### Scenario: Slow first open
- **WHEN** the user saved a note on a show, and on the next visit the notes storage takes longer than the usual open time but opens within a few seconds
- **THEN** the show's notes field shows the saved note

#### Scenario: Storage unavailable
- **WHEN** the notes storage never opens during the visit
- **THEN** the notes field becomes usable after the wait, and nothing stored earlier is deleted
