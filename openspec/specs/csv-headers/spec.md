# csv-headers Specification

## Purpose

Defines which column headers a TV series data file may use, so files edited in spreadsheet tools or written by hand still load.

## Requirements

### Requirement: Headers match loosely
A data file's column headers SHALL be recognized regardless of surrounding spaces, repeated inner spaces and letter case. A small fixed set of alternative names SHALL also be recognized (e.g. "Actors" or "Cast" for "Actors/Actresses", "Keywords" or "Tags" for "Keywords/Tags"; never a generic name like "ID", which a spreadsheet's row-number column could carry). When a column's standard name and an alternative name both appear, the column with the standard name SHALL be used, wherever it is. Otherwise, when two headers name the same column, the first SHALL be used and the later one ignored. Empty lines before the header row SHALL be ignored, whatever their line endings, including when they differ from the line endings of the rest of the file. A file missing a required column SHALL still fail with a message naming the column by its standard name.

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

#### Scenario: Leading empty line with other line endings
- **WHEN** a file starts with an empty line ending in CRLF and its header and rows end in LF
- **THEN** the file loads with every row, as the same file without the empty line does

#### Scenario: Still missing
- **WHEN** a file has no column that matches "Genres"
- **THEN** loading fails with a message naming "Genres"

