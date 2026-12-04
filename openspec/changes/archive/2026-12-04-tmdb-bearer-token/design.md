## Decisions

- **`TmdbClient(credential)`** with a small `Credential` type (`kind: 'token' | 'key'`); the session sets the header once for tokens.
- **`redact` covers both** (`api_key=` regex plus a literal replace of the secret); tested with exception strings containing each.
