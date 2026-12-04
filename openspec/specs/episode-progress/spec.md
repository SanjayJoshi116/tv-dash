# episode-progress Specification

## Purpose

Tracking episodes watched within the season in progress, so progress and time left are exact instead of rounded to whole seasons.
## Requirements
### Requirement: Generator records a season in progress
The CSV generator SHALL let the user record how many episodes of one unfinished season were watched, and SHALL include those episodes in the show's watched episodes and watched runtime. At most one season per show SHALL be in progress; marking that season fully watched SHALL clear it. Moving or clearing the season in progress SHALL take back exactly the episodes and runtime it added; when its season cannot be fetched for that, the season in progress SHALL be kept unchanged and the user told.

#### Scenario: Halfway through a season
- **WHEN** seasons 1–2 are watched and the user records 5 episodes of season 3
- **THEN** the row's watched episodes are seasons 1–2 plus 5, and season 3 is recorded as in progress at episode 5

#### Scenario: Its season can't be fetched
- **WHEN** season 3 is in progress, the user clears it, and season 3 fails to download
- **THEN** season 3 stays in progress, the watched totals are unchanged, and the user is told it was not changed

### Requirement: Dashboard shows the season in progress
The dashboard SHALL accept CSV files with or without the season-in-progress column. When present and valid, Show Detail SHALL show the season and episodes watched of its episode count, and the next season to watch SHALL be that season. A malformed value SHALL be treated as unknown and reported as a notice for that record.

#### Scenario: Season in progress
- **WHEN** a show has season 3 in progress at 5 of 8 episodes
- **THEN** Show Detail shows "S3 · 5 of 8 episodes" and the next season is 3

#### Scenario: Beyond the season count
- **WHEN** a show with 4 seasons has season 9 in progress
- **THEN** Show Detail shows no season in progress and a notice names the record

#### Scenario: Malformed value
- **WHEN** the value is "S3:x"
- **THEN** the show loads without a season in progress and a notice names the record
