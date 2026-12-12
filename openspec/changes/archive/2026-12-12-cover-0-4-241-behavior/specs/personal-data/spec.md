## ADDED Requirements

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
