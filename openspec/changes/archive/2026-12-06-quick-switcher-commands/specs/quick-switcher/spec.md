## MODIFIED Requirements

### Requirement: Grouped results
As the user types, the switcher SHALL list matching shows (by name), actors, creators, pages and commands in separate groups, in that order, matching case- and accent-insensitively ("pokemon" finds "Pokémon"), each group limited to a few best matches, and SHALL always end with "Search all shows for '<text>'". Pages SHALL cover every main navigation page and every Statistics chart group other than the default one (named "Statistics › <group>"; the default group is the Statistics page itself). Commands SHALL cover at least Next theme, Refresh data, Open a file and Keyboard shortcuts, each showing its keyboard shortcut when it has one. With an empty field it SHALL show the most recently watched shows. Result text SHALL be displayed as text only.

#### Scenario: Name and actor matches
- **WHEN** the user types "bryan"
- **THEN** the Actors group lists "Bryan Cranston" and the last item is "Search all shows for 'bryan'"

#### Scenario: Empty field
- **WHEN** the switcher opens with nothing typed
- **THEN** it lists the most recently watched shows

#### Scenario: Page match
- **WHEN** the user types "ratings"
- **THEN** the Pages group lists "Statistics › Ratings"

#### Scenario: Command match
- **WHEN** the user types "theme"
- **THEN** the Commands group lists "Next theme" with its shortcut `T`

### Requirement: Results lead to the right place
Arrow keys SHALL move through results and Enter (or a click) SHALL open the selected one and close the switcher: a show opens its page; an actor, creator or "Search all" opens the Shows page searching for that text; a page opens that page (a Statistics group opens Statistics on that group, keeping no previous scope); a command runs as if its shortcut or button had been used. Page results SHALL be links that can be opened in a new tab.

#### Scenario: Open a show
- **WHEN** the user types "break", selects "Breaking Bad" and presses Enter
- **THEN** Breaking Bad's page opens and the switcher is closed

#### Scenario: Actor
- **WHEN** the user selects the actor "Bryan Cranston"
- **THEN** the Shows page opens searching for "Bryan Cranston"

#### Scenario: Statistics group
- **WHEN** the user selects "Statistics › Ratings"
- **THEN** Statistics opens on the Ratings group and the switcher is closed

#### Scenario: Command
- **WHEN** the user selects "Refresh data"
- **THEN** the switcher closes and the data is refreshed as with the Refresh button

#### Scenario: Page in a new tab
- **WHEN** the user Ctrl-clicks (⌘-clicks on Mac) "Statistics"
- **THEN** Statistics opens in a new tab and the switcher stays as it was
