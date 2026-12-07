# semantic-colors Specification

## Purpose

Keeps value-driven colors (good / medium / poor ratings and completion) consistent with the active theme and readable, so the color meaning survives every theme without sacrificing contrast.
## Requirements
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

### Requirement: Tier colors are readable on the page background
In every theme, the success, warning and danger colors SHALL have a contrast ratio of at least 3:1 against the theme's content background.

#### Scenario: Every theme
- **WHEN** the theme definitions are checked
- **THEN** each tier color meets 3:1 against that theme's content background

### Requirement: Rating badge text is readable
Text displayed on a tier-colored badge (such as the rating badge on show cards and Show Detail) SHALL use the theme's text-on-fill color for that tier, with a contrast ratio of at least 4.5:1 against the fill.

#### Scenario: Medium rating badge in a dark theme
- **WHEN** a show rated 6.8 is shown on a show card in Default Dark
- **THEN** the badge text meets 4.5:1 contrast against the badge's warning fill

#### Scenario: Every theme and tier
- **WHEN** the theme definitions are checked
- **THEN** each tier's text-on-fill color meets 4.5:1 against its fill

### Requirement: Rating star color follows the theme
The small star icon next to ratings in compact lists SHALL use the active theme's star color, which SHALL be the same for every rating (not tier-colored).

#### Scenario: Compact list star
- **WHEN** the Dashboard "Recently Watched" list is shown in Dracula
- **THEN** every rating star uses Dracula's star color

### Requirement: Tiers are distinguishable without color vision
In every theme, the good, medium and poor tier colors SHALL differ from each other in lightness by at least a 1.4:1 luminance contrast ratio, so they remain distinguishable for viewers who cannot tell red, amber and green apart and in grayscale.

#### Scenario: Every theme
- **WHEN** the theme definitions are checked
- **THEN** every pair of tier colors in each theme has a luminance contrast ratio of at least 1.4:1

#### Scenario: Grayscale badges
- **WHEN** Default Light is viewed in grayscale with a 8.4, a 6.8 and a 5.2 rating on screen
- **THEN** the three rating badges are three visibly different grays

### Requirement: Tier color never stands alone
Every element colored by a rating or completion tier SHALL also display the value it represents (the rating number or the percentage).

#### Scenario: Rating badge
- **WHEN** a show card shows a tier-colored rating badge
- **THEN** the badge displays the rating number

### Requirement: Different meanings never share a color on one screen
Colors that carry different meanings and appear together SHALL be visibly different in every theme, using that theme's own status colors: known-status colors versus rating / completion tier colors and the rating star color; the frequent statuses (Returning Series, Ended, Canceled) versus each other; common-genre colors versus the colors of frequent statuses (Returning Series, Ended, Canceled), tier colors and the star color. A rare status (In Production, Planned, Pilot) MAY share a color with a common genre.

#### Scenario: Returning show rated highly
- **WHEN** Show Detail shows a Returning Series rated 8.5 in Default Dark
- **THEN** the status tag's green and the rating badge's color are visibly different

#### Scenario: Comedy next to a star
- **WHEN** a Comedy show's genre tag and a rating star are both shown in any theme
- **THEN** the genre tag's color and the star color are visibly different

#### Scenario: Every theme checked
- **WHEN** the color definitions are checked
- **THEN** no pair listed above is closer than the minimum color difference in any theme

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

