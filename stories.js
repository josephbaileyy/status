// The stories: six true ones on one page, each a picture that moves, a title and a line.
// They rest on their last moment, so a glance is enough, and play one at a time as they come into view.
// Pressing one opens it large, with its steps and the agents' notes. Words and sources are in research.json.
const INK = '#eaf2fc',
  DIM = '#9cacbf',
  GOOD = '#3dd6a3',
  BAD = '#f27a72',
  GOLD = '#fedd4d',
  BLUE = '#91c5ff',
  GRAY = '#6b7d92',
  OFF = '#33465a',
  LINE = '#26303c'
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
// 0 before the moment `at`, 1 from `at + takes`, and soft in between.
const ease = (t, at, takes) => {
  const x = clamp((t - at) / takes)
  return x * x * (3 - 2 * x)
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a, b, k) => {
  const to = rgb(b)
  return 'rgb(' + rgb(a).map((v, i) => Math.round(v + (to[i] - v) * k)) + ')'
}
function text(g, words, x, y, size, color = INK, align = 'center', weight = 500, alpha = 1) {
  if (alpha <= 0) return
  g.globalAlpha = alpha
  g.font = weight + ' ' + size + 'px Geist, system-ui, sans-serif'
  g.fillStyle = color
  g.textAlign = align
  g.fillText(words, x, y)
  g.globalAlpha = 1
}
function box(g, x, y, w, h, r, fill, stroke, alpha = 1) {
  if (alpha <= 0 || w <= 0 || h <= 0) return
  g.globalAlpha = alpha
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  if (fill) (g.fillStyle = fill), g.fill()
  if (stroke) (g.strokeStyle = stroke), (g.lineWidth = 1.5), g.stroke()
  g.globalAlpha = 1
}
// Sizes follow the picture's width; small print never goes below 13 px.
const scale = (w) => clamp(w / 420, 0.8, 1.7)
const small = (w) => 13 * Math.max(1, scale(w) * 0.9)

// 14 of the first 60 broken copies slipped through. Which ones they were is not shown, so they are spread evenly.
const MISSED = new Set(Array.from({ length: 14 }, (_, k) => Math.floor((k * 60) / 14 + 2)))
// Problems found by each of the 91 reviews, in order: the last line of the table in the report the story links to.
const REVIEWS = [
  14, 9, 7, 11, 9, 13, 10, 11, 13, 9, 14, 10, 10, 8, 16, 8, 11, 6, 12, 3, 10, 6, 5, 5, 8, 4, 6, 2, 5, 6, 6, 5, 3, 4, 6, 3,
  7, 2, 11, 4, 5, 3, 4, 1, 3, 1, 4, 4, 4, 1, 3, 5, 6, 6, 5, 3, 5, 1, 2, 1, 8, 1, 4, 1, 4, 2, 6, 3, 4, 3, 4, 2, 4, 3, 5, 4,
  5, 5, 7, 7, 10, 5, 7, 5, 7, 2, 8, 3, 5, 4, 3,
]

// Each picture is one function of time, in seconds: draw(g, w, h, t). Past `lasts` nothing changes any more.
const PICTURES = {
  broke: {
    lasts: 7.8,
    draw(g, w, h, t) {
      const s = scale(w),
        half = w / 2,
        top = h * 0.13,
        tall = h * 0.6,
        wide = half - w * 0.11,
        left = w * 0.06,
        right = half + w * 0.05
      const dots = (x, n, cols, at, color) => {
        const rows = Math.ceil(n / cols),
          step = Math.min(wide / cols, tall / rows),
          x0 = x + (wide - step * cols) / 2,
          y0 = top + (tall - step * rows) / 2
        for (let k = 0; k < n; k++) {
          g.fillStyle = color(k)
          g.beginPath()
          g.arc(x0 + ((k % cols) + 0.5) * step, y0 + (Math.floor(k / cols) + 0.5) * step, step * 0.33 * ease(t, at + k * 0.012, 0.3), 0, 7)
          g.fill()
        }
      }
      const tested = (k) => ease(t, 1.5 + k * 0.03, 0.25)
      dots(left, 60, 10, 0.1, (k) => mix(OFF, MISSED.has(k) ? BAD : GOOD, tested(k)))
      const missed = [...MISSED].filter((k) => tested(k) > 0.5).length
      text(g, missed + ' of 60 missed', left + wide / 2, h * 0.9, 20 * s, BAD, 'center', 600, ease(t, 1.5, 0.3))
      text(g, '→', half, top + tall / 2 + 7 * s, 25 * s, DIM, 'center', 500, ease(t, 4, 0.4))
      dots(right, 91, 13, 4.3, (k) => mix(OFF, GOOD, ease(t, 5.7 + k * 0.018, 0.25)))
      text(g, '0 of 91 missed', right + wide / 2, h * 0.9, 20 * s, GOOD, 'center', 600, ease(t, 7.3, 0.4))
    },
  },
  fixes: {
    lasts: 5.7,
    draw(g, w, h, t) {
      const s = scale(w),
        base = h * 0.82,
        unit = h * 0.0092,
        bar = w * 0.13
      const at = [0.3, 1.4, 2.5, 4],
        xs = [0.16, 0.38, 0.6, 0.84].map((x) => x * w)
      text(g, 'error', w * 0.03, h * 0.12, small(w), DIM, 'left')
      ;[34, 22, 14].forEach((v, i) => {
        const p = ease(t, at[i], 0.8),
          H = v * unit * p
        box(g, xs[i] - bar / 2, base - H, bar, H, Math.min(5, H / 2), i ? GOOD : GRAY)
        text(g, Math.round(v * p) + '%', xs[i], base - H - 8, 17 * s, i ? GOOD : INK, 'center', 600, p)
      })
      // On the same scale as the others, the last bar leaves the picture.
      const p = ease(t, at[3], 1.6),
        value = Math.round(1472 * p * p),
        H = Math.min(value * unit, base + 10)
      box(g, xs[3] - bar / 2, base - H, bar, H, H > base ? 0 : 5, BAD)
      text(g, value.toLocaleString('en-US') + '%', xs[3] - bar / 2 - 10, Math.max(h * 0.2, base - H + 20), 24 * s, BAD, 'right', 600, ease(t, at[3], 0.4))
      ;['Start', 'Fix 1', 'Fix 2', 'Both'].forEach((n, i) => text(g, n, xs[i], h * 0.94, small(w), DIM, 'center', 500, ease(t, at[i], 0.4)))
    },
  },
  reviews: {
    lasts: 7.6,
    draw(g, w, h, t) {
      const s = scale(w),
        x0 = w * 0.05,
        x1 = w * 0.88,
        base = h * 0.8,
        step = (x1 - x0) / REVIEWS.length,
        unit = (h * 0.55) / 16,
        under = base + 3 + 17 * Math.max(1, s * 0.85),
        at = (i) => 0.3 + (6.2 * i) / REVIEWS.length
      const done = REVIEWS.filter((_, i) => t > at(i)).length
      for (let i = 0; i < done; i++) {
        const H = REVIEWS[i] * unit * ease(t, at(i), 0.3)
        box(g, x0 + i * step + step * 0.12, base - H, step * 0.76, H, Math.min(2, step * 0.3), mix(BAD, '#c4645c', ease(t, at(i) + 0.3, 0.4)))
      }
      g.strokeStyle = GOOD
      g.lineWidth = 1.5
      g.setLineDash([4, 5])
      g.beginPath()
      g.moveTo(x0, base + 3)
      g.lineTo(x1, base + 3)
      g.stroke()
      g.setLineDash([])
      text(g, 'problems found', x0, h * 0.17, small(w), DIM, 'left')
      text(g, 'finish line: 0', x0, under, small(w), GOOD, 'left')
      text(g, done + (done === 1 ? ' review' : ' reviews'), x1, h * 0.17, 24 * s, INK, 'right', 600)
      const stop = ease(t, 7, 0.5),
        x = x1 + w * 0.02
      box(g, x, h * 0.12, 3, base - h * 0.12 + 6, 0, GOLD, null, stop)
      if (stop) {
        g.fillStyle = GOLD
        g.beginPath()
        g.arc(x + 1.5, h * 0.12, 7 * s * stop, 0, 7)
        g.fill()
      }
      text(g, 'Joseph stops it', x + 4, under, small(w), GOLD, 'right', 500, stop)
    },
  },
  word: {
    lasts: 6.3,
    draw(g, w, h, t) {
      const s = scale(w),
        base = h * 0.8,
        unit = h * 0.0052,
        bar = w * 0.14
      // How often each agent was said to have reset its memory, and in the end the true number, on the same scale.
      const truth = ease(t, 5, 1.2)
      ;[37, 73, 104, 64].forEach((v, i) => {
        const x = w * [0.14, 0.38, 0.62, 0.86][i],
          p = ease(t, 0.2 + i * 0.35, 0.9),
          H = v * unit * p,
          y = base - H - 8,
          half = String(v).length * 6 * s
        box(g, x - bar / 2, base - H, bar, H, 5, mix(GRAY, BAD, i ? ease(t, 2.2, 0.5) : 0), null, 1 - 0.72 * truth)
        text(g, Math.round(v * p) + '', x, y, 17 * s, INK, 'center', 600, p * (1 - 0.55 * truth))
        box(g, x - half, y - 6 * s, half * 2, 2, 0, DIM, null, truth)
        if (i) text(g, 'retire', x, base - H / 2 + 5, 16 * s, '#2a0d0b', 'center', 700, ease(t, 2.6 + i * 0.25, 0.25) * (1 - truth))
        box(g, x - bar / 2, base - Math.max(2.5, 2 * unit), bar, Math.max(2.5, 2 * unit), 1, GOOD, null, truth)
        text(g, '2', x, base - 14 * s, 20 * s, GOOD, 'center', 700, truth * 2 - 1)
      })
      text(g, 'memory resets, as counted', w / 2, h * 0.94, small(w) * 1.1, DIM, 'center', 600, 1 - truth * 2)
      text(g, 'really 2 each', w / 2, h * 0.94, small(w) * 1.1, GOOD, 'center', 600, truth * 2 - 1)
    },
  },
  letter: {
    lasts: 6.6,
    draw(g, w, h, t) {
      const s = scale(w),
        cell = Math.min(w * 0.105, h * 0.24),
        x0 = w * 0.07
      ;['K7QM', 'Z3RX'].forEach((name, row) => {
        const y = h * (row ? 0.68 : 0.3),
          at = row ? 4 : 0.3,
          shown = ease(t, at - 0.3, 0.3),
          fall = clamp((t - at - 1.2) / 0.45),
          hit = fall === 1
        ;[...name].forEach((letter, i) => {
          const x = x0 + i * cell * 1.12,
            stamped = hit && !i
          box(g, x, y - cell / 2, cell, cell, 7, '#12233a', stamped ? (row ? DIM : BLUE) : LINE, shown)
          text(g, stamped ? 'Z' : letter, x + cell / 2, y + cell * 0.2, cell * 0.56, stamped ? (row ? INK : BLUE) : DIM, 'center', 600, shown)
        })
        // The stamp that writes the Z.
        const alpha = hit ? 0 : ease(t, at + 0.6, 0.3) * (fall > 0.5 ? 2 - 2 * fall : 1),
          top = y - cell * 1.25 + fall * cell * 0.72
        box(g, x0 - 3, top, cell + 6, cell * 0.62, 6, BLUE, null, alpha)
        text(g, 'Z', x0 + cell / 2, top + cell * 0.45, cell * 0.42, '#0b1421', 'center', 700, alpha)
        const end = ease(t, at + 2.1, 0.35),
          x = x0 + cell * 4.48 + w * 0.045
        text(g, row ? 'Still a Z.' : 'Broken.', x, y - 3 * s, 18 * s, row ? BAD : GOOD, 'left', 600, end)
        text(g, row ? 'Alarm stays silent' : 'Alarm goes off', x, y + 16 * s, small(w), DIM, 'left', 500, end)
      })
      text(g, 'example files', x0, h * 0.94, small(w), DIM, 'left')
    },
  },
  signal: {
    lasts: 7.1,
    draw(g, w, h, t) {
      const s = scale(w),
        W = w * 0.32,
        H = h * 0.46,
        y = h * 0.14,
        mid = y + H / 2
      // A box is where the test looks, and the star is the signal it should find there.
      const test = (x, at, inside, name, result, found) => {
        const shown = ease(t, at, 0.4),
          look = clamp((t - at - 1.2) / 1.3),
          star = inside ? x + W * 0.6 : x + W + w * 0.055,
          drop = ease(t, at + 0.3, 0.6)
        box(g, x, y, W, H, 10, '#0f1d2e', LINE, shown)
        if (look > 0 && look < 1) {
          const edge = x + W * look,
            beam = g.createLinearGradient(edge - W / 4, 0, edge, 0)
          beam.addColorStop(0, '#91c5ff00')
          beam.addColorStop(1, '#91c5ff55')
          g.save()
          g.beginPath()
          g.roundRect(x, y, W, H, 10)
          g.clip()
          g.fillStyle = beam
          g.fillRect(edge - W / 4, y, W / 4, H)
          g.restore()
        }
        g.save()
        g.translate(star, mid - (1 - drop) * h * 0.2)
        g.globalAlpha = drop
        g.fillStyle = BLUE
        g.beginPath()
        for (let i = 0; i < 8; i++) {
          const r = 12 * s * (i % 2 ? 0.38 : 1)
          g.lineTo(Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r)
        }
        g.fill()
        g.restore()
        if (inside) {
          g.globalAlpha = ease(t, at + 2, 0.4)
          g.strokeStyle = GOOD
          g.lineWidth = 2
          g.beginPath()
          g.arc(star, mid, 19 * s, 0, 7)
          g.stroke()
          g.globalAlpha = 1
        }
        text(g, name, x + W / 2, y + H + small(w) * 1.65, small(w), DIM, 'center', 500, shown)
        text(g, result, x + W / 2, h * 0.93, 17 * s, inside ? GOOD : BAD, 'center', 600, ease(t, found, 0.5))
      }
      test(w * 0.05, 0.1, false, 'June test', 'nothing hidden', 2.7)
      test(w * 0.57, 4.2, true, 'October test', 'found', 6.6)
    },
  },
}

function paint(canvas, picture, t) {
  const { width, height } = canvas.getBoundingClientRect()
  if (!width) return
  const dense = Math.min(devicePixelRatio || 1, 2.5),
    W = Math.round(width * dense),
    H = Math.round(height * dense)
  if (canvas.width !== W || canvas.height !== H) (canvas.width = W), (canvas.height = H)
  const g = canvas.getContext('2d')
  g.setTransform(dense, 0, 0, dense, 0, 0)
  g.clearRect(0, 0, width, height)
  picture.draw(g, width, height, t)
}

// `open(id)` and `close()` are the page's own steps to and from a story, so the address and Back keep up.
export function createStories({ el, wall, dialog, open, close }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let tiles = [],
    large = null, // the story open in the dialog
    playing = null,
    since = 0,
    frame = 0
  const rest = (tile) => paint(tile.canvas, tile.picture, tile.picture.lasts)
  const shown = () => (large ? [large] : wall.hidden ? [] : tiles)
  function play(tile) {
    if (playing && playing !== tile) rest(playing)
    tile.played = true
    if (calm.matches) {
      playing = null
      return rest(tile)
    }
    playing = tile
    since = performance.now()
    run()
  }
  // Frames are asked for only while something moves, and the next picture starts after a short rest.
  function run() {
    if (!frame) frame = requestAnimationFrame(step)
  }
  function step(now) {
    frame = 0
    if (playing) {
      const t = (now - since) / 1000,
        gone = !shown().includes(playing) || !playing.seen
      if (gone || t >= playing.picture.lasts) {
        rest(playing)
        playing = null
        since = now + (gone ? 0 : 900)
      } else paint(playing.canvas, playing.picture, Math.max(0, t))
      return run()
    }
    if (calm.matches) return
    const next = shown().find((tile) => tile.seen && !tile.played)
    if (!next) return
    if (now < since) return run()
    play(next)
  }
  const sight = new IntersectionObserver(
    (seen) => {
      for (const s of seen) {
        const tile = [...tiles, large].find((x) => x?.canvas === s.target)
        if (tile) tile.seen = s.intersectionRatio >= 0.7
      }
      run()
    },
    { threshold: [0, 0.7] },
  )
  const size = new ResizeObserver((changed) => {
    for (const c of changed) {
      const tile = [...tiles, large].find((x) => x?.canvas === c.target)
      if (tile && tile !== playing) rest(tile)
    }
  })
  const watch = (tile) => (sight.observe(tile.canvas), size.observe(tile.canvas), tile)
  const drawing = (story) => {
    const canvas = el('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    return { story, canvas, picture: PICTURES[story.picture] || PICTURES.broke, seen: false, played: false }
  }

  function fill(stories) {
    tiles = stories.map(drawing)
    wall.replaceChildren(
      ...tiles.map(({ story, canvas }) => {
        const card = el('article', null, 'tale'),
          title = el('h2'),
          more = el('button', story.title),
          foot = el('footer', story.who)
        more.type = 'button'
        more.setAttribute('aria-haspopup', 'dialog')
        more.onclick = () => open(story.events[0].id)
        title.append(more)
        const hint = el('span', 'More')
        hint.setAttribute('aria-hidden', 'true')
        foot.append(hint)
        card.append(canvas, title, el('p', story.line), foot)
        return card
      }),
    )
    tiles.forEach(watch)
    // The pictures' words need the page's font; until it is here they show in the system's.
    document.fonts.load('600 20px Geist').then(() => shown().forEach((tile) => tile !== playing && rest(tile)))
  }

  function show(story) {
    if (large?.story === story && dialog.open) return
    drop()
    const shut = el('button', '×', 'shut'),
      again = el('button', 'Play again', 'again'),
      steps = el('ol'),
      title = el('h2', story.title)
    large = watch(drawing(story))
    const tile = large
    shut.type = again.type = 'button'
    shut.setAttribute('aria-label', 'Close')
    shut.onclick = close
    again.onclick = () => play(tile)
    for (const [when, what] of story.steps || []) {
      const li = el('li')
      li.append(el('b', when), el('span', what))
      steps.append(li)
    }
    title.id = 'taleTitle'
    const foot = el('footer')
    const url = story.events.flatMap((e) => e.sources || []).find((s) => new URL(s.url).origin === 'https://github.com')?.url
    if (url) {
      const a = el('a', 'The agents’ notes ↗')
      a.href = url
      a.target = '_blank'
      a.rel = 'noopener'
      foot.append(a)
    }
    if (!calm.matches) foot.append(again)
    const head = el('div', null, 'top')
    head.append(title, shut)
    dialog.replaceChildren(head, tile.canvas, el('p', story.twist || story.line), steps, foot)
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    rest(tile)
  }
  // Takes the large picture away and leaves the wall as it was.
  function drop() {
    if (large) {
      sight.unobserve(large.canvas)
      size.unobserve(large.canvas)
      if (playing === large) playing = null
      large = null
    }
  }
  function hide() {
    drop()
    if (dialog.open) dialog.close()
    run()
  }
  // Escape, and a press beside the dialog, lead back the same way as its close button.
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    close()
  })
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  })
  return { fill, show, hide }
}
