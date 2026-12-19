// Preview page styles for the Now map, picked with ?skin=deck|orbit|flow|console.
// Each style draws the same agents, teams and states, and every node opens the
// same details as the standard map. Without ?skin the standard map is used.
const NAMES = ['deck', 'orbit', 'flow', 'console']
const asked = new URLSearchParams(location.search).get('skin')
export const SKIN = NAMES.includes(asked) ? asked : null
if (SKIN) document.documentElement.dataset.skin = SKIN

const PREFER = ['note-director', 'director-note', 'compute-director', 'director', 'ops-director']
const PHONE_ORDER = ['compute-director', 'director', 'note-director', 'director-note', 'ops-director']
const f1 = (v) => Math.round(v * 10) / 10

// The reporting tree of one check-in: who each agent answers to, and the teams under the hub.
function tree(a) {
  const ag = a.current.agents,
    hub = a.hubId(),
    rank = Object.keys(a.roles),
    ids = ['project', ...Object.keys(ag)],
    parent = {},
    direct = {},
    kids = {}
  for (const id of ids) kids[id] = []
  for (const id of Object.keys(ag)) {
    const p = ag[id][0],
      lead = p === 'Joseph' && a.deskHub()
    parent[id] = ag[p] && p !== id ? p : lead || id === hub ? 'project' : hub
    direct[id] = !!ag[p] || lead
    kids[parent[id]].push(id)
  }
  const byRank = (x, y) => rank.indexOf(x) - rank.indexOf(y)
  for (const k in kids) kids[k].sort(byRank)
  const down = (id) => kids[id].flatMap((k) => [k, ...down(k)])
  const top = hub === 'project' ? kids.project : kids[hub]
  const groups = top.filter((id) => kids[id].length || a.roles[id][4])
  const solos = top.filter((id) => !groups.includes(id))
  const depth = { project: 0 }
  const walk = (id, d) => kids[id].forEach((k) => ((depth[k] = d + 1), walk(k, d + 1)))
  walk('project', 0)
  return { ids, parent, direct, kids, hub, groups, solos, down, depth }
}
const ordered = (list, pref) =>
  [...list].sort((x, y) => {
    const i = pref.indexOf(x),
      j = pref.indexOf(y)
    return (i < 0 ? 99 : i) - (j < 0 ? 99 : j)
  })
const circle = (x, y, r, c, o = 1, extra = '') =>
  `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${c}" opacity="${o}" ${extra}/>`
const ring = (x, y, r, c, o = 1, dash = '', sw = 1) =>
  `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="none" stroke="${c}" stroke-width="${sw}" opacity="${o}" stroke-dasharray="${dash}"/>`
const text = (x, y, s, cls, anchor = 'start') =>
  `<text x="${f1(x)}" y="${f1(y)}" class="${cls}" text-anchor="${anchor}">${s}</text>`
// A small light that travels along a path, for an assignment that is running.
const packet = (d, c, dur, begin, r = 2.4) =>
  `<g>${circle(0, 0, r * 3, c, 0.13)}${circle(0, 0, r, '#fff')}<animateMotion path="${d}" dur="${f1(dur)}s" begin="-${f1(begin)}s" repeatCount="indefinite"/></g>`
const active = (a, t, id) => t.direct[id] && !a.idle(id) && (t.parent[id] === 'project' || !a.idle(t.parent[id]))

function makeNode(a, id, x, y, w, h, cls = '', vars = {}) {
  const [, , full, tip, icon] = a.roles[id],
    big = !!icon
  const n = a.button(null, () => a.select(id), 'node' + (big ? ' big' : '') + (cls ? ' ' + cls : ''), big ? icon : undefined)
  n.style.left = (x * 100) / w + '%'
  n.style.top = (y * 100) / h + '%'
  n.style.setProperty('--c', a.colors(id))
  n.style.setProperty('--u', 100 / w + 'cqw')
  for (const k in vars) n.style.setProperty('--' + k, vars[k])
  n.append(a.el('span', vars.name || full))
  n.dataset.id = id
  if (tip) n.dataset.tip = tip
  if (a.idle(id)) n.dataset.paused = ''
  n.setAttribute('aria-pressed', id === a.selected)
  return n
}

// 1. Command deck: three tiers, top to bottom. Each agent is a status tile under its team.
function deck(a, t, w, h) {
  const out = { svg: '', nodes: [] },
    phone = a.narrow.matches
  const tile = (id, x, y, tw, th, fs, cls = '', name) => {
    out.nodes.push(makeNode(a, id, x, y, w, h, 'tile ' + cls, { w: tw, h: th, fs, name }))
    return { id, x, y, tw, th }
  }
  const wire = (d, id, c) => {
    out.svg += `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${t.direct[id] ? 0.6 : 0.4}" stroke-width="1.2" stroke-dasharray="${t.direct[id] ? '' : '3 5'}"/>`
    if (active(a, t, id)) out.svg += packet(d, c, 2.6 + (out.svg.length % 7) * 0.3, (out.svg.length % 11) * 0.4)
  }
  const groups = ordered(t.groups, phone ? PHONE_ORDER : PREFER)
  const short = (id) => a.roles[id][2].replace(/ director$/, '')
  if (!phone) {
    const desk = t.hub !== 'project'
    const slots = groups.map((id) => {
      const n = t.down(id).length
      return { id, n, cols: Math.max(1, Math.ceil(n / 3)) }
    })
    const cols = slots.reduce((s, g) => s + g.cols, 0)
    const gap = 24,
      slotW = Math.min(178, (w - 40 - gap * (slots.length - 1)) / Math.max(1, cols)),
      tw = slotW - 12,
      fs = Math.min(12.5, tw / 13)
    const rowsMax = Math.max(1, ...slots.map((g) => Math.min(3, g.n)))
    const bandEnd = 322 + (rowsMax - 1) * 64 + 42
    const bands = [
      [30, 150, 'Command'],
      [162, 262, 'Directors'],
      [274, bandEnd, 'Agents'],
    ]
    for (const [y0, y1, name] of bands)
      out.svg += `<rect x="2" y="${y0}" width="${w - 4}" height="${y1 - y0}" rx="6" class="band"/>` + text(16, y0 + 20, name.toUpperCase(), 'tier')
    const P = tile('project', 500, desk ? 64 : 96, 210, 44, 15, 'cmd')
    const hubTile = desk ? tile(t.hub, 500, 122, 196, 40, 14, 'cmd') : P
    if (desk) wire('M500 86V102', t.hub, a.colors(t.hub))
    t.solos.forEach((id, i) => {
      const x = 500 + 98 + 60 + tw / 2 + i * (tw + 16)
      tile(id, x, hubTile.y, tw, 36, fs)
      wire(`M${500 + hubTile.tw / 2} ${hubTile.y}H${f1(x - tw / 2)}`, id, a.colors(id))
    })
    let x = (w - (cols * slotW + gap * (slots.length - 1))) / 2
    for (const g of slots) {
      const gw = g.cols * slotW,
        cx = x + gw / 2,
        c = a.colors(g.id)
      const D = tile(g.id, cx, 212, Math.min(gw - 8, 200), 50, 14, 'dir', short(g.id))
      wire(`M500 ${hubTile.y + hubTile.th / 2}V156H${f1(cx)}V${212 - D.th / 2}`, g.id, c)
      t.down(g.id).forEach((k, i) => {
        const col = Math.floor(i / 3),
          row = i % 3,
          kx = x + col * slotW + slotW / 2,
          ky = 322 + row * 64
        tile(k, kx, ky, tw, 38, fs)
        const spine = kx - tw / 2 - 6
        wire(`M${f1(cx)} ${212 + D.th / 2}V284H${f1(spine)}V${ky}H${f1(kx - tw / 2)}`, k, a.colors(k))
      })
      x += gw + gap
    }
    return out
  }
  // Phone: command row, then one section per team with its agents in a grid.
  const desk = t.hub !== 'project'
  const P = tile('project', 300, 32, 300, 42, 18, 'cmd')
  const hubTile = desk ? tile(t.hub, 300, 88, 280, 38, 17, 'cmd') : P
  if (desk) wire('M300 53V69', t.hub, a.colors(t.hub))
  const rows = groups.reduce((s, g) => s + 1 + Math.ceil(t.down(g).length / 2), 0) + t.solos.length
  const unit = Math.min(48, (h - 150) / Math.max(1, rows + groups.length * 0.4))
  let y = 126 + unit / 2
  const trunk = 14
  const stub = (yy, id, x2) =>
    wire(`M${hubTile.x} ${hubTile.y + hubTile.th / 2}V116H${trunk}V${f1(yy)}H${x2}`, id, a.colors(id))
  for (const g of groups) {
    const kidsOf = t.down(g)
    const sectionTop = y - unit / 2 + 2,
      sectionRows = 1 + Math.ceil(kidsOf.length / 2)
    out.svg += `<rect x="26" y="${f1(sectionTop)}" width="${w - 30}" height="${f1(sectionRows * unit + 2)}" rx="6" class="band" style="stroke:${a.colors(g)}"/>`
    tile(g, 316, y, 540, unit - 10, 17, 'dir', short(g))
    stub(y, g, 46)
    y += unit
    kidsOf.forEach((k, i) => {
      const col = i % 2,
        kx = 40 + col * 276 + 132
      tile(k, kx, y, 264, unit - 12, 18)
      if (col === 1 || i === kidsOf.length - 1) y += unit
    })
    y += unit * 0.4
  }
  for (const s of t.solos) {
    tile(s, 172, y, 264, unit - 12, 18)
    stub(y, s, 42)
    y += unit
  }
  return out
}

// 2. Command tower: the chain of command in 3D. Height is rank: Joseph at the top,
// the directors on the middle ring, their agents on the outer ring below.
const S = { theta: 0.55, target: null, token: 0, user: 0, last: 0 }
function orbitBase(t) {
  const base = {},
    desk = t.hub !== 'project'
  base.project = [0, desk ? 330 : 220, 0]
  if (desk) base[t.hub] = [0, 210, 0]
  const ring = [...ordered(t.groups, PREFER), ...t.solos]
  const weight = (id) => 1 + t.down(id).length
  const total = ring.reduce((s, id) => s + weight(id), 0)
  let start = 0
  for (const id of ring) {
    const span = (weight(id) / total) * 2 * Math.PI,
      mid = start + span / 2
    base[id] = [200 * Math.sin(mid), 60, 200 * Math.cos(mid)]
    const kids = t.down(id)
    kids.forEach((k, j) => {
      const ang = kids.length === 1 ? mid : start + span * (0.12 + (0.76 * j) / (kids.length - 1))
      const r = 370 + (j % 2 ? -36 : 0)
      base[k] = [r * Math.sin(ang), -160, r * Math.cos(ang)]
    })
    start += span
  }
  return base
}
const PITCH = 0.42
function rot(p, th) {
  const [x, y, z] = p,
    c = Math.cos(th),
    s = Math.sin(th)
  const X = x * c - z * s,
    Z0 = x * s + z * c
  return [X, y * Math.cos(PITCH) + Z0 * Math.sin(PITCH), Z0 * Math.cos(PITCH) - y * Math.sin(PITCH)]
}
const DIST = 1500
function fitOrbit(base, w, h) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (let i = 0; i < 24; i++)
    for (const id in base) {
      const [X, Y, Z] = rot(base[id], (i / 24) * 2 * Math.PI),
        k = DIST / (DIST + Z)
      x0 = Math.min(x0, X * k - (w < 800 ? 130 : 80))
      x1 = Math.max(x1, X * k + (w < 800 ? 130 : 80))
      y0 = Math.min(y0, -Y * k - 40)
      y1 = Math.max(y1, -Y * k + 40)
    }
  const top = 12,
    bottom = h - (w < 800 ? 24 : 92),
    sc = Math.min(w / (x1 - x0), (bottom - top) / (y1 - y0))
  return { sc, cx: w / 2 - ((x0 + x1) / 2) * sc, cy: (top + bottom) / 2 - ((y0 + y1) / 2) * sc }
}
function orbit(a, t, w, h) {
  const base = orbitBase(t),
    fit = fitOrbit(base, w, h),
    token = ++S.token,
    nodes = {},
    els = []
  for (const id of t.ids) {
    const axis = id === 'project' || id === t.hub
    const n = makeNode(a, id, 0, 0, w, h, (a.roles[id][4] ? '' : 'leaf') + (axis ? ' lab-r' : a.roles[id][4] ? ' lab-a' : ''), {
      gap: ((axis ? 40 : a.roles[id][4] ? 38 : 18) * 100) / w + 'cqw',
    })
    nodes[id] = n
    els.push(n)
  }
  // Bring the chosen agent round to the front while its details are open.
  if (a.bubble && a.pop() && base[a.selected]) {
    const [x, , z] = base[a.selected]
    if (Math.hypot(x, z) > 1) {
      let goal = Math.atan2(x, z) + Math.PI
      goal += Math.round((S.theta - goal) / (2 * Math.PI)) * 2 * Math.PI
      S.target = goal
    }
  } else S.target = null
  const proj = (id) => {
    const [X, Y, Z] = rot(base[id], S.theta),
      k = DIST / (DIST + Z)
    return [fit.cx + X * k * fit.sc, fit.cy - Y * k * fit.sc, k, Z]
  }
  const levels = [
    [-160, 370, 'Agents'],
    [60, 200, 'Directors'],
  ]
  const frame = (now) => {
    if (token !== S.token || !a.active() || a.current.tasks) return
    const dt = Math.min(0.05, (now - (S.last || now)) / 1000)
    S.last = now
    if (S.target != null) {
      S.theta += (S.target - S.theta) * Math.min(1, dt * 4)
      if (Math.abs(S.target - S.theta) < 0.0005) S.theta = S.target
    } else if (!a.still && now - S.user > 3500) S.theta += dt * 0.07
    const P = {}
    for (const id of t.ids) P[id] = proj(id)
    let svg = '<defs><radialGradient id="floor"><stop stop-color="#5aa8ff" stop-opacity=".16"/><stop offset="1" stop-color="#5aa8ff" stop-opacity="0"/></radialGradient></defs>'
    for (const [y, r, name] of levels) {
      let d = ''
      for (let i = 0; i <= 72; i++) {
        const ang = (i / 72) * 2 * Math.PI,
          [X, Y, Z] = rot([r * Math.sin(ang), y, r * Math.cos(ang)], 0),
          k = DIST / (DIST + Z)
        d += (i ? 'L' : 'M') + f1(fit.cx + X * k * fit.sc) + ' ' + f1(fit.cy - Y * k * fit.sc)
      }
      if (y < -100) svg += `<path d="${d}Z" fill="url(#floor)"/>`
      svg += `<path d="${d}" class="lvl"/>`
      const [X, Y, Z] = rot([r, y, 0], 0),
        k = DIST / (DIST + Z)
      svg += text(fit.cx + X * k * fit.sc - 12, fit.cy - Y * k * fit.sc - 8, name.toUpperCase(), 'tier', 'end')
    }
    // Spokes on the floor, from the centre to each agent: where its team sits.
    const axisTop = P.project,
      axisFloor = (() => {
        const [X, Y, Z] = rot([0, -160, 0], 0),
          k = DIST / (DIST + Z)
        return [fit.cx + X * k * fit.sc, fit.cy - Y * k * fit.sc]
      })()
    svg += `<path d="M${f1(axisTop[0])} ${f1(axisTop[1])}L${f1(axisFloor[0])} ${f1(axisFloor[1])}" class="axis"/>`
    const order = [...t.ids].filter((id) => id !== 'project').sort((x, y) => P[y][3] - P[x][3])
    const sec = now / 1000
    for (const id of order) {
      const p = P[t.parent[id]],
        q = P[id],
        c = a.colors(id),
        far = Math.max(0.25, Math.min(1, 0.95 - q[3] / 900))
      svg += `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}" stroke="${c}" stroke-width="${f1(1.3 * q[2])}" stroke-opacity="${f1((t.direct[id] ? 0.7 : 0.45) * far)}" stroke-dasharray="${t.direct[id] ? '' : '3 6'}" fill="none"/>`
      if (active(a, t, id)) {
        const dur = 3 + (id.length % 4),
          f = (((a.still ? 0.5 : sec / dur) + id.length * 0.13) % 1 + 1) % 1
        svg += circle(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, 6 * q[2], c, 0.15 * far) + circle(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, 2.2 * q[2], '#fff', far)
      }
    }
    for (const id of [...t.ids].sort((x, y) => P[y][3] - P[x][3])) {
      const [x, y, k, Z] = P[id],
        c = a.colors(id),
        big = !!a.roles[id][4],
        r = (big ? 25 : 8) * k,
        far = Math.max(0.3, Math.min(1, 0.95 - Z / 900))
      svg += `<g opacity="${f1(far)}">`
      if (!big && base[id][1] < -100) {
        const [fx, fy] = [x, y + 0 * k]
        svg += `<ellipse cx="${f1(fx)}" cy="${f1(fy + 2)}" rx="${f1(14 * k)}" ry="${f1(5 * k)}" fill="${c}" opacity=".12"/>`
      }
      svg += circle(x, y, r + 12 * k, c, 0.06) + ring(x, y, r + 5 * k, c, 0.5)
      if (big) svg += ring(x, y, r + 14 * k, c, 0.4, '1 4')
      if (id === a.selected && (a.bubble || !a.pop())) svg += ring(x, y, r + 10 * k, c, 1, '', 1.6) + ring(x, y, r + 17 * k, c, 0.7, '10 12')
      svg += circle(x, y, r + 1, c) + circle(x, y, r, '#070b18') + circle(x, y, r - 1, c, big ? 0.18 : a.idle(id) ? 0 : 0.35)
      if (!big && !a.idle(id)) svg += circle(x, y, 4.5 * k, c) + circle(x, y, 2.2 * k, '#fff')
      svg += '</g>'
      const n = nodes[id]
      n.style.left = (x * 100) / w + '%'
      n.style.top = (y * 100) / h + '%'
      n.style.zIndex = String(Math.round(1000 - Z))
      n.style.setProperty('--s', f1(k * 10) / 10)
      n.style.setProperty('--far', f1(far))
    }
    a.sky.innerHTML = svg
    if (a.bubble && a.pop()) a.place()
    requestAnimationFrame(frame)
  }
  S.last = 0
  requestAnimationFrame(frame)
  return { svg: '', nodes: els, live: true }
}
export function skinDrag(a, dx) {
  if (SKIN !== 'orbit' || !a.active() || a.current?.tasks) return false
  S.theta -= dx * 0.007
  S.target = null
  S.user = performance.now()
  return true
}

// 3. Signal flow: orders flow left to right, from Joseph through the desk to each
// team's line. Agents are stations on their team's line; light runs to the ones working.
function flow(a, t, w, h) {
  const out = { svg: '', nodes: [] },
    phone = a.narrow.matches,
    groups = ordered(t.groups, phone ? PHONE_ORDER : PREFER),
    desk = t.hub !== 'project'
  const line = (d, id, c, cls = '') =>
    (out.svg += `<path d="${d}" fill="none" stroke="${c}" class="wire ${cls}" stroke-dasharray="${t.direct[id] ? '' : '4 6'}" stroke-opacity="${t.direct[id] ? 0.75 : 0.5}"/>`)
  const hubNode = (id, x, y, cls = '') => {
    const c = a.colors(id),
      sel = id === a.selected && (a.bubble || !a.pop())
    out.svg += `<rect x="${x - 24}" y="${y - 24}" width="48" height="48" rx="12" fill="#0c0c12" stroke="${c}" stroke-width="1.5"/>`
    out.svg += `<rect x="${x - 24}" y="${y - 24}" width="48" height="48" rx="12" fill="${c}" opacity=".14"/>`
    if (sel) out.svg += `<rect x="${x - 31}" y="${y - 31}" width="62" height="62" rx="16" fill="none" stroke="${c}" stroke-width="1.4"/>`
    out.nodes.push(makeNode(a, id, x, y, w, h, cls, { gap: (36 * 100) / w + 'cqw', name: phone ? a.roles[id][2].replace(/ director$/, '') : undefined }))
  }
  const station = (id, x, y, cls) => {
    const c = a.colors(id),
      run = !a.idle(id),
      sel = id === a.selected && (a.bubble || !a.pop())
    out.svg += `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" transform="rotate(45 ${x} ${y})" fill="${run ? c : '#0c0c12'}" stroke="${c}" stroke-width="1.6"/>`
    if (run) out.svg += circle(x, y, 13, c, 0.12)
    if (sel) out.svg += ring(x, y, 16, c, 1, '', 1.5)
    out.nodes.push(makeNode(a, id, x, y, w, h, 'leaf ' + cls, { gap: (17 * 100) / w + 'cqw' }))
  }
  if (!phone) {
    const lanes = [...groups, ...t.solos]
    const weight = (id) => (t.solos.includes(id) ? 0.6 : t.down(id).length > 4 ? 2 : 1.1)
    const total = lanes.reduce((s, id) => s + weight(id), 0)
    let acc = 92
    const ys = {}
    for (const id of lanes) {
      ys[id] = acc + (weight(id) / total) * 420 * 0.5
      acc += (weight(id) / total) * 420
    }
    const yHub = Math.round((ys[lanes[0]] + ys[lanes.at(-1)]) / 2)
    const trunk = 252
    if (desk) {
      line(`M60 ${yHub}H152`, t.hub, a.colors(t.hub))
      if (active(a, t, t.hub)) out.svg += packet(`M60 ${yHub}H152`, a.colors(t.hub), 2.2, 0)
    }
    out.svg += `<path d="M${trunk} ${f1(ys[lanes[0]])}V${f1(ys[lanes.at(-1)])}" class="trunk"/>`
    out.svg += `<path d="M${desk ? 200 : 60} ${yHub}H${trunk}" class="trunk"/>`
    lanes.forEach((id, li) => {
      const y = ys[id],
        c = a.colors(id),
        solo = t.solos.includes(id)
      const feed = `M${desk ? 200 : 60} ${yHub}H${trunk}V${f1(y)}H${solo ? 330 : 300}`
      line(`M${trunk} ${f1(y)}H${solo ? 330 : 300}`, id, c)
      if (active(a, t, id)) out.svg += packet(feed, c, 2.4, li * 0.6)
      if (solo) return station(id, 330, y, '')
      hubNode(id, 324, y, 'lab-a')
      const kids = t.down(id)
      if (!kids.length) return
      const x0 = 440,
        x1 = 950,
        step = kids.length > 1 ? (x1 - x0) / (kids.length - 1) : 0,
        alt = kids.length > 1 && step < 140
      out.svg += `<path d="M348 ${f1(y)}H${kids.length > 1 ? x1 + 22 : x0 + 40}" stroke="${c}" class="bus"/>`
      kids.forEach((k, i) => {
        const x = kids.length > 1 ? x0 + i * step : x0
        station(k, x, y, alt && i % 2 ? 'lab-a' : '')
        if (active(a, t, k)) out.svg += packet(`M348 ${f1(y)}H${f1(x)}`, a.colors(k), 1 + (x - 348) / 240, i * 0.5, 2.1)
      })
    })
    if (desk) hubNode(t.hub, 176, yHub)
    hubNode('project', 36, yHub)
    return out
  }
  // Phone: the same flow turned downward, one column per team.
  const solos = t.solos
  hubNode('project', 300, 36, 'lab-r')
  if (desk) {
    line('M300 60V84', t.hub, a.colors(t.hub))
    hubNode(t.hub, 300, 108, 'lab-r')
  }
  const yHub = desk ? 108 : 36
  solos.forEach((s, i) => {
    const x = 150 - i * 90
    line(`M276 ${yHub}H${x}`, s, a.colors(s))
    station(s, x, yHub, '')
  })
  const weight = (id) => (t.down(id).length > 4 ? 1.55 : 1)
  const total = groups.reduce((s, id) => s + weight(id), 0)
  let left = 8
  const xs = {}
  for (const g of groups) {
    xs[g] = left + 26
    left += (weight(g) / total) * 584
  }
  const bar = yHub + 54
  if (groups.length) {
    out.svg += `<path d="M300 ${yHub + 24}V${bar}" class="trunk"/>`
    out.svg += `<path d="M${f1(xs[groups[0]])} ${bar}H${f1(Math.max(300, xs[groups.at(-1)]))}" class="trunk"/>`
  }
  groups.forEach((g, gi) => {
    const x = xs[g],
      c = a.colors(g),
      y = bar + 54
    line(`M${f1(x)} ${bar}V${y - 24}`, g, c)
    if (active(a, t, g)) out.svg += packet(`M300 ${yHub + 24}V${bar}H${f1(x)}V${y - 24}`, c, 2.4, gi * 0.7)
    hubNode(g, x, y, 'lab-r')
    const kids = t.down(g)
    if (!kids.length) return
    const y0 = y + 72,
      step = Math.min(64, (h - 24 - y0) / Math.max(1, kids.length - 1))
    out.svg += `<path d="M${f1(x)} ${y + 24}V${f1(y0 + step * (kids.length - 1) + 16)}" stroke="${c}" class="bus"/>`
    kids.forEach((k, i) => {
      const ky = y0 + i * step
      station(k, x, ky, 'lab-r')
      if (active(a, t, k)) out.svg += packet(`M${f1(x)} ${y + 24}V${f1(ky)}`, a.colors(k), 1 + (ky - y) / 220, i * 0.45, 2.1)
    })
  })
  return out
}

// 4. Fleet console: the chain of command as a process list, with each agent's
// running and paused time across every recorded check-in on the right.
function console_(a, t, w, h) {
  const out = { svg: '', nodes: [] },
    phone = a.narrow.matches
  const rows = []
  const visit = (id, d) => {
    rows.push([id, d])
    for (const k of id === 'project' && t.hub !== 'project' ? [t.hub] : ordered(t.kids[id], PREFER)) visit(k, d + 1)
  }
  rows.push(['project', 0])
  if (t.hub !== 'project') visit(t.hub, 1)
  else for (const k of ordered(t.kids.project, PREFER)) visit(k, 1)
  const head = phone ? 54 : 70,
    rh = Math.min(phone ? 44 : 38, (h - head - 6) / rows.length),
    indent = phone ? 26 : 34,
    x0 = phone ? 22 : 28,
    s0 = phone ? 336 : 470,
    s1 = w - (phone ? 10 : 16)
  const frames = a.frames.filter((f) => f.agents && !f.tasks && Object.keys(f.agents).length),
    bins = Math.min(frames.length, Math.floor((s1 - s0) / (phone ? 3.2 : 4))),
    bw = (s1 - s0) / Math.max(1, bins),
    at = frames.indexOf(a.current)
  const ty = head - 22
  out.svg += text(x0 - 8, ty, 'CHAIN OF COMMAND', 'tier') + text(s0, ty, (phone ? 'SINCE ' : 'RUNNING AT EACH CHECK-IN SINCE ') + (frames[0] ? new Date(frames[0].time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).toUpperCase() : ''), 'tier') + text(s1, ty, 'NOW', 'tier', 'end')
  out.svg += `<path d="M${x0 - 10} ${head - 12}H${s1}" class="rule"/>`
  const ys = {}
  rows.forEach(([id], i) => (ys[id] = head + rh * (i + 0.5)))
  rows.forEach(([id, d], i) => {
    const y = ys[id],
      x = x0 + d * indent,
      c = a.colors(id),
      sel = id === a.selected
    if (sel) out.svg += `<rect x="${x0 - 14}" y="${f1(y - rh / 2 + 1)}" width="${s1 - x0 + 16}" height="${f1(rh - 2)}" rx="4" fill="${c}" opacity=".12"/><rect x="${x0 - 14}" y="${f1(y - rh / 2 + 1)}" width="2" height="${f1(rh - 2)}" fill="${c}"/>`
    else if (i % 2) out.svg += `<rect x="${x0 - 14}" y="${f1(y - rh / 2 + 1)}" width="${s1 - x0 + 16}" height="${f1(rh - 2)}" rx="4" class="zebra"/>`
    if (id !== 'project') {
      const px = x0 + (d - 1) * indent,
        py = ys[t.parent[id]] ?? head
      out.svg += `<path d="M${px} ${f1(py + 7)}V${f1(y)}H${x - 8}" fill="none" stroke="${c}" stroke-opacity="${t.direct[id] ? 0.55 : 0.35}" stroke-dasharray="${t.direct[id] ? '' : '2 4'}"/>`
    }
    const big = !!a.roles[id][4],
      r = big ? 6 : 4.2
    out.svg += a.idle(id) ? ring(x, y, r, c, 0.9, '', 1.4) : circle(x, y, r + 4, c, 0.16) + circle(x, y, r, c)
    out.nodes.push(makeNode(a, id, x, y, w, h, 'row lab-r', { gap: (14 * 100) / w + 'cqw' }))
    if (id === 'project') return
    for (let b = 0; b < bins; b++) {
      const f = frames[Math.floor(((b + 0.5) * frames.length) / bins)],
        s = f.agents[id]?.[1] || f.agents[Object.keys(f.agents).find((k) => a.roles[k] === a.roles[id])]?.[1]
      if (!s) continue
      const bh = s === 'running' ? rh * 0.52 : rh * 0.16
      out.svg += `<rect x="${f1(s0 + b * bw)}" y="${f1(y - bh / 2)}" width="${f1(Math.max(1, bw - 1))}" height="${f1(bh)}" fill="${c}" opacity="${s === 'running' ? 0.8 : 0.45}"/>`
    }
  })
  if (at >= 0 && frames.length > 1) {
    const px = s0 + ((at + 0.5) / frames.length) * (s1 - s0)
    out.svg += `<path d="M${f1(px)} ${head - 8}V${f1(head + rh * rows.length)}" class="playhead"/>`
  }
  return out
}

const DRAW = { deck, orbit, flow, console: console_ }
// Draws the Now map in the chosen style. Returns false to fall back to the standard map.
export function skinDraw(a) {
  if (!SKIN) return false
  if (SKIN !== 'orbit') S.token++
  const [w, h] = a.viewport()
  const t = tree(a)
  const out = DRAW[SKIN](a, t, w, h)
  const nodes = document.getElementById('nodes'),
    focus = nodes.contains(document.activeElement)
  nodes.replaceChildren(...out.nodes)
  if (focus) nodes.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
  if (!out.live) {
    a.sky.innerHTML = out.svg
    a.sky.setCurrentTime(0)
  }
  a.motion()
  return true
}
