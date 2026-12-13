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
- `research.json` holds one project's ordered historical records. Each parent
  precedes its children. Append dated, attributed evidence with pinned public
  sources and explicit limits. Optional handoff pairs summarize the documented
  workflow. Percent plots supply a caption, scale maximum and [label, value]
  pairs. Add a short navigation label in sky.js. Check the source record before
  changing a number or assigning a role.
- Before pushing, test the public redirect, motion controls, replay and latest
  snapshot, touch layout, the investigations and source links. Check offline
  behavior by blocking status.json. Only push public files to main.
