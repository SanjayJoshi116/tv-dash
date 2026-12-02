## MODIFIED Requirements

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
