## ADDED Requirements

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
