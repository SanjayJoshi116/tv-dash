## ADDED Requirements

### Requirement: Your take from the keyboard
On Show Detail, pressing `f` SHALL toggle the show's favorite mark, pressing `1` to `5` SHALL set the user's rating to that many whole stars, and pressing `n` SHALL move focus to the notes field. Each favorite or rating change made by key SHALL be confirmed by a short message ("Favorite on", "Favorite off", "Rated 4 ★") and SHALL be saved exactly like the same change made with the mouse. There SHALL be no key for Dropped. While notes are still loading, `n` SHALL do nothing. These keys SHALL follow the shortcut rules for typing, modifier keys and open dialogs.

#### Scenario: Favorite by key
- **WHEN** the user presses `f` on a show that is not a favorite
- **THEN** the show becomes a favorite, the Your take card shows it, and "Favorite on" is announced

#### Scenario: Rating by key
- **WHEN** the user presses `4`
- **THEN** the user's rating becomes 4 stars and "Rated 4 ★" is announced

#### Scenario: Notes by key
- **WHEN** the user presses `n`
- **THEN** focus moves to the notes field, and typing `f` there adds the letter to the note without changing the favorite

#### Scenario: No Dropped key
- **WHEN** the user presses `d` on Show Detail
- **THEN** the show's dropped mark is unchanged
