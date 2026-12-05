## ADDED Requirements

### Requirement: Import viewing history from another tracker
The generator SHALL import a Trakt, TV Time or Netflix viewing-history export, match each show to TMDB, and add the shows in the order they were watched (oldest first). Shows it cannot match with certainty SHALL be listed for review, and nothing SHALL be written until the user confirms. Shows already saved SHALL have the imported seasons merged instead of being added twice.

#### Scenario: Clear matches
- **WHEN** the user imports a Netflix history where every title has one TMDB match
- **THEN** after confirming, each show is added with its watched seasons, in watch order

#### Scenario: Ambiguous title
- **WHEN** a title matches several TMDB shows
- **THEN** the review lists the candidates and the show is only added after the user picks one

#### Scenario: Already saved
- **WHEN** an imported show is already in the CSV
- **THEN** its watched seasons are merged and no second row is created
