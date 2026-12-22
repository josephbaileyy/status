const $ = (id) => document.getElementById(id)
const repo = 'https://github.com/josephbaileyy/MINERvA-OmniFold/'
const dayMS = 86400000
const iso = (t) => new Date(t).toISOString().slice(0, 10)
const dayName = (d) =>
  new Date(d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
const clock = (t) => new Date(t).toISOString().slice(11, 19)
const fmt = (v) => v.toLocaleString('en-US')
const palette = [
  '#72ebdc',
  '#94bcff',
  '#b99cff',
  '#e19adb',
  '#ffbd77',
  '#80e1ad',
  '#8dd8ff',
  '#bca6f9',
]
const glyphs = ['ops', 'atom', 'net', 'lens', 'ops', 'check', 'pen', 'chip']
const themes = [
  'The outgoing muon gives clues about how the neutrino interacted. The two-dimensional analysis separates motion along the beam from motion across it.',
  'Adding visible energy from the other particles lets the analysis ask what happened beyond the muon.',
  'The analysis adds variables such as momentum transfer and the mass of the system produced in the collision.',
  'These diagnostic studies explore a representation of individual particles. They supply no publication uncertainty.',
  'These records examine how changes in the beam, model, detector and statistical sample can move a measurement.',
  'Tests, reviews and receipts document how claims were checked. A test record alone says nothing about whether the check passed.',
  'The analysis note, figures and related documents connect the scientific argument to its supporting records.',
  'Plans, decisions and handoffs define who can act and what evidence a decision requires.',
]
const landmarks = {
  '2026-04-25': [
    'The first analysis',
    'The public record opens with a two-dimensional OmniFold analysis. The starting question is how to recover neutrino interactions from the particles the detector sees.',
    'commit/d32393555f613cdd0d7f7fd96eb991ac34e27457',
  ],
  '2026-05-30': [
    'Beyond the muon',
    'The analysis adds a third quantity, the energy available from other particles in the collision.',
    'commit/8ca52cc0527687dc572b9190f218f96b32101c84',
  ],
  '2026-06-07': [
    'A fifth dimension',
    'Adding the invariant mass of the particles produced in the collision opened a new question. Could the method recover a feature hidden in that distribution?',
    'commit/eb34426554a72930e88d49c602c854e77e8748b5',
  ],
  '2026-08-23': [
    'A request to prove the grader wrong',
    'The builder tried to disprove a review of its own work. It reproduced the objections instead. The grader kept responsibility for the verdict.',
    'CONFIRMATION-20260823-builder-response-to-gate1-round4.md',
  ],
  '2026-09-02': [
    'Who can judge a result?',
    'Two teams objected to grading a measurement they had helped produce. Joseph directed one team to apply the annotation. The record preserves the objection and the resulting loss of independence.',
    'DECISION-20260902-two-lane-consensus-cause4-M-and-its-supersession.md',
  ],
  '2026-09-28': [
    'An independent route',
    'A second evaluator was prepared to recompute the decisions from the same outputs. Agreement could verify the calculation while leaving the calibration open.',
    'HANDOFF-20260928-s5p-recompute.md',
  ],
  '2026-11-28': [
    'Handwritten review',
    'Joseph marked up 27 passages by hand. A transcription agent added 16 suggestions of its own. The team tracked their origins separately, and two proposed statements stopped at fact checking.',
    'DECISION-20261128-joseph-handwritten-notes-batch1.md',
  ],
  '2026-12-01': [
    'First public check-ins',
    'The dashboard began tracking tasks and owners. The early records include jointly owned work. Select a check-in to see the tasks recorded at that moment.',
  ],
  '2026-12-07': [
    'From tasks to sessions',
    'The log began recording named sessions and their reporting relationships. Earlier task lists remain visible in their original form.',
  ],
}
function source(text, url) {
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener'
  a.textContent = text + ' ↗'
  return a
}
function clockPoint(fraction, r, x, y) {
  const a = fraction * 2 * Math.PI
  return [x + Math.sin(a) * r, y - Math.cos(a) * r]
}
function mount(svg, marks, motion) {
  $('nodes').replaceChildren(...marks)
  $('sky').innerHTML = svg
  $('sky').setCurrentTime(0)
  motion()
}
function place(b, x, y, w, h, color, gap) {
  b.style.cssText =
    'left:' +
    (x * 100) / w +
    '%;top:' +
    (y * 100) / h +
    '%;--c:' +
    color +
    ';--gap:' +
    (gap * 100) / w +
    'cqw'
  return b
}
// The first dashboard recorded joint tasks, with no reporting hierarchy.
// How late the newest check-in is, in whole hours, or 0 while it still counts as current.
// The hourly writer often pauses for a few hours, so the page waits six hours (or two
// intervals, if longer) before it says so, and then says it plainly in gray.
export function lateHours(time, interval) {
  const age = Date.now() - Date.parse(time)
  return age > Math.max(6 * 3600000, 2 * 60000 * (interval || 60))
    ? Math.floor(age / 3600000)
    : 0
}
export const lateWords = (hours) =>
  'Last update ' + (hours < 48 ? hours + ' hours' : Math.floor(hours / 24) + ' days') + ' ago'
export function taskMap(
  frame,
  { el, button, backdrop, viewport, motion, stop, roleHistory, frames },
) {
  const [w, h] = viewport(),
    x = w / 2,
    y = h / 2 - 15
  let { svg, circle, ring } = backdrop([['jobs', x, y, palette[0], w * 0.34]])
  const box = $('inspector')
  function choose(i) {
    stop()
    const [name, owners, state] = frame.tasks[i]
    box.replaceChildren(
      el('small', 'Task · ' + state),
      el('h2', name),
      el('p', 'Recorded owners · ' + owners.join(', ')),
      button('All tasks', all, 'cta'),
    )
    for (const id of owners) roleHistory(box, id, frames)
  }
  function all() {
    box.replaceChildren(
      el('small', 'Task snapshot'),
      el('h2', frame.tasks.length + ' tracked tasks'),
      el('p', 'Select a task to see its recorded owners.'),
    )
    frame.tasks.forEach(([name, , state], i) =>
      box.append(button(name + ' · ' + state, () => choose(i), 'row', 'next')),
    )
  }
  const nodes = frame.tasks.map(([name, , state], i) => {
    const [a, b] = clockPoint(i / frame.tasks.length, 1, 0, 0),
      xx = x + a * w * 0.355,
      yy = y + b * h * 0.36
    const c =
      state === 'running'
        ? palette[0]
        : state === 'ok'
          ? palette[1]
          : palette[4]
    svg +=
      ring(xx, yy, 25, c, 0.55) +
      circle(xx, yy, 14, c) +
      circle(xx, yy, 11, state === 'running' ? c : '#0c1b28')
    const n = button(null, () => choose(i), 'node')
    n.append(el('span', name))
    return place(n, xx, yy, w, h, c, 28)
  })
  const core = button(null, all, 'core taskTitle')
  core.append(el('small', 'Task record'), el('strong', dayName(frame.time)))
  mount(svg, [...nodes, core], motion)
  all()
}
export function createTimeline(ui) {
  const {
    el,
    button,
    backdrop,
    viewport,
    motion,
    stop,
    fit,
    enter,
    schedule,
    openStory,
    sessions,
  } = ui
  const rail = $('range'),
    scale = $('scale'),
    box = $('inspector')
  const days = [],
    byDate = new Map(),
    byHash = new Map(),
    bySession = new Map()
  let archive,
    day,
    record,
    topic = -1,
    trail = null,
    windowRows = [],
    allRows = [],
    live = false,
    newest,
    offline = false
  const getDay = (key) => {
    if (!byDate.has(key)) {
      const d = { key, rows: [], events: [] }
      days.push(d)
      byDate.set(key, d)
    }
    return byDate.get(key)
  }
  function init(data, frames, chapters) {
    archive = data
    const first = data.rows[0][0] * 1000,
      last = Math.max(
        data.rows.at(-1)[0] * 1000,
        Date.parse(frames.at(-1)?.time) || 0,
      )
    for (let t = Date.parse(iso(first)); t <= last; t += dayMS) getDay(iso(t))
    for (const [
      seconds,
      sha,
      mask,
      action,
      credits,
      ids,
      parents,
    ] of data.rows) {
      const t = seconds * 1000,
        d = getDay(iso(t))
      const row = { t, sha, mask, action, credits, ids, parents, day: d }
      d.rows.push(row)
      byHash.set(sha, row)
      for (const id of ids) {
        if (!bySession.has(id)) bySession.set(id, [])
        bySession.get(id).push(row)
      }
    }
    for (const c of chapters) {
      for (const e of c.events) {
        const d = byDate.get(e.date)
        if (d) d.events.push({ ...e, chapter: c.title })
      }
    }
    update(frames)
    for (const d of days) {
      const title = landmarks[d.key]?.[0] || d.events[0]?.title
      if (title)
        $('milestone').add(new Option(dayName(d.key) + ' · ' + title, d.key))
    }
    $('coverage').replaceChildren(
      el(
        'p',
        fmt(data.rows.length) +
          ' commits reachable from the public main branch through ' +
          clock(data.rows.at(-1)[0] * 1000) +
          ' UTC on ' +
          dayName(iso(data.rows.at(-1)[0] * 1000)) +
          '. ' +
          frames.length +
          ' archived dashboard revisions. Repeated timestamps are retained. The latest check-in refreshes separately. Private conversations are excluded.',
      ),
      source('Research snapshot', repo + 'tree/' + data.head),
    )
  }
  function update(frames, failed = false) {
    newest = frames.at(-1)
    offline = failed
    if (!archive) return
    const atEnd = live
    for (const d of days) d.rows = d.rows.filter((r) => !r.frame)
    for (const f of frames) {
      const t = Date.parse(f.time)
      while (days.at(-1).key < iso(t))
        getDay(iso(Date.parse(days.at(-1).key) + dayMS))
      const d = getDay(iso(t))
      const row = {
        t,
        frame: f,
        day: d,
        mask: 0,
        action: f.tasks ? 'Task check-in' : 'Session check-in',
      }
      d.rows.push(row)
      if (record?.frame === f) record = row
    }
    for (const d of days) d.rows.sort((a, b) => a.t - b.t)
    allRows = days.flatMap((d) => d.rows)
    if (day && !$('calendar').hidden) {
      if (atEnd) day = days.at(-1)
      if (record?.frame && !day.rows.includes(record)) record = day.rows.at(-1)
      render()
    }
  }
  function open(id = '') {
    if (!archive) return
    enter()
    trail = null
    topic = -1
    live = (!id || id === 'latest') && !!newest
    record = byHash.get(id.replace(/^commit-/, '')) || null
    day = record?.day || byDate.get(id) || days.at(-1)
    scale.value = record ? 'records' : 'all'
    fit()
    render()
  }
  function hit(d) {
    return !!(landmarks[d.key] || d.events.length)
  }
  function items() {
    if (trail) return bySession.get(trail)
    if (scale.value === 'every') return allRows
    if (scale.value === 'records') return day.rows
    if (scale.value === 'month')
      return days.filter((d) => d.key.slice(0, 7) === day.key.slice(0, 7))
    return days
  }
  function pick(i) {
    const v = windowRows[i]
    if (!v) return
    record = v.day ? v : null
    day = v.day || v
    live = !!newest && !record && day === days.at(-1) && topic === -1
    render()
  }
  function jump(r) {
    stop()
    live = false
    if (r.frame) {
      sessions(r.frame.rev)
      return
    }
    if (trail && !r.ids.includes(trail)) trail = null
    record = r
    day = r.day
    topic = -1
    scale.value = trail ? 'trail' : 'records'
    render()
  }
  function scrub(i) {
    stop()
    pick(i)
  }
  function play() {
    if (!day || windowRows.length < 2) return
    if (windowRows.at(-1) === (record || day)) pick(0)
    $('play').innerHTML = '<i>' + ui.icon('pause') + '</i>'
    $('play').setAttribute('aria-label', 'Pause history')
    function tick() {
      if (document.hidden || document.querySelector('dialog').open) {
        schedule(tick, 500)
        return
      }
      let i = windowRows.indexOf(record || day) + 1
      while (
        i < windowRows.length - 1 &&
        windowRows[i].rows?.length === 0 &&
        !hit(windowRows[i])
      )
        i++
      if (i >= windowRows.length) {
        stop()
        return
      }
      pick(i)
      if (i === windowRows.length - 1) stop()
      else schedule(tick, delay())
    }
    function delay() {
      return (
        (record
          ? record.frame
            ? 1150
            : 650
          : hit(day)
            ? 3600
            : day.rows.length
              ? 850
              : 300) / Number($('speed').value)
      )
    }
    schedule(tick, delay())
  }
  function changeScale() {
    stop()
    trail = null
    topic = -1
    live = false
    if (scale.value === 'every') record = record || allRows[0]
    else record = scale.value === 'records' ? day.rows[0] : null
    if (!record && scale.value === 'records') scale.value = 'all'
    render()
  }
  scale.onchange = changeScale
  $('milestone').onchange = (e) => {
    if (e.target.value) open(e.target.value)
    e.target.value = ''
  }
  $('back').onclick = () => scrub(+rail.value - 1)
  $('forward').onclick = () => scrub(+rail.value + 1)
  function render() {
    if (!day) return
    windowRows = items()
    const i = windowRows.indexOf(record || day)
    history.replaceState(
      null,
      '',
      live
        ? '#latest'
        : record?.frame?.rev
          ? '#check-' + record.frame.rev
          : record?.sha
            ? '#commit-' + record.sha
            : '#' + day.key,
    )
    rail.max = windowRows.length - 1
    rail.value = i
    rail.setAttribute('aria-label', record ? 'Record' : 'Calendar day')
    rail.setAttribute(
      'aria-valuetext',
      dayName(day.key) + (record ? ' ' + clock(record.t) : ''),
    )
    $('back').disabled = !i
    $('forward').disabled = i === windowRows.length - 1
    scale.querySelector('[value=records]').disabled = !day.rows.length
    $('stamp').replaceChildren(
      el('b', dayName(day.key)),
      record ? clock(record.t) + ' UTC' : day.rows.length + ' records',
    )
    $('totals').textContent = record ? i + 1 + ' / ' + windowRows.length : ''
    $('latest').innerHTML = 'Latest <i>' + ui.icon('end') + '</i>'
    const bars = $('bars'),
      labels = $('axisLabels')
    const width = bars.clientWidth || 500,
      step = Math.max(1, Math.ceil(windowRows.length / (width / 2)))
    const list = [],
      ticks = []
    for (let j = 0; j < windowRows.length; j += record ? step : 1) {
      const r = windowRows[j]
      if (j % step === 0) {
        const group = windowRows.slice(j, j + step)
        const value = record ? 1 : Math.max(...group.map((d) => d.rows.length))
        const b = el('i', null, j <= i ? 'past' : '')
        b.style.height = (record ? 14 : 2 + Math.log1p(value) * 5) + 'px'
        if (group.some((d) => d.key && hit(d))) b.classList.add('marked')
        list.push(b)
      }
      if (!record) {
        const date = new Date(r.key)
        const isMonth = scale.value === 'month'
        if (isMonth ? date.getUTCDate() % 7 === 1 : date.getUTCDate() === 1) {
          const tick = el(
            'span',
            isMonth
              ? String(date.getUTCDate())
              : date.toLocaleString('en', { month: 'short', timeZone: 'UTC' }),
          )
          tick.style.left = (j * 100) / (windowRows.length - 1) + '%'
          ticks.push(tick)
        }
      }
    }
    bars.replaceChildren(...list)
    labels.replaceChildren(...ticks)
    redraw()
    inspect()
  }
  function redraw() {
    if (!day) return
    const team = live ? newest : record?.frame
    $('map').classList.toggle('team', !!team)
    if (team) {
      ui.showTeam(team)
      return
    }
    const [w, h] = viewport(),
      mobile = w === 600,
      x = w / 2,
      y = h / 2 - 10,
      R = mobile ? 129 : 153
    const points = mobile
      ? [
          [108, 92],
          [300, 58],
          [492, 92],
          [79, 302],
          [521, 302],
          [105, 540],
          [300, 578],
          [495, 540],
        ]
      : [
          [237, 105],
          [492, 55],
          [763, 105],
          [113, 280],
          [881, 280],
          [238, 454],
          [500, 504],
          [760, 454],
        ]
    const sets = archive.topics.map((name, i) =>
      day.rows.filter((r) => r.mask & (1 << i)),
    )
    const nodes = []
    let { svg, circle, ring } = backdrop([
      ['time', x, y, '#71dfef', R * 1.7],
      ...points.map(([a, b], i) => [
        't' + i,
        a,
        b,
        palette[i],
        sets[i].length ? R * 0.77 : R * 0.35,
      ]),
    ])
    for (let i = 0; i < points.length; i++) {
      const [a, b] = points[i]
      for (let j = i + 1; j < points.length; j++) {
        const count = sets[i].filter((r) => r.mask & (1 << j)).length
        if (!count) continue
        const [u, v] = points[j],
          c = palette[i]
        const path =
          'M' +
          [a, b] +
          ' Q' +
          [(a + u + x) / 3, (b + v + y) / 3] +
          ' ' +
          [u, v]
        const active =
          topic === i ||
          topic === j ||
          (record?.mask & (1 << i) && record?.mask & (1 << j))
        svg +=
          '<path fill="none" d="' +
          path +
          '" stroke="' +
          c +
          '" opacity="' +
          (active ? 0.78 : 0.29) +
          '" stroke-width="' +
          (1 + Math.log1p(count) * 0.48) +
          '"/>'
        if (
          active ||
          (topic < 0 &&
            !record &&
            j ===
              sets.findIndex(
                (s, k) => k > i && s.some((r) => r.mask & (1 << i)),
              ))
        ) {
          svg +=
            '<g>' +
            circle(0, 0, 7, c, 0.2) +
            circle(0, 0, 2.5, c) +
            '<animateMotion path="' +
            path +
            '" dur="' +
            (5 + (j % 4)) +
            's" begin="-' +
            i +
            's" repeatCount="indefinite"/></g>'
        }
      }
    }
    svg +=
      circle(x, y, R - 10, '#091423', 0.94) +
      ring(x, y, R + 21, '#7adfef', 0.4, '1 5') +
      ring(x, y, R - 10, '#6fe7d8', 0.65)
    for (let i = 0; i < 96; i++) {
      const [a, b] = clockPoint(i / 96, R - 20, x, y)
      svg += circle(a, b, i % 4 ? 0.7 : 2, '#a7dfef', 0.68)
    }
    for (const r of day.rows) {
      const t = (r.t % dayMS) / dayMS,
        active = r === record || (topic >= 0 && r.mask & (1 << topic))
      const [a, b] = clockPoint(t, R - 6, x, y),
        [u, v] = clockPoint(t, R + (active ? 24 : 10), x, y)
      const c = active ? '#fff' : r.frame ? '#ffc580' : '#66efdb'
      svg +=
        '<path d="M' +
        [a, b] +
        ' L' +
        [u, v] +
        '" stroke="' +
        c +
        '" stroke-width="' +
        (active ? 4 : 2) +
        '"/>'
      if (active) svg += circle(u, v, 4, c)
    }
    points.forEach(([a, b], i) => {
      const count = sets[i].length,
        c = palette[i],
        active = topic === i || !!(record?.mask & (1 << i))
      const radius = 17 + Math.log1p(count) * 4
      svg +=
        ring(a, b, radius + 8, c, active ? 1 : 0.6, '2 4') +
        circle(a, b, radius + 1, c, count ? 1 : 0.4) +
        circle(a, b, radius, '#0a1827') +
        circle(a, b, radius - 1, c, active ? 0.46 : count ? 0.19 : 0.03)
      const btn = button(
        null,
        () => {
          stop()
          topic = topic === i ? -1 : i
          record = null
          trail = null
          if (['records', 'trail', 'every'].includes(scale.value))
            scale.value = 'all'
          render()
          if (innerWidth <= 960) box.scrollIntoView({ block: 'nearest' })
        },
        'node big',
        glyphs[i],
      )
      btn.setAttribute('aria-pressed', active)
      if (!count) btn.classList.add('quiet')
      btn.append(el('span', archive.topics[i] + ' · ' + count))
      nodes.push(place(btn, a, b, w, h, c, radius + 12))
    })
    const ids = [...new Set(day.rows.flatMap((r) => r.ids || []))]
    ids.forEach((id, i) => {
      const c = '#96c9ff'
      const [xx, yy] = clockPoint(
        0.5 + (i - (ids.length - 1) / 2) * 0.098,
        R - (mobile ? 33 : 42),
        x,
        y,
      )
      const b = button('S' + id, () => follow(id), 'trailDot')
      b.title = 'Follow session ' + id
      b.setAttribute('aria-label', b.title)
      b.setAttribute('aria-pressed', record?.ids?.includes(id) || false)
      nodes.push(place(b, xx, yy, w, h, c, 0))
    })
    const center = button(
      null,
      () => {
        if (day.rows.length) {
          scale.value = record ? 'all' : 'records'
          changeScale()
        }
      },
      'clockCore',
    )
    center.append(
      el('small', record ? clock(record.t) : 'UTC · 24 H'),
      el(
        'strong',
        record
          ? record.frame
            ? 'Check-in'
            : record.action
          : dayName(day.key).split(',')[0],
      ),
      el(
        'span',
        record
          ? 'Day overview'
          : day.rows.length
            ? day.rows.length + ' records ↗'
            : 'No records',
      ),
    )
    nodes.push(place(center, x, y, w, h, '#88e7ed', 0))
    mount(svg, nodes, motion)
  }
  function follow(id) {
    stop()
    live = false
    trail = id
    topic = -1
    record = bySession.get(id)[0]
    day = record.day
    scale.value = 'trail'
    render()
  }
  function inspect() {
    const rows =
      topic < 0 ? day.rows : day.rows.filter((r) => r.mask & (1 << topic))
    const checks = rows.filter((r) => r.frame)
    const card = landmarks[day.key]
    const list = box
    list.style.setProperty('--c', palette[topic] || palette[0])
    list.replaceChildren(
      el(
        'small',
        trail
          ? 'Session ' + trail + ' · commit trail'
          : dayName(day.key) + ' · UTC',
      ),
    )
    list.scrollTop = 0
    if (live) {
      const late = lateHours(newest.time, newest.interval)
      const count = Object.values(newest.agents).filter(
        (a) => a[1] === 'running',
      ).length
      list.append(
        el('h2', 'How the research evolved'),
        el(
          'p',
          fmt(archive.rows.length) +
            ' commits since ' +
            dayName(days[0].key) +
            '. Follow how a measurement became a series of tests, reviews and decisions.',
        ),
      )
      list.append(
        button(
          'Replay from April',
          () => {
            open(days[0].key)
            play()
          },
          'cta',
          'play',
        ),
      )
      list.append(
        el(
          'h3',
          (offline ? 'Archived' : late ? 'Last' : 'Latest') +
            ' check-in · ' +
            clock(Date.parse(newest.time)).slice(0, 5) +
            ' UTC',
        ),
        el(
          'p',
          count +
            ' sessions marked running. Select a role to trace its history.',
        ),
        button('Explore sessions', () => sessions(), 'row', 'arrow'),
        button(
          'See this day’s records · ' + day.rows.length,
          () => open(day.key),
          'row',
          'arrow',
        ),
      )
      const directory = el('details', null, 'directory')
      const select = el('select')
      select.setAttribute('aria-label', 'Follow a session')
      select.add(new Option('Choose a session', ''))
      for (const [id, items] of bySession) {
        select.add(
          new Option(
            'S' +
              id +
              ' · ' +
              dayName(items[0].day.key) +
              ' · ' +
              items.length +
              ' commit' +
              (items.length === 1 ? '' : 's'),
            id,
          ),
        )
      }
      select.onchange = () => {
        if (select.value) follow(Number(select.value))
      }
      directory.append(
        el('summary', bySession.size + ' session trails'),
        select,
        el(
          'p',
          'Each trail connects public commits that explicitly reference the same session. Numbers replace the original identifiers.',
        ),
      )
      list.append(directory)
      return
    }
    if (record) {
      if (record.frame) {
        const f = record.frame
        list.append(
          el('h2', record.action),
          el(
            'p',
            f.note ||
              (f.tasks
                ? f.tasks.length + ' tasks reported.'
                : Object.keys(f.agents).length +
                  ' running or paused sessions.'),
          ),
          button(
            'Explore this check-in',
            () => sessions(f.rev),
            'cta',
            'arrow',
          ),
        )
        if (f.rev)
          list.append(
            source(
              'Public revision',
              'https://github.com/josephbaileyy/status/blob/' +
                f.rev +
                '/status.json',
            ),
          )
      } else {
        const r = record
        list.append(
          el('h2', r.action + ' · ' + r.sha.slice(0, 7)),
          el(
            'p',
            archive.topics.filter((_, i) => r.mask & (1 << i)).join(' · ') ||
              (r.parents.length > 1
                ? 'Merged histories'
                : 'Other project files'),
          ),
        )
        list.append(
          source('Inspect change on GitHub', repo + 'commit/' + r.sha),
        )
        list.append(
          el('h3', 'Recorded credit'),
          el(
            'p',
            r.credits.length
              ? r.credits.join(', ') + ' · co-author credit'
              : 'No recognized AI co-author credit.',
          ),
        )
        for (const id of r.ids)
          list.append(
            button(
              'Follow session ' +
                id +
                ' · ' +
                bySession.get(id).length +
                ' commits',
              () => follow(id),
              'row',
              'arrow',
            ),
          )
        if (trail)
          list.append(
            el(
              'p',
              'Playback follows commits with this session reference across dates.',
            ),
          )
        if (r.parents.length) list.append(el('h3', 'Previous work'))
        for (const id of r.parents) {
          const prev = byHash.get(archive.rows[id][1])
          list.append(
            button(
              prev.action + ' · ' + prev.sha.slice(0, 7),
              () => jump(prev),
              'row',
              'next',
            ),
          )
        }
      }
      list.append(button('Back to day', () => open(day.key), 'cta'))
      return
    }
    const last = day === days.at(-1)
    if (topic >= 0) {
      list.append(
        el('h2', archive.topics[topic]),
        el('p', themes[topic]),
        button('All topics', () => open(day.key), 'row', 'arrow'),
      )
    } else {
      const e = day.events[0],
        title = card?.[0] || e?.title
      const counts = archive.topics
        .map((name, i) => [name, rows.filter((r) => r.mask & (1 << i)).length])
        .sort((a, b) => b[1] - a[1])
      list.append(
        el(
          'h2',
          title ||
            (rows.length
              ? counts[0][1]
                ? counts[0][0]
                : 'Project history'
              : 'A gap in the record'),
        ),
      )
      if (card) {
        list.append(el('p', card[1]))
        if (card[2])
          list.append(
            source(
              'Original record',
              repo +
                (card[2].startsWith('commit/')
                  ? card[2]
                  : 'blob/' + archive.head + '/docs/orchestration/' + card[2]),
            ),
          )
      } else if (e) {
        list.append(el('p', e.summary))
        if (e.limit) list.append(el('p', e.limit, 'caution'))
      } else if (!rows.length)
        list.append(
          el(
            'p',
            'No commit or dashboard revision is recorded on this UTC day. Work may have happened outside these records.',
          ),
        )
      else if (counts[0][1])
        list.append(el('p', themes[archive.topics.indexOf(counts[0][0])]))
      for (const id of new Set(day.events.map((e) => e.chapter))) {
        const start = day.events.find((e) => e.chapter === id)
        list.append(
          button('Explore · ' + id, () => openStory(start.id), 'row', 'arrow'),
        )
      }
      if (checks.length)
        list.append(
          button(
            checks.length + ' check-ins · open ' + (last ? 'latest' : 'first'),
            () => sessions((last ? checks.at(-1) : checks[0]).frame.rev),
            'row',
            'arrow',
          ),
        )
    }
    const ids = new Set(rows.flatMap((r) => r.ids || []))
    const tagged = rows.filter((r) => r.credits?.length)
    if (rows.length) {
      list.append(
        el(
          'h3',
          fmt(rows.length - checks.length) +
            ' commits' +
            (checks.length ? ' · ' + checks.length + ' check-ins' : ''),
        ),
      )
      if (tagged.length)
        list.append(el('p', tagged.length + ' with AI co-author credit'))
      for (const id of ids)
        list.append(
          button(
            'Follow session ' +
              id +
              ' · ' +
              bySession.get(id).length +
              ' commits',
            () => follow(id),
            'row',
            'arrow',
          ),
        )
    }
    const records = el('details')
    records.append(
      el(
        'summary',
        rows.length
          ? 'Browse all ' + rows.length + ' records'
          : 'No matching records',
      ),
    )
    let shown = 0
    function more() {
      const slice = rows.slice(shown, shown + 30)
      for (const r of slice) {
        const row = button(
          clock(r.t) +
            '   ' +
            r.action +
            '   ' +
            (r.sha || r.frame.rev || 'latest').slice(0, 7),
          () => jump(r),
          'row log',
          'next',
        )
        records.append(row)
      }
      shown += slice.length
      if (shown < rows.length) {
        const next = button(
          'More records',
          () => {
            next.remove()
            more()
          },
          'row',
        )
        records.append(next)
      }
    }
    records.ontoggle = () => {
      if (records.open) {
        stop()
        if (!shown) more()
      }
    }
    if (rows.length) list.append(records)
  }
  return { init, update, open, scrub, play, redraw }
}
