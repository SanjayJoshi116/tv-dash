# dashboard-layout Specification

## Purpose

Lets users choose which Dashboard sections appear and in what order, and remembers that choice.

## Requirements

### Requirement: Show, hide and reorder sections
The Dashboard SHALL offer a Customize panel listing every section with a control to show or hide it and controls to move it up or down within its column. Changes SHALL apply to the Dashboard immediately. All controls SHALL be operable with the keyboard.

#### Scenario: Hide a section
- **WHEN** the user hides Recently Watched in the Customize panel
- **THEN** the Recently Watched section disappears from the Dashboard

#### Scenario: Move a section
- **WHEN** the user moves Not Started up above the genre / status tabs
- **THEN** Not Started is shown above those tabs in the side column

### Requirement: Layout is remembered
The section order and visibility SHALL be saved and restored on later visits. "Reset to default" SHALL restore the default order with every section visible. Resetting saved settings SHALL also restore the default layout.

#### Scenario: Restored after reload
- **WHEN** the user hides Milestones and reloads
- **THEN** Milestones is still hidden

#### Scenario: Reset
- **WHEN** the user activates "Reset to default"
- **THEN** all sections are visible in their original order

### Requirement: Saved layouts are repaired
A saved layout that is corrupt or not a list SHALL be ignored in favour of the default. Unknown sections SHALL be dropped, repeated sections kept once, and sections missing from the saved layout (for example added by a newer version) SHALL appear visible at their default position.

#### Scenario: New section after update
- **WHEN** a layout saved before Insights existed is loaded
- **THEN** Insights is shown at its default position and the user's other choices are kept

#### Scenario: Corrupt value
- **WHEN** the saved layout is not a valid list
- **THEN** the default layout is shown

### Requirement: Everything hidden
When every section is hidden, the Dashboard SHALL show a message and an action that opens the Customize panel.

#### Scenario: Empty dashboard
- **WHEN** the user hides all sections
- **THEN** the Dashboard shows a message with a "Customize" action

### Requirement: Favorites section
The Dashboard SHALL have a Favorites section in the main column, placed after Recently Watched by default, listing up to six of the user's favorite shows, most recently watched first (CSV order), each opening its show and showing its poster, progress and the user's own rating when set, with "View all" opening the Shows list filtered to favorites. When the user has no favorites in the current data, the section SHALL NOT be shown (and SHALL NOT count as a visible section for the "everything hidden" state). It SHALL be listed in the Customize panel like every other section; a layout saved before this section existed SHALL get it visible at its default position, keeping the user's other choices.

#### Scenario: Two favorites
- **WHEN** the user has marked two shows as favorites
- **THEN** the Dashboard shows a Favorites section with those two shows, the more recently watched one first

#### Scenario: No favorites
- **WHEN** the user has no favorites
- **THEN** there is no Favorites section on the Dashboard

#### Scenario: Older saved layout
- **WHEN** the user had hidden Recently Watched before this update and reloads
- **THEN** Recently Watched stays hidden and Favorites appears after it in the main column
