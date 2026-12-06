## ADDED Requirements

### Requirement: Back to the list is instant and keeps its state
When the user opens a show from the Shows or Dashboard page and returns with Back (the browser's or Show Detail's own), that page SHALL appear again in the state it was left in — filters, sort, view, page, scroll position and keyboard focus target — without showing a loading placeholder. This SHALL also hold after moving between shows on Show Detail. The kept page SHALL NOT react to keys, change the address or run timers while Show Detail is shown. Opening Show Detail directly (a deep link or a reload) and then going Back SHALL behave as an ordinary navigation.

#### Scenario: Back to a filtered, scrolled list
- **WHEN** the user filters Shows by a genre, scrolls down, opens a show and presses Back
- **THEN** the same filtered list is shown at the same scroll position with no skeleton

#### Scenario: Several shows in between
- **WHEN** the user opens a show from Shows, moves to the next show with `]`, then presses Back twice
- **THEN** the second Back shows the Shows list as it was left

#### Scenario: Hidden list stays quiet
- **WHEN** Show Detail is open over a kept Shows list and the user presses `/`
- **THEN** only Show Detail's or the global handling applies; the hidden list does not react

#### Scenario: Elsewhere drops it
- **WHEN** the user opens a show from Shows and then goes to Statistics with `g` `t`
- **THEN** the Shows list is no longer kept, and opening Shows later loads it normally
