## ADDED Requirements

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
