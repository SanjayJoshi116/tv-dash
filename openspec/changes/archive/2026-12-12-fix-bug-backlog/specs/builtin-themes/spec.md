## MODIFIED Requirements

### Requirement: Readability of every named theme
Every named theme SHALL have 10 distinct chart colors, body text with a contrast ratio of at least 4.5:1 against its content background, and every chart color at least 3:1 against its content background. The sidebar navigation items SHALL have text with a contrast ratio of at least 4.5:1 against the sidebar background, both idle and hovered; the same SHALL hold for a Custom theme of either base.

#### Scenario: New theme fails contrast
- **WHEN** a named theme's chart color has less than 3:1 contrast against its content background
- **THEN** the automated theme check fails

#### Scenario: Sidebar items on a dark theme with dark button text
- **WHEN** the High Contrast, Dracula or Nord theme is active and the sidebar is open
- **THEN** the unselected "Dashboard" and "Statistics" items are readable (at least 4.5:1 against the sidebar background), also while hovered

#### Scenario: Sidebar check
- **WHEN** a theme's sidebar item text has less than 4.5:1 contrast against the sidebar background
- **THEN** the automated theme check fails
