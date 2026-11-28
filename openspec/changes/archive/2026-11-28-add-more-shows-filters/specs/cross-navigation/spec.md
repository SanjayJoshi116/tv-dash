## MODIFIED Requirements

### Requirement: Show Detail attributes link to matching shows
On Show Detail, each genre SHALL link to the Shows list filtered to that genre, the status SHALL link to the Shows list filtered to that status, each network SHALL link to the Shows list filtered to that network, and each creator, actor and keyword SHALL link to the Shows list searched for that name. Creators SHALL be individual links, one per name.

#### Scenario: Genre tag
- **WHEN** the user activates the "Crime" genre tag on a show's detail page
- **THEN** the Shows page lists only Crime shows, with no other filter active

#### Scenario: Actor
- **WHEN** the user activates an actor's name on a show's detail page
- **THEN** the Shows page lists the shows matching that name, including the show the user came from

#### Scenario: Status
- **WHEN** the user activates the "Ended" status tag
- **THEN** the Shows page lists only Ended shows

#### Scenario: Network
- **WHEN** the user activates the "HBO" network on a show's detail page
- **THEN** the Shows page lists exactly the shows with HBO among their networks, and no show matched only by a keyword or name containing "HBO"
