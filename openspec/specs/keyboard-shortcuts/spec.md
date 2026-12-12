# keyboard-shortcuts Specification

## Purpose

Lets keyboard users move between pages, jump to search, change the theme and discover the available shortcuts without using the mouse.
## Requirements
### Requirement: Navigation shortcuts
The dashboard SHALL offer a two-key navigation shortcut for every page in the main navigation — Dashboard on `g` then `d`, Shows on `g` then `s`, Statistics on `g` then `t` — from any page, and a page added to the main navigation SHALL come with its own. The second key SHALL be pressed within 1 second of `g`; otherwise the sequence is discarded. No two navigation shortcuts SHALL share a key sequence, and none SHALL share one with another global shortcut.

#### Scenario: Go to Shows
- **WHEN** the user is on Dashboard and presses `g` then `s`
- **THEN** the Shows page is shown

#### Scenario: Sequence times out
- **WHEN** the user presses `g`, waits more than 1 second, then presses `s`
- **THEN** no navigation happens

#### Scenario: From Show Detail
- **WHEN** the user is on a show's detail page and presses `g` then `t`
- **THEN** the Statistics page is shown

#### Scenario: Listed with the page's name
- **WHEN** the user opens the cheat sheet
- **THEN** each navigation shortcut is listed as "Go to <page name>", in the navigation's order

### Requirement: Search shortcut
Pressing `/` SHALL move keyboard focus into the Shows search field, navigating to the Shows page first when another page is shown. The `/` character SHALL NOT be typed into the field.

#### Scenario: On Shows
- **WHEN** the user is on Shows and presses `/`
- **THEN** the search field is focused and empty of a `/` character

#### Scenario: From Dashboard
- **WHEN** the user is on Dashboard and presses `/`
- **THEN** the Shows page is shown with the search field focused

### Requirement: Theme shortcut
Pressing `t` SHALL switch to the next option of the theme selector (wrapping from the last to the first), and the choice SHALL be saved exactly as if chosen in the selector.

#### Scenario: Cycle theme
- **WHEN** Default Dark is active and the user presses `t`
- **THEN** the next theme in the selector's order becomes active and is restored on reload

### Requirement: Shortcut cheat sheet
Pressing `?` SHALL open a dialog listing every global shortcut and its action. The dialog SHALL close on Escape from the moment it opens, including while its opening animation runs, and return focus to where it was. While the dialog is open, other shortcuts SHALL NOT fire.

#### Scenario: Open and close
- **WHEN** the user presses `?` and then Escape
- **THEN** the shortcut list is shown, then closed with focus restored

#### Scenario: Escape right after opening
- **WHEN** the user presses `?` and then Escape at once, before the dialog finished appearing
- **THEN** the dialog closes and focus returns to where it was

### Requirement: Cheat sheet lists page-specific shortcuts
The shortcut cheat sheet SHALL list shortcuts that work only on one page in a separate group named after that page, in addition to the shortcuts that work everywhere.

#### Scenario: Show Detail group
- **WHEN** the user opens the cheat sheet with `?`
- **THEN** it lists `[`, `]`, `f`, `1` to `5` and `n` under a Show Detail group, separate from the global shortcuts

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

### Requirement: Sidebar shows navigation shortcuts
On wide screens, each main navigation item in the sidebar SHALL show its navigation shortcut as a muted key hint (for example "G S" next to Shows), and the collapsed sidebar's item tooltip SHALL include it. The hint SHALL NOT be announced as part of the link name to assistive technology beyond the page name and the shortcut. The bottom navigation on narrow screens SHALL show no hint.

#### Scenario: Expanded sidebar
- **WHEN** the sidebar is expanded on a desktop screen
- **THEN** the Shows item reads "Shows" with "G S" as a muted hint

#### Scenario: Collapsed sidebar
- **WHEN** the sidebar is collapsed and the user hovers the Statistics icon
- **THEN** the tooltip reads "Statistics" with its "G T" hint

#### Scenario: Phone
- **WHEN** the bottom navigation is shown
- **THEN** its items show no key hint

