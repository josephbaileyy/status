// timeline.js carries the same ?v= version as this file (set in index.html),
// so a new release never pairs fresh code with a cached old module.
const { createTimeline, taskMap, lateHours, lateWords } = await import(
  './timeline.js' + new URL(import.meta.url).search
)
const { particleMap, joinPast } = await import(
  './particles.js' + new URL(import.meta.url).search
)
// The offline build supplies these two values at the same entry point.
const owner = null
const snapshots = null
const $ = (id) => document.getElementById(id)
const paths = {
  cross: 'M6 6l12 12M18 6L6 18',
  warn: 'M12 3L2 20h20zM12 10v4M12 17h.01',
  human: 'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21v-2a8 6 0 0 1 16 0v2',
  lens: 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M15 15l6 6',
  check: 'M3 12l6 6L21 6',
  net: 'M10 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M11 7l-5 9m7-9 5 9M7 18h10',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  help: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01',
  fit: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  pause: 'M9 6v12m6-12v12',
  play: 'M7 5v14l11-7z',
  end: 'M6 6l6 6-6 6m11-12v12',
  next: 'M10 7l5 5-5 5',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  chip: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3M9 19v3m6-3v3',
  ops: 'M2 12h5l3-8 4 16 3-8h5',
  pen: 'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
  atom: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  flask: 'M9 3h6M10 3v6L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9V3M7.4 14.5h9.2',
  server: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
}
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="' +
  (k === 'play' ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="' +
  (k === 'pause' ? 3 : 1.65) +
  '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>'
document
  .querySelectorAll('[data-icon]')
  .forEach((i) => (i.innerHTML = icon(i.dataset.icon)))
$('help').onclick = () => document.querySelector('dialog').showModal()
$('close').onclick = () => document.querySelector('dialog').close()
// Phones: the live map fills one screen, and the project list waits below it until "Projects" is pressed.
// The signed-in page keeps the list in view, so it gets neither the class nor the button.
if (!owner) {
  document.body.classList.add('visitor')
  const more = document.querySelector('#pm .p-projects')
  more.hidden = false
  more.onclick = () => {
    const open = document.body.classList.toggle('projects-open')
    more.setAttribute('aria-expanded', open)
    if (open) $('digest').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
}
function el(tag, text, cls) {
  const e = document.createElement(tag)
  if (text) e.textContent = text
  if (cls) e.className = cls
  return e
}
function button(text, action, cls, symbol) {
  const b = el('button', text, cls)
  if (symbol) {
    const i = el('i')
    i.innerHTML = icon(symbol)
    b.append(i)
  }
  b.onclick = action
  return b
}
async function json(file) {
  if (snapshots && file !== 'status') return snapshots[file]
  const r = await fetch(file + '.json', { cache: 'no-cache' })
  if (!r.ok) throw Error()
  return r.json()
}
// Agents were named by their job on 27 December 2026. Older records, and a file cached from before, still have the earlier names.
const RENAMED = {
  'compute-director': 'results-director', cov2d: 'nersc-guard', 'limitation-resolver': 'nersc-runner', 'ibu-chi': 'binned-unfolding',
  'fs4-readout': 'results-reader', eav139: 'hadronic-energy', 'tier3-design': 'test-design', 'ens-build': 'uncertainty-runs',
  'loop-tests': 'method-tests', 'bias-plan': 'bias-tests', 'test-code': 'test-builder', 'launch-kit': 'shared-tools',
  'note-exec': 'note-edits', 'infra-247': 'tool-builder', 'mission-control': 'status-page', review: 'reviewer',
}
const renamed = (id) => (Object.hasOwn(RENAMED, id) ? RENAMED[id] : id)
const renamedFrame = (f) => ({
  ...f,
  agents: Object.fromEntries(Object.entries(f.agents || {}).map(([id, [boss, state]]) => [renamed(id), [renamed(boss), state]])),
  ...(f.closed && { closed: f.closed.map(renamed) }),
  ...(f.tasks && { tasks: f.tasks.map(([name, owners, state]) => [name, owners.map(renamed), state]) }),
  ...(f.focus && { focus: renamed(f.focus) }),
})
// Fixed positions keep the same job in view as the reporting structure changes.
const roles = {
  project: [
    555,
    294,
    'Joseph Bailey',
    'Sets the goals and makes the final calls.',
    'human',
    '#e2f3ff',
  ],
  'results-director': [
    306,
    292,
    'Results director',
    'Runs the analysis agents and approves every change to the research code.',
    'chip',
    '#59e7db',
  ],
  'note-director': [
    750,
    157,
    'Note director',
    'Runs the writing, from the technical write-up to the paper.',
    'pen',
    '#bd9bff',
  ],
  'ops-director': [
    743,
    435,
    'Operations director',
    'Keeps the agents running and posts the updates on this page.',
    'ops',
    '#ffbc73',
  ],
  science: [
    428,
    214,
    'Science director',
    'Finds out whether a difference comes from a model, the method, physics or the detector.',
    'flask',
    '#59e7db',
  ],
  desk: [
    526,
    74,
    "Joseph's assistant",
    "Passes Joseph's requests to the other agents.",
    'net',
    '#8ebdff',
  ],
  'codex-b': [
    557,
    513,
    'Code audit',
    'Reviews the research code for mistakes.',
    null,
    '#8ebdff',
  ],
  'nersc-guard': [
    107,
    170,
    'Supercomputer guard',
    'Checks that work on the supercomputer is safe before it starts.',
  ],
  'test-design': [
    248,
    74,
    'Test design',
    'Writes the rules for each study before it runs, so results can’t be tuned afterwards.',
  ],
  'nersc-runner': [
    401,
    138,
    'Supercomputer runs',
    'Runs the analysis jobs on the supercomputer.',
  ],
  'binned-unfolding': [
    90,
    328,
    'Binned unfolding',
    'Works on the version of the measurement that sorts events into bins.',
  ],
  'hadronic-energy': [
    161,
    467,
    'Hadronic energy',
    'Redoes the energy numbers with the correct pion mass.',
  ],
  'uncertainty-runs': [
    329,
    514,
    'Uncertainty runs',
    'Builds tools to run one analysis many times and compare the results.',
  ],
  'results-reader': [
    442,
    417,
    'Results reader',
    'Gathers the results of finished jobs so they can be checked.',
  ],
  'journal-editor': [
    891,
    78,
    'Journal editing',
    'Edits the technical write-up.',
  ],
  'rewrite-helper': [
    928,
    207,
    'Revisions',
    'Helps rewrite parts of the write-up.',
  ],
  'note-edits': [
    819,
    296,
    'Note edits',
    'Makes agreed changes to the write-up.',
  ],
  'codex-ops': [
    904,
    502,
    'Usage tracking',
    'Tracks how much computing the agents use.',
  ],
  'rc12-rewrite': [
    425,
    560,
    'Notation',
    'Tidies the math notation in the write-up.',
  ],
  'infra-readers': [
    230,
    385,
    'Second readers',
    'Double-checks other agents’ work.',
  ],
  'power-predicate': [
    640,
    225,
    'Launch guard',
    'Checks the servers are healthy before any supercomputer job starts.',
  ],
  'tool-builder': [
    590,
    414,
    'Tool builder',
    'Builds and checks the tools the agents work with.',
  ],
  'lane-tooling': [752, 564, 'Agent tools', 'Builds the tools that let the agents work safely with other AI models.'],
  'status-page': [690, 272, 'Status page', 'Builds the public and owner views of Mission Control.'],
  'agent-access': [624, 540, 'Agent access', 'Sets up access to project tools for agents.'],
  'writer-1': [885, 398, 'Code writer', 'Writes new code to order, for other agents to check.'],
  'writer-2': [905, 506, 'Second writer', 'A second code writer, for busy days.'],
  'note-reader': [928, 200, 'Test reader', 'Reads parts of the write-up with fresh eyes and reports what is unclear.'],
  'code-audit': [500, 500, 'Code review', 'Reviews the research code for mistakes.'],
  'shared-tools': [80, 96, 'Shared tools', 'Works out which parts of preparing a computer job can be shared by all jobs.'],
}
roles.director = [...roles['results-director']]
roles.director[2] = 'Director'
roles['director-note'] = roles['note-director']
const narrow = matchMedia('(max-width:660px)')
// On a wide screen the Now view fits one screen: the digest takes the side column
// and an agent's details open in a bubble beside its node.
const wide = matchMedia('(min-width:1101px) and (min-height:700px)')
let bubble = false,
  work = {}
const pop = () => wide.matches && !storyMode && !inTimeline
// On phones the Now view shows an agent's details in a sheet at the bottom of the screen,
// so a tap on the map never sends the reader scrolling down to find them.
const sheetView = () => innerWidth <= 960 && !storyMode && !inTimeline
const vertical = {
  project: [300, 347],
  desk: [108, 365],
  'codex-b': [482, 365],
  'results-director': [290, 167],
  director: [290, 167],
  'nersc-guard': [93, 67],
  'test-design': [283, 39],
  'nersc-runner': [487, 61],
  'binned-unfolding': [92, 182],
  'hadronic-energy': [103, 276],
  'uncertainty-runs': [470, 250],
  'results-reader': [506, 168],
  'note-director': [175, 492],
  'director-note': [175, 492],
  'ops-director': [435, 502],
  science: [204, 283],
  'journal-editor': [91, 648],
  'rewrite-helper': [286, 641],
  'note-edits': [298, 540],
  'codex-ops': [484, 615],
  'rc12-rewrite': [350, 270],
  'infra-readers': [250, 286],
  'power-predicate': [185, 115],
  'tool-builder': [445, 405],
  'lane-tooling': [517, 620],
  'status-page': [302, 466],
  'agent-access': [424, 594],
  'writer-1': [332, 634],
  'writer-2': [530, 440],
  'note-reader': [85, 580],
  'code-audit': [50, 480],
  'shared-tools': [385, 335],
}
// A lane the tables above do not name yet still gets a place: a default label, description and a free slot, so lanes
// are added and removed from the live list without breaking the views. Hand-written entries above always win.
const SPARE = [
  [[640, 560], [200, 600]], [[95, 560], [520, 440]], [[960, 380], [160, 420]], [[700, 40], [400, 110]],
  [[860, 575], [560, 560]], [[60, 440], [45, 470]], [[965, 120], [575, 230]], [[200, 230], [210, 200]],
]
function ensureRole(id) {
  if (typeof id !== 'string' || Object.hasOwn(roles, id)) return Object.hasOwn(roles, id)
  if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(id) || ['Joseph', 'top', '-'].includes(id)) return false
  const used = Object.keys(roles).filter((k) => roles[k].auto).length
  let x, y, vx, vy
  if (used < SPARE.length) [[x, y], [vx, vy]] = SPARE[used]
  else {
    const a = (used * 2.39996) % (2 * Math.PI)
    ;[x, y, vx, vy] = [555 + 420 * Math.cos(a), 300 + 260 * Math.sin(a), 300 + 250 * Math.cos(a), 347 + 300 * Math.sin(a)]
  }
  const name = id.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
  roles[id] = [Math.round(x), Math.round(y), name, 'An AI agent working on the project.']
  roles[id].auto = true
  vertical[id] = [Math.round(vx), Math.round(vy)]
  return true
}
// When the research desk is open it sits at the center, with Joseph Bailey above it.
const deskHub = () => !!current?.agents?.desk && !current.tasks
const hubId = () => (deskHub() ? 'desk' : 'project')
const placements = new Map()
function position(id) {
  if (placements.has(id)) return placements.get(id)
  if (deskHub() && (id === 'desk' || id === 'project')) {
    if (narrow.matches) return id === 'desk' ? vertical.project : vertical.desk
    return id === 'desk' ? roles.project.slice(0, 2) : [555, 89]
  }
  return narrow.matches ? vertical[id] : roles[id]
}
// Color means status, with one exception: gold is always Joseph, the one person here.
// Running agents are green, paused ones gray.
// Who an agent is shows through its icon, size and label (roles[id][5] is kept
// as reference but no longer drawn).
const colors = (id) =>
  roles[id]?.[4] === 'human' ? '#fedd4d' : idle(id) ? '#8a96a3' : '#3dd6a3'
let frames = [],
  current,
  selected = 'results-director',
  timer,
  latest,
  offline = false,
  following = false,
  campaigns = []
const running = (f) =>
  Object.values(f.agents).filter((a) => a[1] === 'running').length
const time = (f) =>
  new Date(f.time).toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
  }) + ' UTC'
const channels = () => Object.keys(current.agents)
const label = (id) => roles[id][2]
const idle = (id) => current.agents[id]?.[1] === 'paused'
function roleHistory(box, id, frames) {
  const steps = []
  let last = ''
  for (const f of frames) {
    const task = f.tasks
      ?.filter(([, owners]) => owners.includes(id))
      .map(([name, , state]) => name + ' · ' + state)
      .join(', ')
    const a = f.agents[id]
    const desc =
      task ||
      (a
        ? a[1] +
          (f.agents[a[0]]
            ? ' · ' + label(a[0])
            : a[0] === 'Joseph'
              ? ' · Joseph Bailey'
              : '')
        : f.closed?.includes(id)
          ? 'closed'
          : '')
    if (desc && desc !== last) steps.push([f, desc])
    last = desc
  }
  if (!steps.length) return
  const list = el('details')
  list.append(
    el(
      'summary',
      'History · ' + steps.length + (steps.length === 1 ? ' change' : ' changes'),
    ),
  )
  for (const [f, desc] of steps) {
    list.append(
      button(
        f.time.slice(5, 16).replace('T', ' ') + ' · ' + desc,
        () => {
          stop()
          if (inTimeline) sessions(f.rev)
          else show(frames.indexOf(f))
          if (f.agents[id]) select(id)
        },
        'roleStep',
      ),
    )
  }
  box.append(list)
}
function inspector() {
  if (current.tasks) {
    taskMap(current, {
      el,
      button,
      backdrop,
      viewport,
      motion,
      stop,
      roleHistory,
      frames,
    })
    place()
    return
  }
  const box = $('inspector'),
    id = selected,
    c = colors(id)
  box.style.setProperty('--c', c)
  const top = el('div', null, 'line'),
    project = id === 'project',
    desk = id === 'desk',
    hub = roles[id][4] && !desk
  const parent = current.agents[id]?.[0]
  const topLevel = (k) =>
    !current.agents[current.agents[k][0]] && current.agents[k][0] !== 'Joseph'
  const children = project
    ? channels().filter((k) =>
        deskHub() ? current.agents[k][0] === 'Joseph' : topLevel(k),
      )
    : desk
      ? channels().filter(topLevel)
      : channels().filter((k) => current.agents[k][0] === id)
  return bubbleView(box, id, parent, children)
  top.append(
    el(
      'div',
      project ? 'Lead' : desk ? 'Front door' : hub ? 'Director' : 'Agent',
      'tag',
    ),
  )
  if (!project)
    top.append(
      el(
        'div',
        idle(id) ? 'Paused' : 'Running',
        'state' + (idle(id) ? ' idle' : ''),
      ),
    )
  box.replaceChildren(top, el('h2', label(id)), el('p', roles[id][3]))
  // Live work, shown only for the newest check-in.
  const w = current === latest && work[id]
  if (w && (w.now || w.done.length || w.next.length)) {
    const card = el('div', null, 'work')
    if (w.now) card.append(el('h4', 'Now'), el('p', w.now))
    for (const [head, items] of [['Just finished', w.done], ['Next up', w.next]])
      if (items.length) {
        const ul = el('ul')
        ul.append(...items.map((t) => el('li', t)))
        card.append(el('h4', head), ul)
      }
    box.append(card)
  }
  if (current.note) box.prepend(el('div', current.note, 'change'))
  if (!project) roleHistory(box, id, frames)
  function row(k) {
    const b = button(label(k), () => select(k), 'row', 'next')
    b.style.setProperty('--c', colors(k))
    b.prepend(el('span', null, 'dot' + (idle(k) ? ' paused' : '')))
    if (idle(k)) b.setAttribute('aria-label', label(k) + ' paused')
    box.append(b)
  }
  if (children.length) {
    box.append(
      el(
        'h3',
        (project ? 'Directs' : desk ? 'Reaches' : 'Assigned agents') +
          ' · ' +
          children.length,
      ),
    )
    children.forEach(row)
  }
  if (!hub) {
    box.append(
      el(
        'h3',
        parent === 'Joseph'
          ? 'Directed by Joseph Bailey'
          : current.agents[parent]
            ? 'Directed by'
            : 'Independent review',
      ),
    )
    row(current.agents[parent] ? parent : parent === 'Joseph' ? 'project' : hubId())
  }
  if (project)
    box.append(
      el(
        'p',
        running(current) +
          ' running · ' +
          (channels().length - running(current)) +
          ' paused',
      ),
    )
  box.append(
    button(
      id === 'hadronic-energy' ? 'Trace the pion decision' : 'See the research',
      () => openStory(id === 'hadronic-energy' ? 'pilot' : 'pion'),
      'cta',
      'arrow',
    ),
  )
  box.scrollTop = 0
  place()
}
// The bubble keeps to three things: who it is, what it is doing now, who it works with.
function bubbleView(box, id, parent, children) {
  const head = el('div', null, 'bhead'),
    project = id === 'project'
  head.append(el('span', null, 'dot' + (idle(id) ? ' paused' : '')), el('h2', label(id)))
  if (!project) head.append(el('span', idle(id) ? 'Paused' : 'Running', 'bstate'))
  box.replaceChildren(head, el('p', roles[id][3], 'brole'))
  const w = current === latest && work[id]
  if (owner && current === latest && !inTimeline && !storyMode) owner.agent(box, id)
  const items = w ? tasks(w) : []
  if (items.length) {
    const ul = el('ul', null, 'tasks')
    ul.append(...items.map(([kind, t]) => el('li', t, kind)))
    box.append(ul)
  }
  const chip = (k) => {
    const b = button(label(k), () => select(k), 'chip')
    b.style.setProperty('--c', colors(k))
    b.prepend(el('span', null, 'dot' + (idle(k) ? ' paused' : '')))
    return b
  }
  const boss = current.agents[parent] ? parent : parent === 'Joseph' ? 'project' : null
  if (boss) {
    const row = el('div', null, 'bpeople')
    row.append(el('small', 'Reports to'), chip(boss))
    box.append(row)
  }
  if (children.length) {
    const row = el('div', null, 'bpeople')
    row.append(el('small', (project ? 'Directs' : 'Leads') + ' ' + children.length), ...children.map(chip))
    box.append(row)
  }
  box.scrollTop = 0
  place()
}
// A task list for one agent, as short to-dos: done, now and next, as the status file gives them.
function tasks(w) {
  return [
    ...w.done.map((t) => ['done', t]),
    ...(w.now ? [['now', w.now]] : []),
    ...w.next.map((t) => ['next', t]),
  ]
}
// Puts the details bubble beside the chosen node, on whichever side has room.
function place() {
  const box = $('inspector'),
    tasks = !!current?.tasks,
    on = pop() && (bubble || tasks),
    sheet = sheetView() && bubble && !tasks
  box.classList.toggle('open', on)
  box.classList.toggle('sheet', sheet)
  box.classList.toggle('idle', sheetView() && !bubble && !tasks)
  if (sheet && !box.querySelector('.shut')) {
    const x = button('×', shut, 'shut')
    x.setAttribute('aria-label', 'Close details')
    box.prepend(x)
  }
  $('map').classList.toggle('pop', pop())
  if (!on) return box.style.removeProperty('left'), box.style.removeProperty('top')
  if (tasks) {
    // Early check-ins list tasks, not agents: dock the list at the map's right edge.
    const room = $('space').getBoundingClientRect()
    const edge = $('digest').hidden ? room.width : $('digest').getBoundingClientRect().left - room.left
    box.style.left = edge - box.offsetWidth - 12 + 'px'
    box.style.top = '12px'
    return
  }
  if (!box.querySelector('.shut')) {
    const x = button('×', shut, 'shut')
    x.setAttribute('aria-label', 'Close details')
    box.prepend(x)
  }
  const node = $('nodes').querySelector('[data-id="' + selected + '"]')
  if (!node) return
  const m = $('map').getBoundingClientRect(),
    n = node.getBoundingClientRect(),
    room = $('space').getBoundingClientRect(),
    w = box.offsetWidth,
    h = box.offsetHeight
  const edge = ($('digest').hidden ? room.right : $('digest').getBoundingClientRect().left) - m.left
  // Measure the node with its label, so the bubble never covers the name it belongs to.
  const t = node.querySelector('span')?.getBoundingClientRect() || n,
    right = Math.max(n.right, t.right),
    leftEdge = Math.min(n.left, t.left)
  let left = right - m.left + 14
  if (left + w > edge - 12) left = leftEdge - m.left - 14 - w
  const top = Math.min(Math.max(n.top - m.top - 34, 12), room.bottom - m.top - h - 12)
  box.style.left = Math.max(12, left) + 'px'
  box.style.top = Math.max(12, top) + 'px'
}
function shut() {
  // Closing the details hands keyboard focus back to the node they belonged to.
  const back = $('inspector').contains(document.activeElement)
  bubble = false
  draw()
  place()
  if (back) $('nodes').querySelector('[data-id="' + selected + '"]')?.focus({ preventScroll: true })
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && bubble && (pop() || sheetView())) shut()
})
function select(id) {
  stop()
  if (inTimeline) sessions(current.rev)
  if (pop() && bubble && selected === id) return shut()
  selected = id
  bubble = true
  draw()
  inspector()
  // Keyboard and screen-reader users land on the details they just opened.
  const h = $('inspector').querySelector('h2, h3')
  if (h) {
    h.tabIndex = -1
    h.focus({ preventScroll: true })
  }
  if (innerWidth <= 960 && !sheetView()) $('inspector').scrollIntoView({ block: 'nearest' })
}
let still = matchMedia('(prefers-reduced-motion: reduce)').matches
function motion() {
  const b = $('motion')
  b.innerHTML = '<i>' + icon(still ? 'play' : 'pause') + '</i>'
  b.setAttribute('aria-label', still ? 'Resume motion' : 'Pause motion')
  if (still) $('sky').pauseAnimations()
  else $('sky').unpauseAnimations()
  $('map').classList.toggle('still', still)
}
$('motion').onclick = () => {
  still = !still
  motion()
}
// Deterministic dust is decorative. Only running assignments get moving light.
function viewport() {
  const w = narrow.matches ? 600 : 1000,
    h = narrow.matches ? 690 : 600
  $('sky').setAttribute('viewBox', '0 0 ' + w + ' ' + h)
  return [w, h]
}
function backdrop(hubs) {
  let seed = 35
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let svg = ''
  const circle = (x, y, r, c, o = 1) =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="' +
    c +
    '" opacity="' +
    o +
    '"/>'
  const ring = (x, y, r, c, o, d = '') =>
    '<circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="' +
    r +
    '" fill="none" stroke="' +
    c +
    '" opacity="' +
    o +
    '" stroke-dasharray="' +
    d +
    '"/>'
  for (let i = 0; i < 480; i++)
    svg += circle(
      rand() * 1300 - 120,
      rand() * 780 - 120,
      rand() * 0.95 + 0.25,
      '#adceff',
      rand() * 0.54,
    )
  for (const [id, x, y, , size] of hubs) {
    // Hubs sit in a shared blue nebula; their own status color stays on the node.
    const c = '#2b5fa0',
      dust = '#adceff'
    svg +=
      '<defs><radialGradient id="g' +
      id +
      '"><stop stop-color="' +
      c +
      '" stop-opacity=".26"/><stop offset="1" stop-color="' +
      c +
      '" stop-opacity="0"/></radialGradient></defs>'
    svg += circle(x, y, size, 'url(#g' + id + ')', 0.5)
    svg +=
      '<g transform="translate(' + x + ' ' + y + ') scale(.6)">'
    for (const [r, o, d] of [
      [size, 0.2, ''],
      [size + 7, 0.3, '1 8'],
      [size * 0.81, 0.14, ''],
      [size * 1.33, 0.12, '3 9'],
    ])
      svg += ring(0, 0, r, '#91c5ff', o * 0.6, d)
    for (let j = 0; j < 140; j++) {
      const angle = rand() * 6.283,
        r = size + (rand() - 0.5) * rand() * 80
      svg += circle(
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        rand() * 1.65,
        dust,
        rand() * 0.55,
      )
    }
    svg += '</g>'
  }
  return { svg, circle, ring }
}
// The agent a link starts from: its lead when that lead is on the map, otherwise the hub.
function leadOf(id) {
  const parent = current.agents[id][0]
  return current.agents[parent] ? parent : parent === 'Joseph' && deskHub() ? 'project' : hubId()
}
const control = ([x, y], [a, b], bend) => [(x + a) / 2 - (b - y) * bend, (y + b) / 2 + (a - x) * bend]
const usualBend = (p, q) => (q[0] > p[0] ? 0.19 : -0.19)
function trace(p, q, bend) {
  const [cx, cy] = control(p, q, bend), points = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, u = 1 - t
    points.push([u * u * p[0] + 2 * u * t * cx + t * t * q[0], u * u * p[1] + 2 * u * t * cy + t * t * q[1]])
  }
  return points
}
const apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
// How badly two links get in each other's way. Links that share a lead may touch near it.
function clash(one, two) {
  const shared = [one.line[0], one.line[16]].find((p) => apart(p, two.line[0]) < 1 || apart(p, two.line[16]) < 1)
  const clear = (p) => !shared || apart(p, shared) > 60
  let close = 0
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const a = one.line[i], c = two.line[j]
      if (Math.abs(a[0] - c[0]) > 90 || Math.abs(a[1] - c[1]) > 90) continue
      if (clear(a) && crosses(a, one.line[i + 1], c, two.line[j + 1])) return 10
      if (clear(a) && clear(c) && apart(a, c) < 9) close = 4
    }
  return close
}
// A link should also stay clear of other agents' circles, and of names where it can.
function covers({ line, ends }, boxes) {
  let cost = 0
  for (const { id, name, box: [x, y, r, t] } of boxes) {
    const own = ends.includes(id)
    if (own && !name) continue
    if (line.some(([a, b]) => Math.abs(a - x) < r + 3 && b > y - 3 && b < y + t + 3)) cost += name ? (own ? 0.5 : 5) : 8
  }
  return cost
}
const BENDS = [1, 0.5, 0, -0.5, -1, 1.7, -1.7]
function bestLink(id, from, q, links, boxes, enough = Infinity) {
  const p = position(from)
  let best = { cost: enough }
  for (const [i, k] of BENDS.entries()) {
    const bend = usualBend(p, q) * k, link = { id, ends: [from, id], bend, line: trace(p, q, bend) }
    link.cost = i * 0.1 + covers(link, boxes)
    for (const other of links) {
      if (link.cost >= best.cost) break
      if (other.id !== id) link.cost += clash(link, other)
    }
    if (link.cost < best.cost) best = link
  }
  return best
}
// Chooses each link's curve so that links cross as little as possible.
function routeLinks(ids, boxes) {
  let links = ids.map((id) => {
    const from = leadOf(id), p = position(from), q = position(id), bend = usualBend(p, q)
    return { id, ends: [from, id], bend, line: trace(p, q, bend) }
  })
  for (let pass = 0; pass < 3; pass++)
    for (const [i, { id, ends }] of links.entries()) links[i] = bestLink(id, ends[0], position(id), links, boxes)
  return links
}
// Finds a free spot for each agent the tables above don't place: near its lead, where its
// link and circle stay clear of the others. Returns the circles and names on the map.
// Labels are measured in map coordinates. A name sits below its circle, or above when that is clearer.
function placeNames(nodes, w, h) {
  if (!world.clientWidth) return []
  const unit = w / world.clientWidth
  const boxes = []
  const fits = ([x, y, r, t]) => x >= r && x + r <= w && y >= 0 && y + t <= h &&
    boxes.every(({ box: [a, b, s, u] }) => Math.abs(x - a) > r + s + 5 || y > b + u + 4 || b > y + t + 4)
  const sizes = [...nodes.children].map(node => {
    const span = node.querySelector('span')
    return [node, span.offsetWidth * unit / 2, span.offsetHeight * unit]
  })
  for (const [node, radius, height] of sizes) {
    if (node.classList.contains('auto')) continue
    const [x, y] = position(node.dataset.id)
    const gap = Number(node.dataset.gap)
    const id = node.dataset.id
    boxes.push({ id, name: true, box: [x, y + gap, radius, height] }, { id, box: [x, y - gap, gap, 2 * gap] })
  }
  const auto = sizes.filter(([node]) => node.classList.contains('auto'))
  if (!auto.length) return boxes
  const links = routeLinks(channels().filter((id) => !roles[id].auto && !roles[leadOf(id)].auto), boxes)
  for (const [node, radius, height] of auto) {
    const id = node.dataset.id, from = leadOf(id), lead = position(from), gap = Number(node.dataset.gap)
    const spots = []
    for (let x = 24; x < w; x += 16)
      for (let y = 24; y < h; y += 16) {
        const away = apart([x, y], lead)
        if (away > 100) spots.push([x, y, away / 90])
      }
    spots.sort((a, b) => a[2] - b[2])
    let best = { cost: Infinity }
    for (const [x, y, far] of spots) {
      if (far >= best.cost) break
      const dot = [x, y - 16, 16, 32]
      if (!fits(dot)) continue
      for (const above of [false, true]) {
        const name = [x, above ? y - gap - height : y + gap, radius, height]
        if (!fits(name)) continue
        const own = [{ id, name: true, box: name }, { id, box: dot }]
        const start = far + (above ? 0.2 : 0) + links.reduce((sum, link) => sum + covers(link, own), 0)
        if (start >= best.cost) continue
        const link = bestLink(id, from, [x, y], links, boxes.concat(own), best.cost - start)
        if (link.line) best = { cost: start + link.cost, link, own, above, x, y }
      }
    }
    if (!best.link) continue
    const { x, y } = best
    boxes.push(...best.own)
    links.push(best.link)
    placements.set(id, [x, y])
    node.style.left = x * 100 / w + '%'
    node.style.top = y * 100 / h + '%'
    node.style.setProperty('--anchor', x * 100 / w + 'cqw')
    node.classList.toggle('low', best.above)
  }
  return boxes
}
// Public readings are discrete levels, kept separate from recorded frames.
let activity = new Map()
// The levels have no time of their own; two hours after the check-in they no longer say what happens now.
const fresh = (time) => Date.now() - Date.parse(time) <= 7200000
function publicStyle(data) {
  if (!data || typeof data !== 'object') return null
  const valid = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
  const { busy, memory, flow } = data
  if (!valid(busy, 5) && !valid(memory, 10) && !valid(flow, 4)) return null
  return {
    dotScale: valid(busy, 5) ? 0.6 + 1.4 * busy / 5 : 1,
    fraction: valid(memory, 10) ? memory / 10 : null,
    dots: valid(flow, 4) ? flow : 0,
  }
}
// The drawn map lies hidden under the live one, and working it out takes a phone most of a second,
// so it waits until it is needed (mapMode).
let undrawn = false
function draw() {
  if (current.tasks) return
  undrawn = !storyMode && !inTimeline && document.body.classList.contains('particles')
  if (undrawn) return
  const [w, h] = viewport()
  const ids = ['project', ...channels()]
  const nodes = $('nodes'),
    focus = nodes.contains(document.activeElement)
  nodes.replaceChildren()
  const styles = new Map()
  if (current === latest && !inTimeline && !storyMode) {
    for (const id of channels()) {
      if (idle(id)) continue
      const style = owner?.mapStyle(id) ?? activity.get(id)
      if (style) styles.set(id, style)
    }
  }
  const measured = styles.size > 0
  placements.clear()
  for (const id of ids) {
    const [x, y] = position(id), [, , name, , hub] = roles[id], c = colors(id)
    const gap = hub ? 48 : measured ? 25 : 20
    const n = button(null, () => select(id), 'node' + (hub ? ' big' : ''), hub)
    n.style.cssText =
      'left:' +
      (x * 100) / w +
      '%;top:' +
      (y * 100) / h +
      '%;--c:' +
      c +
      ';--gap:' +
      (gap * 100) / w +
      'cqw'
    n.dataset.gap = gap
    if (roles[id].auto) {
      n.classList.add('auto')
      n.classList.toggle('low', y > h * 0.84)
      n.style.setProperty('--anchor', (x * 100) / w + 'cqw')
    }
    n.append(el('span', name))
    n.dataset.id = id
    if (roles[id][3]) n.dataset.tip = roles[id][3]
    if (idle(id)) n.dataset.paused = ''
    n.setAttribute(
      'aria-label',
      roles[id][4] === 'human' ? name : name + (idle(id) ? ', paused' : ', running'),
    )
    // Pressed only while its details show: on a wide screen the bubble can be closed.
    n.setAttribute('aria-pressed', id === selected && (bubble || !pop()))
    nodes.append(n)
  }
  $('legend').classList.toggle('measured', measured)
  const bends = new Map(routeLinks(channels(), placeNames(nodes, w, h)).map((link) => [link.id, link.bend]))
  const hubs = ids
    .filter((id) => roles[id][4] && !(id === 'project' && deskHub()))
    .map((id) => [
      id,
      ...position(id).slice(0, 2),
      colors(id),
      narrow.matches
        ? 153
        : id === hubId()
          ? deskHub() ? 300 : 338
          : id.includes('ops')
            ? 155
            : id.includes('note')
              ? 174
              : 224,
    ])
  let { svg, circle, ring } = backdrop(hubs)
  const routes = new Map(ids.map(id => [id, []]))
  function dot(path, color, size, duration, offset) {
    return '<g>' + circle(0, 0, 8 * size, color, 0.11) +
      circle(0, 0, 4 * size, color, 0.37) + circle(0, 0, 2 * size, 'white') +
      `<animateMotion path="${path}" dur="${duration}s" begin="-${offset}s" repeatCount="indefinite"/></g>`
  }
  svg += '<g class="links">'
  for (const [i, id] of channels().entries()) {
    const from = leadOf(id)
    const [x, y] = position(from), [a, b] = position(id)
    const [cx, cy] = control([x, y], [a, b], bends.get(id))
    const path = `M${x} ${y} Q${cx} ${cy} ${a} ${b}`
    // Dashes mean paused, as on the nodes and in the key; every other link reads as "reports to".
    const active = !idle(id) && !idle(from)
    svg +=
      '<path fill="none" d="' +
      path +
      '" stroke="' +
      (idle(id) ? '#8a96a3' : '#9cacbf') +
      '" stroke-opacity="' +
      (active ? 0.6 : 0.34) +
      '" stroke-width="' +
      (active ? 1.55 : 1.3) +
      '" stroke-dasharray="' +
      (idle(id) ? '3 6' : '') +
      '"/>'
    if (!active) continue
    if (!measured) {
      svg += dot(path, colors(id), 1, 4 + (i % 4), i * 0.77)
      continue
    }
    // Offset the two curves on opposite sides while keeping both ends at the nodes.
    const length = Math.hypot(a - x, b - y) || 1
    const ox = 9 * (y - b) / length, oy = 9 * (a - x) / length
    routes.get(from).push([id, `M${x} ${y} Q${cx + ox} ${cy + oy} ${a} ${b}`])
    routes.get(id).push([from, `M${a} ${b} Q${cx - ox} ${cy - oy} ${x} ${y}`])
  }
  // Each sender has one budget across all its running links. Sort by stable
  // identifiers so a reordered status file doesn't move dots to new lines.
  for (const [id, { dots, dotScale }] of styles) {
    const links = routes.get(id)
    if (!dots || !links.length) continue
    links.sort(([a], [b]) => a.localeCompare(b))
    for (let j = 0; j < dots; j++) {
      const k = dots >= links.length ? j % links.length : Math.floor((j + 0.5) * links.length / dots)
      const [, path] = links[k]
      svg += dot(path, colors(id), dotScale, 4.5, 4.5 * (j + 0.5) / dots)
    }
  }
  svg += '</g><g class="talks"></g>'
  for (const id of ids) {
    const [x, y] = position(id),
      hub = roles[id][4],
      c = colors(id),
      style = styles.get(id),
      factor = style?.fraction == null ? 1 : 0.8 + (hub ? 0.45 : 0.9) * style.fraction,
      r = (hub ? 27 : 8) * factor
    const paused = idle(id) && roles[id][4] !== 'human'
    svg +=
      circle(x, y, r + 14, c, paused ? 0.03 : 0.12) +
      ring(x, y, r + 6, c, paused ? 0.35 : 0.5, paused ? '3 3' : '')
    // Visitors read memory from the circle's size alone; the owner's map adds the ring.
    if (owner && style?.fraction != null) {
      const percent = style.fraction * 100
      svg += `<circle class="context-arc" cx="${x}" cy="${y}" r="${r + 6}" fill="none"
        stroke="${c}" stroke-width="3" pathLength="100" stroke-dasharray="${percent} 100"
        transform="rotate(-90 ${x} ${y})"/>`
    }
    if (hub)
      svg +=
        ring(x, y, 43, '#91c5ff', 0.45, '2 6').replace('<circle', '<circle class="orbit"') +
        ring(x, y, 53, '#91c5ff', 0.15)
    if (id === selected && (bubble || !pop()))
      svg += ring(x, y, r + 11, c, 1) + ring(x, y, r + 16, c, 0.85, '12 15')
    svg += paused
      ? circle(x, y, r + 1, '#0b1724') + ring(x, y, r + 0.5, c, 1, '3 2.5')
      : circle(x, y, r + 1, c) +
        circle(x, y, r, '#0b1724') +
        circle(x, y, r - 1, c, hub ? 0.17 : 0.35)
    if (!hub && !idle(id)) svg += circle(x, y, 5, c) + circle(x, y, 2.5, '#fff')
  }
  if (focus)
    nodes.querySelector('[data-id="' + selected + '"]')?.focus({ preventScroll: true })
  $('sky').innerHTML = svg
  $('sky').setCurrentTime(0)
  showTalks()
  motion()
}
// The owner's map shows who an agent exchanged messages with: the one under the mouse, or the one whose
// details are open. The other links step back meanwhile.
function showTalks(id = bubble ? selected : null) {
  const layer = $('sky').querySelector('.talks')
  if (!owner || !layer) return
  const live = id && current === latest && !inTimeline && !storyMode
  const talks = live ? owner.talks(id).filter((t) => t.id === 'project' || current.agents[t.id]) : []
  layer.innerHTML = talks.map((t) => {
    const p = position(id), q = position(t.id), [cx, cy] = control(p, q, usualBend(p, q) * 0.4)
    const width = 0.8 + 3.4 * Math.sqrt(Math.min(1, t.count / 200))
    return `<path fill="none" d="M${p[0]} ${p[1]} Q${cx} ${cy} ${q[0]} ${q[1]}" stroke-width="${width.toFixed(2)}"/>`
  }).join('')
  $('sky').classList.toggle('talking', talks.length > 0)
  $('legend').classList.toggle('talking', talks.length > 0)
}
if (owner) {
  $('nodes').addEventListener('pointerover', (e) => {
    const node = e.target.closest('.node')
    if (node && e.pointerType === 'mouse') showTalks(node.dataset.id)
  })
  $('nodes').addEventListener('pointerout', (e) => {
    if (e.pointerType === 'mouse' && !e.relatedTarget?.closest?.('.node')) showTalks()
  })
}
// The bars behind the update slider. With more updates than the track has room
// for, neighbouring updates share one bar (its height is their busiest moment),
// so the chart never shrinks to nothing on a narrower screen.
function updateBars(index) {
  const room = Math.max(1, Math.floor(($('track').clientWidth - 12) / 3)),
    per = Math.ceil(frames.length / room),
    load = (f) => (f.tasks ? f.tasks.filter((t) => t[2] === 'running').length : running(f)),
    bars = []
  for (let i = 0; i < frames.length; i += per) {
    const bar = el('i', null, i <= index ? 'past' : '')
    bar.style.height = Math.max(...frames.slice(i, i + per).map(load)) * 2.6 + 'px'
    bars.push(bar)
  }
  $('bars').replaceChildren(...bars)
}
// Going to another view or story adds a step to the browser's history, so Back returns to the one before.
// Everything else (a newer check-in, a step inside a story) keeps the same place.
let visiting = false
function visit(open) {
  history.replaceState({ y: scrollY }, '', location.href)
  visiting = true
  open()
  visiting = false
}
// Back and forward: the view as it was, at the height the reader left it.
function returned() {
  const y = history.state?.y
  route()
  if (y != null) scrollTo(0, y)
}
function address(url) {
  const moved = new URL(url, location.href).href !== location.href
  history[visiting && moved ? 'pushState' : 'replaceState'](null, '', url)
}
function show(index) {
  if (storyMode || inTimeline) return
  current = frames[index]
  if (current.tasks) $('legend').classList.remove('measured')
  const slider = $('range')
  address(current.rev && current !== latest ? '#check-' + current.rev : location.pathname)
  slider.max = frames.length - 1
  slider.value = index
  slider.setAttribute('aria-valuetext', time(current))
  const stale = current === latest && lateHours(current.time, current.interval) > 0
  const stamp = el(
    'b',
    current === latest
      ? offline
        ? 'Offline · cached'
        : stale
          ? 'Last update'
          : 'Latest update'
      : offline && index === frames.length - 1
        ? 'Offline · archive'
        : 'History replay',
  )
  $('totals').textContent = current.tasks
    ? current.tasks.length + ' tasks'
    : running(current) + '/' + channels().length + ' agents active'
  if (current.rev) {
    const link = el('a', ' ↗')
    link.href =
      'https://github.com/josephbaileyy/status/blob/' +
      current.rev +
      '/status.json'
    link.title = 'View public snapshot'
    stamp.append(link)
  }
  if (current === latest && !offline && !stale && frames[0]) {
    // The update time is already under the title, so the live stamp offers the replay.
    $('stamp').replaceChildren(el('b', 'Replay'), 'since ' + day(frames[0].time))
  } else $('stamp').replaceChildren(stamp, time(current))
  updateBars(index)
  if (current.tasks) selected = 'project'
  if (current.focus) selected = current.focus
  else if (current === latest && $('stamp').dataset.archive === 'true')
    selected = 'results-director'
  $('stamp').dataset.archive = String(current !== latest)
  if (selected !== 'project' && !current.agents[selected])
    selected = channels().find((k) => roles[k] === roles[selected]) || 'project'
  const box = $('inspector')
  const focused = box.contains(document.activeElement) ? document.activeElement : null
  const scroll = box.scrollTop
  draw()
  inspector()
  if (focused && bubble) {
    const target = [...box.querySelectorAll('button')].find(b =>
      b.className === focused.className && b.textContent === focused.textContent) || box.querySelector('h2')
    if (target) {
      if (target.tagName === 'H2') target.tabIndex = -1
      target.focus({ preventScroll: true })
      box.scrollTop = scroll
    }
  }
  markTime()
}
function stop() {
  clearTimeout(timer)
  timer = null
  $('play').innerHTML = '<i>' + icon('play') + '</i>'
  $('play').setAttribute(
    'aria-label',
    inTimeline
      ? 'Play history'
      : storyMode
        ? 'Play investigation'
        : 'Replay updates',
  )
}
$('play').onclick = () => {
  if (timer) return stop()
  if (inTimeline) {
    timeline.play()
    return
  }
  if (storyMode) {
    if (!chapter) return
    if (moment === chapter.events.length - 1 || person) scene(0)
    $('play').innerHTML = '<i>' + icon('pause') + '</i>'
    $('play').setAttribute('aria-label', 'Pause investigation')
    timer = setInterval(() => {
      if (document.hidden || document.querySelector('dialog').open) return
      scene(moment + 1)
      if (moment === chapter.events.length - 1) stop()
    }, 11000)
    return
  }
  if (frames.length < 2) return
  if (current === frames.at(-1)) show(0)
  $('play').innerHTML = '<i>' + icon('pause') + '</i>'
  $('play').setAttribute('aria-label', 'Pause replay')
  timer = setInterval(() => {
    show(frames.indexOf(current) + 1)
    if (current === frames.at(-1)) stop()
  }, 2600)
}
$('range').oninput = (e) => {
  stop()
  if (inTimeline) timeline.scrub(+e.target.value)
  else if (storyMode && chapter) scene(+e.target.value)
  else if (frames.length) show(+e.target.value)
}
$('latest').onclick = () => {
  stop()
  if (inTimeline) timeline.open()
  else if (storyMode && chapter) scene((moment + 1) % chapter.events.length)
  else if (frames.length) show(frames.length - 1)
}
// A short everyday line from the status file, or nothing; plains reads a list of them.
function plain(v) {
  return typeof v === 'string' && v.trim() && v.length < 120 ? v.trim() : null
}
const plains = (v) => (Array.isArray(v) ? v : [v]).map(plain).filter(Boolean).slice(0, 3)
async function refresh() {
  try {
    const j = await json('status'),
      t = Date.parse(j.heartbeat_utc)
    if (
      j.schema !== 'omnifold-status/3' ||
      !Number.isFinite(t) ||
      t > Date.now() + 300000 ||
      !(j.heartbeat_interval_min > 0) ||
      !Array.isArray(j.hierarchy)
    )
      throw Error()
    for (const a of j.hierarchy) if (a) (a.name = renamed(a.name)), (a.controlled_by = renamed(a.controlled_by))
    campaigns = (Array.isArray(j.campaigns) ? j.campaigns : [])
      .concat(owner ? owner.panels(j) : [])
      .filter(
        (c) => c && typeof c.name === 'string' && typeof c.now === 'string' && Array.isArray(c.steps),
      )
    if (!owner) campaigns = campaigns.filter(forVisitors)
    campaigns = campaigns.map(inWords).map((c) => ({ ...c, title: campaignTitle(c), steps: inOrder(c.steps) }))
    const agents = {}, readings = new Map()
    // Visitors see only an agent's plain to-dos (done, now, next), written for someone who
    // knows AI only from chatbots. An agent without them shows just its role, never the working notes.
    work = {}
    for (const a of j.hierarchy)
      if (a && typeof a.name === 'string')
        work[a.name] = { now: plain(a.plain), done: plains(a.plain_done), next: plains(a.plain_next) }
    for (const a of j.hierarchy) {
      if (
        ensureRole(a.name) &&
        a.name !== 'project' &&
        ['running', 'paused'].includes(a.state)
      ) {
        agents[a.name] = [a.controlled_by, a.state]
        const style = fresh(j.heartbeat_utc) && publicStyle(a.activity)
        if (style) readings.set(a.name, style)
        // A new agent the page has no description for can bring its own plain name and role.
        if (roles[a.name].auto) {
          roles[a.name][2] = plain(a.plain_name) || roles[a.name][2]
          roles[a.name][3] = plain(a.plain_role) || roles[a.name][3]
        }
      }
    }
    if (
      !Object.keys(agents).length ||
      new Set(Object.keys(agents).map(label)).size !==
        Object.keys(agents).length
    )
      throw Error()
    if (
      !owner && latest &&
      !offline &&
      latest.time === j.heartbeat_utc &&
      JSON.stringify([...readings]) === JSON.stringify([...activity]) &&
      JSON.stringify(agents) === JSON.stringify(latest.agents) &&
      Date.now() - t < j.heartbeat_interval_min * 120000
    )
      return
    activity = readings
    // Follow the newest check-in when the map was showing the newest frame.
    following = !current || current === latest || current === frames.at(-1)
    if (latest && !latest.rev) frames.pop()
    latest = {
      agents,
      time: j.heartbeat_utc,
      interval: j.heartbeat_interval_min,
    }
    if (
      frames.at(-1)?.time === latest.time &&
      JSON.stringify(frames.at(-1).agents) === JSON.stringify(agents)
    ) {
      latest = frames.at(-1)
      latest.interval = j.heartbeat_interval_min
    } else frames.push(latest)
    offline = false
  } catch {
    offline = true
    if (latest && !fresh(latest.time)) activity = new Map()
  }
  renderConnection()
}
function renderConnection() {
  timeline.update(frames, offline)
  summary()
  if (inTimeline) return
  if (storyMode) return
  if (!frames.length) {
    $('inspector').replaceChildren(
      el('p', 'Check-ins unavailable.'),
      button('Browse investigations', () => openStory('question'), 'cta'),
    )
    return
  }
  if (
    !current ||
    !frames.includes(current) ||
    following ||
    current === latest ||
    current === frames.at(-1)
  )
    show(frames.length - 1)
  following = false
}
let scale = 1,
  dx = 0,
  dy = 0
const space = $('space'),
  world = $('world')
function transform() {
  const limitX = (world.offsetWidth * scale) / 2,
    limitY = (world.offsetHeight * scale) / 2
  dx = Math.max(-limitX, Math.min(limitX, dx))
  dy = Math.max(-limitY, Math.min(limitY, dy))
  world.style.transform =
    'translate(-50%,-50%) translate(' +
    dx +
    'px,' +
    dy +
    'px) scale(' +
    scale +
    ')'
  if (bubble) place()
}
function fit() {
  scale = Math.min(1, space.clientWidth / world.offsetWidth)
  dx = dy = 0
  transform()
}
function zoom(factor, x, y) {
  const rect = world.getBoundingClientRect()
  const next = Math.min(3, Math.max(0.45, scale * factor))
  if (x != null) {
    dx += (x - rect.left - rect.width / 2) * (1 - next / scale)
    dy += (y - rect.top - rect.height / 2) * (1 - next / scale)
  }
  scale = next
  transform()
}
$('fit').onclick = fit
$('plus').onclick = () => zoom(1.25)
$('minus').onclick = () => zoom(0.8)
space.onwheel = (e) => {
  if (innerWidth <= 960 && !e.ctrlKey) return
  e.preventDefault()
  zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY)
}
const pointers = new Map()
const distance = () => {
  const [a, b] = pointers.values()
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
let moved = 0
space.onpointerdown = (e) => {
  if (!pointers.size) moved = 0
  pointers.set(e.pointerId, e)
}
space.onpointermove = (e) => {
  const p = pointers.get(e.pointerId)
  if (!p) return
  const d = pointers.size === 2 ? distance() : 0
  pointers.set(e.pointerId, e)
  // On touch screens up to tablet width, one finger scrolls the page up and down; sideways drags still move the map.
  const x = e.clientX - p.clientX,
    y = e.pointerType === 'touch' && innerWidth <= 960 && pointers.size === 1 ? 0 : e.clientY - p.clientY
  moved += Math.hypot(x, y)
  if (moved < 4) return
  space.setPointerCapture(e.pointerId)
  if (d) zoom(distance() / d)
  else {
    dx += x
    dy += y
    transform()
  }
}
space.onpointerup = space.onpointercancel = (e) => pointers.delete(e.pointerId)
space.addEventListener('click', (e) => {
  if (bubble && pop() && moved <= 4 && !e.target.closest('.node')) shut()
})
space.addEventListener(
  'click',
  (e) => {
    if (e.detail && moved > 4) e.stopPropagation()
  },
  true,
)
window.addEventListener('resize', () => {
  fit()
  if (!storyMode && !inTimeline && current && $('nodes').querySelector('.auto')) draw()
  place()
  if (!storyMode && !inTimeline && current) updateBars(frames.indexOf(current))
})
wide.onchange = () => {
  document.body.classList.toggle('wide-now', pop() && !$('digest').hidden)
  if (!storyMode && !inTimeline && current) draw(), inspector()
}
let inTimeline = false,
  storyMode = false,
  chapters = [],
  chapter,
  moment = 0,
  person = null
// Joseph is gold; agents stay neutral and are told apart by icon and label.
const hue = (name) =>
  chapter.people.includes(name)
    ? /joseph/i.test(name)
      ? '#fedd4d'
      : '#9cacbf'
    : '#91c5ff'
const date = (n) =>
  n.date
    ? new Date(n.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Overview'
const ledes = {
  network: owner
    ? 'Joseph Bailey leads these AI agents on neutrino research, around the clock. Each circle is one agent.'
    : '',
  stories: 'Real examples from the agents’ records.',
  timeline: 'Every change to the research code since April.',
}
// Why each story matters, in one line. It replaces the lede while the
// story is open; a title not listed here keeps the general lede for stories.
const whys = {
  'The pion mass': 'The code used the wrong particle mass. Did it change the result?',
  'Hidden bias': 'A result can look right overall and still be wrong in the details.',
  'A hidden signal': 'Can the method find a signal hidden on purpose?',
  'Testing the tests': 'Would the checks notice if the code were broken?',
  'Beam intensity': 'The result looked too certain. A missing factor was why.',
}
new IntersectionObserver((seen) =>
  $('pulse').classList.toggle('away', !seen.at(-1).isIntersecting),
).observe($('pulse'))
// Says plainly whether the map shows the newest check-in or an older one.
function markTime() {
  const chip = $('pulse').querySelector('.live'),
    now = latest || frames.at(-1),
    past = !storyMode && !inTimeline && current && now && !current.tasks && current.time !== now.time
  mapMode()
  $('map').classList.toggle('past', !!past)
  $('pulse').classList.toggle('past', !!past)
  $('figures').classList.toggle('past', !!past || mapState !== 'live')
  if (!chip) return
  chip.dataset.label ??= chip.textContent
  if (agentMap && document.body.classList.contains('particles')) return markMode(chip)
  chip.classList.toggle('past', !!past)
  chip.textContent = past
    ? 'Replay · ' + day(current.time) + ' ' + current.time.slice(11, 16) + ' UTC'
    : chip.dataset.label
}
// The map of agents and their messages (particles.js). It shows the last 24 hours from replay.json. An older
// check-in opened by its link, or a missing replay file, shows the drawn map of who reports to whom.
// Until that file is here, or known to be missing (mapDue), neither map shows, so one never flashes by before the other.
let agentMap = null, replay = null, mapState = 'live', mapDue = false
function mapMode() {
  const on = (!!agentMap || mapDue) && !storyMode && !inTimeline && (!current || !latest || current === latest)
  if (document.body.classList.contains('particles') === on) return
  document.body.classList.toggle('particles', on)
  agentMap?.show(on)
  if (!on && undrawn && !storyMode && !inTimeline && current) draw()
}
// Live at the newest moment, otherwise what the map is doing. The update time beside it stays as it is.
function markMode(chip) {
  const old = Date.now() - (replay.start + replay.end) * 1000 > 7200000
  chip.classList.remove('past', 'paused')
  // One clock at a time: in a replay the time of the last update steps aside for the moment being shown.
  $('pulse').classList.toggle('replaying', mapState !== 'live')
  if (mapState === 'live') chip.textContent = old && chip.dataset.label === 'Live' ? 'Latest' : chip.dataset.label
  else {
    chip.textContent = mapState
    chip.classList.add(mapState === 'Replay paused' ? 'paused' : 'past')
  }
  agentMap?.word(old || chip.dataset.label !== 'Live' ? 'Latest' : 'Live')
}
// The first day the replay holds, in Pacific time.
const REPLAY_FROM = '2026-12-07'
// Two pairs of agents have names that are easy to mix up. Visitors see a clearer one; the signed-in page keeps the working names.
const CLEARER = { 'Code review': 'Code auditor', 'Director assistant': 'Results assistant' }
const clearer = (name) => (!owner && CLEARER[name]) || name
// Messages were not yet kept for every agent in the first days.
const COMPLETE_FROM = Date.parse('2026-12-14T08:00Z') / 1000
let recent = null, past = null
// Older days are fetched only when the timeline needs them.
async function olderDays() {
  if (!past || recent.start > past.start + past.end) past = await json('replay-past')
  return (replay = joinPast(past, recent))
}
function openMap(data) {
  if (data?.schema !== 'omnifold-replay/1') throw Error('No replay')
  const big = document.body.classList.contains('immersive')
  agentMap?.close()
  replay = recent = data
  figures()
  const find = (name) => Object.keys(latest?.agents || {}).find((id) => label(id) === name)
  agentMap = particleMap($('pm'), data, {
    big,
    older: olderDays,
    partial: COMPLETE_FROM,
    mode(state) {
      mapState = state
      markTime()
    },
    memory: !!owner,
    name: clearer,
    lights: (on) => document.body.classList.toggle('lights', on),
    left: () => document.querySelectorAll('#camps .on-map').forEach((b) => b.classList.remove('on-map')),
    role: (name) => (name === 'Joseph' ? roles.project[3] : roles[find(name)]?.[3]),
    // What an agent is doing now and who it works with; signed in, also the owner's details.
    details(box, name, pick) {
      const id = name === 'Joseph' ? 'project' : find(name)
      if (!id) return
      if (owner && id !== 'project') {
        const head = el('div', null, 'bhead')
        head.append(el('h2', label(id)))
        box.append(head, el('p', roles[id][3], 'brole'))
        owner.agent(box, id)
      }
      const items = work[id] ? tasks(work[id]) : []
      for (const [kind, title] of [['now', 'Now'], ['next', 'Next'], ['done', 'Done']]) {
        const list = items.filter((x) => x[0] === kind)
        if (!list.length) continue
        const ul = el('ul', null, 'tasks')
        ul.append(...list.map(([, t]) => el('li', t, kind)))
        box.append(el('h3', title), ul)
      }
      if (id === 'project' && !owner) {
        const home = el('a', 'Joseph’s homepage →', 'p-home')
        home.href = '/'
        box.append(home)
      }
      const people = (title, ids) => {
        if (!ids.length) return
        const row = el('div', null, 'bpeople')
        row.append(el('small', title), ...ids.map((k) => {
          const b = button(k === 'project' ? 'Joseph' : clearer(label(k)), () => pick(k === 'project' ? 'Joseph' : label(k)), 'chip')
          b.style.setProperty('--c', colors(k))
          return b
        }))
        box.append(row)
      }
      const boss = latest.agents[id]?.[0]
      if (boss) people('Reports to', [latest.agents[boss] ? boss : 'project'])
      const team = Object.keys(latest.agents).filter((k) => (latest.agents[latest.agents[k][0]] ? latest.agents[k][0] : 'project') === id && k !== id)
      people((id === 'project' ? 'Directs ' : 'Leads ') + team.length, team)
    },
  })
}
// While the page stays open at the newest moment, it takes up newer data by itself.
async function renewMap() {
  if (owner || snapshots || !agentMap?.idle() || !document.body.classList.contains('particles')) return
  const data = await json('replay').catch(() => null)
  if (!data || data.start + data.end <= replay.start + replay.end || !agentMap.idle()) return
  recent = data
  figures()
  const next = agentMap.all ? await olderDays().catch(() => null) : (replay = data)
  if (next) agentMap.take(next)
}
function changeView(active) {
  if (active !== 'network') $('legend').classList.remove('measured')
  inTimeline = active === 'timeline'
  storyMode = active === 'stories'
  $('timeline').setAttribute('aria-pressed', inTimeline)
  $('stories').setAttribute('aria-pressed', storyMode)
  $('network').setAttribute('aria-pressed', active === 'network')
  $('calendar').hidden = !inTimeline
  $('topics').hidden = !storyMode
  $('pulse').hidden = $('digest').hidden = active !== 'network'
  figures()
  // Stories shows each one as a short row of panels, not the lane map.
  if (owner) $('attention').hidden = active !== 'network'
  $('map').hidden = storyMode
  $('comic').hidden = $('storyRecord').hidden = !storyMode
  // Visitors' Now view opens on the numbers, with no line above them.
  $('lede').textContent = ledes[active] ?? ledes.network
  $('lede').hidden = !$('lede').textContent
  $('map').classList.toggle('chronicle', inTimeline)
  $('map').classList.toggle('story', storyMode)
  if (!inTimeline) {
    $('axisLabels').replaceChildren()
    $('map').classList.remove('team')
  }
  stop()
  markTime()
  document.body.classList.toggle('wide-now', pop() && active === 'network')
  place()
}
// Dates read month first everywhere on the page, like "Dec 23".
const day = (v) =>
  new Date(v).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
// Campaigns and the update time read in Joseph's own time zone, Pacific. A date without a
// time is that calendar day. The replay and the commit strip stay in UTC, and say so.
const PT = 'America/Los_Angeles'
// Midnight Pacific time at the start of a calendar day, in seconds.
const ptMidnight = (key) => {
  const t = Date.parse(key + 'T08:00Z')
  return t / 1000 - 3600 * new Date(t).toLocaleString('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: PT })
}
const ptDay = (v) =>
  new Date(v).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(v) ? 'UTC' : PT,
  })
const ptClock = (v) => new Date(v).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: PT })
const ownerCampaigns = new Set(['Infrastructure', 'Agent access', 'Restricted storage'])
// The strip describes the latest check-in even during replay.
function summary() {
  const now = latest || frames.at(-1)
  if (!now || now.tasks) return
  // A late update is no fault, so it reads in gray as how long ago it was, not as a warning.
  const late = offline ? 0 : lateHours(now.time, now.interval)
  const live = el(
    'span',
    offline ? 'Offline' : late ? lateWords(late) : 'Live',
    'live' + (offline ? ' off' : late ? ' late' : ''),
  )
  const count = Object.values(now.agents).filter((a) => a[1] === 'running').length
  const parts = [
    live,
    ...(late ? [] : [el('span', 'Updated ' + ptClock(now.time) + ' Pacific', 'now')]),
    // Visitors read the agent count in the big numbers above.
    ...(owner ? [el('span', count + '/' + Object.keys(now.agents).length + ' agents active', 'now count')] : []),
    // Shown while the live map repeats the messages of the hour before the update. Visitors read it in the key under the map.
    ...(owner ? [el('span', 'Moving lights: messages from the hour before', 'now lights-note')] : []),
  ]
  $('pulse').replaceChildren(...parts)
  figures()
  markTime()
  campaignCards()
}
// The big numbers visitors see first. Each is counted from the page's own data files, so it stays true by itself:
// agents from the last check-in, messages from the 24 hours up to the last update of replay.json, code changes from
// the commit archive. A number whose file is missing is left out, never guessed. ANALYZED is a settled fact.
const ANALYZED = ['4.1 million', 'neutrino collisions analyzed']
let codeChanges = null
// Settled: the file has arrived or is known to be missing. Until then the number's place stays empty.
const settled = { analyzed: true }
function figures() {
  const box = $('figures')
  if (owner) return
  const put = (key, value, label) => {
    const tile = $('fig-' + key)
    if (value) {
      tile.querySelector('dd').textContent = value
      tile.querySelector('dt').replaceChildren(...label)
    }
    tile.hidden = !value && settled[key]
    tile.classList.toggle('wait', !value)
  }
  const n = (v) => (v > 0 ? v.toLocaleString('en-US') : null)
  const now = latest
  const all = now ? Object.keys(now.agents).length : 0
  // "Now" needs a check-in from the last two hours. After that the count belongs to the last update,
  // which a phone says in fewer words, because the update's time stands right under the numbers.
  const live = !!now && !offline && fresh(now.time)
  const active = el('span', ', ')
  if (now) active.append(el('b', running(now) + (live ? ' active now' : narrow.matches ? ' were active' : ' active at last update'), live ? 'on' : ''))
  put('agents', n(all), ['AI agents', active])
  let sent = 0
  if (recent) for (const list of [recent.messages, recent.joseph || []]) for (const m of list) if (m[0] > recent.end - 86400) sent++
  put('messages', n(sent), ['messages in 24 hours'])
  // Four numbers share one row on a phone, so the longest and its label are written short there.
  put('analyzed', narrow.matches ? ANALYZED[0].replace(' million', 'M') : ANALYZED[0], [narrow.matches ? ANALYZED[1].replace(' analyzed', '') : ANALYZED[1]])
  const since = codeChanges && new Date(codeChanges.since)
  put('changes', n(codeChanges?.total), since ? ['code changes since ' + since.toLocaleString('en-US', { month: 'long', timeZone: 'UTC', ...(since.getUTCFullYear() === new Date().getUTCFullYear() ? {} : { year: 'numeric' }) })] : [])
  box.hidden = storyMode || inTimeline
}
// Joseph's own steps start with his name ("Joseph chooses the estimator"); they are drawn in gold.
const isJosephs = (s) => /^Joseph\b/.test(s.label)
const stepClass = (s) => 's-' + s.state + (isJosephs(s) ? ' josephs' : '')
// The circle for one step. It is decoration: the words beside it say the same.
function stepMark(s) {
  const m = el('i', null, 'mark ' + stepClass(s))
  m.setAttribute('aria-hidden', 'true')
  const name = isJosephs(s) ? 'human' : { done: 'check', failed: 'cross' }[s.state]
  if (name) m.innerHTML = icon(name)
  return m
}
// What has ended comes first, then what is running, then what is still to do; within each, the order of the
// status file. A plan changes on the way, so there a finished step can stand behind an open one.
const inOrder = (steps) => {
  const rank = (s) => ({ done: 0, failed: 0, running: 1 })[s.state] ?? 2
  return [...steps].sort((a, b) => rank(a) - rank(b))
}
// Names for visitors new to the research, by the name in the status file. A campaign can bring its own
// as "plain"; without either, and on the signed-in page, it shows its working name.
const TITLES = {
  'Estimator choice': 'Choosing a better method',
  'Note and version 1': 'Version 1 and write-up',
  'Proton multiplicity': 'Counting protons',
  'Unbinned release': 'Public data files',
  'Missed-event test at 139.57 MeV': 'Collisions the detector misses',
  'Simpler repository': 'Cleaning up our code',
  'Another generator comparison': 'Testing another theory',
}
const campaignTitle = (c) => (owner ? c.name : plain(c.plain) || TITLES[c.name] || c.name)
// Plain words for the steps, by the label in the status file. Each entry matches a whole label, so a label the
// agents change shows as they wrote it, never an old translation of it. The signed-in page keeps the working labels.
const WORDS = new Map(Object.entries({
  // Version 2 of the results
  'Systematic variations, main set': 'Repeat the analysis with changed assumptions',
  'Acceptance checks on the finished sets': 'Check the finished runs',
  'Statistical replicas': 'Measure the effect of chance with 2,000 repeats',
  'Detector response set': 'Test how much detector errors could matter',
  'Rerun of the running-period set': 'Redo the runs that compare data-taking periods',
  'Assemble the results and merge them': 'Put the results together',
  'Text of the write-up': 'Write up the results',
  'Follow-up figures, last checks and finished text on main': 'Finish the figures, checks and text',
  'Version 2 ready for release: text, files and checks': 'Get version 2 ready to release',
  'Release of version 2': 'Release version 2',
  'Copy the 62 input files to safe storage': 'Copy the files to safe storage',
  'Update the text of the write-up': 'Update the write-up',
  // Estimator choice
  'Stability test of the first fix': 'Test if the first fix gives steady results',
  'Trial run with the new job layout': 'Try a new way to split up the work',
  'Stability test, second try': 'Test the first fix again',
  'Pass or fail for the first fix': 'See if the first fix passed',
  'Trial on real data, if it passes': 'If it passes, try it on real data',
  'Test of the second fix': 'Test the second fix',
  'Code for the third and fourth candidates': 'Write the code for the third and fourth fixes',
  'Trial runs of the third and fourth candidates': 'Do short trials of the third and fourth fixes',
  'Joseph chooses the estimator': 'Joseph chooses the method',
  'Stability test, third try': 'Test the first fix, third try',
  'List the ideas for a second round, with prices': 'List new ideas to try',
  'First two tries of the stability test': 'Test the first fix, first two tries',
  'Test the second, third and fourth fixes': 'Test three more fixes',
  'Try four ideas in quick tests': 'Try four new ideas',
  "Find the weakest of the method's three parts": "Find the method's weakest part",
  'Test larger trees and two other variants': 'Test three other versions',
  'Pre-test the number of protons as an input': 'See if counting protons helps',
  'Joseph chooses the final estimator': 'Joseph chooses the method',
  "Check whether the method's settings matter": 'Check if the settings matter',
  // Note and version 1
  'Sign-offs and funding text': 'Get sign-offs and add the funding statement',
  'Joseph publishes the data record and posts the write-up': 'Joseph publishes the data and the write-up',
  'Clean-up of the write-up after the release': 'Tidy the write-up after the release',
  'Measure the last two corrections': 'Measure the last two corrections',
  'Correct the write-up': 'Correct the write-up',
  'Update the shared version': 'Update the shared copy',
  'Choose the best ideas for clearer figures': 'Choose ideas for clearer figures',
  'Have three fresh readers look at every figure': 'Let three new readers judge every figure',
  'Joseph picks figures, old and new side by side': 'Joseph picks the figures',
  'Put the chosen figures into the write-up': 'Add the chosen figures',
  // Proton multiplicity
  'Build the data-check code': 'Write a program to check the data',
  'Fix the matching of events and review it': 'Fix how the program matches events',
  'Full run, if the first test passes': 'If the first test passes, do the full run',
  'Write the plan': 'Write the plan',
  'Check that the proton data are usable': 'Check if the data are good enough',
  'Pion yes or no: plan and price': 'Plan a test for another particle, the pion',
  'Rules for the small test': 'Set the rules for a small test',
  'Small test of protons and pions together': 'Test both particles together',
  'Joseph decides if the paper reports it': 'Joseph decides if we report it',
  // Unbinned release
  'Write up the ways to release it': 'List the ways to release the files',
  'Make the 2,000 statistical replicas': 'Measure the effect of chance with 2,000 repeats',
  'Redo the running-period set': 'Redo the runs that compare data-taking periods',
  'Make the detector-response set': 'Test how much detector errors could matter',
  'Check every set': 'Check all the results once more',
  'Copy the files to safe storage and verify the copies': 'Copy the files to safe storage and check them',
  'Joseph rehearses the upload on a test site': 'Joseph rehearses the upload',
  'Rule for the uncertainties in new bins': 'Set the rule for the uncertainties',
  'Joseph uploads the weights as private drafts': 'Joseph uploads the files privately',
  "New run in 2D, every event's weight saved": 'Run a simpler version of the analysis',
  "Plan the package, tested from a user's side": 'Plan what users will download',
  'Pack and check the files, with instructions': 'Pack the files with instructions',
  'Joseph adds the guide and the small files': 'Joseph adds the guide',
  'Calculate how our results are correlated': 'Work out how the results are linked',
  "Use MINERvA's pT edges in the weights program": 'Try grouping the data like MINERvA',
  'Joseph approves and publishes the release': 'Joseph publishes the files',
  // Missed-event test
  'Write the plan and the rules for reading it': 'Write the plan and how to judge the result',
  'First run: a short trial at NERSC': 'Do a short trial on the supercomputer',
  'Main run: the other 81 parts': 'Run the other 81 parts',
  'Second part: the uncertainties': 'Second part: 67 changes to the simulation',
  'Result': 'Read the result',
  // Energy result
  'Check two finished sets of results': 'Check two sets of results',
  'Combine the 2,000 repeat results': 'Combine the 2,000 repeats',
  'Repeat the earlier test run': 'Repeat the earlier test run',
  'Check the installed software': 'Check the software',
  // Simpler repository
  'Draft the two front pages and a clean branch': 'Draft new front pages',
  'Joseph reads the new front pages': 'Joseph reads the front pages',
  'Put the new front pages online': 'Put the front pages online',
  'Try: what breaks without the 3D program?': 'Try removing an old program',
  'Check it, and try it with a newcomer': 'Let a new agent try it out',
  'List of all unfolding programs': 'List the programs still needed',
  'First use, on the proton work': 'Try the shared programs',
  'Improve the pages a newcomer opens first': 'Improve the starting pages',
  'Publish the clean branch': 'Publish the tidy copy',
  'Move to one folder, unused programs taken away': 'Remove unused programs',
  'Improve the other pages it links to': 'Improve the other pages',
  'One program for results in 2D to 5D': 'Merge programs into one',
  // Another generator comparison
  'Compare its published curves': 'Check its predictions',
  'Make new simulated samples': 'Simulate new collisions',
  'Finish and check all comparisons': 'Have a second agent check it',
  'Prepare the pages': 'Write it up',
}))
// Visitors read only wording made for them: a step's own "plain" or its entry above, a project's own "plain_about" or
// its line in PITCH below. A step without words keeps its circle and no more; a project without an opening line isn't
// shown (forVisitors). So the agents' working notes never reach the public page, whatever an update brings.
const brief = (v, most) => { const line = plain(v); return line && line.length <= most ? line : null }
const stepWords = (s) => brief(s.plain, 48) || WORDS.get(s.label) || null
const inWords = (c) => (owner ? c : { ...c, steps: c.steps.map((s) => {
  const words = stepWords(s)
  return { ...s, told: !!words, label: words || (isJosephs(s) ? 'Joseph' : '') }
}) })
// The public page's opening line for each project, and up to three figures. The figures are fixed facts from the
// research records (events in the analysis, runs made, versions built), so they don't age between updates.
const PITCH = {
  'Version 2 of the results': ["Trillions of neutrinos pass through you every second, and almost none ever hit anything. We measure what happens when one does. Version 2 is the corrected result.",
    ANALYZED, ['2,000', 'repeats of the analysis']],
  'Estimator choice': ['Every detector blurs what it sees, and machine learning sharpens the picture. The agents build better versions of that method and try hard to break each one.',
    ['4', 'new versions built'], ['200', 'runs to test one of them']],
  'Note and version 1': ['Our first results, and the full story of how we got them.', ANALYZED, ['12', 'data-taking periods']],
  'Energy result': ['When a neutrino hits an atom, how much of its energy ends up where our detector can see it?', ['2,000', 'repeats of the analysis']],
  'Proton multiplicity': ["A collision can knock protons loose. We're finding out if we can count them, which would give us something new to measure.",
    ['483,000', 'simulated collisions checked']],
  'Unbinned release': ['We plan to share the data behind our results, so any physicist can explore it their own way.', ['2,000', 'repeats of the analysis']],
  'Missed-event test at 139.57 MeV': ['Some collisions slip past the detector. We tested how well we can correct for the ones it never saw.',
    ['89', 'runs on a supercomputer'], ['67', 'changes to the simulation']],
  // Files in the public research repository when this project started, 27 December 2026.
  'Simpler repository': ['The agents are tidying up, so anyone can check our work.', ['59,000', 'files when it started']],
  'Another generator comparison': ['Can another theory predict what neutrinos really do?', ['5', 'simulations tested before it']],
}
const opening = (c) => brief(c.plain_about, 100) || PITCH[c.name]?.[0] || null
const forVisitors = (c) => !ownerCampaigns.has(c.name) && !!opening(c) && !!(PITCH[c.name] || plain(c.plain))
// Signed in, a finished campaign can be taken off the list and put back, for all of Joseph's devices. The sign-in service
// keeps a number made from its name and its count of steps, never the name; with a new step the campaign shows again.
const REMOVED = 'removed-campaigns' // the list one device kept for itself until 2026-12-26; sent once, then deleted
const KEEPS = !!owner && location.origin === 'https://josephrbailey.com'
let removed = new Set(), removedKnown = !KEEPS, showRemoved = false, unsaved = null
const pressed = new Map() // presses the service's list doesn't show yet: it can lag by a minute or more
const removeKey = (c) => [...c.name + '|' + c.steps.length].reduce((h, x) => (h * 31 + x.codePointAt(0)) | 0, 7)
const isFinished = (c) => c.steps.length > 0 && c.steps.every((s) => s.state === 'done')
const isRemoved = (c) => !!owner && isFinished(c) && removed.has(removeKey(c))
async function removedCall(body) {
  const r = await fetch(SIGN_IN + '/api/removed', {
    credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout?.(8000),
    ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  })
  if (!r.ok) throw new Error('removed: HTTP ' + r.status)
  return r.json()
}
async function saveRemoved(key, on) {
  await removedCall({ key, on })
  pressed.set(key, { on, at: Date.now() })
  removed[on ? 'add' : 'delete'](key)
}
async function loadRemoved() {
  if (!KEEPS) return
  try {
    let old = null
    try {
      old = JSON.parse(localStorage.getItem(REMOVED))
    } catch { /* storage off or unreadable: nothing to carry over */ }
    if (Array.isArray(old)) {
      for (const key of old) if (Number.isInteger(key)) await saveRemoved(key, true)
      localStorage.removeItem(REMOVED)
    }
    const list = new Set((await removedCall()).removed)
    for (const [key, p] of pressed)
      if (list.has(key) === p.on || Date.now() - p.at > 120000) pressed.delete(key)
      else list[p.on ? 'add' : 'delete'](key)
    removed = list
  } catch { /* not available: what was known stays, and at first every campaign shows */ }
  removedKnown = true
  if (campaigns.length) campaignCards()
}
async function removeCampaign(c, on, b) {
  b.disabled = true
  unsaved = null
  try {
    await saveRemoved(removeKey(c), on)
  } catch {
    unsaved = c.name
  }
  if (!campaigns.some(isRemoved)) showRemoved = false
  campaignCards()
  const card = unsaved && [...$('camps').children].find((d) => d.dataset.name === c.name)
  const next = card?.querySelector('.removal button') || $('campsBox').querySelector('.removed button') || $('camps').querySelector('summary')
  next?.focus()
}
// One lane per campaign: its steps in order, evenly spaced because most have no date. On tap, the
// steps by name, what it waits on and why its date moved.
function campaignCards() {
  $('campsBox').hidden = !campaigns.length
  $('campsBox').querySelector('h2').textContent = owner ? 'Campaigns' : "What they're working on"
  $('campsBox').classList.toggle('compact', !owner)
  const open = new Set([...$('camps').querySelectorAll('details[open]')].map((d) => d.dataset.name))
  const date = (v) => (Number.isFinite(Date.parse(v)) ? ptDay(v) : '')
  // Every date of an open project is an estimate and reads "about": the date we expect and, below it, the latest one.
  // Once the expected date has passed, the card says so. A date without a time lasts until that day is over in Pacific time.
  const ends = (c, finished) => {
    const likely = date(c.expected_utc), latest = date(c.end_utc)
    const passed = likely && Date.parse(c.expected_utc) + (c.expected_utc.length === 10 ? 32 * 3600000 : 0) < Date.now()
    const box = el('small', null, 'end')
    if (finished) box.append('Complete')
    else if (!likely && !latest) box.append('No end date yet')
    else {
      box.append(el('span', (!likely ? 'About ' : passed ? 'Was expected about ' : 'Expected about ') + (likely || latest)))
      if (likely && latest && (passed || latest !== likely)) {
        const [m1] = likely.split(' '), [m2, d2] = latest.split(' ')
        // One short line for the public side column, which has no room for two until the card is open.
        const short = passed ? 'Late, about ' + latest : 'About ' + likely + '–' + (m1 === m2 ? d2 : latest)
        box.append(' ', el('span', 'Latest about ' + latest), el('span', short, 'brief'))
        box.classList.add('two')
      }
    }
    return box
  }
  const key = $('campsBox').querySelector('.note')
  if (!key.childElementCount)
    key.replaceChildren(
      ...[['done', 'Done'], ['running', 'Running'], ['failed', 'Failed'], ['next', 'To do'], ['next', 'Joseph']].map(
        ([state, label]) => {
          const item = el('span')
          item.append(stepMark({ state, label }), label)
          return item
        },
      ),
    )
  // What each project is about, for visitors new to the research. Wording by the director, 2026-12-24: ask before changing it.
  const ABOUT = {
    'Version 2 of the results': 'The next version of our measurement of how often neutrinos interact with matter, recalculated with the correct pion mass.',
    'Estimator choice': "Machine learning corrects our data for the effects of the detector. We're testing improved versions of that method, to choose one for future results.",
    'Note and version 1': 'The first version of the results, and the technical write-up that explains them.',
    'Energy result': 'How often do neutrinos pass on a given amount of energy that our detector can see? This result is being redone with the correct pion mass.',
    'Proton multiplicity': 'Can the number of protons in a collision be measured as a new quantity?',
    'Unbinned release': 'Planned data files that would let other physicists choose their own bins when they use the results.',
    'Missed-event test at 139.57 MeV': 'The detector misses some events. This tests how much the correction for them depends on the simulation used.',
  }
  // Every lane shares one column width, so a longer lane means more steps.
  $('camps').style.setProperty('--cols', Math.max(1, ...campaigns.map((c) => c.steps.length)))
  $('camps').replaceChildren(
    ...campaigns.filter((c) => (removedKnown || !isFinished(c)) && (showRemoved || !isRemoved(c))).map((c) => {
      const box = el('details', null, 'camp')
      box.dataset.name = c.name
      box.open = open.has(c.name)
      const head = el('summary')
      const done = c.steps.filter((s) => s.state === 'done').length
      const failed = c.steps.filter((s) => s.state === 'failed').length
      const lane = el('span', null, 'lane')
      lane.setAttribute('aria-hidden', 'true')
      lane.append(
        ...c.steps.map((s) => {
          const cell = el('span', null, stepClass(s))
          cell.append(stepMark(s))
          return cell
        }),
      )
      const failedStep = c.steps.find((s) => s.state === 'failed')
      const running = c.steps.find((s) => s.state === 'running' && s.told) || c.steps.find((s) => s.state === 'running')
      const next = c.steps.find((s) => s.state === 'next')
      const step = running || failedStep || next
      const finished = isFinished(c)
      const caption = step && !owner && !step.told ? (running ? 'In progress' : failedStep ? 'A step failed' : 'More to come')
        : step ? (running ? 'Now: ' : failedStep ? 'Failed: ' : 'Next: ') + step.label
        : finished ? 'All steps done' : 'No update yet'
      head.append(
        el('b', c.title),
        ends(c, finished),
        ...(c.steps.length ? [lane] : []),
        el('span', caption, 'step' + (step && step === failedStep ? ' bad' : '')),
        el('small', done + ' of ' + c.steps.length + (owner ? '' : ' done') + (failed ? ', ' + failed + ' failed' : ''), 'count' + (failed ? ' bad' : '')),
      )
      // Opening a project lights up its agents on the map. Messages carry no project, so the button promises no more than that.
      const crew = () => (agentMap ? (c.agents || []).map((name) => agentMap.A.findIndex((a) => a.name === name)).filter((i) => i >= 0) : [])
      const light = (on) => {
        if (!agentMap || !document.body.classList.contains('particles')) return
        document.querySelectorAll('#camps .on-map').forEach((b) => b.classList.remove('on-map'))
        box.classList.toggle('on-map', on)
        agentMap.team(on ? c.title : null, crew())
      }
      head.onclick = () => {
        if (!box.open && crew().length) light(true)
        else if (agentMap?.crew === c.title) light(false)
      }
      box.classList.toggle('on-map', !!agentMap && agentMap.crew === c.title)
      const who = el('div', null, 'crew')
      if (c.agents?.length) {
        who.append(el('p', owner ? 'Agents: ' + c.agents.join(', ') : c.agents.length + ' AI agents work on this'), button('Replay their messages', () => {
          light(true)
          agentMap?.replay()
          if ($('pm').getBoundingClientRect().top < -80) $('pm').scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
        }), el('small', 'All messages between these agents, whatever they were about'))
      }
      const list = el('ol')
      for (const s of owner ? c.steps : c.steps.filter((s) => s.told)) {
        const li = el('li', null, stepClass(s))
        const on = date(s.on_utc)
        li.append(
          stepMark(s),
          el('span', s.label),
          el('small', { done: 'Done ' + on, failed: 'Failed ' + on, running: 'In progress' + (on && owner ? ', about ' + on : '') }[s.state] || (on ? 'About ' + on : '')),
        )
        // The empty circle of a step without a date has no words beside it.
        if (s.state === 'next' && !on) li.append(el('span', 'To do', 'unseen'))
        if (owner && s.note) li.append(el('span', s.note, 'why'))
        list.append(li)
      }
      // Visitors get the idea, the figures and the steps. The status lines, notes and dates behind them are for the signed-in page.
      const figures = owner ? [] : (PITCH[c.name] || []).slice(1)
      if (!owner) {
        const facts = el('dl', null, 'facts')
        facts.append(...figures.map(([n, what]) => {
          const f = el('div')
          f.append(el('dt', what), el('dd', n))
          return f
        }))
        box.append(head, el('p', opening(c), 'about'), ...(figures.length ? [facts] : []), ...(c.agents?.length ? [who] : []), list)
        return box
      }
      box.append(head, ...(ABOUT[c.name] ? [el('p', ABOUT[c.name], 'about')] : []), el('p', c.now, 'said'), ...(c.agents?.length ? [who] : []), list)
      for (const [k, v] of [['Waiting on', c.waits_on], ['Owner', c.owner], ['Original date', date(c.original_utc)], ['Why it moved', c.why_moved]])
        if (v) {
          const p = el('p')
          p.append(el('b', k + ': '), v)
          box.append(p)
        }
      if (finished && KEEPS) {
        const gone = isRemoved(c), p = el('p', null, 'removal')
        const b = button(gone ? 'Put back on the list' : 'Remove from the list', () => removeCampaign(c, !gone, b))
        p.append(b)
        if (unsaved === c.name) {
          const note = el('small', "Couldn't save. Try again.")
          note.setAttribute('role', 'status')
          p.append(note)
        }
        head.after(p)
      }
      return box
    }),
  )
  $('campsBox').querySelector('.removed')?.remove()
  const away = campaigns.filter(isRemoved).length
  if (away) {
    const row = el('p', away + ' removed', 'removed')
    const show = button(showRemoved ? 'Hide' : 'Show', () => {
      showRemoved = !showRemoved
      campaignCards()
      $('campsBox').querySelector('.removed button')?.focus()
    })
    show.setAttribute('aria-label', (showRemoved ? 'Hide' : 'Show') + ' removed campaigns')
    row.append(' ', show)
    $('camps').after(row)
  }
}
// Every commit since the first one, counted per UTC day. Days with check-ins open that day's last check-in.
function commitStrip(rows, daily) {
  const count = new Map(Object.entries(daily?.days || {}))
  for (const r of rows) {
    const k = new Date(r[0] * 1000).toISOString().slice(0, 10)
    count.set(k, (count.get(k) || 0) + 1)
  }
  const keys = [...count.keys()].sort()
  const days = []
  for (let t = Date.parse(keys[0]); t <= Date.parse(keys.at(-1)); t += 86400000)
    days.push(new Date(t).toISOString().slice(0, 10))
  const most = Math.max(...count.values())
  const marked = new Set()
  for (const c of chapters) for (const e of c.events) if (e.date) marked.add(e.date)
  codeChanges = { total: daily?.total ?? rows.length, since: keys[0] }
  figures()
  // Visitors see the total in the big numbers, so the chart's title says only what it shows.
  $('stripTotal').textContent = owner
    ? codeChanges.total.toLocaleString('en-US') + ' code changes since ' + day(keys[0])
    : 'Code changes, day by day'
  let chosen
  const pick = (k, b) => {
    chosen?.setAttribute('aria-pressed', 'false')
    if (chosen) chosen.tabIndex = -1
    chosen = b
    b.setAttribute('aria-pressed', 'true')
    b.tabIndex = 0
    const n = count.get(k) || 0
    const info = $('dayinfo')
    info.replaceChildren(
      el('b', day(k)),
      ' · ' + n.toLocaleString('en-US') + (n === 1 ? ' change' : ' changes'),
    )
    if (n) {
      const a = el('a', 'GitHub ↗')
      a.href =
        'https://github.com/josephbaileyy/MINERvA-OmniFold/commits/main?since=' +
        k +
        '&until=' +
        k
      a.target = '_blank'
      a.rel = 'noopener'
      info.append(' · ', a)
    }
    // Days the replay holds play on the map itself. The signed-in page still opens the older map for days before that.
    const last = owner && frames.filter((f) => f.time.slice(0, 10) === k).at(-1)
    if (k >= REPLAY_FROM && agentMap)
      info.append(
        ' · ',
        button('Replay that day', () => {
          if (current !== latest) sessions()
          const next = new Date(Date.parse(k) + 86400000).toISOString().slice(0, 10)
          agentMap.day(ptMidnight(k), ptMidnight(next))
          if ($('pm').getBoundingClientRect().top < 0) $('pm').scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
        }),
      )
    else if (last)
      info.append(
        ' · ',
        button('Agents that day', () => {
          sessions(last.rev)
          $('map').scrollIntoView({ block: 'start' })
        }),
      )
    // A story goes by its own name, once, however many of its steps fall on this day. It opens at its
    // top: on a phone the chart sits at the end of the page, and the story would open at its end too.
    for (const c of chapters)
      if (c.events.some((e) => e.date === k))
        info.append(
          ' · ',
          button(c.title, () => {
            visit(() => openStory(c.events[0].id))
            scrollTo(0, 0)
          }),
        )
  }
  // On a phone a day is about a pixel wide, so a tap beside a story's day picks that day.
  // Dragging along the chart still reaches every day.
  const REACH = 10
  let finger = false
  const near = (x) => {
    const r = strip.getBoundingClientRect(),
      away = (i) => Math.abs(r.left + ((i + 0.5) * r.width) / days.length - x)
    return days
      .flatMap((k, i) => (marked.has(k) && away(i) <= REACH ? [i] : []))
      .sort((a, b) => away(a) - away(b))[0]
  }
  const bars = days.map((k) => {
    const n = count.get(k) || 0
    const b = button(
      null,
      (e) => {
        const i = finger ? near(e.clientX) : undefined
        if (i == null) pick(k, b)
        else pick(days[i], bars[i])
      },
      marked.has(k) ? 'marked' : '',
    )
    b.style.setProperty('--h', n ? 8 + (92 * Math.log1p(n)) / Math.log1p(most) + '%' : '0%')
    b.setAttribute(
      'aria-label',
      day(k) + ', ' + n + (n === 1 ? ' code change' : ' code changes') + (marked.has(k) ? ', research record' : ''),
    )
    b.setAttribute('aria-pressed', 'false')
    b.tabIndex = -1
    return b
  })
  $('days').replaceChildren(...bars)
  const strip = $('days')
  // One tab stop for the whole strip; arrow keys move between days.
  strip.onkeydown = (e) => {
    const i = bars.indexOf(chosen),
      j = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: bars.length - 1 }[e.key]
    if (j == null) return
    e.preventDefault()
    const k = Math.min(bars.length - 1, Math.max(0, j))
    pick(days[k], bars[k])
    bars[k].focus()
  }
  strip.onpointerdown = (e) => {
    finger = e.pointerType !== 'mouse'
  }
  strip.onpointermove = (e) => {
    if (e.pointerType !== 'mouse' && !e.buttons) return
    const r = strip.getBoundingClientRect(),
      i = Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * days.length)))
    if (bars[i] !== chosen) pick(days[i], bars[i])
  }
  $('months').replaceChildren(
    ...days.flatMap((k, i) =>
      k.endsWith('-01')
        ? [
            Object.assign(
              el('span', new Date(k).toLocaleString('en', { month: 'short', timeZone: 'UTC' })),
              { style: 'left:' + (i * 100) / days.length + '%' },
            ),
          ]
        : [],
    ),
  )
  pick(days.at(-1), bars.at(-1))
}
function sessions(ref) {
  changeView('network')
  summary()

  $('latest').innerHTML = 'Latest <i>' + icon('end') + '</i>'
  $('range').setAttribute('aria-label', 'Recorded update')
  if (frames.length) {
    const i =
      typeof ref === 'string' && ref.length >= 7
        ? frames.findIndex((f) => f.rev?.startsWith(ref))
        : -1
    show(i >= 0 ? i : frames.length - 1)
  } else {
    $('nodes').replaceChildren()
    $('sky').replaceChildren()
    $('inspector').textContent = 'Check-ins unavailable.'
  }
  fit()
}
function openStory(id) {
  changeView('stories')
  chapter =
    chapters.find((c) => c.events.some((n) => n.id === id)) || chapters[0]
  if (!chapter) {
    sessions()
    return
  }

  $('lede').textContent = chapter.why || whys[chapter.title] || ledes.stories
  $('lede').hidden = false
  strips(chapter)
  $('range').setAttribute('aria-label', 'Investigation step')
  for (const [i, b] of [...$('topics').children].entries())
    b.setAttribute('aria-pressed', chapters[i] === chapter)
  // On phones the picker scrolls sideways: keep the open story's name in view.
  const tabs = $('topics'),
    on = tabs.querySelector('[aria-pressed=true]')
  if (on && tabs.scrollWidth > tabs.clientWidth)
    tabs.scrollLeft = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2
  topicsEdge()
  scene(
    Math.max(
      0,
      chapter.events.findIndex((n) => n.id === id),
    ),
  )
  fit()
}
// On phones the picker fades at an edge only while more story names sit past it.
function topicsEdge() {
  const t = $('topics')
  t.classList.toggle('more-right', t.scrollLeft + t.clientWidth < t.scrollWidth - 4)
  t.classList.toggle('more-left', t.scrollLeft > 4)
}
$('topics').addEventListener('scroll', topicsEdge, { passive: true })
// A story as four short panels: who did what, a picture of it, and the record behind it.
function strips(c) {
  const box = $('comic')
  if (!c.beats) return box.replaceChildren()
  const nodes = new Map(chapters.flatMap((ch) => ch.events).map((n) => [n.id, n]))
  const actors = new Map((c.relay?.actors || []).map((a) => [a.id, a]))
  const name = (id) => actors.get(id)?.name || id
  box.style.setProperty('--n', c.beats.length)
  // Panels fade in one by one for the first story only; later switches show them at once.
  box.classList.toggle('settled', storiesShown++ > 0)
  box.replaceChildren(
    ...c.beats.map((b, i) => {
      const card = el('article', null, 'beat')
      card.style.setProperty('--i', i)
      if (c.relay) {
        // When it happened and who acted, named by their job; the computers are places, not people.
        const meta = el('div', null, 'meta')
        // On phones the story reads as a group chat: the sender's picture starts each message.
        const av = el('i', null, 'av')
        av.innerHTML = icon(actors.get(b.from)?.icon || 'chip')
        card.classList.toggle('me', b.from === 'joseph')
        meta.append(av, el('time', b.at))
        const route = el('span', null, 'route')
        route.append(el('b', name(b.from)))
        meta.append(route)
        card.append(meta, el('h3', b.verb))
        if (b.visual) card.append(visual(b.visual))
        if (b.quote) {
          const q = el('blockquote', '“' + b.quote + '”')
          // On Joseph's panels the quote is the agent's record of his decision, not his own words.
          if (b.from === 'joseph') q.append(el('cite', 'From the agent’s notes'))
          card.append(q)
        }
        card.append(el('p', b.text))
      } else {
        const who = el('div', null, 'who')
        who.innerHTML = '<i>' + icon(b.icon || 'chip') + '</i>'
        who.append(el('span', b.who))
        card.append(who, el('h3', b.verb), visual(b.visual), el('p', b.text))
      }
      return card
    }),
  )
  box.scrollLeft = 0
  // One quiet link per story to the agents' own notes, from the first panel that has one.
  const src = c.beats
    .map((b) => nodes.get(b.node)?.sources || [])
    .flat()
    .find((s) => ['https://github.com', 'https://arxiv.org'].includes(new URL(s.url).origin))
  const line = $('storyRecord')
  line.replaceChildren()
  if (src) {
    const a = el('a', 'See the agents’ notes ↗')
    a.href = src.url
    a.target = '_blank'
    a.rel = 'noopener'
    line.append(a)
  }
  // The next story sits where the reader finishes, so nobody has to go back up to the picker.
  const next = chapters[(chapters.indexOf(c) + 1) % chapters.length]
  if (next && next !== c) {
    // Say where the button goes; after the last story it leads to the live map.
    const last = chapters.indexOf(next) === 0
    // It also says where the next story sits in the set, so readers know how many are left.
    const place = ' (' + (chapters.indexOf(next) + 1) + ' of ' + chapters.length + ')'
    const b = el('button', last ? 'See the agents live →' : 'Next: ' + next.title + place + ' →', 'next')
    b.type = 'button'
    b.onclick = () => {
      visit(() => (last ? sessions() : openStory(next.events[0].id)))
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
    line.append(b)
  }
}
// Counts story openings, so panels fade in for the first story only.
let storiesShown = 0
function visual(v) {
  const fig = el('figure', null, 'vis')
  if (!v) return fig
  fig.classList.add(v.type)
  if (v.type === 'compare') {
    // Items may carry their own tone (side by side, no arrows); otherwise it's before → after.
    // A pair that keeps its own tones can still read as before → after (arrow: true).
    if (v.items.length > 2) fig.classList.add('many')
    v.items.forEach(([k, val, tone], i) => {
      if (i && (!tone || v.arrow)) fig.append(el('span', '→', 'to'))
      const d = el('div', null, tone || (i ? 'good' : 'bad'))
      d.append(el('b', val), el('small', k))
      fig.append(d)
    })
  } else if (v.type === 'count') {
    fig.append(el('b', v.value), el('small', v.label))
  } else if (v.type === 'check') {
    const mark = el('i', null, v.bad ? 'bad' : 'good')
    mark.innerHTML = icon(v.bad ? 'lens' : 'check')
    fig.append(mark, el('small', v.label))
  } else if (v.type === 'dots') {
    const grid = el('div', null, 'grid')
    // Spread the marked pieces through the grid so they read as scattered, not a block.
    const step = v.total / v.marked
    const marked = new Set(Array.from({ length: v.marked }, (_, k) => Math.floor(k * step + step / 2)))
    for (let k = 0; k < v.total; k++) grid.append(el('i', null, marked.has(k) ? 'on' : ''))
    fig.append(grid, el('small', v.label))
  } else if (v.type === 'boxes') {
    const row = el('div', null, 'row')
    for (let k = 0; k < v.caught + v.missed; k++) {
      const caught = k < v.caught
      const box = el('i', null, caught ? 'good' : 'bad')
      box.innerHTML = icon(caught ? 'check' : 'help')
      row.append(box)
    }
    fig.append(row, el('small', v.caught + ' caught · ' + v.missed + ' missed'))
  } else if (v.type === 'bars') {
    for (const [k, val] of v.rows) {
      const r = el('div', null, 'bar')
      const fill = el('span')
      fill.style.width = val + '%'
      r.append(el('small', k), fill, el('b', Math.round(val) + '%'))
      fig.append(r)
    }
    fig.append(el('small', v.label, 'cap'))
  } else if (v.type === 'meter') {
    const track = el('div', null, 'track')
    const fill = el('span')
    fill.style.width = v.value + '%'
    const mark = el('i')
    mark.style.left = v.mark + '%'
    track.append(fill, mark)
    // A result that falls short of its mark must not look like a pass.
    fig.classList.toggle('short', v.value < v.mark)
    fig.append(el('b', v.value + '%'), track, el('small', v.note || v.label + ' · pass mark ' + v.mark + '%'))
  } else if (v.type === 'code') {
    const pre = el('pre')
    pre.textContent = v.lines.join('\n')
    fig.append(pre, el('small', v.label))
  } else if (v.type === 'bump') {
    fig.innerHTML =
      '<svg viewBox="0 0 120 50" aria-hidden="true"><path class="base" d="M4 44 C30 40 40 18 60 16 C80 18 90 40 116 44"/>' +
      '<path class="hill" d="M52 18 q8 -14 16 0"/></svg>'
    fig.append(el('small', 'a small planted bump'))
  }
  return fig
}
function go(i) {
  stop()
  scene(i)
}
function scene(i) {
  if (!chapter) return
  person = null
  moment = i
  const n = chapter.events[i],
    count = chapter.events.length
  address('#' + n.id)
  $('stamp').replaceChildren(el('b', chapter.title), date(n))
  $('totals').textContent = 'Step ' + (i + 1) + ' of ' + count
  $('bars').replaceChildren(
    ...chapter.events.map((e, j) => el('i', null, j <= i ? 'past' : '')),
  )
  $('range').max = count - 1
  $('range').value = i
  $('range').setAttribute('aria-valuetext', n.label + ', ' + date(n))
  $('latest').innerHTML =
    (i === count - 1 ? 'Restart' : 'Next') + ' <i>' + icon('next') + '</i>'
  orbit()
  evidence(n)
}
function reveal() {
  if (innerWidth <= 960) $('rail').scrollIntoView({ block: 'start' })
}
function follow(name) {
  stop()
  person = name
  orbit()
  const box = $('inspector')
  box.style.setProperty('--c', hue(name))
  box.replaceChildren(
    el('div', name === 'Joseph Bailey' ? 'Researcher' : 'AI session', 'tag'),
    el('h2', name),
    el(
      'p',
      chapter.events.filter((e) => e.roles.includes(name)).length +
        ' of ' +
        chapter.events.length +
        ' steps in this investigation. Select a step to see the evidence.',
    ),
  )
  chapter.events.forEach((n, i) => {
    if (n.roles.includes(name))
      box.append(button(i + 1 + ' · ' + n.label, () => go(i), 'row', 'next'))
  })
  box.append(button('Return to step ' + (moment + 1), () => go(moment), 'cta'))
  box.scrollTop = 0
  reveal()
}
function orbit() {
  const [w, h] = viewport(),
    mobile = narrow.matches
  const { events, people } = chapter,
    n = events[moment],
    count = events.length
  // The key lists people and hand-offs only when this investigation has them.
  $('map').classList.toggle('nopeople', !people.length)
  // Swimlanes: one lane per participant, steps in order along the lanes. On a wide
  // screen lanes are rows and time runs left to right; on a phone lanes are columns
  // and time runs down.
  const lanes = Math.max(1, people.length),
    lane = (k) =>
      lanes === 1
        ? mobile ? w / 2 : h / 2
        : mobile
          ? 90 + (k * (w - 180)) / (lanes - 1)
          : 120 + (k * (h - 230)) / (lanes - 1),
    // With no lanes there are no people at the top, so on a phone the steps start high.
    start = mobile ? (people.length ? 150 : 70) : 230,
    // The last step keeps room for its label before the step card.
    stop = mobile ? h - 50 : w - 80,
    laneOf = (name) => Math.max(0, people.indexOf(name)),
    // On a phone a step's label sits below it, so a step that stays in the same lane
    // as the one before gets extra room to keep the label clear of the next node.
    steps = events.reduce(
      (acc, e, i) => {
        if (i)
          acc.push(
            acc[i - 1] +
              (mobile && people.length && laneOf(e.roles[0]) === laneOf(events[i - 1].roles[0]) ? 1.6 : 1),
          )
        return acc
      },
      [0],
    ),
    along = (i) => (count === 1 ? (start + stop) / 2 : start + (steps[i] * (stop - start)) / steps[count - 1]),
    at = (t, k) => (mobile ? [lane(k), t] : [t, lane(k)])
  const participants = people.map((name, i) => {
    const total = events.filter((e) => e.roles.includes(name)).length
    return {
      name,
      xy: mobile ? [lane(i), 62] : [92, lane(i)],
      r: 14 + 3 * Math.sqrt(total),
      total,
      c: hue(name),
    }
  })
  const spots = events.map((e, i) =>
    people.length ? at(along(i), laneOf(e.roles[0])) : mobile ? [60, along(i)] : [along(i), h - 110],
  )
  const hubs = participants.map(({ xy, c, r }, j) => ['role' + j, ...xy, c, 2.4 * r])
  if (!hubs.length) hubs.push(['focus', w / 2, h / 2 - 40, '#2b5fa0', mobile ? 210 : 260])
  let { svg, circle, ring } = backdrop(hubs)
  const nodes = $('nodes'),
    focused = nodes.contains(document.activeElement)
  nodes.replaceChildren()
  // Lane lines.
  for (const [k, p] of participants.entries()) {
    const on = person ? p.name === person : n.roles.includes(p.name)
    const [a, b] = at(start - 40, k),
      [c, d] = at(stop + 20, k)
    svg +=
      '<line x1="' + a + '" y1="' + b + '" x2="' + c + '" y2="' + d +
      '" stroke="' + p.c + '" stroke-opacity="' + (on ? 0.4 : 0.14) + '" stroke-dasharray="2 6"/>'
  }
  // The order of steps, brighter up to the current one.
  for (let i = 1; i < count; i++) {
    const [a, b] = spots[i - 1],
      [c, d] = spots[i]
    svg +=
      '<path d="M' + [a, b] + ' C' + (mobile ? [a, (b + d) / 2] : [(a + c) / 2, b]) + ' ' +
      (mobile ? [c, (b + d) / 2] : [(a + c) / 2, d]) + ' ' + [c, d] +
      '" fill="none" stroke="#91c5ff" stroke-opacity="' + (i <= moment ? 0.6 : 0.22) +
      '" stroke-width="' + (i <= moment ? 1.6 : 1.1) + '"/>'
  }
  // Who took part in each step: a short line across the lanes involved.
  for (const [i, e] of events.entries()) {
    if (e.roles.length < 2 || !people.length) continue
    const active = person ? e.roles.includes(person) : i === moment
    const t = along(i),
      ks = e.roles.map(laneOf),
      [a, b] = at(t, Math.min(...ks)),
      [c, d] = at(t, Math.max(...ks))
    svg +=
      '<line x1="' + a + '" y1="' + b + '" x2="' + c + '" y2="' + d + '" stroke="' +
      (e.exchange ? '#91c5ff' : '#9cacbf') + '" stroke-opacity="' + (active ? 0.9 : 0.25) + '" stroke-width="' +
      (active ? 2 : 1.2) + '"/>'
    for (const k of ks.slice(1)) {
      const [x, y] = at(t, k)
      svg += circle(x, y, active ? 5 : 3.5, hue(people[k]), active ? 1 : 0.5)
    }
    if (active && !person && e.exchange) {
      const [x0, y0] = at(t, ks[0]),
        [x1, y1] = at(t, ks[1])
      const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI
      svg +=
        '<path d="M-6,-5 L3,0 -6,5" stroke="#91c5ff' +
        '" fill="none" stroke-width="2.4" transform="translate(' + (x0 + x1) / 2 + ' ' +
        (y0 + y1) / 2 + ') rotate(' + angle + ')"/>'
    }
  }
  function mark([x, y], c, gap, title, action, active, iconName) {
    const b = button(
      null,
      action,
      'node ' + (iconName ? 'big' : 'event'),
      iconName,
    )
    b.style.cssText =
      'left:' +
      (x * 100) / w +
      '%;top:' +
      (y * 100) / h +
      '%;--c:' +
      c +
      ';--gap:' +
      (gap * 100) / w +
      'cqw'
    b.append(el('span', title))
    b.setAttribute('aria-pressed', active)
    nodes.append(b)
    return b
  }
  for (const [i, e] of events.entries()) {
    const [x, y] = spots[i],
      active = person ? e.roles.includes(person) : i === moment
    const c = active ? '#91c5ff' : i < moment ? '#9cacbf' : '#5b6673'
    if (active)
      svg +=
        circle(x, y, 38, c, 0.14) +
        ring(x, y, 29, c, 0.85, '5 4').replace('<circle', '<circle class="orbit"')
    svg +=
      circle(x, y, 19, c) + circle(x, y, 18, active ? '#91c5ff' : '#0b1421')
    const b = mark(
      spots[i],
      c,
      active ? 31 : 24,
      e.label,
      () => {
        go(i)
        reveal()
      },
      active,
    )
    if (mobile && spots[i][0] > 528) b.classList.add('edge')
    if (!mobile && i % 2) b.classList.add('up')
    b.prepend(el('b', String(i + 1).padStart(2, '0')))
    b.setAttribute('aria-label', i + 1 + ' · ' + e.label)
  }
  // With five or more lanes, the people shrink so each name clears its
  // neighbours. On a phone, where the lanes are columns, every other name
  // also sits above its mark.
  const tight = lanes > 4
  for (const [j, { name, xy, c, r: size, total }] of participants.entries()) {
    const [x, y] = xy,
      r = tight ? Math.min(size, 11) : size,
      active = person ? name === person : n.roles.includes(name)
    svg +=
      (tight ? '' : ring(x, y, r + 16, c, active ? 0.86 : 0.35, '1 4')) +
      ring(x, y, r + 8, c, active ? 0.85 : 0.35) +
      circle(x, y, r + 1, c) +
      circle(x, y, r, '#0b1624') +
      circle(x, y, r - 1, c, active ? 0.25 : 0.09)
    if (active) svg += ring(x, y, r + (tight ? 12 : 21), c, 0.6, '15 24')
    const glyph =
      name === 'Joseph Bailey'
        ? 'human'
        : name.includes('eview')
          ? 'lens'
          : j === 1
            ? 'net'
            : 'chip'
    const b = mark(
      xy,
      c,
      r + (tight ? 11 : 17),
      name,
      () => follow(name),
      name === person,
      glyph,
    )
    if (tight) b.classList.add('tight')
    if (tight && mobile && j % 2) b.classList.add('up')
    b.title = name + ' · ' + total + ' steps'
  }
  // Story steps without a headline figure (the hand-off stories) draw no centre card.
  if (!participants.length && n.display) {
    const card = el('div', null, 'core')
    const [label, value, caption] = n.display
    card.append(el('small', label), el('strong', value), el('p', caption))
    if (n.demo === 'shape' || n.demo === 'plan') {
      const axis = el('div', null, 'axis'),
        mark = el('i')
      mark.style.left = (n.demo === 'shape' ? 15 : 61.5) + '%'
      axis.append(mark)
      const ticks = el('div', null, 'ticks')
      ticks.append(el('span', '0'), el('span', '0.94'), el('span', '2 GeV'))
      card.append(axis, ticks)
    }
    nodes.append(card)
  }
  $('sky').innerHTML = svg
  $('sky').setCurrentTime(0)
  if (focused)
    nodes
      .querySelector(
        person ? '.big[aria-pressed=true]' : '.event[aria-pressed=true]',
      )
      ?.focus({ preventScroll: true })
  motion()
}
function evidence(n) {
  const box = $('inspector')
  box.style.setProperty('--c', 'var(--cyan)')
  const top = el('div', null, 'line')
  top.append(el('div', n.kind, 'tag'), el('small', date(n)))
  box.replaceChildren(top, el('h2', n.title))
  if (n.roles.length) {
    const flow = el('div', null, 'exchange')
    n.roles.forEach((name, i) => {
      if (i) flow.append(n.exchange ? '→' : '·')
      const b = button(name, () => follow(name))
      b.style.color = hue(name)
      flow.append(b)
    })
    box.append(flow)
  }
  box.append(el('p', n.summary))
  if (n.quote) box.append(el('blockquote', '“' + n.quote + '” — Joseph Bailey'))
  if (n.values) {
    const row = el('div', null, 'numbers')
    for (const [k, v] of n.values) {
      const a = el('div', k)
      a.append(el('b', v))
      row.append(a)
    }
    box.append(row)
  }
  if (n.plot) {
    const plot = el('figure')
    plot.append(el('figcaption', n.plot.caption))
    for (const [key, value] of n.plot.bars) {
      const row = el('div', key),
        bar = el('span')
      bar.style.width = (value / n.plot.maximum) * 100 + '%'
      row.append(bar, el('b', value + '%'))
      plot.append(row)
    }
    box.append(plot)
  }
  for (const m of n.metrics || []) {
    const line = el('div', m.label, 'metric')
    line.prepend(el('b', m.value))
    box.append(line)
  }
  if (n.cells || n.shifts || ['mutations', 'pions', 'flux'].includes(n.demo))
    box.append(probe(n))
  if (n.limit) box.append(el('p', n.limit, 'caution'))
  const info = el('details')
  info.append(el('summary', 'Evidence & limits'))
  if (n.detail) info.append(el('p', n.detail))
  info.append(el('p', n.attribution))
  for (const s of n.sources) {
    const url = new URL(s.url)
    if (!['https://github.com', 'https://arxiv.org'].includes(url.origin))
      continue
    const link = el('a', s.label + ' ↗')
    link.href = url
    link.target = '_blank'
    link.rel = 'noopener'
    info.append(link)
  }
  info.ontoggle = () => {
    if (info.open) {
      stop()
      box.scrollTop = info.offsetTop - 18
    }
  }
  const next = chapter.events[moment + 1],
    other = chapters[(chapters.indexOf(chapter) + 1) % chapters.length]
  box.append(
    info,
    button(
      next ? 'Next · ' + next.label : 'Explore · ' + other.title,
      () => {
        if (next) go(moment + 1)
        else openStory(other.events[0].id)
        reveal()
      },
      'cta',
      'arrow',
    ),
  )
  box.scrollTop = 0
}
function probe(n) {
  const fig = el('figure', null, 'probe'),
    out = el('output')
  fig.onpointerdown = stop
  fig.onkeydown = stop
  if (n.cells || n.shifts) {
    const data = n.cells || n.shifts
    const chart = el('section', null, 'chart')
    const cells = !!n.cells
    fig.append(
      el(
        'figcaption',
        cells
          ? 'The 14 pieces that disagreed'
          : '16 regions · simulated weight change',
      ),
    )
    const baseline = cells ? 85 : 35
    chart.style.setProperty('--base', baseline + '%')
    const buttons = data.map((item, i) => {
      const b = button(null, () => pick(i))
      const vals = cells ? item.slice(3) : [item]
      vals.forEach((v, j) => {
        const line = el('i')
        const h = Math.abs(v) * (cells ? 13 : 46)
        line.style.cssText =
          'top:' + (baseline - (v > 0 ? h : 0)) + '%;height:' + h + '%'
        line.style.background = (cells ? j : v > 0) ? '#91c5ff' : '#9cacbf'
        b.append(line)
      })
      b.setAttribute('aria-label', cells ? 'Region ' + item[0] : 'Region R' + i)
      chart.append(b)
      return b
    })
    function pick(i) {
      const a = data[i]
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i))
      out.textContent = cells
        ? 'Piece ' + a[0] + ' · off by ' + a[3] + ' error bars before, ' + a[4] + ' after'
        : 'R' +
          String(i).padStart(2, '0') +
          ' · ' +
          (a > 0 ? '+' : '') +
          a.toFixed(3) +
          '%'
    }
    pick(cells ? 8 : 6)
    fig.append(
      chart,
      el(
        'figcaption',
        cells
          ? 'Gray · before     /     Blue · after'
          : 'Select a bar to inspect the change',
      ),
    )
  } else if (n.demo === 'mutations') {
    const list = el('select')
    list.setAttribute('aria-label', 'Planted change')
    for (const t of [
      'Fewer passes',
      'Far less training data',
      'Much longer training',
      'Squash the grid into one box',
      'Loosen a tolerance',
      'Swap two labels',
    ])
      list.add(new Option(t))
    list.onchange = () =>
      (out.textContent =
        list.selectedIndex < 4
          ? 'Missed · the tests still passed'
          : 'Caught · the tests failed')
    list.onchange()
    fig.append(list)
  } else {
    const pion = n.demo === 'pions',
      range = el('input')
    range.type = 'range'
    range.min = pion ? 0 : 80
    range.max = pion ? 5 : 120
    range.value = pion ? 1 : 110
    const label = pion
      ? 'Heavy pions in one collision'
      : 'Beam strength (% of original)'
    range.setAttribute('aria-label', label)
    range.oninput = () => {
      if (!pion)
        $('nodes').querySelector('.core strong').textContent =
          (100 / range.value).toFixed(3) + '×'
      out.textContent = pion
        ? range.value +
          (range.value === '1' ? ' pion → ' : ' pions → ') +
          (4.57 * range.value).toFixed(2) +
          ' MeV less energy'
        : range.value +
          '% beam → result × ' +
          (100 / range.value).toFixed(3)
    }
    range.oninput()
    fig.append(el('figcaption', label), range)
  }
  fig.append(out)
  return fig
}
narrow.onchange = () => {
  figures()
  if (inTimeline) {
    timeline.redraw()
    return
  }
  if (storyMode && chapter) {
    orbit()
    if (chapter.events[moment].demo === 'flux')
      $('inspector').querySelector('input')?.oninput()
  } else if (current?.tasks) inspector()
  else if (current) draw()
}

const timeline = createTimeline({
  el,
  button,
  icon,
  viewport,
  backdrop,
  motion,
  stop,
  fit,
  openStory,
  sessions,
  showTeam(frame) {
    current = frame
    selected = frame.agents['results-director'] ? 'results-director' : 'project'
    if (frame.tasks)
      taskMap(frame, {
        el,
        button,
        backdrop,
        viewport,
        motion,
        stop,
        roleHistory,
        frames,
      })
    else draw()
  },
  enter: () => changeView('timeline'),
  schedule: (fn, ms) => {
    timer = setTimeout(fn, ms)
  },
})
function route() {
  const id = location.hash.slice(1)
  if (id === 'sessions' || id.startsWith('check-')) sessions(id.slice(6))
  else if (chapters.some((c) => c.events.some((n) => n.id === id)))
    openStory(id)
  else sessions()
}
async function load() {
  // research.html, the old address, adds ?now so that the browser fetches this page anew.
  if (location.search === '?now') history.replaceState(null, '', location.pathname + location.hash)
  document.body.classList.add('booting')
  const researchP = json('research').catch(() => null),
    historyP = json('history').catch(() => [])
  // The old map stays out of sight until the replay file is here or known to be missing.
  document.body.classList.add('particles')
  mapDue = true
  const mapReady = json('replay').catch(() => null)
  // The live map needs only the small status feed, so on the plain Now view it
  // is drawn first; the replay history and commit archive fill in when they land.
  const hash = location.hash.slice(1)
  const early = !hash || hash === 'sessions'
  // A link to a story's step shows Stories from the first frame, not the Now map,
  // and opens the step as soon as the small research file lands.
  let opened = false
  if (!early && !/^(check-|commit-|latest$|\d{4}-)/.test(hash)) changeView('stories')
  const researchReady = researchP.then((data) => {
    if (data?.schema === 2) {
      const { nodes, investigations } = data.projects[0]
      const byId = new Map(nodes.map((n) => [n.id, n]))
      chapters = investigations.map((c) => ({
        ...c,
        events: c.events.map((e) => ({ ...byId.get(e.id), ...e })),
      }))
      // The clearest story opens first: two fixes that each helped and together broke the result.
      const lead = chapters.findIndex((c) => c.events.some((e) => e.id === 'twofixes'))
      if (lead > 0) chapters.unshift(...chapters.splice(lead, 1))
      for (const c of chapters)
        $('topics').append(button(c.title, () => visit(() => openStory(c.events[0].id))))
      $('stories').onclick = () => visit(() => openStory(chapter?.events[moment].id))
      if (storyMode && chapters.some((c) => c.events.some((n) => n.id === hash))) {
        openStory(hash)
        opened = true
      }
    } else $('stories').disabled = true
  })
  if (early) await refresh()
  try {
    openMap(await mapReady)
  } catch (err) {
    console.warn('Showing the old map: ' + err.message)
    agentMap = null
    settled.messages = true
    figures()
  }
  mapDue = false
  mapMode()
  if (early) {
    // The check-in counts and change list stay hidden until the history lands.
    if (frames.length) sessions()
  }
  await researchReady
  // The commit archive is over half a megabyte, so it waits until the first view
  // is on screen and the small files have landed; on a phone it would slow them.
  const [archive, recordedFrames] = await Promise.all([
    json('commits').catch(() => null),
    historyP,
  ])
  frames = recordedFrames.map(renamedFrame)
  for (const f of frames) for (const id of Object.keys(f.agents || {})) ensureRole(id)
  if (archive?.rows?.length) commitStrip(archive.rows)
  else if (snapshots?.daily) commitStrip([], snapshots.daily)
  settled.agents = settled.changes = true
  figures()
  if (snapshots) {
    const missing = []
    if (!snapshots.daily) { $('strip').hidden = true; missing.push('code changes') }
    if (!snapshots.history.length) { $('rail').hidden = true; missing.push('replay') }
    if (!snapshots.research) { $('stories').hidden = true; missing.push('research') }
    if (missing.length) {
      const link = el('a', 'See ' + missing.join(', ') + ' on the public page ↗')
      link.href = 'https://josephrbailey.com/status/'
      $('digest').append(link)
    }
  }
  if (archive) timeline.init(archive, frames, chapters)
  else $('timeline').disabled = true
  $('network').onclick = () => visit(() => sessions())
  $('timeline').onclick = () => timeline.open()
  // The early check-in is folded into the full history by refreshing again.
  latest = null
  if (early && current && !storyMode && !inTimeline) {
    current = null
    await refresh()
    window.onhashchange = returned
  } else if (!archive) {
    if (opened) fit()
    else if (chapters.length) openStory()
    else sessions()
    await refresh()
  } else {
    // A step opened early stays as the visitor left it.
    if (!opened) route()
    window.onhashchange = returned
    await refresh()
  }
  document.body.classList.remove('booting')
  window.__statusRendered = true
  setInterval(owner ? owner.poll : () => refresh().then(renewMap), 120000)
}
function startDashboard() {
  if (KEEPS) {
    loadRemoved()
    document.addEventListener('visibilitychange', () => document.hidden || loadRemoved())
  }
  load().catch((err) => {
    document.body.classList.remove('booting')
    console.error(err.stack)
    $('inspector').textContent = 'Could not load the archive. Reload to retry.'
  })
}
// "Sign in" on the public page asks for the passkey right here, from the tap, and opens the signed-in page only after the
// sign-in service has accepted it. Nothing private is asked for or kept on this page. The link itself still leads to the
// lock screen, for a browser without passkeys here or one that refuses to ask.
const SIGN_IN = 'https://api.josephrbailey.com'
async function signIn(link) {
  if (link.ariaBusy === 'true') return
  link.ariaBusy = 'true'
  $('signin-note')?.remove()
  const post = async (path, body) => {
    const r = await fetch(SIGN_IN + path, {
      method: 'POST', credentials: 'include', cache: 'no-store', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout?.(15000),
    })
    if (!r.ok) throw new Error(path + ': HTTP ' + r.status)
    return r
  }
  const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
  const text = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  let asked = 0
  try {
    const o = await (await post('/api/login/options', {})).json()
    const publicKey = {
      challenge: bytes(o.challenge), rpId: o.rpId, timeout: o.timeout, userVerification: o.userVerification,
      allowCredentials: (o.allowCredentials || []).map((c) => ({ type: c.type, id: bytes(c.id), transports: c.transports })),
    }
    asked = performance.now()
    const c = await navigator.credentials.get({ publicKey })
    asked = 0
    const a = c.response
    await post('/api/login/verify', {
      id: c.id, rawId: text(c.rawId), type: c.type, authenticatorAttachment: c.authenticatorAttachment || undefined,
      clientExtensionResults: c.getClientExtensionResults(),
      response: {
        clientDataJSON: text(a.clientDataJSON), authenticatorData: text(a.authenticatorData), signature: text(a.signature),
        userHandle: a.userHandle ? text(a.userHandle) : undefined,
      },
    })
    location.assign('owner.html')
  } catch (e) {
    // Refused at once, or for another reason than "not allowed": the browser never showed its window. The lock screen asks instead.
    if (asked && (e.name !== 'NotAllowedError' || performance.now() - asked < 400)) return location.assign(link.href)
    const note = el('p', (asked ? "Sign-in wasn't completed." : "Sign-in didn't work.") + ' Try again, or '), other = el('a', 'open the sign-in page')
    note.id = 'signin-note'
    note.setAttribute('role', 'status')
    other.href = link.href
    note.append(other, '.')
    document.body.append(note)
    setTimeout(() => note.remove(), 12000)
  } finally {
    link.ariaBusy = null
  }
}
if (!owner && location.origin === 'https://josephrbailey.com' && window.PublicKeyCredential)
  $('signin').addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    signIn(e.currentTarget)
  })
if (owner) owner.init()
else startDashboard()
