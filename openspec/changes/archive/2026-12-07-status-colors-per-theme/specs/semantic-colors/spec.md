## MODIFIED Requirements

### Requirement: Different meanings never share a color on one screen
Colors that carry different meanings and appear together SHALL be visibly different in every theme, using that theme's own status colors: known-status colors versus rating / completion tier colors and the rating star color; the frequent statuses (Returning Series, Ended, Canceled) versus each other; common-genre colors versus the colors of frequent statuses (Returning Series, Ended, Canceled), tier colors and the star color. A rare status (In Production, Planned, Pilot) MAY share a color with a common genre.

#### Scenario: Returning show rated highly
- **WHEN** Show Detail shows a Returning Series rated 8.5 in Default Dark
- **THEN** the status tag's green and the rating badge's color are visibly different

#### Scenario: Comedy next to a star
- **WHEN** a Comedy show's genre tag and a rating star are both shown in any theme
- **THEN** the genre tag's color and the star color are visibly different

#### Scenario: Every theme checked
- **WHEN** the color definitions are checked
- **THEN** no pair listed above is closer than the minimum color difference in any theme
