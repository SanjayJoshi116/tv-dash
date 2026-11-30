# not-found-recovery Specification

## Purpose

Turns the "Page not found" and "Show not found" screens into a way forward by guessing the intended destination and offering a search.

## Requirements

### Requirement: Page suggestion on the 404 page
When the requested path is close to the path of an app page (for example a missing or extra letter), the 404 page SHALL suggest that page by name with a link to it. When no page path is close, no suggestion SHALL be shown.

#### Scenario: Typo
- **WHEN** the user opens `/stat`
- **THEN** the 404 page asks "Did you mean Statistics?" with a link to Statistics

#### Scenario: Unrelated path
- **WHEN** the user opens `/wp-admin`
- **THEN** no page is suggested

### Requirement: Show suggestions for readable show URLs
When a show URL's identifier is not a number, the Show-not-found screen SHALL list up to 3 shows whose names best match the identifier, treating dashes, underscores and letter case as insignificant, each linking to that show. Weak matches SHALL NOT be listed. When the identifier is a number that no show has, the screen SHALL offer a link to the Shows list.

#### Scenario: Slug URL
- **WHEN** the user opens `/shows/breaking-bad` and the library contains "Breaking Bad"
- **THEN** "Breaking Bad" is suggested first and opens that show

#### Scenario: Unknown number
- **WHEN** the user opens `/shows/999999`
- **THEN** no name suggestions are shown and a link to the Shows list is offered

### Requirement: Search from not-found screens
Both not-found screens SHALL offer a search field that opens the Shows page searched for the entered text; on Show-not-found with a non-numeric identifier the field SHALL be pre-filled with that identifier as words.

#### Scenario: Search
- **WHEN** the user types "office" into the 404 search field and submits
- **THEN** the Shows page opens searched for "office"

### Requirement: URL text is shown safely
Any part of the unknown URL shown on these screens SHALL be displayed as plain text only.

#### Scenario: Markup in the URL
- **WHEN** the user opens `/shows/<b>x</b>`
- **THEN** the text appears literally, without any formatting or markup taking effect
