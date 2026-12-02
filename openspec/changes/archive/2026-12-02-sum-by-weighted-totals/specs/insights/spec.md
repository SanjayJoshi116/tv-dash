## ADDED Requirements

### Requirement: Top genre is the same everywhere
The genre named by the genre-share insight SHALL be the same genre the library's top-genre-by-watch-time figure names, for the same set of shows. When two genres hold exactly the same watch time, the one first in alphabetical order SHALL be named.

#### Scenario: Tie between two genres
- **WHEN** Drama and Comedy each hold 6,000 watched minutes, more than any other genre
- **THEN** both the top-genre tile and the genre-share insight name Comedy
