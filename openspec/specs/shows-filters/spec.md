# shows-filters Specification

## Purpose

Defines how the Shows list can be narrowed — including by watch progress — and how users recover when a filter combination matches nothing.
## Requirements
### Requirement: Progress filter
The Shows page SHALL offer a progress filter with the options All, Not started, In progress and Completed. A show SHALL count as Not started when no episode is watched, In progress when some but not all episodes are watched, and Completed when at least one episode is watched and watched episodes are not fewer than its total episodes. The progress filter SHALL combine with search, genres and status (all must match), SHALL appear among the active filters with a way to remove it, SHALL be saved with the other filters, and SHALL be cleared by resetting filters. Previously saved filters without a progress value SHALL load as All.

#### Scenario: Only shows in progress
- **WHEN** the user selects "In progress"
- **THEN** only shows with some but not all episodes watched are listed, and an "In progress" chip appears among the active filters

#### Scenario: Combined with a genre
- **WHEN** the user selects "Completed" and the genre "Drama"
- **THEN** only completed Drama shows are listed

#### Scenario: Older saved filters
- **WHEN** saved filters from an earlier version (no progress value) are loaded
- **THEN** the progress filter shows All and the other saved filters still apply

### Requirement: Empty result offers a way out
When the active filters match no show, the Shows page SHALL show a message and a "Clear filters" action that removes search, genre, status and progress filters while keeping the sort order.

#### Scenario: Clearing from the empty state
- **WHEN** the filters match no show and the user activates "Clear filters"
- **THEN** all shows are listed in the same sort order as before

### Requirement: Dashboard "View all" opens the matching list
The Dashboard's Not Started section SHALL link to the Shows page filtered to Not started, and the Continue Watching section SHALL offer a "View all" link to the Shows page filtered to In progress. Both links SHALL also apply Mine → Not dropped, so the list holds the same shows the section draws from; the "Not dropped" chip SHALL be shown and removable like any other filter.

#### Scenario: Not Started view all
- **WHEN** the user activates "View all" on the Dashboard's Not Started section
- **THEN** the Shows page lists exactly the not-started shows that are not marked dropped

#### Scenario: Continue Watching view all
- **WHEN** the user activates "View all" on Continue Watching
- **THEN** the Shows page lists every in-progress show that is not marked dropped, not only the six shown on the Dashboard

#### Scenario: Dropped show stays out
- **WHEN** an in-progress show is marked dropped and the user activates "View all" on Continue Watching
- **THEN** that show is not listed, and removing the "Not dropped" chip lists it again

### Requirement: Rating and year range filters
The Shows page SHALL offer a rating range filter from 0 to 10 and a first-air-year range filter spanning the earliest to latest first-air year in the library. While a range is narrower than its full span, shows whose value is unknown SHALL be excluded; at the full span, the filter SHALL be inactive and exclude nothing.

#### Scenario: Well-rated shows
- **WHEN** the user sets the rating range to 8–10
- **THEN** only shows rated 8 or higher are listed, and shows with an unknown rating are not

#### Scenario: Full range is inactive
- **WHEN** the year range covers the library's earliest to latest year
- **THEN** shows with an unknown first-air year are still listed and no year chip is shown

### Requirement: Language and network filters
The Shows page SHALL offer a language filter and a network filter, each allowing several values, with options taken from the library's data. Languages SHALL be shown by their English display name for any valid ISO language code; a code with no known name SHALL be shown as the uppercase code. A show SHALL match the language filter when its language is one of the selected ones, and the network filter when any of its networks is selected.

#### Scenario: Non-English shows
- **WHEN** the user selects Japanese and Korean in the language filter
- **THEN** only shows in Japanese or Korean are listed

#### Scenario: Network
- **WHEN** the user selects the network "HBO"
- **THEN** only shows with HBO among their networks are listed

#### Scenario: Less common language
- **WHEN** the library contains a show with language code `tr`
- **THEN** the language filter offers "Turkish", and its active-filter chip reads "Turkish"

#### Scenario: Unknown code
- **WHEN** a show's language code has no known name (e.g. `qq`)
- **THEN** the option is shown as "QQ"

### Requirement: Genre match mode
The genre filter SHALL offer two match modes: All (a show must have every selected genre; the default) and Any (a show must have at least one selected genre). The mode SHALL have no effect while no genre is selected.

#### Scenario: Any genre
- **WHEN** the user selects Crime and Mystery and switches the match mode to Any
- **THEN** shows with Crime, Mystery or both are listed

### Requirement: Extra filters are grouped but visible when active
Rating, year, language, network and match-mode controls SHALL be grouped in a panel that can be expanded and collapsed. The panel's toggle SHALL show how many of these filters are active, every active one SHALL appear as a removable chip, resetting filters SHALL clear them, and they SHALL be saved with the other filters. Saved filters without these values SHALL load with them inactive.

#### Scenario: Collapsed panel with an active filter
- **WHEN** a network filter is active and the panel is collapsed
- **THEN** the toggle shows 1 active filter and the network chip is visible

### Requirement: Sort direction and progress sorts
Every Shows sort SHALL support ascending and descending direction, selectable next to the sort menu, with each sort's current default as its default direction (newest-watched first, A–Z, highest value first). Shows whose sort value is unknown SHALL be listed last in both directions. The sort options SHALL include progress (share of episodes watched) and episodes watched. The direction SHALL be saved with the other filters; saved filters without a direction SHALL use the default.

#### Scenario: Lowest rated first
- **WHEN** the user sorts by rating and switches the direction to ascending
- **THEN** the lowest-rated shows are listed first and shows with an unknown rating are listed last

#### Scenario: Watch order reversed
- **WHEN** the user picks the "Recently watched" sort with ascending direction
- **THEN** the first-watched show is listed first

#### Scenario: Progress sort
- **WHEN** the user sorts by progress descending
- **THEN** completed shows are listed first and not-started shows last

### Requirement: Search suggestions
While the user types in the Shows search field, it SHALL offer suggestions from show names, actors and creators that match the typed text (case- and accent-insensitive), grouped by kind and limited to a few per group. Choosing a suggestion SHALL put its text into the search field (filtering as typing does). Typing SHALL behave as before when no suggestion is chosen, and suggestion text SHALL be displayed as text only.

#### Scenario: Pick an actor
- **WHEN** the user types "cran" and chooses "Bryan Cranston" under Actors
- **THEN** the search field contains "Bryan Cranston" and the list shows that actor's shows

#### Scenario: Keep typing
- **WHEN** suggestions are shown and the user keeps typing without choosing
- **THEN** the field contains exactly what was typed and the list filters as before

### Requirement: Compact filters on phones
Below the small-screen breakpoint, the Shows page SHALL show only the search field, a "Filters" button showing the number of active filters (search excluded), and the active-filter chips above the results. The button SHALL open a drawer containing every other filter, the genre match mode and the sort; changes made there SHALL apply immediately, as on wide screens. Wider screens SHALL keep the current layout.

#### Scenario: Phone layout
- **WHEN** the Shows page is viewed 375px wide
- **THEN** the first show card is visible without scrolling past the filter controls, and a "Filters" button is shown

#### Scenario: Filter in the drawer
- **WHEN** the user opens Filters on a phone and selects the genre Drama
- **THEN** the list shows only Drama shows, the button shows "Filters (1)" and a Drama chip is shown

### Requirement: Result count is announced
The "N of M shows" count SHALL be in a polite live region, so assistive technology announces the new count after a filter change without moving focus.

#### Scenario: Filter change announced
- **WHEN** a screen-reader user selects a genre
- **THEN** the new "N of M shows" count is announced

### Requirement: Search ignores case and accents
The Shows search filter SHALL match show names, actors, keywords, genres, creators and networks ignoring letter case, accents, punctuation and repeated spaces, the same way its suggestions match. Every suggestion offered for a typed text SHALL, when chosen, list at least the show it came from. A query SHALL NOT match text that only exists across two different fields.

#### Scenario: Accent folded
- **WHEN** the library has "Pokémon" and the user searches "pokemon"
- **THEN** "Pokémon" is listed

#### Scenario: Accented query
- **WHEN** the user searches "café" and a show is named "Cafe Society"
- **THEN** that show is listed

#### Scenario: Punctuation folded
- **WHEN** the user searches "spider man" and a show is named "Spider-Man"
- **THEN** that show is listed

### Requirement: Typo-tolerant search fallback
When the Shows search, combined with the other active filters, matches no show, the page SHALL instead list shows whose words closely match every word of the search (small spelling differences allowed for words of four or more letters), most similar first, with a notice saying no exact matches were found and close matches are shown. When the search matches at least one show exactly, only exact matches SHALL be listed, in the chosen sort. Words shorter than four letters SHALL only match exactly or as the start of a word.

#### Scenario: One typo
- **WHEN** the library has "Breaking Bad" and the user searches "breking bad"
- **THEN** "Breaking Bad" is listed under a notice "No exact matches for “breking bad” — showing close matches"

#### Scenario: Exact match wins
- **WHEN** the user searches "bad" and some show names contain "bad"
- **THEN** only shows containing "bad" are listed and no close-match notice is shown

#### Scenario: Other filters still apply
- **WHEN** the genre filter is Comedy and the user searches "breking bad"
- **THEN** "Breaking Bad" (Drama) is not listed and the empty state is shown

### Requirement: Suggestions offer a close match on a typo
When the search text matches no show name, actor or creator but is close to a show name, the suggestion list SHALL offer that show as "Did you mean <name>?", after any other suggestions. Clicking it, or pressing Enter after moving to it with the arrow keys, SHALL open the show; pressing Enter while it is only under the mouse pointer SHALL keep the search text and stay on the page. It SHALL NOT appear when some show name, actor or creator matches the text.

#### Scenario: Misspelled title
- **WHEN** the user types "braking bad" and no show name contains it
- **THEN** the suggestions include "Did you mean Breaking Bad?", which opens Breaking Bad

#### Scenario: Exact match present
- **WHEN** the user types "breaking"
- **THEN** no "Did you mean" entry is shown

#### Scenario: Enter with the pointer resting on it
- **WHEN** the "Did you mean" entry is highlighted only because the mouse pointer is over it, and the user presses Enter
- **THEN** the search text is kept and the Shows page stays open

### Requirement: Status filter takes several statuses
The Shows page status filter SHALL allow selecting several statuses at once. A show SHALL match when its status is any of the selected statuses; with none selected the filter SHALL be inactive. Each selected status SHALL appear among the active filters with its own way to remove it. The status filter SHALL combine with the other filters (all must match), SHALL be saved with the other filters, and SHALL be cleared by resetting filters. Previously saved filters with a single status SHALL load with that status selected.

#### Scenario: Two statuses
- **WHEN** the user selects "Returning Series" and "In Production"
- **THEN** every show with either status is listed and no other show

#### Scenario: Removing one status
- **WHEN** two statuses are selected and the user removes the "In Production" chip
- **THEN** only the "Returning Series" filter remains active

#### Scenario: Older saved filters
- **WHEN** saved filters from an earlier version select the status "Ended"
- **THEN** the status filter shows "Ended" selected and only Ended shows are listed (unless the URL has filters)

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

