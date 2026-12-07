## ADDED Requirements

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
