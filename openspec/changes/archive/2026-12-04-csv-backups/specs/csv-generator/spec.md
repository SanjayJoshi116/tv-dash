## ADDED Requirements

### Requirement: Backups before every save
Before replacing the CSV, the generator SHALL keep a timestamped copy of the current file, keeping only the most recent ten. The user SHALL be able to undo the last save, which restores the newest copy after backing up the current file. Backups SHALL NOT be published with the dashboard.

#### Scenario: Wrong save undone
- **WHEN** the user saves a change and then chooses Undo last save
- **THEN** the CSV is exactly as it was before that save

#### Scenario: Only recent backups kept
- **WHEN** an eleventh backup is written
- **THEN** the oldest backup is removed

#### Scenario: Not published
- **WHEN** the dashboard is built for production
- **THEN** no backup file is part of the build output
