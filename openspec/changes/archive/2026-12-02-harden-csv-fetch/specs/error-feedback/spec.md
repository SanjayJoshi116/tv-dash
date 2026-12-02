## MODIFIED Requirements

### Requirement: Data errors name their cause
When loading the data fails while the browser is online, the error message SHALL name the cause and give a matching hint:
- the CSV was not found (HTTP 404, or the server answered with a web page instead of the CSV — a body starting with `<!doctype html` or `<html`, ignoring leading whitespace, a byte-order mark and letter case): say the data file wasn't found and how to provide it (add `tv_series.csv` to `public/` or run `series-search.py`), and offer "Open a CSV file…";
- another HTTP error: say the server returned an error, with the status code and its standard description when the server sends none (never a trailing colon);
- no answer within the load timeout: say the server didn't respond within 10 seconds and suggest checking the connection;
- the request could not be made: say the server couldn't be reached;
- the file was received but couldn't be read: say the data file couldn't be read, followed by the parser's reason.
"Copy details" SHALL include the cause and, for HTTP errors, the status code; for a web page received instead of the CSV it SHALL say so. Whether a response is a web page SHALL be decided by its content, not by its `Content-Type` alone. Offline errors keep the existing "You're offline" message.

#### Scenario: Missing CSV
- **WHEN** the CSV request returns 404 with an empty status text
- **THEN** the error says the data file wasn't found, mentions `public/` and `series-search.py`, and no text ends in "HTTP 404:"

#### Scenario: Host answers with the app page
- **WHEN** the CSV request returns 200 with the app's `index.html`
- **THEN** the error says the data file wasn't found, offers "Open a CSV file…", and Copy details says the server answered with a web page

#### Scenario: CSV with a wrong content type
- **WHEN** the CSV request returns a valid CSV body labelled `text/html`
- **THEN** the data loads normally

#### Scenario: Slow server
- **WHEN** the CSV request gets no response within 10 seconds
- **THEN** the error says the server didn't respond within 10 seconds and does not suggest the file is missing

#### Scenario: Broken file
- **WHEN** the CSV is missing required columns
- **THEN** the error says the data file couldn't be read and lists the missing columns

#### Scenario: Copy details of a server error
- **WHEN** the CSV request returns HTTP 500 and the user chooses Copy details
- **THEN** the clipboard holds the error title, the cause and "500"
