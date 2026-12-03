## ADDED Requirements

### Requirement: Tiers are distinguishable without color vision
In every theme, the good, medium and poor tier colors SHALL differ from each other in lightness by at least a 1.4:1 luminance contrast ratio, so they remain distinguishable for viewers who cannot tell red, amber and green apart and in grayscale.

#### Scenario: Every theme
- **WHEN** the theme definitions are checked
- **THEN** every pair of tier colors in each theme has a luminance contrast ratio of at least 1.4:1

#### Scenario: Grayscale badges
- **WHEN** Default Light is viewed in grayscale with a 8.4, a 6.8 and a 5.2 rating on screen
- **THEN** the three rating badges are three visibly different grays

### Requirement: Tier color never stands alone
Every element colored by a rating or completion tier SHALL also display the value it represents (the rating number or the percentage).

#### Scenario: Rating badge
- **WHEN** a show card shows a tier-colored rating badge
- **THEN** the badge displays the rating number
