## ADDED Requirements

### Requirement: Search ignores case and accents
The Shows search filter SHALL match show names, actors, keywords, genres, creators and networks ignoring letter case, accents, punctuation and repeated spaces, the same way its suggestions match. Every suggestion offered for a typed text SHALL, when chosen, list at least the show it came from. A query SHALL NOT match text that only exists across two different fields.

#### Scenario: Accent folded
- **WHEN** the library has "Pokémon" and the user searches "pokemon"
- **THEN** "Pokémon" is listed

#### Scenario: Accented query
- **WHEN** the user searches "café" and a show is named "Cafe Society"
- **THEN** that show is listed

#### Scenario: Punctuation folded
- **WHEN** the user searches "spider man" and a show is named "Spider-Man"
- **THEN** that show is listed
