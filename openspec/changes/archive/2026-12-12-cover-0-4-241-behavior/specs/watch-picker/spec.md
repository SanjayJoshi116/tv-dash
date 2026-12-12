## ADDED Requirements

### Requirement: Time budget fits a phone
On a phone-width screen the time budget control SHALL label its options "Any", "30m", "1h" and "Evening", so each fits its segment on one line; wider screens SHALL keep "Any time", "30m", "1h" and "An evening". The options, their order and their meaning SHALL be the same on every width.

#### Scenario: Phone
- **WHEN** the picker opens on a 360 px wide screen
- **THEN** the time control reads Any · 30m · 1h · Evening, and Evening means 3 hours

#### Scenario: Desktop
- **WHEN** the picker opens on a 1280 px wide screen
- **THEN** the time control reads Any time · 30m · 1h · An evening
