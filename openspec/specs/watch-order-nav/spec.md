# watch-order-nav Specification

## Purpose

Lets the user walk their watch history from Show Detail — to the show watched just before or after — and see where the current show sits in that history.

## Requirements

### Requirement: Neighbours in watch order
Show Detail SHALL offer links to the show watched immediately before and immediately after the current show, where watch order is the order of shows in the data file (later = watched more recently). Each link SHALL name the show it leads to. The link before SHALL be absent for the first show and the link after SHALL be absent for the last.

#### Scenario: Middle of history
- **WHEN** the user views the 42nd show in watch order
- **THEN** links to the 41st and 43rd shows are shown, each with that show's name

#### Scenario: Most recent show
- **WHEN** the user views the most recently watched show
- **THEN** only the link to the show watched before it is shown

### Requirement: Position in watch order
Show Detail SHALL show the current show's position in watch order and the total number of shows, counting from 1 for the first show watched.

#### Scenario: Position badge
- **WHEN** the user views the 42nd of 159 shows
- **THEN** Show Detail shows "#42 of 159" in watch order

### Requirement: Keyboard steps through watch order
On Show Detail, `[` SHALL open the show watched before and `]` the show watched after. At either end of the history the key SHALL do nothing. The keys SHALL follow the same suppression rules as other shortcuts (not while typing, not with Ctrl / Meta / Alt, not while the cheat sheet is open) and SHALL do nothing on other pages.

#### Scenario: Step forward
- **WHEN** the user presses `]` on Show Detail
- **THEN** the next show in watch order is shown, scrolled to the top

#### Scenario: Other page
- **WHEN** the user presses `]` on the Shows page
- **THEN** nothing happens
