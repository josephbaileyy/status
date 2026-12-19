import { createTimeline, taskMap } from './timeline.js'
const $ = (id) => document.getElementById(id)
const paths = {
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
  const r = await fetch(file + '.json', { cache: 'no-cache' })
  if (!r.ok) throw Error()
  return r.json()
}
// Fixed positions keep the same job in view as the reporting structure changes.
const roles = {
  project: [
    555,
    294,
    'Joseph Bailey',
    'Leads the research and directs the agent sessions. The project uses machine learning to work backwards from detector traces to the distribution of neutrino interactions.',
    'human',
    '#e2f3ff',
  ],
  'compute-director': [
    306,
    292,
    'Compute director',
    'Coordinates the analysis agents, schedules computing time and approves changes to the research code.',
    'chip',
    '#59e7db',
  ],
  'note-director': [
    750,
    157,
    'Writing director',
    'Coordinates the analysis note and manuscript, from technical edits to revisions.',
    'pen',
    '#bd9bff',
  ],
  'ops-director': [
    743,
    435,
    'Operations director',
    'Tracks the health of the project, including session availability and status updates.',
    'ops',
    '#ffbc73',
  ],
  desk: [
    526,
    74,
    'Research desk',
    'Routes requests from Joseph Bailey into the project.',
    'net',
    '#8ebdff',
  ],
  'codex-b': [
    557,
    513,
    'Code audit',
    'Reviews research code. Its reporting relationship changed during the recorded period.',
    null,
    '#8ebdff',
  ],
  cov2d: [
    107,
    170,
    '2D uncertainty',
    'Organizes computing windows and preserves analysis outputs for the two-variable measurement.',
  ],
  'tier3-design': [
    248,
    74,
    'Study design',
    'Writes analysis plans and records amendments to the rules for each study.',
  ],
  'limitation-resolver': [
    401,
    138,
    'Rerun tools',
    'Prepares the code and inputs needed to repeat an analysis.',
  ],
  'ibu-chi': [
    90,
    328,
    'Comparison tests',
    'Plans how to compare repeated simulated measurements with a single measurement.',
  ],
  eav139: [
    161,
    467,
    'Energy inputs',
    'Rebuilds the available-energy input using the specified 139.57 MeV value.',
  ],
  'ens-build': [
    329,
    514,
    'Ensemble tools',
    'Builds software for processing groups of repeated analyses.',
  ],
  'fs4-readout': [
    442,
    417,
    'Result readout',
    'Collects the outputs needed to examine the fourth step of an analysis.',
  ],
  'journal-editor': [
    891,
    78,
    'Journal editing',
    'Edits the scientific analysis note.',
  ],
  'rewrite-helper': [
    928,
    207,
    'Revisions',
    'Helps rewrite sections of the note.',
  ],
  'note-exec': [
    819,
    296,
    'Note edits',
    'Applies changes to the analysis note.',
  ],
  'codex-ops': [
    904,
    502,
    'Usage tracking',
    'Tracks resource limits and operating rules for agent sessions.',
  ],
  'rc12-rewrite': [
    407,
    553,
    'Notation',
    'Revises the notation for energy deposits.',
  ],
  'infra-readers': [
    230,
    385,
    'Second readers',
    'Provides additional reviews of work products.',
  ],
  'power-predicate': [
    640,
    225,
    'Launch guard',
    'Checks that the always-on server and the NERSC login are healthy before any supercomputer job starts.',
  ],
  'infra-247': [
    655,
    375,
    'Infrastructure',
    'Keeps the always-on servers, logins and usage meters running around the clock.',
  ],
}
roles.director = [...roles['compute-director']]
roles.director[2] = 'Director'
roles['director-note'] = roles['note-director']
const narrow = matchMedia('(max-width:660px)')
// On a wide screen the Now view fits one screen: the digest takes the side column
// and an agent's details open in a bubble beside its node.
const wide = matchMedia('(min-width:1101px) and (min-height:700px)')
let bubble = false,
  work = {}
const pop = () => wide.matches && !storyMode && !inTimeline
const vertical = {
  project: [300, 347],
  desk: [108, 365],
  'codex-b': [482, 365],
  'compute-director': [290, 167],
  director: [290, 167],
  cov2d: [90, 55],
  'tier3-design': [283, 39],
  'limitation-resolver': [487, 61],
  'ibu-chi': [92, 182],
  eav139: [103, 276],
  'ens-build': [468, 270],
  'fs4-readout': [506, 168],
  'note-director': [175, 492],
  'director-note': [175, 492],
  'ops-director': [435, 502],
  'journal-editor': [91, 615],
  'rewrite-helper': [286, 641],
  'note-exec': [298, 540],
  'codex-ops': [484, 615],
  'rc12-rewrite': [350, 250],
  'infra-readers': [250, 286],
  'power-predicate': [185, 115],
  'infra-247': [390, 425],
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
  roles[id] = [Math.round(x), Math.round(y), name, 'An agent lane on the project; its description has not been written yet.']
  roles[id].auto = true
  vertical[id] = [Math.round(vx), Math.round(vy)]
  return true
}
// When the research desk is open it sits at the center, with Joseph Bailey above it.
const deskHub = () => !!current?.agents?.desk && !current.tasks
const hubId = () => (deskHub() ? 'desk' : 'project')
function position(id) {
  if (deskHub() && (id === 'desk' || id === 'project')) {
    if (narrow.matches) return id === 'desk' ? vertical.project : vertical.desk
    return id === 'desk' ? roles.project.slice(0, 2) : [555, 89]
  }
  return narrow.matches ? vertical[id] : roles[id]
}
// Preview looks: ?shape=hex|chip|blip and ?pal=cyan|amber|phosphor|neon|ice pick a style and colour scheme.
const LOOK = (() => {
  const q = new URLSearchParams(location.search)
  // A whole-page theme sets the map's shape and colours too, unless shape or pal is given.
  const themes = {
    control: ['hex', 'cyan'],
    lab: ['chip', 'lab'],
    blueprint: ['blip', 'blueprint'],
    crt: ['chip', 'crt'],
    neon: ['hex', 'neon'],
    holo: ['hex', 'cyan'],
    deck: ['chip', 'amber'],
    glass: ['blip', 'ice'],
  }
  const theme = themes[q.get('theme')] ? q.get('theme') : ''
  if (theme) document.documentElement.classList.add('t-' + theme)
  return {
    theme,
    shape: q.get('shape') || (theme ? themes[theme][0] : 'hex'),
    pal: q.get('pal') || (theme ? themes[theme][1] : 'cyan'),
  }
})()
const PALETTES = {
  cyan: { grid: '#6fe7dc', bg: '#070d16', map: {} },
  amber: { grid: '#ffb347', bg: '#0c0804', map: { '#e2f3ff': '#fff0d6', '#59e7db': '#ffb347', '#bd9bff': '#ff8a3d', '#ffbc73': '#ffd166', '#8ebdff': '#ffcf8a' } },
  phosphor: { grid: '#3dff8f', bg: '#020a06', map: { '#e2f3ff': '#e3ffee', '#59e7db': '#3dff8f', '#bd9bff': '#a4ffbf', '#ffbc73': '#d4ff4d', '#8ebdff': '#5affd0' } },
  neon: { grid: '#ff3df2', bg: '#0a0614', map: { '#e2f3ff': '#f6eeff', '#59e7db': '#00f0ff', '#bd9bff': '#ff3df2', '#ffbc73': '#ffe14d', '#8ebdff': '#9d8cff' } },
  lab: { grid: '#1b1b1b', bg: '#f1eee7', map: { '#e2f3ff': '#141414', '#59e7db': '#e4572e', '#bd9bff': '#2f6db5', '#ffbc73': '#2a8f52', '#8ebdff': '#141414' } },
  blueprint: { grid: '#d6ebff', bg: '#0d3c74', map: { '#e2f3ff': '#ffffff', '#59e7db': '#ffffff', '#bd9bff': '#a8d4ff', '#ffbc73': '#ffd98a', '#8ebdff': '#e3f1ff' } },
  crt: { grid: '#39ff6a', bg: '#000000', map: { '#e2f3ff': '#c8ffd6', '#59e7db': '#39ff6a', '#bd9bff': '#39ff6a', '#ffbc73': '#ffb000', '#8ebdff': '#8dffaa' } },
  ice: { grid: '#a9dcff', bg: '#02050a', map: { '#e2f3ff': '#ffffff', '#59e7db': '#7fd4ff', '#bd9bff': '#d6ecff', '#ffbc73': '#ff7a59', '#8ebdff': '#a8c8ff' } },
}
const PAL = PALETTES[LOOK.pal] || PALETTES.cyan
document.documentElement.style.setProperty('--hud', PAL.grid)
if (PAL !== PALETTES.cyan) {
  document.documentElement.style.setProperty('--cyan', PAL.grid)
  document.documentElement.style.setProperty('--bg', PAL.bg)
}
const baseColors = (id) =>
  roles[id][5] || roles[current.agents[id]?.[0]]?.[5] || '#8ebdff'
const colors = (id) => { const c = baseColors(id); return PAL.map[c] || c }
let frames = [],
  current,
  selected = 'compute-director',
  timer,
  latest,
  offline = false,
  following = false,
  milestones = []
const running = (f) =>
  Object.values(f.agents).filter((a) => a[1] === 'running').length
const time = (f) =>
  new Date(f.time).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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
      id === 'eav139' ? 'Trace the pion decision' : 'See the research',
      () => openStory(id === 'eav139' ? 'pilot' : 'pion'),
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
// A task list for one agent: done, now and next. Uses the status file's done and next
// lists when it has them; otherwise splits the one-line status at semicolons and
// sorts each part by its wording.
function tasks(w) {
  const tidy = (t) => (/^[a-z]{2}/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : t).replace(/\.$/, '')
  if (w.done.length || w.next.length)
    return [
      ...w.done.map((t) => ['done', tidy(t)]),
      ...(w.now ? [['now', tidy(w.now)]] : []),
      ...w.next.map((t) => ['next', tidy(t)]),
    ]
  if (!w.now) return []
  const next = /\b(next|queued|due|owes|planned|estimated|scheduled|pending|waits?|ready for)\b/i,
    done = /\b(done|passed|closed|committed|caught|fixed|finished|merged|sent|moved|stopped|pass)\b/i
  const parts = w.now.split(/;\s+|\.\s+(?![0-9])/).map((t) => t.trim()).filter(Boolean)
  const sorted = parts.map((t) => [next.test(t) ? 'next' : done.test(t) ? 'done' : 'now', tidy(t)])
  const rank = { done: 0, now: 1, next: 2 }
  return sorted.sort((x, y) => rank[x[0]] - rank[y[0]])
}
// Puts the details bubble beside the chosen node, on whichever side has room.
function place() {
  const box = $('inspector'),
    tasks = !!current?.tasks,
    on = pop() && (bubble || tasks)
  box.classList.toggle('open', on)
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
  bubble = false
  draw()
  place()
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && bubble && pop()) shut()
})
function select(id) {
  stop()
  if (inTimeline) sessions(current.rev)
  if (pop() && bubble && selected === id) return shut()
  selected = id
  bubble = true
  draw()
  inspector()
  if (innerWidth <= 960) $('inspector').scrollIntoView({ block: 'nearest' })
}
let still = matchMedia('(prefers-reduced-motion: reduce)').matches
function motion() {
  const b = $('motion')
  b.innerHTML = '<i>' + icon(still ? 'play' : 'pause') + '</i>'
  b.setAttribute('aria-label', still ? 'Resume motion' : 'Pause motion')
  if (still) $('sky').pauseAnimations()
  else $('sky').unpauseAnimations()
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
  for (let i = 0; i < 160; i++)
    svg += circle(
      rand() * 1300 - 120,
      rand() * 780 - 120,
      rand() * 0.95 + 0.25,
      '#adceff',
      rand() * 0.54,
    )
  for (const [id, x, y, c, size] of hubs) {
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
    for (const [r, o, d] of [[size, 0.16, '']])
      svg += ring(0, 0, r, c, o, d)
    for (let j = 0; j < 70; j++) {
      const angle = rand() * 6.283,
        r = size + (rand() - 0.5) * rand() * 80
      svg += circle(
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        rand() * 1.65,
        c,
        rand() * 0.8,
      )
    }
    svg += '</g>'
  }
  return { svg, circle, ring }
}
// The controller backdrop: a fine grid, faint range rings on the hub and a slow scan sweep.
function hud(hubs, w, h) {
  const { circle, ring } = backdrop([])
  let svg =
    '<defs><pattern id="gridS" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="' + PAL.grid + '" stroke-opacity=".05"/></pattern>' +
    '<pattern id="gridL" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="' + PAL.grid + '" stroke-opacity=".1"/></pattern>' +
    '<radialGradient id="fade"><stop offset=".55" stop-color="' + PAL.bg + '" stop-opacity="0"/><stop offset="1" stop-color="' + PAL.bg + '" stop-opacity=".9"/></radialGradient>' +
    '<linearGradient id="sweep" x1="0" x2="1"><stop stop-color="' + PAL.grid + '" stop-opacity="0"/><stop offset="1" stop-color="' + PAL.grid + '" stop-opacity=".16"/></linearGradient></defs>' +
    '<rect x="-200" y="-200" width="' + (w + 400) + '" height="' + (h + 400) + '" fill="url(#gridS)"/>' +
    '<rect x="-200" y="-200" width="' + (w + 400) + '" height="' + (h + 400) + '" fill="url(#gridL)"/>'
  for (const [id, x, y, c] of hubs)
    svg +=
      '<defs><radialGradient id="g' + id + '"><stop stop-color="' + c + '" stop-opacity=".22"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient></defs>' +
      circle(x, y, 95, 'url(#g' + id + ')')
  const main = hubs.find(([id]) => id === hubId()) || hubs[0]
  if (main) {
    const [, x, y] = main,
      R = narrow.matches ? 230 : 300
    for (const f of [0.45, 0.75, 1]) svg += ring(x, y, R * f, PAL.grid, 0.1, f === 1 ? '' : '2 6')
    for (let d = 0; d < 360; d += 15) {
      const t = (d * Math.PI) / 180,
        m = d % 90 ? 5 : 12
      svg +=
        '<line x1="' + (x + R * Math.cos(t)) + '" y1="' + (y + R * Math.sin(t)) + '" x2="' + (x + (R - m) * Math.cos(t)) +
        '" y2="' + (y + (R - m) * Math.sin(t)) + '" stroke="' + PAL.grid + '" stroke-opacity=".3"/>'
    }
    svg +=
      '<g><path d="M' + x + ' ' + y + ' L' + (x + R) + ' ' + y + ' A' + R + ' ' + R + ' 0 0 0 ' +
      (x + R * Math.cos(-0.5)) + ' ' + (y + R * Math.sin(-0.5)) + 'Z" fill="url(#sweep)"/>' +
      '<line x1="' + x + '" y1="' + y + '" x2="' + (x + R) + '" y2="' + y + '" stroke="' + PAL.grid + '" stroke-opacity=".35"/>' +
      '<animateTransform attributeName="transform" type="rotate" from="0 ' + x + ' ' + y + '" to="360 ' + x + ' ' + y +
      '" dur="9s" repeatCount="indefinite"/></g>'
  }
  svg += '<rect x="-200" y="-200" width="' + (w + 400) + '" height="' + (h + 400) + '" fill="url(#fade)"/>'
  return { svg, circle, ring }
}
function draw() {
  if (current.tasks) return
  const [w, h] = viewport()
  const ids = ['project', ...channels()]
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
  let { svg, circle, ring } = hud(hubs, w, h)
  // Hexagon outline, flat on top: the shape of every agent on the controller map.
  const hex = (x, y, r, attrs) =>
    '<polygon points="' +
    [0, 60, 120, 180, 240, 300]
      .map((d) => [x + r * Math.cos((d * Math.PI) / 180), y + r * Math.sin((d * Math.PI) / 180)].map((v) => v.toFixed(1)).join(','))
      .join(' ') +
    '" ' + attrs + '/>'
  // The agent's outline in the chosen style: hexagon, chip (rounded square) or radar blip (circle).
  const shape = (x, y, r, attrs) =>
    LOOK.shape === 'chip'
      ? '<rect x="' + (x - r * 0.9) + '" y="' + (y - r * 0.9) + '" width="' + r * 1.8 + '" height="' + r * 1.8 + '" rx="3" ' + attrs + '/>'
      : LOOK.shape === 'blip'
        ? '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + attrs + '/>'
        : hex(x, y, r, attrs)
  for (const [i, id] of channels().entries()) {
    const parent = current.agents[id][0],
      lead = parent === 'Joseph' && deskHub(),
      direct = !!current.agents[parent] || lead
    const [x, y] = position(
      current.agents[parent] ? parent : lead ? 'project' : hubId(),
    ),
      [a, b] = position(id),
      c = colors(id)
    // Circuit-board traces: straight runs joined by 45 degree turns.
    // Chips use right-angle traces and blips straight beams.
    const dx = a - x,
      dy = b - y,
      k =
        LOOK.shape === 'chip'
          ? Math.abs(dx) > Math.abs(dy) ? [a, y] : [x, b]
          : LOOK.shape === 'blip'
            ? [(x + a) / 2, (y + b) / 2]
            : Math.abs(dx) > Math.abs(dy)
              ? [a - Math.sign(dx) * Math.abs(dy), y]
              : [x, b - Math.sign(dy) * Math.abs(dx)]
    const path = 'M' + x + ' ' + y + ' L' + k[0] + ' ' + k[1] + ' L' + a + ' ' + b
    const active = direct && !idle(id) && (lead || !idle(parent))
    if (active)
      svg += '<path fill="none" d="' + path + '" stroke="' + c + '" stroke-opacity=".16" stroke-width="5" stroke-linejoin="round"/>'
    svg +=
      '<path fill="none" d="' + path + '" stroke="' + c + '" stroke-opacity="' + (active ? 0.85 : 0.35) +
      '" stroke-width="' + (active ? 1.3 : 1) + '" stroke-linejoin="round" stroke-dasharray="' + (direct ? '' : '3 5') + '"/>'
    if (LOOK.shape !== 'blip')
      svg += '<rect x="' + (k[0] - 2) + '" y="' + (k[1] - 2) + '" width="4" height="4" fill="' + c + '" opacity="' + (active ? 0.8 : 0.3) + '"/>'
    if (active)
      svg +=
        '<g><rect x="-5" y="-1.5" width="10" height="3" rx="1.5" fill="' + c + '"/><rect x="-2" y="-1" width="4" height="2" fill="#fff"/>' +
        '<animateMotion path="' + path + '" rotate="auto" dur="' + (3 + (i % 3)) + 's" begin="-' + i * 0.61 +
        's" repeatCount="indefinite"/></g>'
  }
  const nodes = $('nodes'),
    focus = nodes.contains(document.activeElement)
  nodes.replaceChildren()
  for (const id of ids) {
    const [x, y] = position(id),
      [, , name, , hub] = roles[id],
      c = colors(id),
      r = hub ? 27 : 9
    if (hub) {
      svg +=
        shape(x, y, r + 14, 'fill="none" stroke="' + c + '" stroke-opacity=".35" stroke-dasharray="2 4"') +
        shape(x, y, r + 5, 'fill="' + PAL.bg + '" stroke="' + c + '" stroke-opacity=".9" stroke-width="1.4"') +
        shape(x, y, r - 1, 'fill="' + c + '" fill-opacity=".12" stroke="' + c + '" stroke-opacity=".35"')
      if (LOOK.shape === 'chip')
        // Pins on every side, like a processor.
        for (const o of [-12, 0, 12])
          for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const e = (r + 5) * 0.9,
              px = x + ux * e + (uy ? o : 0),
              py = y + uy * e + (ux ? o : 0)
            svg += '<line x1="' + px + '" y1="' + py + '" x2="' + (px + ux * 6) + '" y2="' + (py + uy * 6) + '" stroke="' + c + '" stroke-opacity=".8" stroke-width="1.6"/>'
          }
      else if (LOOK.shape === 'blip')
        // Crosshair through the target.
        for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          svg += '<line x1="' + (x + ux * (r + 8)) + '" y1="' + (y + uy * (r + 8)) + '" x2="' + (x + ux * (r + 22)) + '" y2="' + (y + uy * (r + 22)) + '" stroke="' + c + '" stroke-opacity=".75"/>'
      else
        // Tick marks at the three-o'clock and nine-o'clock points, like a gauge.
        for (const s of [-1, 1])
          svg += '<line x1="' + (x + s * (r + 18)) + '" y1="' + y + '" x2="' + (x + s * (r + 26)) + '" y2="' + y + '" stroke="' + c + '" stroke-opacity=".7"/>'
    } else {
      svg +=
        shape(x, y, r + 5, 'fill="' + PAL.bg + '" stroke="' + c + '" stroke-opacity="' + (idle(id) ? 0.45 : 0.9) + '" stroke-width="1.2"' + (idle(id) ? ' stroke-dasharray="2 3"' : '')) +
        (idle(id) ? '' : shape(x, y, r - 3, 'fill="' + c + '" fill-opacity=".85"'))
      if (LOOK.shape === 'blip' && !idle(id))
        svg += '<circle cx="' + x + '" cy="' + y + '" r="' + (r + 5) + '" fill="none" stroke="' + c + '" stroke-opacity=".6"><animate attributeName="r" values="' + (r + 5) + ';' + (r + 16) + '" dur="2.4s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".6;0" dur="2.4s" repeatCount="indefinite"/></circle>'
    }
    if (id === selected && (bubble || !pop())) {
      // Target lock: four corner brackets around the chosen agent.
      const q = r + (hub ? 22 : 14),
        l = hub ? 10 : 7
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
        svg +=
          '<path d="M' + (x + sx * q) + ' ' + (y + sy * (q - l)) + ' V' + (y + sy * q) + ' H' + (x + sx * (q - l)) +
          '" fill="none" stroke="' + c + '" stroke-width="1.8"/>'
    }
    const n = button(null, () => select(id), 'node' + (hub ? ' big' : ''), hub)
    n.style.cssText =
      'left:' +
      (x * 100) / w +
      '%;top:' +
      (y * 100) / h +
      '%;--c:' +
      c +
      ';--gap:' +
      ((hub ? 48 : 20) * 100) / w +
      'cqw'
    n.append(el('span', name))
    n.dataset.id = id
    if (roles[id][3]) n.dataset.tip = roles[id][3]
    if (idle(id)) n.dataset.paused = ''
    n.setAttribute('aria-pressed', id === selected)
    nodes.append(n)
  }
  if (focus)
    nodes.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
  $('sky').innerHTML = svg
  $('sky').setCurrentTime(0)
  motion()
}
function show(index) {
  if (storyMode || inTimeline) return
  current = frames[index]
  const slider = $('range')
  history.replaceState(
    null,
    '',
    current.rev ? '#check-' + current.rev : '#sessions',
  )
  slider.max = frames.length - 1
  slider.value = index
  slider.setAttribute('aria-valuetext', time(current))
  const stale =
    current === latest &&
    Date.now() - Date.parse(current.time) > current.interval * 120000
  const stamp = el(
    'b',
    current === latest
      ? offline
        ? 'Offline · cached'
        : stale
          ? 'Stale check-in'
          : 'Latest check-in'
      : offline && index === frames.length - 1
        ? 'Offline · archive'
        : 'History replay',
  )
  $('totals').textContent = current.tasks
    ? current.tasks.length + ' tasks'
    : running(current) +
      ' running · ' +
      (channels().length - running(current)) +
      ' paused'
  if (current.rev) {
    const link = el('a', ' ↗')
    link.href =
      'https://github.com/josephbaileyy/status/blob/' +
      current.rev +
      '/status.json'
    link.title = 'View public snapshot'
    stamp.append(link)
  }
  $('stamp').replaceChildren(stamp, time(current))
  $('bars').replaceChildren(
    ...frames.map((f, i) => {
      const bar = el('i', null, i <= index ? 'past' : '')
      bar.style.height =
        (f.tasks
          ? f.tasks.filter((t) => t[2] === 'running').length
          : running(f)) *
          2.6 +
        'px'
      return bar
    }),
  )
  if (current.tasks) selected = 'project'
  if (current.focus) selected = current.focus
  else if (current === latest && $('stamp').dataset.archive === 'true')
    selected = 'compute-director'
  $('stamp').dataset.archive = String(current !== latest)
  if (selected !== 'project' && !current.agents[selected])
    selected = channels().find((k) => roles[k] === roles[selected]) || 'project'
  draw()
  inspector()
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
        : 'Replay check-ins',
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
    const iso = (v) => (Number.isFinite(Date.parse(v)) ? v : null)
    milestones = (Array.isArray(j.milestones) ? j.milestones : [])
      .filter((m) => m && typeof m.label === 'string' && m.label.length < 120)
      .map((m) => ({
        label: m.label,
        planned: iso(m.original_utc),
        estimate: iso(m.estimate_utc),
        done: iso(m.done_utc),
        joseph: m.joseph === true,
      }))
    const agents = {},
      text = (v) => (typeof v === 'string' && v.trim() && v.length < 300 ? v.trim() : null),
      list = (v) => (Array.isArray(v) ? v : [v]).map(text).filter(Boolean).slice(0, 3)
    // Each agent's own status line, plus optional finished and next items.
    work = {}
    for (const a of j.hierarchy)
      if (a && typeof a.name === 'string')
        work[a.name] = { now: text(a.doing), done: list(a.done), next: list(a.next) }
    for (const a of j.hierarchy) {
      if (
        ensureRole(a.name) &&
        a.name !== 'project' &&
        ['running', 'paused'].includes(a.state)
      )
        agents[a.name] = [a.controlled_by, a.state]
    }
    if (
      !Object.keys(agents).length ||
      new Set(Object.keys(agents).map(label)).size !==
        Object.keys(agents).length
    )
      throw Error()
    if (
      latest &&
      !offline &&
      latest.time === j.heartbeat_utc &&
      JSON.stringify(agents) === JSON.stringify(latest.agents) &&
      Date.now() - t < j.heartbeat_interval_min * 120000
    )
      return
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
  }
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
  const x = e.clientX - p.clientX,
    y = e.clientY - p.clientY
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
  place()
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
const colorset = [
  '#ffc580',
  '#60f2df',
  '#bd9bff',
  '#80beff',
  '#8fd8ff',
  '#91afff',
]
const hue = (name) => colorset[chapter.people.indexOf(name)] || '#67ecde'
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
  network: 'Joseph Bailey and AI agents study how neutrinos collide with matter. This map shows who is working now.',
  stories: 'Five questions Joseph and the agents worked through, one step at a time.',
  timeline: 'Every change to the research code since April.',
}
// Says plainly whether the map shows the newest check-in or an older one.
function markTime() {
  const chip = $('pulse').querySelector('.live'),
    now = latest || frames.at(-1),
    past = !storyMode && !inTimeline && current && now && !current.tasks && current.time !== now.time
  $('map').classList.toggle('past', !!past)
  $('pulse').classList.toggle('past', !!past)
  if (!chip) return
  chip.dataset.label ??= chip.textContent
  chip.classList.toggle('past', !!past)
  chip.textContent = past
    ? 'Replay · ' + day(current.time) + ' ' + current.time.slice(11, 16) + ' UTC'
    : chip.dataset.label
}
function changeView(active) {
  inTimeline = active === 'timeline'
  storyMode = active === 'stories'
  $('timeline').setAttribute('aria-pressed', inTimeline)
  $('stories').setAttribute('aria-pressed', storyMode)
  $('network').setAttribute('aria-pressed', active === 'network')
  $('calendar').hidden = !inTimeline
  $('topics').hidden = !storyMode
  $('pulse').hidden = $('digest').hidden = active !== 'network'
  $('lede').textContent = ledes[active] || ledes.network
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
const day = (v) =>
  new Date(v).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
// The live strip, recent session changes and milestones under the map. They describe
// the newest check-in, whatever revision the map is replaying.
function summary() {
  const now = latest || frames.at(-1)
  if (!now || now.tasks) return
  const stale = !offline && Date.now() - Date.parse(now.time) > now.interval * 120000
  const live = el('span', offline ? 'Offline' : stale ? 'Stale' : 'Live', 'live' + (offline || stale ? ' off' : ''))
  const count = Object.values(now.agents).filter((a) => a[1] === 'running').length
  const parts = [
    live,
    el('span', 'Checked in ' + now.time.slice(11, 16) + ' UTC', 'now'),
    el('span', count + ' running · ' + (Object.keys(now.agents).length - count) + ' paused', 'now count'),
  ]
  const ask = milestones.find((m) => m.joseph && !m.done)
  if (ask)
    parts.push(
      el(
        'span',
        'Waiting on Joseph: ' + ask.label + (ask.estimate ? ' · est. ' + day(ask.estimate) : ''),
        'ask',
      ),
    )
  $('pulse').replaceChildren(...parts)
  markTime()
  const events = []
  let prev
  for (const f of frames) {
    if (!f.agents || f.tasks) {
      prev = null
      continue
    }
    if (prev)
      for (const id of new Set([...Object.keys(prev.agents), ...Object.keys(f.agents)])) {
        const a = prev.agents[id]?.[1],
          b = f.agents[id]?.[1]
        if (a === b) continue
        const what = !a ? 'started' : !b ? 'closed' : b === 'paused' ? 'paused' : 'resumed'
        events.push([f, id, what])
      }
    prev = f
  }
  // Only agent changes: a session that started, paused, resumed or closed between check-ins.
  // Changes from one check-in share one time stamp, one line per kind of change.
  const groups = []
  for (const [f, id, what] of events.slice(-6)) {
    let g = groups.find((g) => g.f === f && g.what === what)
    if (!g) groups.push((g = { f, what, ids: [] }))
    g.ids.push(id)
  }
  // A closed agent is no longer on the map at that check-in, so open the last check-in that still shows it.
  const open = (f, id) => {
    const at = f.agents[id] ? f : frames.slice(0, frames.indexOf(f)).findLast((g) => g.agents?.[id] && !g.tasks)
    sessions((at || f).rev)
    if (current.agents[id]) select(id)
  }
  groups.reverse()
  $('changes').replaceChildren(
    ...groups.map(({ f, what, ids }, i) => {
      const li = el('li', null, 'group')
      if (groups[i - 1]?.f !== f) li.append(el('small', day(f.time) + ' · ' + f.time.slice(11, 16)))
      ids.forEach((id, j) => {
        if (j) li.append(', ')
        li.append(button(roles[id]?.[2] || id, () => open(f, id)))
      })
      li.append(el('span', ' ' + what, what))
      return li
    }),
  )
  const when = (m) => m.done || m.estimate || m.planned
  const list = milestones.filter(when).sort((x, y) => Date.parse(when(x)) - Date.parse(when(y)))
  const done = list.filter((m) => m.done).slice(-2)
  const next = list.filter((m) => !m.done).slice(0, 4)
  $('miles').replaceChildren(
    ...[...done, ...next].map((m) => {
      const li = el('li', null, m.done ? 'done' : m.joseph ? 'mine' : '')
      const moved = m.planned && day(m.planned) !== day(when(m)) ? ' · was ' + day(m.planned) : ''
      li.append(
        el('small', (m.done ? 'Done ' : m.joseph ? "Joseph's call · " : 'Next · ') + day(when(m)) + moved),
        el('span', m.label),
      )
      return li
    }),
  )
}
// Every commit since the first one, counted per UTC day. Days with check-ins open that day's last check-in.
function commitStrip(rows) {
  const count = new Map()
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
  $('stripTotal').textContent =
    rows.length.toLocaleString('en-US') + ' since ' + day(keys[0])
  let chosen
  const pick = (k, b) => {
    chosen?.setAttribute('aria-pressed', 'false')
    chosen = b
    b.setAttribute('aria-pressed', 'true')
    const n = count.get(k) || 0
    const info = $('dayinfo')
    info.replaceChildren(
      el('b', day(k)),
      ' · ' + n.toLocaleString('en-US') + (n === 1 ? ' commit' : ' commits'),
    )
    if (n) {
      const a = el('a', 'See them on GitHub ↗')
      a.href =
        'https://github.com/josephbaileyy/MINERvA-OmniFold/commits/main?since=' +
        k +
        '&until=' +
        k
      a.target = '_blank'
      a.rel = 'noopener'
      info.append(' · ', a)
    }
    const last = frames.filter((f) => f.time.slice(0, 10) === k).at(-1)
    if (last)
      info.append(
        ' · ',
        button('Show the agents that day', () => {
          sessions(last.rev)
          $('map').scrollIntoView({ block: 'start' })
        }),
      )
    for (const c of chapters)
      for (const e of c.events)
        if (e.date === k)
          info.append(' · ', button(e.title, () => openStory(e.id)))
  }
  const bars = days.map((k) => {
    const n = count.get(k) || 0
    const b = button(null, () => pick(k, b), marked.has(k) ? 'marked' : '')
    b.style.setProperty('--h', n ? 8 + (92 * Math.log1p(n)) / Math.log1p(most) + '%' : '0%')
    b.setAttribute('aria-label', day(k) + ', ' + n + (n === 1 ? ' commit' : ' commits'))
    b.setAttribute('aria-pressed', 'false')
    return b
  })
  $('days').replaceChildren(...bars)
  const strip = $('days')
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
  $('range').setAttribute('aria-label', 'Recorded check-in')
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

  $('range').setAttribute('aria-label', 'Investigation step')
  for (const [i, b] of [...$('topics').children].entries())
    b.setAttribute('aria-pressed', chapters[i] === chapter)
  scene(
    Math.max(
      0,
      chapter.events.findIndex((n) => n.id === id),
    ),
  )
  fit()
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
  history.replaceState(null, '', '#' + n.id)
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
    start = mobile ? 150 : 230,
    stop = mobile ? h - 50 : w - 50,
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
    people.length ? at(along(i), laneOf(e.roles[0])) : mobile ? [60, along(i)] : [along(i), h - 70],
  )
  const hubs = participants.map(({ xy, c, r }, j) => ['role' + j, ...xy, c, 2.4 * r])
  if (!hubs.length) hubs.push(['focus', w / 2, h / 2 - 40, '#67ecde', mobile ? 210 : 260])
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
      '" fill="none" stroke="#8bcde3" stroke-opacity="' + (i <= moment ? 0.6 : 0.22) +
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
      hue(e.roles[1]) + '" stroke-opacity="' + (active ? 0.9 : 0.25) + '" stroke-width="' +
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
        '<path d="M-6,-5 L3,0 -6,5" stroke="' + hue(e.roles[1]) +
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
    const c = active ? '#7bfff0' : i < moment ? '#78c8c7' : '#8fa6bc'
    if (active)
      svg += circle(x, y, 38, c, 0.09) + ring(x, y, 29, c, 0.85, '5 4')
    svg +=
      circle(x, y, 19, c) + circle(x, y, 18, active ? '#61e7d5' : '#0e1c2b')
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
  for (const [j, { name, xy, c, r, total }] of participants.entries()) {
    const [x, y] = xy,
      active = person ? name === person : n.roles.includes(name)
    svg +=
      ring(x, y, r + 16, c, active ? 0.86 : 0.35, '1 4') +
      ring(x, y, r + 8, c, active ? 0.85 : 0.35) +
      circle(x, y, r + 1, c) +
      circle(x, y, r, '#0b1624') +
      circle(x, y, r - 1, c, active ? 0.25 : 0.09)
    if (active) svg += ring(x, y, r + 21, c, 0.6, '15 24')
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
      r + 17,
      name,
      () => follow(name),
      name === person,
      glyph,
    )
    b.title = name + ' · ' + total + ' steps'
  }
  if (!participants.length) {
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
          ? '14 flagged regions · error in σ_stat'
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
        line.style.background = (cells ? j : v > 0) ? '#67ecde' : '#ffbc73'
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
        ? 'Cell ' +
          a[0] +
          ' · pT ' +
          a[1] +
          ', p∥ ' +
          a[2] +
          ' GeV/c. Original ' +
          a[3] +
          'σ, refined ' +
          a[4] +
          'σ.'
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
          ? 'Orange · original     /     Mint · refined'
          : 'Select a bar to inspect the change',
      ),
    )
  } else if (n.demo === 'mutations') {
    const list = el('select')
    list.setAttribute('aria-label', 'Planted change')
    for (const t of [
      'Iterations · 2 to 1',
      'Training events · 2 million to 1,000',
      'Epochs · 8 to 99',
      'Replace grid with one bin',
      'Loosen tolerance',
      'Swap background labels',
    ])
      list.add(new Option(t))
    list.onchange = () =>
      (out.textContent =
        list.selectedIndex < 4
          ? 'Missed · same test results as before'
          : 'Detected · tests reacted to this change')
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
      ? 'Charged pions in an example collision'
      : 'Example beam intensity (% of original)'
    range.setAttribute('aria-label', label)
    range.oninput = () => {
      if (!pion)
        $('nodes').querySelector('.core strong').textContent =
          (100 / range.value).toFixed(3) + '×'
      out.textContent = pion
        ? range.value +
          ' × −4.57 MeV = ' +
          (-4.57 * range.value).toFixed(2) +
          ' MeV'
        : range.value +
          '% intensity → ' +
          (100 / range.value).toFixed(3) +
          ' × original result'
    }
    range.oninput()
    fig.append(el('figcaption', label), range)
  }
  fig.append(out)
  return fig
}
narrow.onchange = () => {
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
    selected = frame.agents['compute-director'] ? 'compute-director' : 'project'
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
  document.body.classList.add('booting')
  const [data, archive, snapshots] = await Promise.all([
    json('research').catch(() => null),
    json('commits').catch(() => null),
    json('history').catch(() => []),
  ])
  frames = snapshots
  for (const f of frames) for (const id of Object.keys(f.agents || {})) ensureRole(id)
  if (data?.schema === 2) {
    const { nodes, investigations } = data.projects[0]
    const byId = new Map(nodes.map((n) => [n.id, n]))
    chapters = investigations.map((c) => ({
      ...c,
      events: c.events.map((e) => ({ ...byId.get(e.id), ...e })),
    }))
    for (const c of chapters)
      $('topics').append(button(c.title, () => openStory(c.events[0].id)))
  } else $('stories').disabled = true
  if (archive?.rows?.length) commitStrip(archive.rows)
  if (archive) timeline.init(archive, frames, chapters)
  else $('timeline').disabled = true
  $('network').onclick = () => sessions()
  $('timeline').onclick = () => timeline.open()
  $('stories').onclick = () => openStory(chapter?.events[moment].id)
  if (!archive) {
    if (chapters.length) openStory()
    else sessions()
  } else {
    route()
    window.onhashchange = route
  }
  await refresh()
  document.body.classList.remove('booting')
  setInterval(refresh, 120000)
}
load().catch((err) => {
  document.body.classList.remove('booting')
  console.error(err.stack)
  $('inspector').textContent = 'Could not load the archive. Reload to retry.'
})
