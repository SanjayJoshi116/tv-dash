## ADDED Requirements

### Requirement: Saved notes survive a slow storage start
When the browser storage that holds notes is slow to open, Show Detail SHALL keep trying for a few seconds before treating it as unavailable, so notes saved earlier are shown rather than an empty field. Only when the storage stays unavailable SHALL the visit fall back to keeping notes where it can for that visit.

#### Scenario: Slow first open
- **WHEN** the user saved a note on a show, and on the next visit the notes storage takes longer than one attempt to open but opens on a later one
- **THEN** the show's notes field shows the saved note

#### Scenario: Storage unavailable
- **WHEN** the notes storage never opens during the visit
- **THEN** the notes field becomes usable after the retries, and nothing stored earlier is deleted
