## ADDED Requirements

### Requirement: Failed note saves are reported
When a note cannot be saved in the browser (storage full or blocked), the dashboard SHALL say "Couldn't save your note" and keep the typed text on screen for the visit. Favorites, own ratings and dropped marks SHALL be available on the first render of every page, before any asynchronous storage has been read.

#### Scenario: Storage full
- **WHEN** the browser refuses to store a note
- **THEN** a "Couldn't save your note" message appears and the note stays in the field

#### Scenario: Marks at first paint
- **WHEN** the user opens the Shows page with favorites saved
- **THEN** the favorite hearts are on the cards in the first rendered frame, without waiting for notes to load

### Requirement: Existing notes are migrated
Notes saved by an earlier version SHALL still be present after the update, on the first visit and every later one, and SHALL NOT be duplicated or lost if two tabs perform the update at the same time. If moving them fails, they SHALL stay where they were and the move SHALL be retried on a later visit.

#### Scenario: First visit after the update
- **WHEN** the user had notes on three shows before the update and opens the dashboard
- **THEN** all three shows still show their notes, and the export contains them

#### Scenario: Move fails
- **WHEN** the browser blocks the new storage during the first visit after the update
- **THEN** the notes are still shown from where they were stored before, and nothing is deleted
