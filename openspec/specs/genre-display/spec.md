# genre-display Specification

## Purpose

Keeps genre tags recognizable and consistent: every TV genre has its own look wherever it appears, common genres are told apart at a glance, and a genre tag is never mistaken for a status.

## Requirements
### Requirement: Every TV genre has a color
Genre tags SHALL be colored for every genre in TMDB's TV genre list (Action & Adventure, Animation, Comedy, Crime, Documentary, Drama, Family, Kids, Mystery, News, Reality, Sci-Fi & Fantasy, Soap, Talk, War & Politics, Western). The nine most common in a typical library (Drama, Sci-Fi & Fantasy, Action & Adventure, Animation, Comedy, Crime, Mystery, Documentary, Family) SHALL each have a different color. Any other genre text SHALL display as a neutral tag. The same genre SHALL look the same on show cards, the Shows table, Show Detail and the watch picker.

#### Scenario: Crime is colored
- **WHEN** a show with the genre "Crime" is shown on its card
- **THEN** its Crime tag has a color, not the neutral tag look

#### Scenario: Unknown genre
- **WHEN** a show's data lists the genre "Telenovela"
- **THEN** its tag displays "Telenovela" with the neutral look

### Requirement: Genre colors do not reuse status colors
No genre among the nine most common SHALL use the color of the Returning Series or Canceled status tags, so a genre tag is never mistaken for a status on Show Detail.

#### Scenario: Action show that was canceled
- **WHEN** Show Detail shows a Canceled show with the genre "Action & Adventure"
- **THEN** the genre tag and the status tag have different colors

### Requirement: Genre tags carry an icon
A genre tag for a common TV genre SHALL show a small icon for that genre before its name, the same icon wherever the genre appears. The icon SHALL be hidden from screen readers. A genre without an icon (rare or unknown) SHALL show its name only.

#### Scenario: Show Detail genres
- **WHEN** Show Detail lists the genres "Drama" and "Crime"
- **THEN** each tag shows its genre's icon before the name

#### Scenario: Screen reader
- **WHEN** a screen reader reads a "Comedy" tag
- **THEN** it announces "Comedy" with no icon name

#### Scenario: Unknown genre
- **WHEN** a show lists "Telenovela"
- **THEN** its tag shows "Telenovela" with no icon
