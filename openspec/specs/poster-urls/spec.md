# poster-urls Specification

## Purpose

Limits which poster image addresses from the (untrusted) data file are loaded, so a hand-edited or third-party file can't make the app fetch arbitrary images.

## Requirements

### Requirement: Only TMDB poster images are loaded
A show's poster SHALL be loaded only when its address is a secure (https) address on the TMDB image host. Any other address — another host, http, a data or javascript URL, or unreadable text — SHALL be treated as no poster: the placeholder SHALL be shown and no request SHALL be made for it.

#### Scenario: TMDB poster
- **WHEN** a show's poster URL is `https://image.tmdb.org/t/p/w500/abc.jpg`
- **THEN** the poster image is shown

#### Scenario: Foreign host
- **WHEN** a show's poster URL is `https://tracker.example/pixel.gif`
- **THEN** the card shows the placeholder and no request is made to `tracker.example`

#### Scenario: Data URL
- **WHEN** a show's poster URL starts with `data:`
- **THEN** the card shows the placeholder

### Requirement: Dropped posters are reported
Each show whose poster address was not allowed SHALL produce a data warning that names the record and the show and says the poster was replaced by a placeholder, without repeating the address. The show itself SHALL be kept.

#### Scenario: Notice in the banner
- **WHEN** one row has a poster URL on a foreign host
- **THEN** the data banner says 1 row looks inconsistent and lists "tv_series.csv: record N (Name) — poster URL not allowed, placeholder shown"
