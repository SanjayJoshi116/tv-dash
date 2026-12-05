## ADDED Requirements

### Requirement: A reload says what changed
When new data replaces data already on screen (a refresh, a followed file's re-read, the background check after an instant start), the app SHALL know which shows were added, updated and removed, matched by TV ID. A refresh or re-read confirmation SHALL state the counts ("2 shows added, 1 updated"), or that nothing changed. The first load of a visit and a reload with identical text SHALL report no change.

#### Scenario: Refresh with changes
- **WHEN** the user refreshes and the new CSV has two new shows and one changed row
- **THEN** the confirmation says "2 shows added, 1 updated"

#### Scenario: Refresh without changes
- **WHEN** the user refreshes and the CSV is unchanged
- **THEN** the confirmation says there were no changes

#### Scenario: Followed file re-read
- **WHEN** a followed local file is re-read after a save that removed one show
- **THEN** the confirmation says "1 show removed"

### Requirement: New since your last visit
When the app starts from the saved copy and the background check then brings changed data, the app SHALL show a dismissible notice naming the added and updated shows, each opening the show, and SHALL mark those shows as new / updated on their cards until the page is reloaded. Removed shows SHALL only be counted. No notice SHALL appear when the check finds no change or fails.

#### Scenario: Changes since the saved copy
- **WHEN** the saved copy loads instantly and the server's CSV has one new show
- **THEN** a notice says one show is new since the last visit, links to it, and its card shows a "New" badge

#### Scenario: Dismissed
- **WHEN** the user dismisses the notice
- **THEN** it does not come back during the visit; the badges stay until reload

#### Scenario: Nothing new
- **WHEN** the background check confirms the saved copy
- **THEN** no notice appears
