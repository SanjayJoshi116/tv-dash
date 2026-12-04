## ADDED Requirements

### Requirement: TMDB credentials from the environment
The generator SHALL read TMDB credentials only from the environment: a v4 read token or a v3 API key. When a read token is set it SHALL be sent in the request header and SHALL NOT appear in request URLs. Neither credential SHALL appear in any output, log or error message. With neither set, the generator SHALL exit with a message naming both variables.

#### Scenario: Read token
- **WHEN** only the read token is set
- **THEN** requests carry it in the authorization header and no URL contains it

#### Scenario: Error text
- **WHEN** a request fails while a credential is configured
- **THEN** the error shown contains neither the token nor the key
