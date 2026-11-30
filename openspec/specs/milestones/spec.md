# milestones Specification

## Purpose

Celebrates library size and watching progress with milestone badges and shows how far the next milestone is.

## Requirements

### Requirement: Milestone tracks
The Dashboard SHALL compute milestones on five tracks from the library: shows in the library (10, 25, 50, 100, 250, 500), hours watched (100, 250, 500, 1,000, 2,500, 5,000), completed shows (1, 5, 10, 25, 50, 100), episodes watched (100, 500, 1,000, 2,500, 5,000, 10,000), and genres fully explored (genres with at least 5 shows, all of them completed: 1, 3, 5, 10). A milestone SHALL count as earned when the track's value is at least its threshold.

#### Scenario: Hours earned
- **WHEN** the library holds 1,042 hours of watch time
- **THEN** the 1,000-hours milestone is earned and 2,500 hours is the next one

#### Scenario: Genre explored
- **WHEN** all 6 Documentary shows are completed
- **THEN** Documentary counts as one explored genre

### Requirement: Milestone display
For each track, the Dashboard SHALL show the highest earned milestone as a badge, and the next unearned milestone with the current value, the threshold and a progress bar. A track with no earned milestone SHALL show only its next milestone; a track with every milestone earned SHALL show only its badge.

#### Scenario: Progress to next
- **WHEN** 742 hours are watched
- **THEN** the hours track shows the 500-hours badge and "742 / 1,000 hours" with a progress bar at 74%

#### Scenario: Nothing earned yet
- **WHEN** no show is completed
- **THEN** the completed-shows track shows only "0 / 1 completed" with progress

### Requirement: Milestones come from the data only
Milestones SHALL be recomputed from the data each time and SHALL NOT be saved, so a smaller or edited data file shows correspondingly fewer milestones.

#### Scenario: Smaller file
- **WHEN** the data file is replaced with one holding 30 shows
- **THEN** the shows track shows the 25-shows badge and 50 as next
