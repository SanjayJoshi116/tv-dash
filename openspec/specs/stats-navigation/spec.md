# stats-navigation Specification

## Purpose

Makes Statistics navigable: the selected chart group and an optional scope are part of the URL, and chart elements lead to the shows behind them.

## Requirements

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

#### Scenario: Actors and creators are not drillable
- **WHEN** the user clicks a bar in Top Actors or Top Creators
- **THEN** nothing happens and its tooltip has no click hint (there is no exact actor / creator filter, and a search would list more shows than the bar counts)

### Requirement: Statistics can be scoped to a subset of shows
The Statistics page SHALL offer a scope made of genres (with All / Any match mode), status, watch progress and first-air-year range, with the same meaning as the Shows filters. When a scope is active, the summary tiles and every chart SHALL describe only the shows in scope, and the page SHALL state how many of the library's shows are in scope and offer to clear the scope.

#### Scenario: Crime statistics
- **WHEN** the user scopes Statistics to the genre Crime
- **THEN** the tiles and charts describe only Crime shows and the page reads "Statistics for 26 of 159 shows"

#### Scenario: Clear scope
- **WHEN** the user clears the scope
- **THEN** the tiles and charts describe the whole library again

### Requirement: Scope lives in the URL only
The scope SHALL be kept in the Statistics URL together with the chart group, using the same parameter meanings as the Shows URL. Changing the scope SHALL add a history entry. The scope SHALL NOT be saved: opening Statistics without scope parameters SHALL show the whole library. Invalid scope values SHALL be dropped and the URL corrected without adding a history entry.

#### Scenario: Shared scoped view
- **WHEN** the user opens a Statistics URL scoped to In progress with the Ratings group
- **THEN** the Ratings charts for in-progress shows are shown

#### Scenario: Not remembered
- **WHEN** the user scopes Statistics to Comedy, goes to the Dashboard and opens Statistics from the navigation
- **THEN** Statistics shows the whole library

### Requirement: Drill-down keeps the scope
Drilling down from a chart while a scope is active SHALL open the Shows page filtered by both the scope and the clicked element.

#### Scenario: Scoped decade
- **WHEN** Statistics is scoped to Crime and the user clicks the 1990s point
- **THEN** the Shows page lists Crime shows first aired 1990–1999

#### Scenario: Scoped genre
- **WHEN** Statistics is scoped to Crime and Drama (All) and the user clicks the Thriller slice
- **THEN** the Shows page lists shows that are Crime, Drama and Thriller — as many as the slice counted

#### Scenario: Any-mode scope, genre outside it
- **WHEN** Statistics is scoped to Crime or Drama (Any) and the user clicks the Thriller slice
- **THEN** the Shows page lists Thriller shows within the rest of the scope; this is the one drill-down that can list more shows than its count, since "Thriller and (Crime or Drama)" has no single genre filter

### Requirement: Empty scope
When no show is in scope, the Statistics page SHALL show an empty state with a way to clear the scope instead of empty charts.

#### Scenario: Nothing in scope
- **WHEN** the scope matches no show
- **THEN** a message and a "Clear scope" action are shown and no charts are rendered
