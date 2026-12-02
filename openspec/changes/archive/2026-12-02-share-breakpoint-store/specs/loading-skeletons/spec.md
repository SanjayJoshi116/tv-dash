## ADDED Requirements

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
