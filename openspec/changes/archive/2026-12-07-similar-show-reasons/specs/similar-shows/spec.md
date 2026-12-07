## ADDED Requirements

### Requirement: Suggestions say why
Each "More like this" suggestion SHALL show why it was suggested: up to two reasons, taken in this order from those that apply — "Same creator" (a creator in common), "N shared genres" / "1 shared genre", "N shared keywords" / "1 shared keyword", "Same network" (a network in common) — joined by " · ". A suggestion the user has not started SHALL be marked "Not started". The reasons and the mark SHALL be included in the suggestion's accessible name. The order of the suggestions SHALL NOT change.

#### Scenario: Creator and genres
- **WHEN** a suggestion shares a creator, two genres and three keywords with the current show
- **THEN** its card reads "Same creator · 2 shared genres"

#### Scenario: Only a network
- **WHEN** a suggestion shares only a network with the current show
- **THEN** its card reads "Same network"

#### Scenario: Not started
- **WHEN** a suggestion has no watched episodes
- **THEN** its card is marked "Not started" and its accessible name says so

## MODIFIED Requirements

### Requirement: Suggestions open like other shows
Each suggestion SHALL show the poster (or the standard placeholder), name, rating, why it was suggested and, when the user hasn't started it, a "Not started" mark, and SHALL open that show's detail page on click or Enter / Space, staying on the same page instance and scrolling to the top.

#### Scenario: Open a suggestion
- **WHEN** the user activates a suggestion with the keyboard
- **THEN** that show's detail page is shown, scrolled to the top, with its own suggestions
