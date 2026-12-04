## Purpose

Tracking episodes watched within the season in progress, so progress and time left are exact instead of rounded to whole seasons.

## ADDED Requirements

### Requirement: Generator records a season in progress
The CSV generator SHALL let the user record how many episodes of one unfinished season were watched, and SHALL include those episodes in the show's watched episodes and watched runtime. At most one season per show SHALL be in progress; marking that season fully watched SHALL clear it.

#### Scenario: Halfway through a season
- **WHEN** seasons 1–2 are watched and the user records 5 episodes of season 3
- **THEN** the row's watched episodes are seasons 1–2 plus 5, and season 3 is recorded as in progress at episode 5

### Requirement: Dashboard shows the season in progress
The dashboard SHALL accept CSV files with or without the season-in-progress column. When present and valid, Show Detail SHALL show the season and episodes watched of its episode count, and the next season to watch SHALL be that season. A malformed value SHALL be treated as unknown and reported as a notice for that record.

#### Scenario: Season in progress
- **WHEN** a show has season 3 in progress at 5 of 8 episodes
- **THEN** Show Detail shows "S3 · 5 of 8 episodes" and the next season is 3

#### Scenario: Malformed value
- **WHEN** the value is "S3:x"
- **THEN** the show loads without a season in progress and a notice names the record
