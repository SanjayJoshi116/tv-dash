# data-freshness Specification

## Purpose
Keeps the loaded show data current without user action: the dashboard refreshes when the user comes back to it, skips work when the file hasn't changed, and follows CSV edits live during development.
## Requirements
### Requirement: Refresh when returning to the tab
When the dashboard's tab becomes visible, the site's CSV is the data source, and the data was loaded at least 30 seconds earlier, the dashboard SHALL refresh the data in the background with the same behavior as the Refresh data action: the current page stays visible, the URL is kept, and on success the new data replaces the old. A failed automatic refresh SHALL keep the current data and SHALL NOT show a message. No automatic refresh SHALL start while the browser is offline, while the first load is in progress, while a load error is shown, while another refresh is running, or while a local file or demo data is the data source.

#### Scenario: Back after adding a show
- **WHEN** the user leaves the tab for a minute, a row is added to the CSV, and the user returns
- **THEN** the new show appears without pressing Refresh data and without a page reload

#### Scenario: Quick tab switch
- **WHEN** the user returns to the tab 10 seconds after the data was loaded
- **THEN** no request for the CSV is made

#### Scenario: Automatic refresh fails
- **WHEN** the automatic refresh's request fails
- **THEN** the previous data stays on screen and no error message appears

#### Scenario: Local file in use
- **WHEN** a local file is the data source and the user returns to the tab after a minute
- **THEN** no request for the site's CSV is made and the local data stays

### Requirement: Unchanged data is not downloaded again
A background refresh (automatic or Refresh data) SHALL send the validators the server provided for the current data. When the server answers that the file is not modified, the dashboard SHALL keep the current data unchanged and SHALL update the data's age ("Loaded just now"). A server that sends no validators SHALL still work, with a full download.

#### Scenario: Not modified
- **WHEN** the CSV hasn't changed and the server supports validators
- **THEN** the refresh receives a "not modified" answer, the shows on screen are unchanged and Refresh data's tooltip says "Loaded just now"

### Requirement: CSV edits show up live in development
In the development server, while the site's CSV is the data source, saving the CSV file SHALL refresh the open dashboard in the background within about a second, without a full page reload and keeping the URL. Production builds SHALL NOT contain this behavior.

#### Scenario: Generator saves a row
- **WHEN** the dev server is running and `tools/series-search.py` saves a new row
- **THEN** the open dashboard shows the new show without a page reload

#### Scenario: Local file in use
- **WHEN** a local file is the data source and the CSV in `public/` is saved
- **THEN** the displayed data does not change

### Requirement: Full loads are revalidated with the server
A full load of the site's CSV — the first visit without a saved copy, and Retry — SHALL ask the server whether the file changed instead of using a browser-cached copy unchecked: an unchanged file MAY be served from the browser's cache after the server confirms it, a changed file SHALL be downloaded. A background refresh that receives a web page instead of the CSV SHALL fail like any other failed refresh (the current data stays).

#### Scenario: Stale heuristic cache
- **WHEN** the browser holds a heuristically cached copy of the CSV, the file on the server has changed, and the dashboard has no saved copy of the data when it is opened (or the user chooses Retry)
- **THEN** the new file's shows are displayed

#### Scenario: Refresh gets the app page
- **WHEN** a background refresh of the CSV is answered with the app's `index.html`
- **THEN** the shows on screen are unchanged and Refresh data reports that the data couldn't be refreshed

### Requirement: A reload says what changed
When new data replaces data already on screen (a refresh, a followed file's re-read, the background check after an instant start), the app SHALL know which shows were added, updated and removed, matched by TV ID. A refresh or re-read confirmation SHALL state the counts ("2 shows added, 1 updated"), or that nothing changed. The first load of a visit and a reload with identical text SHALL report no change.

#### Scenario: Refresh with changes
- **WHEN** the user refreshes and the new CSV has two new shows and one changed row
- **THEN** the confirmation says "2 shows added, 1 updated"

#### Scenario: Refresh without changes
- **WHEN** the user refreshes and the CSV is unchanged
- **THEN** the confirmation says there were no changes

#### Scenario: Followed file re-read
- **WHEN** a followed local file is re-read after a save that removed one show
- **THEN** the confirmation says "1 show removed"

### Requirement: New since your last visit
When the app starts from the saved copy and the background check then brings changed data, the app SHALL show a dismissible notice naming the added and updated shows, each opening the show, and SHALL mark those shows as new / updated on their cards until the page is reloaded. Removed shows SHALL only be counted. No notice SHALL appear when the check finds no change or fails.

#### Scenario: Changes since the saved copy
- **WHEN** the saved copy loads instantly and the server's CSV has one new show
- **THEN** a notice says one show is new since the last visit, links to it, and its card shows a "New" badge

#### Scenario: Dismissed
- **WHEN** the user dismisses the notice
- **THEN** it does not come back during the visit; the badges stay until reload

#### Scenario: Nothing new
- **WHEN** the background check confirms the saved copy
- **THEN** no notice appears

### Requirement: A shrunken library is confirmed before it replaces the data
When a background reload (a refresh, a followed file's re-read, the check after an instant start from the saved copy) would replace the current data with one that has at least 30 % and at least 10 fewer shows, or at least 10 more skipped records, the app SHALL keep the current data and ask whether to load the new data, stating both show counts. Until the user answers, the saved copy SHALL NOT be overwritten. A file the user opens, the first load of a visit and switching to the site's data SHALL NOT be guarded.

#### Scenario: Broken save
- **WHEN** a followed file is re-read and now has 200 shows instead of 590
- **THEN** the 590 shows stay on screen and the app asks "The new file has 200 shows instead of 590 — load it anyway?"

#### Scenario: Load anyway
- **WHEN** the user chooses to load it
- **THEN** the new data replaces the current data and, for the site's CSV, becomes the saved copy

#### Scenario: Keep current
- **WHEN** the user keeps the current data
- **THEN** nothing changes, and the same new text is not asked about again during the visit

#### Scenario: Opened on purpose
- **WHEN** the user opens a smaller file from disk
- **THEN** it loads without asking

#### Scenario: Normal growth
- **WHEN** a refresh brings 5 fewer shows out of 590
- **THEN** it loads without asking
