## ADDED Requirements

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
