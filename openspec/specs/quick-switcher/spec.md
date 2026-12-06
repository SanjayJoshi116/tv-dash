# quick-switcher Specification

## Purpose

Lets users jump to any show, or to the shows of an actor or creator, from anywhere in the app with one shortcut or one header button.
## Requirements
### Requirement: Open from anywhere
The quick switcher SHALL open from a search button in the header (on every page and screen size) and from Ctrl+K (Windows / Linux) or ⌘K (macOS), including while focus is in a text field. Opening SHALL focus its search field. Escape or the close button SHALL close it and return focus to where it was. Other global shortcuts SHALL be inactive while it is open.

#### Scenario: Shortcut while typing
- **WHEN** focus is in the Shows search field and the user presses Ctrl+K
- **THEN** the quick switcher opens with its own search field focused

#### Scenario: Close
- **WHEN** the switcher is open and the user presses Escape
- **THEN** it closes and focus returns to the previously focused element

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

### Requirement: Close match on a typo
When the quick switcher's text matches no show name, actor or creator but is close to a show name, its results SHALL end with that show offered as "Did you mean <name>?", which opens the show when chosen.

#### Scenario: Misspelled title
- **WHEN** the user types "brekaing bad" in the quick switcher
- **THEN** the results end with "Did you mean Breaking Bad?"

#### Scenario: A person matches
- **WHEN** the user types "vince" and the creator "Vince Gilligan" matches it
- **THEN** no "Did you mean" entry is shown, even if a show name is one letter away

