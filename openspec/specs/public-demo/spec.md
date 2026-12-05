# public-demo Specification

## Purpose

A public demo of the dashboard built from synthetic data, so the project can be tried without anyone's personal library.
## Requirements
### Requirement: Demo site uses synthetic data only
The published demo SHALL load a synthetic library generated for the demo and SHALL NOT contain the owner's library file. It SHALL be served under its sub-path with working deep links and the offline features of a production build.

#### Scenario: Visiting the demo
- **WHEN** someone opens the demo URL
- **THEN** the dashboard loads the synthetic library

#### Scenario: Private data never deployed
- **WHEN** the demo is built in CI
- **THEN** the build output's library file is the synthetic one, regardless of any local library file

#### Scenario: Own file
- **WHEN** a visitor opens their own CSV from the Data panel
- **THEN** it is used for that visit as on any other deployment
