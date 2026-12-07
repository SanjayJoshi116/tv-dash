## MODIFIED Requirements

### Requirement: System option unaffected
When "System" is selected, the resolved theme SHALL be Default Dark or Default Light, or High Contrast when the OS asks for more contrast; the other named themes SHALL be used only when chosen explicitly.

#### Scenario: System on a dark OS
- **WHEN** "System" is selected, the OS prefers dark and does not ask for more contrast
- **THEN** Default Dark is used, not OLED Black or High Contrast
