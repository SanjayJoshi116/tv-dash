# csv-headers Specification

## Purpose

Defines which column headers a TV series data file may use, so files edited in spreadsheet tools or written by hand still load.

## Requirements

### Requirement: Headers match loosely
A data file's column headers SHALL be recognized regardless of surrounding spaces, repeated inner spaces and letter case. A small fixed set of alternative names SHALL also be recognized (e.g. "Actors" or "Cast" for "Actors/Actresses", "Keywords" or "Tags" for "Keywords/Tags"; never a generic name like "ID", which a spreadsheet's row-number column could carry). When a column's standard name and an alternative name both appear, the column with the standard name SHALL be used, wherever it is. Otherwise, when two headers name the same column, the first SHALL be used and the later one ignored. A file missing a required column SHALL still fail with a message naming the column by its standard name.

#### Scenario: Padded headers from a spreadsheet
- **WHEN** a file's headers are " TV ID ", "name " and "Vote  Average"
- **THEN** the file loads with every show's ID, name and rating

#### Scenario: Short alias
- **WHEN** a file uses "Actors" instead of "Actors/Actresses"
- **THEN** shows list their actors and actor search works

#### Scenario: Standard name after an alias
- **WHEN** a file has a "Cast" column before an "Actors/Actresses" column
- **THEN** shows list the actors from the "Actors/Actresses" column

#### Scenario: Empty lines before the headers
- **WHEN** a file starts with one or more empty lines, then a "Cast" column before an "Actors/Actresses" column
- **THEN** the file loads and shows list the actors from the "Actors/Actresses" column

#### Scenario: Still missing
- **WHEN** a file has no column that matches "Genres"
- **THEN** loading fails with a message naming "Genres"
