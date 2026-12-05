## ADDED Requirements

### Requirement: Superseded parses stop
When an open is overtaken (another file is opened, the user switches to the site's data, or the app shuts the data store down) while its file is still being parsed in the background, the background parse SHALL stop instead of running to the end, and its progress SHALL no longer be shown. The overtaken open SHALL stay quiet as before.

#### Scenario: Second file opened during a big parse
- **WHEN** the user opens a 15 MB file and, while it is parsing, opens another file
- **THEN** the first file's background parse stops, only the second file's progress is shown, and no message is shown for the first

#### Scenario: Switch to the site's data during a parse
- **WHEN** the user chooses "Use the site's data" while a big file is parsing
- **THEN** the parse stops and the site's data loads
