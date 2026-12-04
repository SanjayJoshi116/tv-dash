# generator-cli Specification

## Purpose

A command-line interface to the CSV generator, so library edits can be scripted and tested without the desktop window.
## Requirements
### Requirement: Add a show from the command line
The generator SHALL accept `add` with a title or a TMDB ID and an optional season list, and SHALL write the same row the window would write for that show and seasons. A title matching several shows SHALL NOT write anything without a pick; it SHALL list the candidates (name, first-air year, TMDB ID) and exit with a non-zero status. A show already in the CSV SHALL be updated with the given seasons added.

#### Scenario: Unique title
- **WHEN** the user runs `add "Severance" --seasons 1-2` and TMDB returns one match
- **THEN** the CSV gains a Severance row with seasons 1 and 2 watched, exactly as saved from the window

#### Scenario: Ambiguous title
- **WHEN** the title matches several shows and no pick is given
- **THEN** nothing is written, the candidates are printed, and the exit status is non-zero

### Requirement: List rows from the command line
The generator SHALL accept `list` and print one line per saved show (name, TMDB ID, seasons watched), with filters for rows missing a poster and for shows still returning.

#### Scenario: Missing posters
- **WHEN** the user runs `list --missing-posters`
- **THEN** only rows with an empty or disallowed poster URL are printed

### Requirement: Window by default
Running the generator without a subcommand SHALL open the window as before. The CLI SHALL read the TMDB key the same way as the window and SHALL never print it.

#### Scenario: No arguments
- **WHEN** the generator starts with no arguments
- **THEN** the search window opens
