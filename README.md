# status

Public status page for the MINERvA OmniFold agent lanes, served at https://josephrbailey.com/status/.
`index.html` renders `status.json`. The director session updates `status.json` (later, the hub VM pushes it hourly).
The page is "stale" when the last check-in is older than two heartbeat intervals.

## Writing the public lines

Mission control shows visitors only the fields below, never `doing`, `area`
or `estimate_note`. Write them for someone who knows AI only from chatbots
and movies, and rewrite them in every hourly update so they match `doing`.

- Agent to-dos: `plain` (what it is doing now), plus `plain_done` and
  `plain_next` (lists, up to three each). Each item is a short command, like
  a to-do: "Book supercomputer time", "Fix two checking tools". Under 40
  characters. The page already shows each agent's duty above them.
- Milestone title: `plain`, a short noun phrase under 35 characters, like
  "Version 2 of the results".
- A new agent the page doesn't describe yet: `plain_name` (two or three
  words) and `plain_role` (its duty in one sentence, like "Books
  supercomputer time for the other agents.").
- Everyday words only: no code names, PR or issue numbers, machine names or
  abbreviations. Say "supercomputer", not NERSC, and "agent", not lane.
  Progress numbers are fine, like "31 of 33".
- Leave a field out rather than guess. An agent without to-dos shows only
  its duty; a milestone without `plain` shows its `label`.

## Public research observatory

The portfolio's public redirect opens `research.html`. Owner mode, the status
publisher and the heartbeat schema are unchanged. Serve the directory over HTTP
for local testing. The module, CSS and Inter font are local. No build is needed.

- `sky.js` maps reviewed session names to human-readable responsibilities and
  two stable layouts. Add the role and both positions together. The browser
  reads the existing public status feed every two minutes. Only known running
  and paused roles appear. Lines use the controller field. The dotted project
  links and flowing lights illustrate structure, never message counts.
- `timeline.js` combines the two public histories in UTC. `#YYYY-MM-DD`
  opens a day, `#commit-<sha>` a research change, `#check-<sha>` a status
  revision and `#latest` the current check-in. Day playback skips gaps.
  Every record playback retains all entries, including ties.
- `commits.json` contains every commit reachable from the indicated research
  main snapshot, including merged branches. Each row stores Unix committer
  time, SHA, topic bit mask, action category, recognized co-author credits,
  session aliases and parent row indices. Topic and action labels are keyword
  matches. Links between topics count changes touching both. Aliases group
  matching explicit Claude-Session references by order of first appearance.
  An alias describes this export only. Co-author credits do not identify
  individual contributors or prove who operated a tool.
- `history.json` holds the public status file's first-parent revisions.
  Early frames contain tasks with explicit owners. Later frames contain
  controller relations and session states. A role name can recur across
  different sessions. Existing reviewed annotations are kept by commit ID.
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

### Refreshing the archive

The two static files are snapshots. The newest status feed refreshes separately
in the browser and does not backfill intervening changes. To refresh the
snapshots from full public clones, fetch both origin/main branches, then run
the following commands from the status checkout.

```sh
python3 tools/build_history.py /path/to/MINERvA-OmniFold
python3 tools/check_history.py /path/to/MINERvA-OmniFold
```

Review new role and task names before extending the allowlists. Never include
raw commit messages, transcripts, session links, email addresses, machine
details, operational blurbs or personal data. Only publish after verifying the
archive and browser controls. The generator supports explicit --science and
--status revisions for reproducing a snapshot.
