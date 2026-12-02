## Purpose

Defines how numbers, durations, dates and relative times are displayed, so every page uses one locale and long totals stay readable.

## ADDED Requirements

### Requirement: One locale for numbers and dates
All displayed numbers and dates SHALL use US English formatting regardless of the browser's language: thousands grouped with commas, a dot as decimal separator, dates like "Jan 5, 2020" in UTC.

#### Scenario: Non-English browser
- **WHEN** the browser language is German and a show has 1234 votes
- **THEN** Show Detail shows "1,234"

### Requirement: Long watch totals use days
A show's total watch time and time left, when 24 hours or more, SHALL be shown as days and hours (e.g. "13d 0h"); shorter totals and episode runtimes SHALL keep hours and minutes (e.g. "4h 10m", "45m"). Library-wide "Hours Watched" tiles SHALL stay in hours.

#### Scenario: Large total
- **WHEN** a show's total watch time is 18,720 minutes
- **THEN** its Show Detail Watch Time tile reads "13d 0h"

#### Scenario: Episode runtime
- **WHEN** a show's episode runtime is 45 minutes
- **THEN** it is shown as "45m"

### Requirement: Compact axis values
Chart axis tick labels for values of 10,000 or more SHALL use compact notation (e.g. "12.3K"); tooltips and accessible tables SHALL show the full number.

#### Scenario: Big axis
- **WHEN** a chart's axis reaches 12,300
- **THEN** the tick reads "12.3K" and the hovered value reads "12,300"

### Requirement: Natural relative times
"Loaded …" style ages SHALL read "just now" under 45 seconds, then natural English ("5 minutes ago", "2 hours ago", "yesterday", "3 days ago").

#### Scenario: Yesterday
- **WHEN** the data was loaded 26 hours ago
- **THEN** the Refresh tooltip says "Loaded yesterday"
