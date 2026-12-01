# status

Public status page for the MINERvA OmniFold agent lanes, served at https://josephrbailey.com/status/.
`index.html` renders `status.json`. The director session updates `status.json` (later, the hub VM pushes it hourly).
The page is "stale" when the last check-in is older than two heartbeat intervals.
