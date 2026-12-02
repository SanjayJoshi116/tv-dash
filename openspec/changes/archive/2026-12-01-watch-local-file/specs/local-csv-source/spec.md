## ADDED Requirements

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
