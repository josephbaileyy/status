# status

Public status page for the MINERvA OmniFold agent lanes, served at https://josephrbailey.com/status/.
`index.html` renders `status.json`. The director session updates `status.json` (later, the hub VM pushes it hourly).
The page is "stale" when the last check-in is older than two heartbeat intervals.

## Public research observatory

`research.html` is a dependency-free public renderer; `research.json` is the curated evidence graph (schema 1). Each project has ordered nodes with unique IDs; a child references an earlier parent. Records include a kind, plain-language title and summary, attribution, and public source links pinned to commits where possible. Dated nodes appear in the research log. Optional metrics and limits are displayed in the evidence panel. Add projects to the same array rather than creating new pages. Historical claims must not be silently relabeled as current; append new dated records with source links. No private notes, credentials, host details, or unapproved research should be added. The existing `status.json` heartbeat is read only for its timestamp and interval; it does not drive scientific status. Existing owner mode and its publisher remain unchanged. The public `index.html` redirects only on the portfolio hostname in public mode.
