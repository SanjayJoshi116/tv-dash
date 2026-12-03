## ADDED Requirements

### Requirement: Status tags carry an icon and explanation
A tag naming a known airing status SHALL show an icon specific to that status next to its name, and SHALL offer a one-line explanation of the status on hover and on keyboard focus. The status lists on the Dashboard and the Statistics status chart legend SHALL show the same icons. The icon SHALL be hidden from screen readers (the name carries the meaning). A status the app does not know SHALL show its name only.

#### Scenario: Canceled on Show Detail
- **WHEN** the user hovers the "Canceled" tag on Show Detail
- **THEN** the tag shows the canceled icon and an explanation that no further seasons are planned

#### Scenario: Same icon in the chart
- **WHEN** the Statistics status chart is shown
- **THEN** its legend shows each known status with the same icon as its tag

#### Scenario: Unknown status
- **WHEN** a show's status is "Hiatus"
- **THEN** its tag shows "Hiatus" with no icon and no explanation
