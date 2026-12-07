## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Personal data is not reset with settings
Resetting saved settings (from the recovery screen or with `?reset`) SHALL NOT remove personal entries or the record of the last backup. Unreadable personal data SHALL be ignored entry by entry without preventing the app from loading. "Delete my notes…" SHALL remove the record of the last backup together with the entries.

#### Scenario: Reset link
- **WHEN** the user opens the app with `?reset`
- **THEN** theme and filters are back to defaults and the favorites are still marked

#### Scenario: Backup record kept by reset
- **WHEN** the user exported their notes and then opens the app with `?reset`
- **THEN** the Data panel still shows the last backup date
