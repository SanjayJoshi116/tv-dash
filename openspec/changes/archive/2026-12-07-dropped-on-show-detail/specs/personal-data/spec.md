## ADDED Requirements

### Requirement: Dropped shows say so on Show Detail
When a show is marked dropped, Show Detail SHALL show a "Dropped" mark in the hero next to the status, and Watch History SHALL begin with "Dropped at N %", N being the show's current episode completion. Time left and the next season SHALL still be shown, after that line and visually secondary. Unmarking the show SHALL remove both at once, without a reload. A show that is not dropped SHALL look as it does today.

#### Scenario: Dropped show
- **WHEN** the user opens a dropped show with 40 % of its episodes watched and 12 hours left
- **THEN** the hero shows "Dropped" next to the status, Watch History begins with "Dropped at 40 %", and "Time left · 12 h" follows it

#### Scenario: Toggle in Your take
- **WHEN** the user turns the Dropped switch on, then off
- **THEN** the hero mark and the Watch History line appear, then disappear

#### Scenario: Not dropped
- **WHEN** the show is not dropped
- **THEN** no Dropped mark or line is shown
