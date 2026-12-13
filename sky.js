const $ = (id) => document.getElementById(id)
const paths = {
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
    'OmniFold',
    'The project uses machine learning to work backwards from detector traces to the distribution of neutrino interactions.',
    'atom',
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
    null,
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
}
roles.director = roles['compute-director']
roles['director-note'] = roles['note-director']
const narrow = matchMedia('(max-width:660px)')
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
}
function position(id) {
  return narrow.matches ? vertical[id] : roles[id]
}
const colors = (id) =>
  roles[id][5] || roles[current.agents[id]?.[0]]?.[5] || '#8ebdff'
let frames = [],
  current,
  selected = 'compute-director',
  timer,
  latest,
  offline = false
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
function inspector() {
  const box = $('inspector'),
    id = selected,
    c = colors(id)
  box.style.setProperty('--c', c)
  const top = el('div', null, 'line'),
    hub = roles[id][4],
    project = id === 'project'
  const parent = current.agents[id]?.[0]
  const children = project
    ? channels().filter((k) => !current.agents[current.agents[k][0]])
    : channels().filter((k) => current.agents[k][0] === id)
  top.append(el('div', project ? 'Project' : hub ? 'Director' : 'Agent', 'tag'))
  if (!project)
    top.append(
      el(
        'div',
        idle(id) ? 'Paused' : 'Running',
        'state' + (idle(id) ? ' idle' : ''),
      ),
    )
  box.replaceChildren(top, el('h2', label(id)), el('p', roles[id][3]))
  if (current.note) box.prepend(el('div', current.note, 'change'))
  if (!hub) box.append(el('h3', 'Session'), el('p', id))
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
        (project ? 'Project roles' : 'Assigned agents') +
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
    row(current.agents[parent] ? parent : 'project')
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
  box.append(button('Trace a decision', () => story('anchor'), 'cta', 'arrow'))
  box.scrollTop = 0
}
function select(id) {
  stop()
  selected = id
  draw()
  inspector()
  if (innerWidth <= 960) $('inspector').scrollIntoView({ block: 'nearest' })
}
let still = matchMedia('(prefers-reduced-motion: reduce)').matches
function motion() {
  const b = $('motion')
  b.innerHTML = '<i>' + icon(still ? 'play' : 'pause') + '</i>'
  b.setAttribute('aria-label', still ? 'Resume motion' : 'Pause motion')
  if (still || $('map').hidden) $('sky').pauseAnimations()
  else $('sky').unpauseAnimations()
}
$('motion').onclick = () => {
  still = !still
  motion()
}
// Deterministic dust is decorative. Only running assignments get moving light.
function draw() {
  const w = narrow.matches ? 600 : 1000,
    h = narrow.matches ? 690 : 600
  $('sky').setAttribute('viewBox', '0 0 ' + w + ' ' + h)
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
  const ids = ['project', ...channels()]
  for (const id of ids) {
    const [x, y] = position(id),
      hub = roles[id][4],
      c = colors(id)
    if (!hub) continue
    const size = narrow.matches
      ? 153
      : id === 'project'
        ? 338
        : id.includes('ops')
          ? 155
          : id.includes('note')
            ? 174
            : 224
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
      '<g transform="translate(' + x + ' ' + y + ') rotate(-27) scale(1 .71)">'
    for (const [r, o, d] of [
      [size, 0.2, ''],
      [size + 7, 0.3, '1 8'],
      [size * 0.81, 0.14, ''],
      [size * 1.33, 0.12, '3 9'],
    ])
      svg += ring(0, 0, r, c, o, d)
    for (let j = 0; j < 285; j++) {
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
  for (const [i, id] of channels().entries()) {
    const parent = current.agents[id][0],
      direct = !!current.agents[parent]
    const [x, y] = position(direct ? parent : 'project'),
      [a, b] = position(id),
      c = colors(id)
    const bend = a > x ? 0.19 : -0.19
    const path =
      'M' +
      x +
      ' ' +
      y +
      ' Q' +
      ((x + a) / 2 - (b - y) * bend) +
      ' ' +
      ((y + b) / 2 + (a - x) * bend) +
      ' ' +
      a +
      ' ' +
      b
    const active = direct && !idle(id) && !idle(parent)
    svg +=
      '<path fill="none" d="' +
      path +
      '" stroke="' +
      c +
      '" stroke-opacity="' +
      (active ? 0.64 : 0.38) +
      '" stroke-width="' +
      (active ? 1.55 : 1.3) +
      '" stroke-dasharray="' +
      (direct ? '' : '3 6') +
      '"/>'
    if (active)
      svg +=
        '<g>' +
        circle(0, 0, 8, c, 0.11) +
        circle(0, 0, 4, c, 0.37) +
        circle(0, 0, 2, 'white') +
        '<animateMotion path="' +
        path +
        '" dur="' +
        (4 + (i % 4)) +
        's" begin="-' +
        i * 0.77 +
        's" repeatCount="indefinite"/></g>'
  }
  const nodes = $('nodes'),
    focus = nodes.contains(document.activeElement)
  nodes.replaceChildren()
  for (const id of ids) {
    const [x, y] = position(id),
      [, , name, , hub] = roles[id],
      c = colors(id),
      r = hub ? 27 : 8
    svg += circle(x, y, r + 14, c, 0.055) + ring(x, y, r + 6, c, 0.5)
    if (hub) svg += ring(x, y, 43, c, 0.55, '1 4') + ring(x, y, 53, c, 0.25)
    if (id === selected)
      svg += ring(x, y, r + 11, c, 1) + ring(x, y, r + 16, c, 0.85, '12 15')
    svg +=
      circle(x, y, r + 1, c) +
      circle(x, y, r, '#0b1724') +
      circle(x, y, r - 1, c, hub ? 0.17 : idle(id) ? 0 : 0.35)
    if (!hub && !idle(id)) svg += circle(x, y, 5, c) + circle(x, y, 2.5, '#fff')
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
    if (idle(id)) n.dataset.paused = ''
    n.setAttribute('aria-pressed', id === selected)
    nodes.append(n)
  }
  if (focus)
    nodes.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
  $('sky').innerHTML = svg
  $('sky').setCurrentTime(0)
  motion()
}
function show(index) {
  current = frames[index]
  const slider = $('range')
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
  $('totals').textContent =
    running(current) +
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
      bar.style.height = running(f) * 2.6 + 'px'
      return bar
    }),
  )
  if (current.focus) selected = current.focus
  else if (current === latest && $('stamp').dataset.archive === 'true')
    selected = 'compute-director'
  $('stamp').dataset.archive = String(current !== latest)
  if (selected !== 'project' && !current.agents[selected])
    selected = channels().find((k) => roles[k] === roles[selected]) || 'project'
  draw()
  inspector()
}
function stop() {
  clearInterval(timer)
  timer = null
  $('play').innerHTML = '<i>' + icon('play') + '</i>'
  $('play').setAttribute('aria-label', 'Replay check-ins')
}
$('play').onclick = () => {
  if (timer) return stop()
  if (!frames.length) return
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
  if (frames.length) show(+e.target.value)
}
$('latest').onclick = () => {
  stop()
  if (frames.length) show(frames.length - 1)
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
    const agents = {}
    for (const a of j.hierarchy) {
      if (
        Object.hasOwn(roles, a.name) &&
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
    if (latest) frames.pop()
    latest = {
      agents,
      time: j.heartbeat_utc,
      interval: j.heartbeat_interval_min,
    }
    frames.push(latest)
    offline = false
  } catch {
    offline = true
  }
  if (!frames.length) {
    $('inspector').replaceChildren(
      el('p', 'Check-ins unavailable.'),
      button('Browse investigations', () => story('question'), 'cta'),
    )
    return
  }
  if (
    !current ||
    !frames.includes(current) ||
    current === latest ||
    current === frames.at(-1)
  )
    show(frames.length - 1)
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
space.addEventListener(
  'click',
  (e) => {
    if (e.detail && moved > 4) e.stopPropagation()
  },
  true,
)
window.addEventListener('resize', () => {
  if (!$('map').hidden) fit()
})
narrow.onchange = () => {
  if (current) draw()
}
let records = []
const titles = {
  question: 'The physics',
  anchor: 'The comparison',
  stop: 'A missing value',
  repair: 'Revised test',
  diff: 'Six differences',
  report: 'Repeat check',
  decision: 'Human decision',
  control: 'Remaining mismatch',
  shape: 'The empty test',
  closure: 'A narrow pass',
  coverage: 'An open question',
}
function mode(map) {
  stop()
  $('map').hidden = !map
  $('cases').hidden = map
  $('network').setAttribute('aria-pressed', map)
  $('stories').setAttribute('aria-pressed', !map)
  motion()
  if (map) fit()
}
function story(id) {
  mode(false)
  const n = records.find((a) => a.id === id),
    paper = $('paper')
  if (!n) {
    paper.textContent = 'Records unavailable.'
    return
  }
  const steps = $('steps')
  steps.replaceChildren()
  for (const a of records) {
    if (a.id === 'anchor') steps.append(el('h3', '01 / Refining a measurement'))
    if (a.id === 'shape') steps.append(el('h3', '02 / Finding a hidden signal'))
    const b = button(titles[a.id] || a.title, () => story(a.id))
    b.setAttribute('aria-pressed', n === a)
    steps.append(b)
  }
  const step = steps.querySelector('[aria-pressed=true]')
  steps.scrollLeft =
    step.offsetLeft - (steps.clientWidth - step.offsetWidth) / 2
  paper.replaceChildren(
    el('div', n.kind + ' · ' + (n.date || 'Research context'), 'eyebrow'),
    el('h2', n.title),
    el('p', n.summary),
  )
  for (const m of n.metrics || []) {
    const metric = el('div', m.label, 'metric')
    metric.prepend(el('b', m.value))
    paper.append(metric)
  }
  if (n.limit) paper.append(el('h3', 'Limits', 'limit'), el('p', n.limit))
  paper.append(el('h3', 'Attribution'), el('p', n.attribution))
  for (const s of n.sources) {
    const url = new URL(s.url)
    if (!['https://github.com', 'https://arxiv.org'].includes(url.origin))
      continue
    const link = el('a', s.label + ' ↗')
    link.href = url
    paper.append(link)
  }
  if (n.handoff) {
    const flow = el('div', null, 'flow')
    const arrow = el('i')
    arrow.innerHTML = icon('arrow')
    flow.append(el('span', n.handoff[0]), arrow, el('span', n.handoff[1]))
    paper.querySelector('h2').after(flow)
  }
  if (n.plot) {
    const plot = el('figure')
    const { caption, bars, maximum } = n.plot
    plot.append(el('figcaption', caption))
    for (const [key, value] of bars) {
      const row = el('div', key),
        bar = el('span')
      bar.style.width = (value / maximum) * 100 + '%'
      row.append(bar, el('b', value + '%'))
      plot.append(row)
    }
    paper.querySelector('.metric').before(plot)
  }
  const next = records[records.indexOf(n) + 1]
  paper.append(
    button(
      next ? 'Next · ' + titles[next.id] : 'Back to agent map',
      () => (next ? story(next.id) : mode(true)),
      'cta',
      'arrow',
    ),
  )
  window.scrollTo(0, 0)
}
$('network').onclick = () => mode(true)
$('stories').onclick = () => story('question')
fit()
json('research')
  .then((data) => {
    records = data.projects[0].nodes
    if (!$('cases').hidden) story('question')
  })
  .catch(() => {})
frames = await json('history').catch(() => [])
await refresh()
setInterval(refresh, 120000)
