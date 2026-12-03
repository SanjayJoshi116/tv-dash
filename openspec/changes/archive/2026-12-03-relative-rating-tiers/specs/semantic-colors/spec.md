## MODIFIED Requirements

### Requirement: Tier colors come from the active theme
Ratings SHALL be colored good, medium or poor, and completion percentages good (≥ 75), medium (≥ 40) or poor (< 40), using the active theme's success, warning and danger colors respectively. With fixed rating colors (the default), ratings SHALL be good at ≥ 8, medium at ≥ 6 and poor below 6. With relative rating colors, the cutoffs SHALL come from the library as described in "Relative rating colors". Switching theme SHALL recolor them. An unknown rating SHALL have no tier color.

#### Scenario: Rating in Default Light
- **WHEN** Default Light is active with fixed rating colors and a show rated 8.4 is shown
- **THEN** its rating uses Default Light's success color

#### Scenario: Theme switch
- **WHEN** the user switches from Default Light to Dracula while a rating is visible
- **THEN** the rating's color changes to Dracula's color for the same tier

#### Scenario: Unknown rating
- **WHEN** a show has no rating
- **THEN** no tier color is applied and the rating displays as "–"

## ADDED Requirements

### Requirement: Relative rating colors
The user SHALL be able to choose between fixed rating colors and rating colors relative to their library. With relative colors, a rating SHALL be good when it is at or above the 75th percentile of the library's known ratings, poor when it is below the 10th percentile, and medium otherwise; the percentiles SHALL be computed over the whole library, not the current filter. When fewer than 20 shows have a rating, fixed cutoffs SHALL be used. The control SHALL show the cutoffs in effect. The choice SHALL be remembered, apply to every page and open tab, and be cleared by resetting settings. Completion colors SHALL not change.

#### Scenario: Switch to relative
- **WHEN** the user picks "Relative to my library" and their library's 75th percentile rating is 8.3
- **THEN** a show rated 8.1 shows the medium color and a show rated 8.4 shows the good color

#### Scenario: Small library
- **WHEN** relative colors are chosen and only 12 shows have a rating
- **THEN** ratings use the fixed cutoffs and the control says so

#### Scenario: Another tab
- **WHEN** the user switches to relative colors in one tab while another tab shows the Dashboard
- **THEN** the other tab's rating colors update without a reload

#### Scenario: Filters do not move cutoffs
- **WHEN** relative colors are chosen and the Shows page is filtered to Comedy
- **THEN** each rating keeps the same color it has unfiltered
