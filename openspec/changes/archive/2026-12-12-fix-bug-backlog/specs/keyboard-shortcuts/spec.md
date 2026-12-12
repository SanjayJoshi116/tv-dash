## MODIFIED Requirements

### Requirement: Shortcut cheat sheet
Pressing `?` SHALL open a dialog listing every global shortcut and its action. The dialog SHALL close on Escape from the moment it opens, including while its opening animation runs, and return focus to where it was. While the dialog is open, other shortcuts SHALL NOT fire.

#### Scenario: Open and close
- **WHEN** the user presses `?` and then Escape
- **THEN** the shortcut list is shown, then closed with focus restored

#### Scenario: Escape right after opening
- **WHEN** the user presses `?` and then Escape at once, before the dialog finished appearing
- **THEN** the dialog closes and focus returns to where it was
