# status

Public status page for the MINERvA OmniFold agent lanes, served at https://josephrbailey.com/status/.
`index.html` is the public page and renders `status.json`; `owner.html` is the signed-in page, packed by the builder. `research.html` only forwards old links. The director session updates `status.json` (later, the hub VM pushes it hourly).
The page is "stale" when the last check-in is older than two heartbeat intervals.

## Design philosophy: visitors glance

Most people look at a page for a few seconds and don't read it. So every part of this
site should make sense at a glance:

1. **Show it first.** Start with a picture, a number or something that moves.
2. **Say it in one short line.** Use everyday words, and only words that add something
   the picture doesn't show.
3. **Put the rest behind a tap.** Longer text, sources and details stay available, folded
   or on their own page, for the people who want them.

Before adding anything, ask what a visitor would get from it in three seconds. If the
answer is "nothing yet", make it a picture, shorten it or leave it out. Simpler never
means less true: numbers stay exact, and simulated data and illustrations say so.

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
- Campaign title: `plain`, a short noun phrase under 25 characters, like
  "Counting protons". Without it the page uses its own list (`TITLES` in
  `sky.js`), then `name`. Keep `name` as it is once a campaign is public: the
  title and the opening sentence are looked up by it.
- A new agent the page doesn't describe yet: `plain_name` (two or three
  words) and `plain_role` (its duty in one sentence, like "Books
  supercomputer time for the other agents.").
- Everyday words only: no code names, PR or issue numbers, machine names or
  abbreviations. Say "supercomputer", not NERSC, and "agent", not lane.
  Progress numbers are fine, like "31 of 33".
- A campaign's `end_utc` is the latest date. The optional `expected_utc` is the
  date we expect, never later than `end_utc`; once it has passed, the card says
  "Was expected". Without it, the card says "By" and `end_utc`.
- Campaign steps can stay in the order of the plan. The page shows the ended
  ones (done or failed) first, then the running ones, then the rest.
- **Visitors see only plain wording.** A campaign step without `plain` (or an
  entry in `WORDS`) shows just its circle, and a campaign without an opening
  line isn't on the public page at all. The signed-in page shows everything.
- A new campaign: `plain` (its title) and `plain_about`, one opening line of at
  most 100 characters that says what the agents do or ask, like "The agents are
  tidying up, so anyone can check our work." Longer lines are left out.
- Campaign steps: `plain`, two to six words, at most 48 characters, in the same
  everyday words and starting with a verb, like "Test the first fix again".
  Write it with every new step and whenever a `label` changes. `label` itself
  stays the working name. Say "method", not
  estimator; "fix", not candidate; "repeat runs", not replicas. `WORDS` in
  `sky.js` gives older labels plain words by their whole text, so a changed
  label needs a `plain`.
- An opened project shows visitors one opening line and up to three figures
  (`PITCH` in `sky.js`), then its steps. Use only figures that stay true, like
  runs already made. `now`, `waits_on`, `why_moved`, the owner, the original
  date and the step notes show on the signed-in page. A new project shows its
  `plain_about` there.
- The big numbers under the title fill themselves in (`figures()` in `sky.js`):
  agents and how many are active from the newest check-in, messages from the
  last 24 hours of `replay.json`. "Active
  now" becomes "active at last update" ("were active" on phones) once a check-in is two hours old, and a
  number whose file is missing is left out. Only the collisions are typed by
  hand: `ANALYZED`, used here and in the opened projects, so change it once.
- Campaign steps that are Joseph's own start with his name, in `label` and in
  `plain`, like "Joseph chooses the method". The page draws those steps in gold.
- Visitors arrive on Stories (`/status/`); the map is one press away (`/status/#now`). The
  signed-in page opens on the map. `HOME` in `sky.js` holds both addresses.
- Words above each view say what the page is (`ledes` in `sky.js`; the ones above Stories are
  also in `index.html`). Over the map they must fit one line on phones.
- The play bar shows the time of the last update, never "Live": the moving lights repeat the
  hour before it.
- On phones the public page is one screen: that line, the big numbers, the map and the
  play bar. "Projects" opens the project list and the code chart below them. The rules
  sit at the end of `sky.css` under `body.visitor`, a class `sky.js` sets only when
  nobody is signed in, so the signed-in page keeps everything in view. Phones also
  leave out the map settings, full screen, the time range and the speed, and a
  finger moves the map once it is zoomed in. At least one circle always stays in view,
  and "Projects" shows the whole map again, so a swipe can't lose it.
- Leave a field out rather than guess. An agent without to-dos shows only
  its duty; a milestone without `plain` shows its `label`.

## Owner view

Run `python3 tools/build_owner.py --strict` from the site root after updating
the public snapshots. Stop the release on any nonzero exit. No network or
package installation is needed. Keep the resulting `owner.html` with the change.
Run `python3 tools/test_build_owner.py` to test the builder with synthetic data.

`lanes.<name>.received_24h` in the private file counts the messages an agent
received from each other agent in 24 hours. The owner's map draws them as blue
lines for the agent under the mouse or the one whose details are open; counts
over two hours old are ignored. The public page has neither counts nor lines.

## The map of agents

`particles.js` draws the map on both pages from `replay.json`, the last 24
hours. That file is public. It holds each agent's display name, team, start,
pause and close times and context rounded to 10,000 tokens, and for each
message who sent it, to whom, when and its approximate size. It holds no
message text. The hourly update writes it; positions are saved as time passes
and never worked out again, so an update cannot move the past. Without
`replay.json` the pages show the older map of who reports to whom, which also
opens for an older check-in's link.

While the map is live and nothing is playing, the messages of the hour before
the update travel along it every half minute, and the line under the title says so.
Circles, places and lines stay those of the newest moment. So what lies
under and over the lights is drawn once and kept (`kept` in `particles.js`)
until anything else calls `draw`; phones could not keep up otherwise. The map settings turn
the lights off, and they start off for visitors who ask for less motion. Play
shows a day in about two and a half minutes. "Replay that day" under the code
chart plays one Pacific day, from 7 December on.

From one hour per second on, a picture covers a minute or more, so the map averages
places, sizes and pauses over about a third of a second of viewing, and light and
lines rise and fade softly (`fast`, `steady` and `glide` in `particles.js`). Up to 10 minutes
per second it is exact, and pausing always ends on the exact places and sizes.

Signed in, an open campaign with every step done has a button that takes it off the
list on all of Joseph's devices (`loadRemoved` in `sky.js`; the sign-in service keeps numbers, not names, for a year);
"Show" under the list brings it back. The data files don't change.

Colors on the map are teams: Operations is silver, because green means running
in the project list. Gold (`#fedd4d`) is Joseph only, and paused agents are gray
and dashed whatever their team. A new team needs a color that stays clear of
these, also for color-blind visitors.

Agents are drawn on a canvas, so `.p-list` holds a button for each, for the
keyboard and screen readers. In an agent's details its work comes first; the
memory reading and its graph show only on the signed-in page. `CLEARER` in
`sky.js` gives visitors clearer names for agents that are easy to mix up.

The template is `index.html`. Both pages use `sky.js`, `stories.js`,
`timeline.js`, `particles.js` and `sky.css`. Edit those sources and the owner additions in `owner.js` and
`owner.css`, then rebuild. The builder verifies the original fcd2210 sign-in
block (its hash is in the builder) and packs one page with its fonts, public research, replay history
and UTC counts computed from `commits.json`. Only public data belongs in
these inputs. The full commit archive stays out of the bundle.

For a review checkout without the archive, use
`python3 tools/build_owner.py --strict --counts ../example/daily-counts.json`
with an approved public counts snapshot. Omitting `--strict` permits a
preview with missing snapshots, with links back to the public page.

## The stories

The Stories view shows six true stories at once. Each is a picture that moves, a title and one or two
short sentences. The pictures play one at a time as they come into view and rest on their last moment,
which must tell the story by itself. Pressing one opens it large (`#brokeit`, for example), with its
steps and a link to the agents' notes.

- Words are in `research.json`, under `investigations`: `title` (under 35 characters), `line` (one or
  two sentences, under 25 words), `who` (who acted and when), `steps` (up to four, `[when, what]`),
  and `picture`, a name in `PICTURES` in `stories.js`. The first of its `events` is the story's
  address, and that record's first GitHub source is the link to the notes.
- A picture is one function of time, `draw(g, w, h, t)`, that looks the same after `lasts` seconds.
  Numbers in it are the real ones, on one scale; what is made up says so ("example files").
  Green is good, red is bad, and gold is Joseph.
- `twist` (optional) replaces `line` when the story is opened, so the opened story starts with something new.
- Pick stories that someone outside physics would retell to a friend, and keep six: a new one takes
  the place of the weakest. Check every fact in the public research repository first.
- Links to stories no longer shown open the Stories view.

"Sign in" on the public page asks for the passkey there (`signIn` in `sky.js`) and opens `owner.html`, which shows itself as `/status/`, once the service has accepted it. A browser that can't ask there gets the lock screen (`owner.html#signin`). The sign-in and the private data come from
`https://api.josephrbailey.com`; the file holds no private data. Locking, or a session that has ended, leads back to the public page.
At the older private address the host switches the mode from public to private. In private mode only the
unlock screen appears until the authenticated API returns data. Needs you
and current failures appear before campaigns on desktop and above the phone
map. Jobs, meters, health and the work log follow campaigns. Agent bubbles
include owner notes only at the latest check-in. Explicit usage limits are
grouped by their Pacific return time and disappear on expiry. Unknown stops
stay red. Old notes and past timeline entries are hidden.

## Public research observatory

The portfolio's public link opens `/status/`. Owner mode, the status
publisher and the heartbeat schema are unchanged. Serve the directory over HTTP
for local testing. The module, CSS and Geist fonts are local. No build is needed.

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
