# loading-skeletons Specification

## Purpose

Shows a placeholder shaped like each page while it loads, so the first paint matches the final layout and nothing jumps.

## Requirements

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

### Requirement: Show Detail placeholder matches the hero
While Show Detail is loading, its placeholder hero SHALL use the same layout as the loaded hero at the current width — poster beside the text from the medium breakpoint up, above it below that, and the same poster width — from the first displayed frame of both the placeholder and the loaded page. A show without a poster SHALL get a placeholder of the same width as a poster would have.

#### Scenario: Desktop width
- **WHEN** a show is opened directly at 1280px width with the data held back, then the data arrives
- **THEN** the poster placeholder and the loaded poster have the same width and the same left edge (within 8px), beside the title

#### Scenario: Phone width
- **WHEN** a show is opened directly at 375px width with the data held back, then the data arrives
- **THEN** the poster placeholder and the loaded poster both sit above the title at full width

#### Scenario: No poster
- **WHEN** a show without a poster is opened at 1280px width
- **THEN** its poster placeholder has the same width as a show's poster at that width

### Requirement: Placeholders are accessible
A loading placeholder SHALL be exposed to assistive technology as busy with a "Loading" label, and its decorative shapes SHALL be hidden from assistive technology.

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the content area during loading
- **THEN** it announces that the content is loading, not a series of empty shapes

### Requirement: Placeholders respect reduced motion
Under a reduced-motion preference, placeholders SHALL be static (no shimmer).

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion and a page is loading
- **THEN** the placeholders do not animate
