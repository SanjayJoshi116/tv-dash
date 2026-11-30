# poster-tint Specification

## Purpose

Gives each Show Detail page a color atmosphere taken from its poster, without weakening the theme's readability guarantees.

## Requirements

### Requirement: Hero tinted by the poster
When a show's poster can be read, Show Detail SHALL tint the hero area's background and border with the poster's dominant color, blended with the theme's content background. The tint SHALL change when the user moves to another show.

#### Scenario: Show with poster
- **WHEN** the user opens a show whose poster is mostly deep blue
- **THEN** the hero area has a subtle blue-tinted background and border

#### Scenario: Next show
- **WHEN** the user moves from that show to one with a mostly red poster
- **THEN** the hero tint changes to red without stale blue remaining

### Requirement: Tint keeps text readable
Text in the tinted hero SHALL keep a contrast of at least 4.5:1 against the tinted background; when the tint would break that, it SHALL be weakened until it holds or not applied. Under the High Contrast theme no tint SHALL be applied.

#### Scenario: Light theme with a dark poster
- **WHEN** the Default Light theme is active and the poster is nearly black
- **THEN** the hero text still has at least 4.5:1 contrast against its background

#### Scenario: High Contrast
- **WHEN** the High Contrast theme is active
- **THEN** the hero is not tinted

### Requirement: Fallback without a readable poster
When a show has no poster, or its poster cannot be loaded or read, the hero SHALL look as it does without this feature, and the poster itself SHALL display exactly as before.

#### Scenario: Image cannot be read
- **WHEN** the poster host does not allow reading the image
- **THEN** the poster still displays and the hero is not tinted

### Requirement: Tint respects reduced motion
The tint SHALL fade in when it becomes available, and SHALL appear without transition under a reduced-motion preference.

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion
- **THEN** the tint appears without any transition
