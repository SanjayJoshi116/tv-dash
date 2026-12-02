## MODIFIED Requirements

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

### Requirement: CSV edits show up live in development
In the development server, while the site's CSV is the data source, saving the CSV file SHALL refresh the open dashboard in the background within about a second, without a full page reload and keeping the URL. Production builds SHALL NOT contain this behavior.

#### Scenario: Generator saves a row
- **WHEN** the dev server is running and `series-search.py` saves a new row
- **THEN** the open dashboard shows the new show without a page reload

#### Scenario: Local file in use
- **WHEN** a local file is the data source and the CSV in `public/` is saved
- **THEN** the displayed data does not change
