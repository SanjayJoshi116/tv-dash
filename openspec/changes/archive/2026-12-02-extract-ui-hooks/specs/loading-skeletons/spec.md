## MODIFIED Requirements

### Requirement: Page-shaped loading placeholders
While a page's data or code is loading, the Dashboard, Shows, Show Detail and Statistics pages SHALL each show a placeholder with the same overall layout as the loaded page (tiles, cards, grid columns, chart areas) instead of a centered spinner. On the Shows page the placeholder grid SHALL use the same number of columns as the loaded grid at the current width, from the placeholder's first displayed frame on — including when one placeholder replaces another while the page's code and data arrive — so the grid never briefly collapses to a single column.

#### Scenario: Shows loading
- **WHEN** the Shows page is opened at desktop width while the data is still loading
- **THEN** a filter-card placeholder and a grid of poster placeholders with the loaded grid's column count are shown

#### Scenario: No one-column flash
- **WHEN** the Shows page is opened directly at 1280px width with the data held back
- **THEN** every displayed frame of the placeholder grid has the loaded grid's column count

#### Scenario: Little layout shift
- **WHEN** the Dashboard finishes loading
- **THEN** the stat tiles appear where their placeholders were, without the content below them jumping
