## ADDED Requirements

### Requirement: Refresh every show's TMDB details
The generator SHALL offer a refresh of all saved shows that re-fetches each show's TMDB details and updates only TMDB-sourced fields. It SHALL NOT change watched seasons, watched episodes, watched runtime or the order of rows. It SHALL write the CSV once, after all fetches, and SHALL report how many rows changed, how many shows changed status (for example to Ended) and how many gained episodes. A show whose fetch fails SHALL be reported and left unchanged.

#### Scenario: A show ended
- **WHEN** a saved "Returning Series" is now "Ended" on TMDB and the user refreshes all
- **THEN** its status becomes Ended, its watched fields and position are unchanged, and the summary counts it as now Ended

#### Scenario: A fetch fails
- **WHEN** one show's details can't be fetched
- **THEN** that row is unchanged, the summary names it, and the other rows are still refreshed
