# local-csv-source Specification

## Purpose
Lets anyone use the dashboard with their own CSV file from disk — read only in the browser, never uploaded — and switch back to the site's data, with big files parsed without freezing the page.
## Requirements
### Requirement: Open a local CSV file
The header SHALL offer a Data control showing the current data source and an "Open CSV file…" action. Choosing a file, or dropping a `.csv` file anywhere on the window, SHALL read it in the browser only (never sent to any server), parse it with the same rules as the site's CSV (including skipped-row warnings) and, on success, replace the displayed data in place, keeping the current URL. While a file is dragged over the window, a drop target SHALL be shown.

#### Scenario: Open from the picker
- **WHEN** the user chooses "Open CSV file…" on the Shows page and selects a valid CSV with 12 shows
- **THEN** the Shows page lists those 12 shows, the URL is unchanged, and the Data control names the file

#### Scenario: Drop a file
- **WHEN** the user drags a CSV file over the window and drops it
- **THEN** a drop target is visible during the drag and the file's shows are displayed after the drop

### Requirement: Unusable files keep the current data
A file that is larger than 20 MB, is not a CSV, or fails with a fatal CSV error (e.g. missing required columns, no valid rows) SHALL NOT replace the current data or the current source; the dashboard SHALL show a message naming the file and the reason.

#### Scenario: Missing columns
- **WHEN** the user opens a CSV that lacks the "TV ID" column
- **THEN** the previous shows stay on screen and a message says the file couldn't be used because of missing columns

### Requirement: The local source is remembered
After a local file is opened successfully, later visits SHALL show that file's data until the user chooses "Use the site's data" or resets saved settings. The Data control SHALL show the file's name, size and when it was opened, and offer "Open again" to load an updated version of a file. Choosing "Use the site's data" SHALL load the site's CSV and forget the local file.

#### Scenario: Reload keeps the file
- **WHEN** the user opened a local file and reloads the page
- **THEN** the local file's shows are displayed, not the site's

#### Scenario: Switch back
- **WHEN** the user chooses "Use the site's data"
- **THEN** the site's CSV is loaded and a reload no longer shows the local file

### Requirement: Missing site data offers a local file
When loading the site's CSV fails because it wasn't found, the error SHALL offer "Open a CSV file…" in addition to Retry.

#### Scenario: Hosted copy without data
- **WHEN** the site has no `tv_series.csv` and the user chooses "Open a CSV file…" from the error
- **THEN** the chosen file's data is displayed

### Requirement: Big files don't freeze the page
Parsing a CSV of 1 MB or more SHALL NOT block the page: the dashboard SHALL stay responsive to input while it is parsed and SHALL show that the file is being loaded. While a local file of 1 MB or more is being parsed in the background, the loading indication SHALL show the file's name and the share of the file processed so far as a whole percentage, updated at least once per second while parsing continues and never decreasing; it SHALL disappear when the data is shown or the open fails or is overtaken. The parse result — shows, skipped-row warnings and their order, and errors — SHALL be the same as without progress reporting. Smaller files and environments that can't parse in the background SHALL parse as before, with the same result.

#### Scenario: Large export
- **WHEN** the user opens a 5 MB CSV
- **THEN** a loading indication is shown, the page still reacts to scrolling and clicks, and the data appears when parsing finishes

#### Scenario: Progress shown
- **WHEN** the user opens a 5 MB CSV named `export.csv`
- **THEN** the loading indication reads "Reading export.csv…" with a percentage that increases until the data appears

#### Scenario: Same warnings
- **WHEN** a 2 MB CSV with a wrong-field-count row and a duplicate TV ID is opened as a local file, and the same text is parsed without progress reporting
- **THEN** both list the same shows and the same warnings in the same order

#### Scenario: Small file
- **WHEN** the user opens a 50 KB CSV
- **THEN** the data appears without a percentage being shown

### Requirement: Demo data in development
In a development build, opening the app with `?data=demo` SHALL display a bundled synthetic dataset for that visit, without saving it as the source and without fetching the site's CSV. `?data=demo-edge` SHALL do the same with a second bundled dataset that adds rows the parser skips or flags (at least one skipped record and one row per notice reason), so the warning banner and its notices can be checked. Production builds SHALL ignore both parameters.

#### Scenario: Demo in dev
- **WHEN** a developer opens `/?data=demo` on the dev server
- **THEN** the dashboard shows the demo shows, and opening `/` afterwards shows the usual data

#### Scenario: Edge cases in dev
- **WHEN** a developer opens `/?data=demo-edge` on the dev server
- **THEN** the demo shows load and the data warning banner reports the skipped record and the notices

#### Scenario: Production
- **WHEN** a user opens `/?data=demo` or `/?data=demo-edge` on a production build
- **THEN** the site's CSV is loaded as usual

### Requirement: A local file can be followed for changes
Where the browser can keep access to a file on disk, a file opened with "Open CSV file…" SHALL be followed: when the dashboard's tab becomes visible and the file's modification time differs from the loaded version, the dashboard SHALL read it again with the same rules as opening it (page and URL kept; an unusable file keeps the current data and shows the reason). An unchanged file SHALL NOT be read again. The Data panel SHALL say whether the file is followed ("Updates when the file changes") or a copy ("Copy — use Open again to update"). Where the browser can't keep access, or for a dropped file, the current copy behavior SHALL apply unchanged.

#### Scenario: Rows added on disk
- **WHEN** the user opened `mine.csv` in a supporting browser, a row is added to that file, and the user returns to the tab
- **THEN** the new show appears without opening the file again and the URL is unchanged

#### Scenario: Unsupported browser
- **WHEN** the user opens a file in a browser without that capability
- **THEN** the Data panel says the file is a copy and offers "Open again"

### Requirement: Reconnect after a reload
When a followed file is remembered from an earlier visit and the browser requires permission to read it again, the dashboard SHALL show the remembered copy and the Data panel SHALL offer "Reconnect to <name>"; activating it SHALL ask the browser for permission and, when granted, read the current file. Declining SHALL keep the copy and the offer. The dashboard SHALL NOT ask for permission without a user action.

#### Scenario: Reconnect
- **WHEN** the user reloads, opens the Data panel and activates "Reconnect to mine.csv", and grants permission
- **THEN** the current contents of `mine.csv` are shown and later changes to the file are followed again

#### Scenario: Permission declined
- **WHEN** the user declines the permission prompt
- **THEN** the remembered copy stays on screen and "Reconnect to mine.csv" is still offered

### Requirement: Overtaken opens stay quiet
When opening or re-reading a local file is overtaken before it finishes — the user opens another file, chooses "Use the site's data", or the dashboard closes — the overtaken open SHALL NOT change the data or the source and SHALL NOT show any message. Only the user's latest choice is reported. Opens that fail on their own (too large, not a CSV, unreadable, can't be parsed) SHALL keep reporting why.

#### Scenario: Second file picked quickly
- **WHEN** the user opens a large `old.csv` and, while it is still being read, opens `new.csv`
- **THEN** `new.csv`'s data is shown, one success message names `new.csv`, and no error mentions `old.csv`

#### Scenario: Switched back during a re-read
- **WHEN** a followed file is being re-read after returning to the tab and the user chooses "Use the site's data" meanwhile
- **THEN** the site's data is shown and no error message appears

#### Scenario: Switch back right after opening
- **WHEN** the user opens a file and chooses "Use the site's data" before the file has been saved for the next visit, then reloads
- **THEN** the site's data is shown after the reload

### Requirement: Superseded parses stop
When an open is overtaken (another file is opened, the user switches to the site's data, or the app shuts the data store down) while its file is still being parsed in the background, the background parse SHALL stop instead of running to the end, and its progress SHALL no longer be shown. The overtaken open SHALL stay quiet as before.

#### Scenario: Second file opened during a big parse
- **WHEN** the user opens a 15 MB file and, while it is parsing, opens another file
- **THEN** the first file's background parse stops, only the second file's progress is shown, and no message is shown for the first

#### Scenario: Switch to the site's data during a parse
- **WHEN** the user chooses "Use the site's data" while a big file is parsing
- **THEN** the parse stops and the site's data loads

### Requirement: Followed files update live where the browser allows
Where the browser can watch a file for changes, a followed local file SHALL be re-read shortly after it changes on disk, without the user switching tabs, with the same rules and confirmation as a re-read on tab return. Where it cannot, re-reading on tab return SHALL remain the behavior. Watching SHALL stop when the user switches source, when following stops (moved file, permission lost) and when the page closes.

#### Scenario: Generator save on a second screen
- **WHEN** a followed file is saved by the generator while the dashboard stays visible
- **THEN** the dashboard re-reads it within a couple of seconds and confirms the update

#### Scenario: Browser without file watching
- **WHEN** the browser cannot watch files
- **THEN** the file is re-read when the tab becomes visible, as before

#### Scenario: Rapid saves
- **WHEN** the file changes several times within a second
- **THEN** it is re-read once after the changes settle

### Requirement: Other tabs are offered the new source
When the user opens a local file or switches back to the site's data in one tab, every other open tab of the app SHALL offer to switch to the same source, naming it, and SHALL NOT switch without the user's consent. Accepting SHALL load the remembered file (or the site's data) as if chosen in that tab. Messages between tabs SHALL NOT contain CSV content.

#### Scenario: File opened in another tab
- **WHEN** the user opens `shows.csv` in tab A while tab B shows the site's data
- **THEN** tab B asks "Another tab switched to shows.csv — switch here too?" and keeps its data until answered

#### Scenario: Accept
- **WHEN** the user accepts in tab B
- **THEN** tab B shows the data from `shows.csv`, with the file named as the source

#### Scenario: Back to the site in another tab
- **WHEN** tab A switches to the site's data while tab B shows `shows.csv`
- **THEN** tab B says the file is no longer remembered and offers to switch to the site's data

### Requirement: Switching to the site's data can be undone
After the user switches from a local file to the site's data, the file SHALL stop being remembered at once, and the app SHALL offer Undo for a few seconds. Undo SHALL open the local file again as the source (remembered again, and followed again if it was).

#### Scenario: Undo
- **WHEN** the user chooses "Use the site's data" and then Undo
- **THEN** the local file's data and source are back, as before the switch

#### Scenario: No undo
- **WHEN** the user chooses "Use the site's data" and reloads (whether or not the offer is still open)
- **THEN** the app starts with the site's data

### Requirement: Recent local files
The data panel SHALL list up to five recently opened local files with their name, size and when they were opened, and SHALL open one again in one click, followed when the browser kept access to it. The list SHALL be cleared by resetting the app's settings.

#### Scenario: Reopen a recent file
- **WHEN** the user picks a file from the Recent list
- **THEN** its data loads and it becomes the source

#### Scenario: Reset
- **WHEN** the user resets the app's settings
- **THEN** the Recent list is empty

### Requirement: Big libraries paint before the parse ends
For a library large enough that parsing takes noticeably long, the app SHALL show the first shows before the whole file is parsed, marked as still loading, and SHALL replace them with the full data when the parse ends. Statistics and totals SHALL only be shown for the full data. A parse that fails after partial data was shown SHALL follow the same error rules as a failed load.

#### Scenario: Very large CSV
- **WHEN** the app loads a CSV with tens of thousands of shows
- **THEN** the Shows page lists the first shows with a "Loading more…" hint before the parse ends, and the full list once it ends

#### Scenario: Totals wait
- **WHEN** partial data is shown
- **THEN** library totals and statistics show their loading state until the full data is in, export waits for the full data, and the list's filters and page in the address are kept as they are

### Requirement: Paste CSV text
The user SHALL be able to load CSV text from the clipboard (paste on the data panel, or dropping text onto the app). Pasted text SHALL follow the same parsing, size limit and failure rules as an opened file, SHALL be named "Pasted CSV" as the source, SHALL be remembered like an opened file, and SHALL NOT be followed for changes.

#### Scenario: Paste a valid CSV
- **WHEN** the user pastes the text of a valid library CSV on the data panel
- **THEN** the library shows that data and the source is named "Pasted CSV"

#### Scenario: Paste cells copied from a spreadsheet
- **WHEN** the user pastes a library copied from a spreadsheet (tab-separated cells)
- **THEN** it loads as if it had been pasted as CSV

#### Scenario: Paste something else
- **WHEN** the user pastes text that is not a library CSV
- **THEN** the current data stays and the app says why the text couldn't be used

### Requirement: Open a CSV from the operating system
When the app is installed, it SHALL be offered by the operating system as a program to open `.csv` files with. A file opened this way SHALL load as if opened in the app and SHALL be followed for changes; if the app was not running, it SHALL start with that file instead of the remembered one.

#### Scenario: Open with the installed app
- **WHEN** the user chooses "Open with → TV Dashboard" on a CSV file
- **THEN** the app opens showing that file's data, named as the source and followed

#### Scenario: A file it can't use
- **WHEN** the file opened this way can't be read or isn't a library CSV
- **THEN** the app keeps (or starts with) its usual data and says why the file couldn't be used
