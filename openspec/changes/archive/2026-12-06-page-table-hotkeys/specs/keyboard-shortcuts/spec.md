## MODIFIED Requirements

### Requirement: Navigation shortcuts
The dashboard SHALL offer a two-key navigation shortcut for every page in the main navigation — Dashboard on `g` then `d`, Shows on `g` then `s`, Statistics on `g` then `t` — from any page, and a page added to the main navigation SHALL come with its own. The second key SHALL be pressed within 1 second of `g`; otherwise the sequence is discarded. No two navigation shortcuts SHALL share a key sequence, and none SHALL share one with another global shortcut.

#### Scenario: Go to Shows
- **WHEN** the user is on Dashboard and presses `g` then `s`
- **THEN** the Shows page is shown

#### Scenario: Sequence times out
- **WHEN** the user presses `g`, waits more than 1 second, then presses `s`
- **THEN** no navigation happens

#### Scenario: From Show Detail
- **WHEN** the user is on a show's detail page and presses `g` then `t`
- **THEN** the Statistics page is shown

#### Scenario: Listed with the page's name
- **WHEN** the user opens the cheat sheet
- **THEN** each navigation shortcut is listed as "Go to <page name>", in the navigation's order

## ADDED Requirements

### Requirement: Sidebar shows navigation shortcuts
On wide screens, each main navigation item in the sidebar SHALL show its navigation shortcut as a muted key hint (for example "G S" next to Shows), and the collapsed sidebar's item tooltip SHALL include it. The hint SHALL NOT be announced as part of the link name to assistive technology beyond the page name and the shortcut. The bottom navigation on narrow screens SHALL show no hint.

#### Scenario: Expanded sidebar
- **WHEN** the sidebar is expanded on a desktop screen
- **THEN** the Shows item reads "Shows" with "G S" as a muted hint

#### Scenario: Collapsed sidebar
- **WHEN** the sidebar is collapsed and the user hovers the Statistics icon
- **THEN** the tooltip reads "Statistics" with its "G T" hint

#### Scenario: Phone
- **WHEN** the bottom navigation is shown
- **THEN** its items show no key hint
