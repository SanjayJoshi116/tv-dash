## MODIFIED Requirements

### Requirement: Dashboard "View all" opens the matching list
The Dashboard's Not Started section SHALL link to the Shows page filtered to Not started, and the Continue Watching section SHALL offer a "View all" link to the Shows page filtered to In progress. Both links SHALL also apply Mine → Not dropped, so the list holds the same shows the section draws from; the "Not dropped" chip SHALL be shown and removable like any other filter.

#### Scenario: Not Started view all
- **WHEN** the user activates "View all" on the Dashboard's Not Started section
- **THEN** the Shows page lists exactly the not-started shows that are not marked dropped

#### Scenario: Continue Watching view all
- **WHEN** the user activates "View all" on Continue Watching
- **THEN** the Shows page lists every in-progress show that is not marked dropped, not only the six shown on the Dashboard

#### Scenario: Dropped show stays out
- **WHEN** an in-progress show is marked dropped and the user activates "View all" on Continue Watching
- **THEN** that show is not listed, and removing the "Not dropped" chip lists it again
