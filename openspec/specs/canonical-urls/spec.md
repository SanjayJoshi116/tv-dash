# canonical-urls Specification

## Purpose
Every app page has one canonical URL spelling, and common alternative names for a page lead to it, so shared and bookmarked links are uniform.
## Requirements
### Requirement: Page aliases redirect
A page MAY have alternative paths (aliases). Opening an alias SHALL show that page at its canonical path, replacing the current history entry (Back does not return to the alias), and SHALL keep the query string. The Statistics page SHALL accept `/statistics`.

#### Scenario: Statistics by its full name
- **WHEN** the user opens `/statistics?tab=ratings`
- **THEN** the address becomes `/stats?tab=ratings` and Statistics shows the Ratings group

#### Scenario: Back skips the alias
- **WHEN** the user goes from Dashboard to `/statistics` and then presses Back
- **THEN** Dashboard is shown

### Requirement: One spelling per page URL
When a path matches an app page only after ignoring letter case or trailing slashes, the app SHALL replace the address with the canonical spelling (lowercase, no trailing slash), keeping the query string and hash, without adding a history entry. Paths that match no page SHALL be left as they are for the not-found page.

#### Scenario: Odd spelling
- **WHEN** the user opens `/Stats/`
- **THEN** the address becomes `/stats` and Statistics is shown

#### Scenario: Show Detail
- **WHEN** the user opens `/Shows/1396/`
- **THEN** the address becomes `/shows/1396`

#### Scenario: Unknown path untouched
- **WHEN** the user opens `/Wp-Admin`
- **THEN** the not-found page is shown and the address is unchanged

### Requirement: Canonical URLs under a sub-path
Aliases and spelling fixes SHALL apply to the part of the path after the configured base path, and the base path itself SHALL be kept as configured.

#### Scenario: Sub-path deployment
- **WHEN** the app is served under `/tv-dash/` and the user opens `/tv-dash/Statistics`
- **THEN** the address becomes `/tv-dash/stats`

