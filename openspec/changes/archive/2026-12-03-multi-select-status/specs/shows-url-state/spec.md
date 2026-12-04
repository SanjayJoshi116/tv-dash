## MODIFIED Requirements

### Requirement: Shows filters and page are reflected in the URL
The Shows page SHALL keep its search text, selected genres, selected statuses, sort order, page number and page size in the URL query string. Each selected status SHALL appear as its own `status` parameter, in selection order. Values equal to their default SHALL be omitted, so the unfiltered first page is plain `/shows`.

#### Scenario: Filter appears in the URL
- **WHEN** the user selects the genre "Drama" and sorts by rating on the Shows page
- **THEN** the URL contains the genre "Drama" and the rating sort, and no parameter for search, status, page or page size

#### Scenario: Shared link opens the same view
- **WHEN** a user opens a copied Shows URL containing the genre "Crime" and page 2 in a fresh tab
- **THEN** the Shows page shows page 2 of the Crime shows

#### Scenario: Several statuses in the URL
- **WHEN** the user selects the statuses "Returning Series" and "In Production"
- **THEN** the URL contains two `status` parameters, one per selected status

#### Scenario: Single-status link from an earlier version
- **WHEN** the user opens a Shows URL with one `status=Ended` parameter
- **THEN** only "Ended" is selected and the Ended shows are listed

### Requirement: Invalid URL values fall back safely
Unknown sort values, non-positive or non-integer pages, unsupported page sizes, and genres or statuses that don't occur in the data SHALL be replaced by their defaults (or dropped individually, keeping the other selected values), and the URL SHALL be corrected without adding a history entry. URL values SHALL only be displayed as text.

#### Scenario: Stale genre in a bookmark
- **WHEN** the user opens a Shows URL with a genre that no show has
- **THEN** that genre is not selected and is removed from the URL

#### Scenario: One stale status among several
- **WHEN** the user opens a Shows URL with the statuses "Ended" and "Pilot" and no show has the status "Pilot"
- **THEN** only "Ended" is selected and the "Pilot" parameter is removed from the URL

#### Scenario: Out-of-range page
- **WHEN** the user opens a Shows URL with page 999 for a list that has 3 pages
- **THEN** the last page is shown
