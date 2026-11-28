## Purpose

Makes Statistics navigable: the selected chart group is part of the URL, and chart elements lead to the shows behind them.

## ADDED Requirements

### Requirement: Chart group in the URL
The Statistics page SHALL keep the selected chart group (Overview, Watch Time, Ratings, People & Networks) in the URL, omitted for Overview. Opening a URL with a group SHALL show that group; switching groups SHALL add a history entry so Back returns to the previous group. An unknown group SHALL show Overview and be removed from the URL without adding a history entry.

#### Scenario: Reload keeps the group
- **WHEN** the user selects Ratings and reloads the page
- **THEN** the Ratings group is shown

#### Scenario: Back to previous group
- **WHEN** the user switches from Overview to Watch Time and presses Back
- **THEN** Overview is shown

#### Scenario: Unknown group
- **WHEN** the user opens Statistics with an unrecognized group in the URL
- **THEN** Overview is shown and the group is removed from the URL

### Requirement: Chart elements open the matching shows
Activating an element of a drillable chart SHALL open the Shows page filtered to that element, or the Show Detail page for charts of individual shows, as follows: genre bars → that genre; status and language slices → that status / language; first-air-year and release-year bars → that year; decade points → that decade's years; rating bars → that rating band; network bars → that network; actor and creator bars → a search for that name; top-watch-time bars and rating-vs-popularity dots → that show. The link SHALL use the element's full name even when its label is shortened on the chart.

#### Scenario: Genre bar
- **WHEN** the user clicks the "Drama" bar in Top Genres showing 85
- **THEN** the Shows page lists the 85 Drama shows

#### Scenario: Decade
- **WHEN** the user clicks the 1990s point in Watch Time by Decade
- **THEN** the Shows page lists shows first aired 1990–1999

#### Scenario: Truncated label
- **WHEN** the user clicks a network bar whose label is shortened on the chart
- **THEN** the Shows page is filtered to that network's full name

#### Scenario: Individual show
- **WHEN** the user clicks a dot in Rating vs Popularity
- **THEN** that show's detail page opens

### Requirement: Counts agree with drill-down lists
For every drillable count chart, the number of shows listed after drilling down SHALL equal the count the element displays. Rating bands SHALL group shows by their displayed one-decimal rating.

#### Scenario: Rating band
- **WHEN** a show is displayed with rating 9.0 and the user clicks the 9–10 band
- **THEN** that show is in the list, and the list's length equals the band's count

### Requirement: Drillable elements are recognizable
Drillable chart elements SHALL show a pointer cursor and their tooltip SHALL say they can be clicked to view shows. Charts without a matching filter SHALL NOT react to clicks.

#### Scenario: Non-drillable chart
- **WHEN** the user clicks a bar in Age Rating Distribution
- **THEN** nothing happens and its tooltip has no click hint
