## ADDED Requirements

### Requirement: New episodes on Continue Watching
A Continue Watching entry SHALL be marked "New episodes" when the show's last episode aired after the date it was last watched. When either date is unknown the entry SHALL NOT be marked. The entry's accessible name SHALL include that it has new episodes. When at least one in-progress show that Continue Watching could list (dropped shows excluded) has new episodes, the section header SHALL say how many; when none has, the header SHALL say nothing about it. The count SHALL include shows beyond the section's visible limit.

#### Scenario: Show with new episodes
- **WHEN** an in-progress show was last watched on 2026-03-01 and its last episode aired on 2026-05-10
- **THEN** its Continue Watching entry is marked "New episodes" and its accessible name says so

#### Scenario: Unknown last-watched date
- **WHEN** an in-progress show has no last-watched date
- **THEN** its entry is not marked

#### Scenario: Watched after the last episode
- **WHEN** a show's last episode aired on 2026-05-10 and it was last watched on 2026-05-12
- **THEN** its entry is not marked

#### Scenario: Header count
- **WHEN** three in-progress shows have new episodes and only one of them is among the listed entries
- **THEN** the header says "3 with new episodes"

#### Scenario: None
- **WHEN** no in-progress show has new episodes
- **THEN** the header shows no new-episodes count
