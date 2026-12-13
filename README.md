# status

Public status page for the MINERvA OmniFold agent lanes, served at https://josephrbailey.com/status/.
`index.html` renders `status.json`. The director session updates `status.json` (later, the hub VM pushes it hourly).
The page is "stale" when the last check-in is older than two heartbeat intervals.

## Public research observatory

The portfolio's public redirect opens `research.html`. Owner mode, the status
publisher and the heartbeat schema are unchanged. Serve the directory over HTTP
for local testing. The module, CSS and Inter font are local. No build is needed.

- `sky.js` maps reviewed session names to human-readable responsibilities and
  two stable layouts. Add the role and both positions together. The browser
  reads the existing public status feed every two minutes. Only known running
  and paused roles appear. Lines use the controller field. The dotted project
  links and flowing lights illustrate structure, never message counts.
- `history.json` holds selected public snapshots, each pinned by commit.
  Append a dated frame with reviewed role names mapped to [controller, state],
  a focus role and a short description of the change. Compare to the source
  status.json at that commit. Keep operational blurbs, hosts, account details,
  private messages and unpublished work out of these files.
- `research.json` schema 2 has one project. Its investigations join ordered
  events to public evidence nodes by ID. The URL fragment selects an event
  (for example `#flag`), or `#sessions` opens the operational history.
  Each investigation lists the participants actually identified in its
  records. Size reflects the number of displayed events involving a role.
  Set `exchange` only for a documented, directed handoff, with sender then
  recipient in `roles`. Multiple steps can draw on the same report. A pulse
  does not represent a message count. The parallel audit uses A/B for two
  unnamed sessions. Where authorship is ambiguous, omit people and supply
  a central display for each record. Layout positions are in `orbit()`.
- Keep dates, limits, provenance and linked sources with each record.
  `cells` gives [region, transverse interval, longitudinal interval, original
  residual, refined residual] in the order of the October report. `shifts`
  gives the 16 prior-level changes in percent, R00 through R15. The beam
  and pion sliders illustrate formulas using visitor-selected examples.
- Before pushing, test the public redirect, motion controls, replay and latest
  snapshot, touch layout, the investigations and source links. Check offline
  behavior by blocking status.json. Only push public files to main.
