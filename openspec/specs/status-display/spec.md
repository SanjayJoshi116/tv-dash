# status-display Specification

## Purpose

Keeps a show's airing status readable and consistent: one short word per status wherever it is badged, readable badge text, and an icon plus explanation so the status never relies on color alone.
## Requirements
### Requirement: One word per status
Every place that badges a show's airing status SHALL use the same short word for it. A Returning Series SHALL be badged "Airing" on show cards and in Dashboard Continue Watching. No badge SHALL claim new episodes are available.

#### Scenario: Grid card
- **WHEN** the Shows grid lists a Returning Series
- **THEN** its card shows an "Airing" badge

#### Scenario: Continue Watching
- **WHEN** Dashboard Continue Watching lists an unfinished Returning Series
- **THEN** its row shows an "Airing" tag and no "New eps" tag

#### Scenario: Unknown status
- **WHEN** a show's status is "Hiatus" (not a known TMDB status)
- **THEN** any place that names its status shows "Hiatus"

### Requirement: Status badge text is readable
Text on a solid status-colored badge SHALL have a contrast ratio of at least 4.5:1 against the badge color.

#### Scenario: Airing badge
- **WHEN** a Returning Series card shows its "Airing" badge
- **THEN** the badge text meets 4.5:1 against the badge's green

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

### Requirement: Status colors are readable on every theme
Wherever a status color is drawn on the page or a card (the status chart and its legend, the Dashboard's status bars, status icons), it SHALL have a contrast of at least 3:1 against both the page background and the card background of the active theme, and at least 4.5:1 in the High Contrast theme. It SHALL keep the status's hue, changing only its lightness, and SHALL be unchanged in a theme where the status's standard color already meets the minimum. Text drawn on a status color SHALL have at least 4.5:1 contrast against it. This SHALL hold for every built-in theme and for Custom themes on both bases.

#### Scenario: Returning Series on Default Light
- **WHEN** the Statistics status chart is shown in Default Light
- **THEN** the Returning Series color has at least 3:1 contrast against the page and card backgrounds and is still green

#### Scenario: Planned on Nord
- **WHEN** a Planned show appears in a status chart in Nord
- **THEN** its purple has at least 3:1 contrast against the page and card backgrounds

#### Scenario: Already readable
- **WHEN** Canceled is drawn in Default Dark, where its standard red already meets the minimum
- **THEN** the standard red is used unchanged

#### Scenario: Poster badge unchanged
- **WHEN** a Returning Series card shows its badge on the poster
- **THEN** the badge keeps its standard colors

