# similar-shows Specification

## Purpose

Suggests related shows from the user's own library on Show Detail, so a show page leads on to other shows instead of ending.
## Requirements
### Requirement: More like this suggestions
Show Detail SHALL list up to 6 other shows from the library under "More like this", ordered by similarity to the current show. Similarity SHALL increase with the share of genres and keywords the two shows have in common, and SHALL be raised further when they share a creator or a network. The current show SHALL never be suggested, and a show with no genre, keyword, creator or network in common SHALL NOT be suggested.

#### Scenario: Related show ranks first
- **WHEN** the library holds a show sharing most genres, several keywords and a creator with the current show, and another sharing only one genre
- **THEN** the first show is listed before the second

#### Scenario: Unrelated shows excluded
- **WHEN** no other show shares any genre, keyword, creator or network with the current show
- **THEN** the "More like this" section is not shown

### Requirement: Stable ordering
Shows with equal similarity SHALL be ordered by rating, highest first with unknown ratings last, then by watch order with the most recently watched first. The same library and show SHALL always produce the same list.

#### Scenario: Tie on similarity
- **WHEN** two candidate shows have the same similarity and ratings 8.1 and unknown
- **THEN** the 8.1-rated show is listed first

### Requirement: Suggestions open like other shows
Each suggestion SHALL show the poster (or the standard placeholder), name, rating, why it was suggested and, when the user hasn't started it, a "Not started" mark, and SHALL open that show's detail page on click or Enter / Space, staying on the same page instance and scrolling to the top.

#### Scenario: Open a suggestion
- **WHEN** the user activates a suggestion with the keyboard
- **THEN** that show's detail page is shown, scrolled to the top, with its own suggestions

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

