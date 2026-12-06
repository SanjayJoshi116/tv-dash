## ADDED Requirements

### Requirement: Page transitions
Moving to another page inside the app SHALL cross-fade between the pages, and opening a show from a card or row showing its poster SHALL move that poster into the show page's poster, where the browser supports view transitions. Changes that stay on the same page (filters, chart groups, search typing) SHALL NOT animate; Back / Forward MAY replay a page's transition in reverse. When reduced motion is preferred, or the browser has no view transitions, pages SHALL change instantly, and no content SHALL wait for an animation.

#### Scenario: Open a show
- **WHEN** the user clicks a show card on Shows in a browser with view transitions and no reduced-motion preference
- **THEN** the page cross-fades to Show Detail and the card's poster moves into the hero poster

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion and clicks a show card
- **THEN** Show Detail appears instantly

#### Scenario: Same page
- **WHEN** the user changes a filter on Shows
- **THEN** the list updates without a page transition
