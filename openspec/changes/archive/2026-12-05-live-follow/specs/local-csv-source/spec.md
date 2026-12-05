## ADDED Requirements

### Requirement: Followed files update live where the browser allows
Where the browser can watch a file for changes, a followed local file SHALL be re-read shortly after it changes on disk, without the user switching tabs, with the same rules and confirmation as a re-read on tab return. Where it cannot, re-reading on tab return SHALL remain the behavior. Watching SHALL stop when the user switches source, when following stops (moved file, permission lost) and when the page closes.

#### Scenario: Generator save on a second screen
- **WHEN** a followed file is saved by the generator while the dashboard stays visible
- **THEN** the dashboard re-reads it within a couple of seconds and confirms the update

#### Scenario: Browser without file watching
- **WHEN** the browser cannot watch files
- **THEN** the file is re-read when the tab becomes visible, as before

#### Scenario: Rapid saves
- **WHEN** the file changes several times within a second
- **THEN** it is re-read once after the changes settle
