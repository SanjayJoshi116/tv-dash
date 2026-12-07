## ADDED Requirements

### Requirement: Filter options show how many shows they match
Each option of the Shows page's genre, status, language and network filters SHALL show the number of shows the list would hold if that option were chosen, given every other active filter (search, the other facets, progress, ranges, mine). For genres the count SHALL follow the current match mode: in All mode a show counts when it has every selected genre and the option's genre; in Any mode a show counts when it has the option's genre. A show with several networks SHALL count toward each of them. An option whose count is 0 SHALL be shown dimmed but stay selectable, and a selected option SHALL always be listed; while a search is active, an option whose count is 0 SHALL show no count (choosing it may still list close matches). Counts SHALL NOT change the order of the options, the chips, the URL or saved filters. Counts SHALL NOT be shown while the results are close matches (no show matched the search exactly) or while only part of the library has loaded.

#### Scenario: Count next to an option
- **WHEN** no filter is active and the library has 42 Drama shows
- **THEN** the genre filter's Drama option reads "Drama · 42"

#### Scenario: Counts follow the other filters
- **WHEN** the status filter is set to Ended and 7 Ended shows are in Japanese
- **THEN** the language filter's Japanese option shows 7

#### Scenario: A facet does not narrow its own counts
- **WHEN** the network filter has HBO selected and 4 Netflix shows pass every other active filter
- **THEN** the Netflix option shows 4, not 0

#### Scenario: All mode counts the combination
- **WHEN** Crime is selected in All mode and 5 shows have both Crime and Mystery
- **THEN** the Mystery option shows 5

#### Scenario: Any mode counts the genre
- **WHEN** Crime is selected in Any mode and 9 shows have Mystery
- **THEN** the Mystery option shows 9

#### Scenario: Option with no match is dimmed
- **WHEN** an option's count is 0
- **THEN** it is shown dimmed and can still be selected

#### Scenario: Zero under a search shows no number
- **WHEN** a search is active and an option matches no show exactly
- **THEN** that option shows its name without a count and is not dimmed

#### Scenario: Close matches show no counts
- **WHEN** a search matches no show exactly and the list shows close matches
- **THEN** the filter options show no counts

#### Scenario: Partial library shows no counts
- **WHEN** only the first rows of a big file have loaded
- **THEN** the filter options show no counts
