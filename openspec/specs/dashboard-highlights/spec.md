# dashboard-highlights Specification

## Purpose
Defines the Dashboard's Highlights section: which candidate highlights exist, how three of them are chosen each day, and how each is shown.
## Requirements
### Requirement: Candidate highlights
The Highlights section SHALL choose from these candidates, each naming one show:
- Most Watched: the show with the most watch time, only when some watch time is recorded
- Top Rated: the show with the highest known rating
- Newest Release: the show with the latest known first-air year, leaving out shows that have not aired (Planned, Pilot)
- Longest: the show with the most total runtime (episodes × episode runtime, both known)
- Most Episodes: the show with the most episodes, when any total is known
- Hidden Gem: among shows rated at least 8 with at least 50 votes, the least popular one
A candidate whose rule matches no show SHALL have no show.

#### Scenario: Newest Release skips unaired shows
- **WHEN** the newest show by first-air year is Planned
- **THEN** Newest Release names the newest aired show instead

#### Scenario: Hidden Gem needs votes
- **WHEN** the only show rated 8 or higher has 12 votes
- **THEN** Hidden Gem has no show

### Requirement: Three highlights a day
The section SHALL show three highlights chosen from the candidates by the user's local calendar date: the same date SHALL always give the same three (on reload and in every tab), and the choice SHALL vary across dates so that every candidate with a show appears on some days. Candidates without a show SHALL be chosen only when fewer than three have one. The three SHALL name three different shows whenever the candidates with a show allow it. The chosen highlights SHALL appear in the candidate table's order. Each highlight SHALL keep today's card: label, show, a detail line, a link to the show whose accessible name starts with the label, and "No data" when it has no show.

#### Scenario: Same day, same highlights
- **WHEN** the user opens the Dashboard twice on the same day, or in two tabs
- **THEN** both show the same three highlights

#### Scenario: Another day
- **WHEN** the date changes
- **THEN** the three highlights are chosen again for the new date, and over a week more than three different candidates appear

#### Scenario: Empty candidates are avoided
- **WHEN** no watch time is recorded and five other candidates have a show
- **THEN** Most Watched is not shown

#### Scenario: Distinct shows
- **WHEN** one show is both the newest and the most watched and other candidates have other shows
- **THEN** that show appears in only one of the three highlights

#### Scenario: Accessible name
- **WHEN** Top Rated is shown for "Huge"
- **THEN** its link's accessible name starts with "Top Rated: Huge"

