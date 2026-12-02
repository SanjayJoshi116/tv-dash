# insights Specification

## Purpose

Surfaces a few plain-language facts about the user's library so the interesting patterns are visible without reading every chart.

## Requirements

### Requirement: Generated insights
The Dashboard and the Statistics page SHALL show up to four insights computed from the library:
- the genre whose shows hold the largest share of watch time, and that percentage;
- the largest difference in episode completion between two genres, each with at least 5 shows, when it is at least 15 percentage points;
- the average rating of completed shows compared with not-started shows, when each group has at least 5 rated shows;
- the first-air decade with the most watch time.
Each insight SHALL be omitted when its minimum data is not met. Percentages SHALL be whole numbers and ratings SHALL use one decimal.

#### Scenario: Genre share
- **WHEN** Drama accounts for 38% of all watch time, more than any other genre
- **THEN** an insight states that Drama shows make up 38% of the watch time

#### Scenario: Not enough data
- **WHEN** fewer than 5 completed shows have a rating
- **THEN** the completed-vs-not-started rating insight is not shown

#### Scenario: No insights at all
- **WHEN** none of the insights meet their minimum data
- **THEN** no Insights card is shown

### Requirement: Insights follow the Statistics scope
On the Statistics page, insights SHALL be computed from the shows in the current scope.

#### Scenario: Scoped insights
- **WHEN** Statistics is scoped to In progress
- **THEN** the insights describe only in-progress shows

### Requirement: Insights link to their shows
An insight that names a genre or decade SHALL link to the Shows list filtered to that genre or decade.

#### Scenario: Follow an insight
- **WHEN** the user activates "Drama" in the genre-share insight
- **THEN** the Shows page lists Drama shows

### Requirement: Top genre is the same everywhere
The genre named by the genre-share insight SHALL be the same genre the library's top-genre-by-watch-time figure names, for the same set of shows. When two genres hold exactly the same watch time, the one first in alphabetical order SHALL be named.

#### Scenario: Tie between two genres
- **WHEN** Drama and Comedy each hold 6,000 watched minutes, more than any other genre
- **THEN** both the top-genre tile and the genre-share insight name Comedy
