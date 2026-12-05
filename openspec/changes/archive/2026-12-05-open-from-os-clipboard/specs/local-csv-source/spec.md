## ADDED Requirements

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
