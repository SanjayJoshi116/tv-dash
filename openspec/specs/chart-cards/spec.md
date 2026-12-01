# chart-cards Specification

## Purpose

Keeps every chart on Statistics and the Dashboard readable and consistent: tooltips in theme colors, a clear empty state when a chart has nothing to show, and one list of charts that everything else counts from.

## Requirements

### Requirement: Tooltips follow the theme
Every chart tooltip SHALL use the active theme's colors for its background, border and text, and the hover highlight (cursor band) behind bars and areas SHALL use a theme color, so tooltip text is at least 4.5:1 against the tooltip background in every theme. This SHALL hold on the Statistics page and for the Dashboard's Ratings chart.

#### Scenario: Dark theme tooltip
- **WHEN** the theme is Default Dark and the user hovers a bar in Top Networks
- **THEN** the tooltip has a dark background with light text, not a white box

#### Scenario: Readable in every theme
- **WHEN** any built-in theme or a Custom theme is active and a tooltip is shown
- **THEN** its text contrast against its background is at least 4.5:1

### Requirement: Empty charts say so
A chart with no data to plot SHALL show a short "No data" message in place of the chart (no empty axes, grid or legend), keeping the card's title and height so the layout doesn't jump.

#### Scenario: No age ratings
- **WHEN** no show in the library (or the current Statistics scope) has an age rating
- **THEN** the Age Ratings card shows "No age rating data" instead of an empty bar chart

#### Scenario: Data present
- **WHEN** at least one value exists for a chart
- **THEN** the chart renders as before

### Requirement: One chart list
The set and order of Statistics charts SHALL come from a single list, and any place that states the number of charts (the Dashboard's Explore card) SHALL show that list's length. Chart order, tab grouping and drill-down behavior SHALL be unchanged.

#### Scenario: Explore card count
- **WHEN** the Dashboard renders the Explore card for Statistics
- **THEN** the chart count it states equals the number of charts on the Statistics page
