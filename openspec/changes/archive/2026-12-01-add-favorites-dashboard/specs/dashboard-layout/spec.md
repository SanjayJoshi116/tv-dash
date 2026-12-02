## ADDED Requirements

### Requirement: Favorites section
The Dashboard SHALL have a Favorites section in the main column, placed after Recently Watched by default, listing up to six of the user's favorite shows, most recently watched first (CSV order), each opening its show and showing its poster, progress and the user's own rating when set, with "View all" opening the Shows list filtered to favorites. When the user has no favorites in the current data, the section SHALL NOT be shown (and SHALL NOT count as a visible section for the "everything hidden" state). It SHALL be listed in the Customize panel like every other section; a layout saved before this section existed SHALL get it visible at its default position, keeping the user's other choices.

#### Scenario: Two favorites
- **WHEN** the user has marked two shows as favorites
- **THEN** the Dashboard shows a Favorites section with those two shows, the more recently watched one first

#### Scenario: No favorites
- **WHEN** the user has no favorites
- **THEN** there is no Favorites section on the Dashboard

#### Scenario: Older saved layout
- **WHEN** the user had hidden Recently Watched before this update and reloads
- **THEN** Recently Watched stays hidden and Favorites appears after it in the main column
