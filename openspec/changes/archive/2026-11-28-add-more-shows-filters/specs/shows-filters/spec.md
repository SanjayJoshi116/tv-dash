## ADDED Requirements

### Requirement: Rating and year range filters
The Shows page SHALL offer a rating range filter from 0 to 10 and a first-air-year range filter spanning the earliest to latest first-air year in the library. While a range is narrower than its full span, shows whose value is unknown SHALL be excluded; at the full span, the filter SHALL be inactive and exclude nothing.

#### Scenario: Well-rated shows
- **WHEN** the user sets the rating range to 8–10
- **THEN** only shows rated 8 or higher are listed, and shows with an unknown rating are not

#### Scenario: Full range is inactive
- **WHEN** the year range covers the library's earliest to latest year
- **THEN** shows with an unknown first-air year are still listed and no year chip is shown

### Requirement: Language and network filters
The Shows page SHALL offer a language filter and a network filter, each allowing several values, with options taken from the library's data. Languages SHALL be shown by display name. A show SHALL match the language filter when its language is one of the selected ones, and the network filter when any of its networks is selected.

#### Scenario: Non-English shows
- **WHEN** the user selects Japanese and Korean in the language filter
- **THEN** only shows in Japanese or Korean are listed

#### Scenario: Network
- **WHEN** the user selects the network "HBO"
- **THEN** only shows with HBO among their networks are listed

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
