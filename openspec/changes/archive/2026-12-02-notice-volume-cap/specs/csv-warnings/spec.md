## ADDED Requirements

### Requirement: Many notices of one kind are capped
When more than 50 kept rows share one inconsistency reason, the expanded warning list and the copied text SHALL include the first 50 of them followed by one line stating how many more rows have that problem. Warnings for skipped rows SHALL always be listed in full. Counts in the title and summary SHALL still include every row, and dismissing SHALL still apply to the complete set of warnings.

#### Scenario: Every date unreadable
- **WHEN** 1,284 kept rows have an unreadable first air date and the user chooses "Show all"
- **THEN** 50 of those warnings are listed, followed by "+ 1,234 more unreadable first air dates", and the summary reads "1,284 unreadable first air dates"
