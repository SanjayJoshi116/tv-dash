# stat-tiles Specification

## Purpose

Defines the statistics tiles on the Dashboard, Statistics and Show Detail: which facts Statistics shows, how tiles explain ambiguous metrics, which tiles lead to the matching shows, how they are colored, and how values appear.

## Requirements

### Requirement: Statistics tile set
The Statistics page SHALL show twelve tiles: Shows Watched, Avg Rating, Unique Genres, Completion Rate, Episodes Watched, Top Genre, Top Network, Hours Watched, Completed Shows, Not Started, Avg Episode Runtime and Most-Watched Show — with Hours Watched's hover text giving the same time in minutes and years, and no separate Minutes or Years tiles. All values SHALL be computed for the current scope. Unknown values SHALL show "–".

#### Scenario: Time tiles merged
- **WHEN** the Statistics page renders
- **THEN** there is one Hours Watched tile whose hover text includes minutes and years, and no Minutes Watched or Years Watched tile

#### Scenario: Scoped counts
- **WHEN** Statistics is scoped to Crime
- **THEN** Completed Shows and Not Started count only Crime shows

### Requirement: Tiles explain ambiguous metrics
Tiles whose meaning isn't obvious (at least Completion Rate, Avg Rating, Hours Watched and Avg Episode Runtime) SHALL show an info icon that reveals a one-sentence definition on hover and on keyboard focus.

#### Scenario: Completion definition
- **WHEN** the user focuses the info icon on Completion Rate
- **THEN** a tooltip says it is episodes watched divided by total episodes across all shows

### Requirement: Tiles lead to their shows
A tile that names a genre, network, progress group or single show SHALL be a link: Top Genre and Top Network to Shows filtered to that value, Completed Shows and Not Started to Shows with that progress filter, Most-Watched Show to that show's page. On Statistics, list links SHALL keep the current scope the same way chart drill-downs do. A tile with an unknown value SHALL NOT be a link.

#### Scenario: Top genre
- **WHEN** the user activates the Top Genre tile showing Drama
- **THEN** the Shows page opens filtered to Drama

#### Scenario: Scoped completed
- **WHEN** Statistics is scoped to Crime and the user activates Completed Shows
- **THEN** Shows opens with the Crime genre and the Completed progress filter

### Requirement: Tile tint works for any theme color
Each tile's border and icon badge SHALL be tinted from the tile's color whatever the color's hex form (3- or 6-digit).

#### Scenario: No rated shows
- **WHEN** no show is rated in Default Dark (Avg Rating falls back to the theme's chart text color)
- **THEN** the Avg Rating tile still shows a tinted border and icon badge

### Requirement: Values count up once
Numeric tile values SHALL animate from zero to their value over well under a second the first time a tile is shown, and SHALL show the exact final value afterwards. Under reduced motion the final value SHALL show immediately. Assistive technology SHALL only be given the final value.

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion and opens the Dashboard
- **THEN** every tile shows its final value immediately

### Requirement: Dashboard tiles fit a phone
On a phone-width screen the Dashboard's stat tiles SHALL use their compact form, two to a row, with each value and its unit on one line; a value too long for the tile SHALL be shortened with its full value available on hover. Wider screens SHALL use the regular form.

#### Scenario: Hours on a phone
- **WHEN** the Dashboard renders on a 390 px wide screen with 3,289 hours watched
- **THEN** the Hours Watched tile shows "3,289 h" on one line, and its full value is available on hover

#### Scenario: Desktop
- **WHEN** the Dashboard renders on a 1280 px wide screen
- **THEN** the stat tiles use the regular form
