## ADDED Requirements

### Requirement: Poster placeholder identifies the show
When a show has no poster, or its poster fails to load, every poster (thumbnails and Show Detail's hero poster) SHALL show the show's initials over a background tinted by the show's first genre, in the current theme's colors. The initials SHALL be the first letter of the first word of the displayed name, plus the first letter of the second word when the thumbnail is large enough and the name has a second word; a leading "The", "A" or "An" SHALL be skipped when more words follow. A show with no known genre SHALL use the theme's plain placeholder background. The initials SHALL be decorative: assistive technology SHALL get the show's name from the surrounding link or card as it does today, not the letters. The initials SHALL keep a contrast of at least 3:1 against the placeholder background in every built-in theme.

#### Scenario: Show without a poster
- **WHEN** "Harbor Lights" (genre Drama) has no poster
- **THEN** its card shows "HL" over a Drama-tinted background

#### Scenario: Leading article
- **WHEN** "The Long Night" has no poster
- **THEN** its placeholder shows "LN"

#### Scenario: Small thumbnail
- **WHEN** the Quick switcher lists "Harbor Lights" without a poster
- **THEN** its thumbnail shows "H"

#### Scenario: Broken poster
- **WHEN** a show's poster URL fails to load
- **THEN** the placeholder with its initials is shown instead

#### Scenario: Show Detail hero
- **WHEN** the user opens a show without a poster
- **THEN** the hero's poster area shows its initials placeholder, and the hero stays untinted

#### Scenario: Theme change
- **WHEN** the user switches from Default Dark to Default Light
- **THEN** placeholders are redrawn in the new theme's colors

### Requirement: Posters fade in
A poster image SHALL fade in once it has loaded, and SHALL appear at once, without a fade, when the user prefers reduced motion. A poster that loaded before it was shown (from the cache) SHALL never stay invisible.

#### Scenario: Normal motion
- **WHEN** a poster finishes loading and reduced motion is off
- **THEN** it fades in

#### Scenario: Reduced motion
- **WHEN** reduced motion is on
- **THEN** the poster appears without a fade
