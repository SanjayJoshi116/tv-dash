## ADDED Requirements

### Requirement: Other tabs are offered the new source
When the user opens a local file or switches back to the site's data in one tab, every other open tab of the app SHALL offer to switch to the same source, naming it, and SHALL NOT switch without the user's consent. Accepting SHALL load the remembered file (or the site's data) as if chosen in that tab. Messages between tabs SHALL NOT contain CSV content.

#### Scenario: File opened in another tab
- **WHEN** the user opens `shows.csv` in tab A while tab B shows the site's data
- **THEN** tab B asks "Another tab switched to shows.csv — switch here too?" and keeps its data until answered

#### Scenario: Accept
- **WHEN** the user accepts in tab B
- **THEN** tab B shows the data from `shows.csv`, with the file named as the source

#### Scenario: Back to the site in another tab
- **WHEN** tab A switches to the site's data while tab B shows `shows.csv`
- **THEN** tab B says the file is no longer remembered and offers to switch to the site's data
