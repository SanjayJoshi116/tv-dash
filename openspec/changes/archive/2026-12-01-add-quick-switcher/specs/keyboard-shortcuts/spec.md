## MODIFIED Requirements

### Requirement: Shortcuts never interfere with typing or system keys
Global shortcuts SHALL be ignored while focus is in a text input, text area, select / combobox or editable element, and whenever Ctrl, Meta or Alt is held. Existing browser and page keyboard behavior SHALL be unchanged in those cases. The one exception is the quick-switcher shortcut, Ctrl+K (Windows / Linux) or ⌘K (macOS): it SHALL work everywhere, including in text fields, and SHALL only match that exact combination (not with Alt or Shift added). The cheat sheet SHALL show it with the current platform's modifier.

#### Scenario: Typing in search
- **WHEN** focus is in the Shows search field and the user types `g s t`
- **THEN** the text "gst" appears in the field and no navigation or theme change happens

#### Scenario: Modifier held
- **WHEN** the user presses Ctrl+T or Meta+D
- **THEN** no dashboard shortcut fires

#### Scenario: Quick switcher shortcut in a field
- **WHEN** focus is in a text field and the user presses Ctrl+K (⌘K on macOS)
- **THEN** the quick switcher opens

#### Scenario: Cheat sheet on macOS
- **WHEN** the cheat sheet is opened on macOS
- **THEN** the quick switcher entry reads ⌘ K
