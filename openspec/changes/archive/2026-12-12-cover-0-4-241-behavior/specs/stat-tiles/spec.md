## ADDED Requirements

### Requirement: Dashboard tiles fit a phone
On a phone-width screen the Dashboard's stat tiles SHALL use their compact form, two to a row, with each value and its unit on one line; a value too long for the tile SHALL be shortened with its full value available on hover. Wider screens SHALL use the regular form.

#### Scenario: Hours on a phone
- **WHEN** the Dashboard renders on a 390 px wide screen with 3,289 hours watched
- **THEN** the Hours Watched tile shows "3,289 h" on one line, and its full value is available on hover

#### Scenario: Desktop
- **WHEN** the Dashboard renders on a 1280 px wide screen
- **THEN** the stat tiles use the regular form
