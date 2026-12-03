## ADDED Requirements

### Requirement: Card elevation follows the theme
Cards (dashboard sections, chart cards, filter bars, stat tiles, skeletons) SHALL take their corner radius and shadow from the active theme, so switching theme changes card elevation along with colors. A custom theme SHALL use its base theme's card look.

#### Scenario: Theme switch
- **WHEN** the user switches from Default Dark to Dracula on the Dashboard
- **THEN** the cards' shadow changes to Dracula's shadow

#### Scenario: Skeleton matches
- **WHEN** a page shows its loading skeleton in Nord
- **THEN** the skeleton cards have the same radius and shadow as the loaded Nord cards
