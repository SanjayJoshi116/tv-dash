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
