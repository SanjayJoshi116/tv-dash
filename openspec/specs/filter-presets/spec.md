# filter-presets Specification

## Purpose

Lets users keep named Shows views (filters + sort) and get back to them in one click, stored with the dashboard's other saved settings.

## Requirements

### Requirement: Save the current view
The Shows page SHALL offer "Save view" when at least one filter is active or the sort differs from the default. It SHALL ask for a name (prefilled with a summary of the filters, at most 40 characters, not blank) and save the current filters and sort under it. Saving with an existing name SHALL replace that view. At most 12 views SHALL be kept; saving a 13th SHALL be refused with a message.

#### Scenario: Save
- **WHEN** Crime + Not started are active and the user saves the view as "Crime to start"
- **THEN** a "Crime to start" chip appears in the saved views

#### Scenario: Limit
- **WHEN** 12 views exist and the user tries to save another
- **THEN** nothing is saved and a message says the limit is reached

### Requirement: Apply and delete saved views
Saved views SHALL be listed as chips above the results. Choosing one SHALL apply its filters and sort as a new history entry (Back returns to the previous view) and reset to page 1; filter values that no longer occur in the data SHALL be dropped as for links. Each chip's delete action SHALL remove that view after confirmation.

#### Scenario: Apply
- **WHEN** the user chooses "Crime to start" on an unfiltered list
- **THEN** the list shows not-started Crime shows and Back returns to the unfiltered list

#### Scenario: Delete
- **WHEN** the user deletes "Crime to start" and confirms
- **THEN** the chip disappears and stays gone after a reload

### Requirement: Saved views are stored safely
Saved views SHALL persist across reloads in the dashboard's saved settings, SHALL be cleared by resetting saved settings, and a corrupt or partly invalid stored value SHALL never break the page: invalid entries are dropped, invalid filter fields fall back to their defaults.

#### Scenario: Corrupt storage
- **WHEN** the stored views value is not a list
- **THEN** the Shows page shows no saved views and works normally

### Requirement: Saved views keep their status after the multi-status update
A saved view stored by an earlier version with a single status SHALL, when applied, select exactly that status; a saved view stored without a status SHALL select none.

#### Scenario: Earlier saved view with a status
- **WHEN** the user applies a saved view stored before statuses became multi-select, saved with the status "Canceled"
- **THEN** the Shows page lists the Canceled shows with only "Canceled" selected
