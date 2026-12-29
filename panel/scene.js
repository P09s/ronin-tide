// Everything that moves: cloth, hair, water, petals, embers and the finishing cut.
// Drawn in the figure's own 320 x 420 space so the canvases line up with the SVG.

import { addWideScenery, isWide, placeWide, WIDE } from './wide.js'

const TAU = Math.PI * 2
const FRAME_MS = 1000 / 30
const clamp = (v) => Math.min(1, Math.max(0, v))
const n = (v) => v.toFixed(1)

/** What coils around him while agents work. Pairs are [in front, behind]. */
const STREAMS = {
  water: {
    edge: '#08203f', deep: ['#1a5fa3', '#164a80'], mid: ['#2f92c8', '#216a9c'], light: ['#8fdcea', '#5aa5c4'],
    lines: ['#bfeaf2', '#f4fcfd', '#ffffff'], crest: 'foam', crestFill: ['#f8feff', '#b9dbe6'], crestEdge: '#1a5fa3',
    spark: '#dff8fb', petal: '#c3b6ee', cut: '#7fe3f2'
  },
  flame: {
    edge: '#4a1206', deep: ['#c43d10', '#8f2c0e'], mid: ['#f57f1d', '#bf5a16'], light: ['#ffd057', '#d99632'],
    lines: ['#ffb84a', '#fff0b0', '#fffbe6'], crest: 'flame', crestFill: ['#ff9a2a', '#c05c18'], crestEdge: '#8f2c0e',
    spark: '#ffdc6e', petal: '#d8875a', cut: '#ffb347'
  },
  wisteria: {
    edge: '#43347c', deep: ['#7a62bd', '#66519f'], mid: ['#ac8fdc', '#8b74bd'], light: ['#efc9ec', '#c3a3d6'],
    lines: ['#e6d3f7', '#fff5fd', '#ffffff'], crest: 'petal', crestFill: ['#ffe3f5', '#d9bfe4'], crestEdge: '#8f6fc0',
    spark: '#ffe6f7', petal: '#f1e2ff', cut: '#f3b9ea'
  }
}

/** A tapering strip of cloth or hair that ripples along its length. */
function strip(x, y, dx, dy, width, t, { phase = 0, swing = 9, tip = 0.150 } = {}) {
  const left = [], right = []
  const length = Math.hypot(dx, dy)
  const nx = -dy / length, ny = dx / length
  for (let i = 0; i <= 9; i++) {
    const u = i / 9
    const wave = Math.sin(t * 2.100 - u * 5 + phase) * swing * u + Math.sin(t * 0.900 + phase) * 5 * u * u
    const half = (width / 2) * (1 - u * (1 - tip)) * (0.700 + 0.500 * Math.sin(Math.PI * Math.min(1, u + 0.250)))
    const cx = x + dx * u + nx * wave, cy = y + dy * u + ny * wave + 14 * Math.sin(Math.PI * u) * 0.600
    left.push(`${n(cx + nx * half)} ${n(cy + ny * half)}`)
    right.unshift(`${n(cx - nx * half)} ${n(cy - ny * half)}`)
  }
  return `M${left.join('L')}L${right.join('L')}Z`
}

export function createScene(document, window, { onFrame = () => {} } = {}) {
  const $ = (id) => document.getElementById(id)
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const figure = $('figure')
  const canvases = [$('behind'), $('front')]
  const [behind, front] = canvases.map((canvas) => canvas.getContext('2d'))
  const svg = (parent, name, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
    return parent.appendChild(node)
  }

  // Seeded, so the sky and blossoms are the same picture every time.
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  for (let i = 0; i < 70; i++)
    svg($('stars'), 'circle', { cx: n(rand() * 560 - 100), cy: n(rand() * 380 - 40), r: n(0.500 + rand() * 1.100), opacity: n(0.300 + rand() * 0.700) })
  svg($('wisteria'), 'path', { d: 'M-20 6Q70 26 128 8M380 4Q310 30 262 10M40 14Q60 30 84 30' })
  for (const [x, y, count] of [[8, 14, 30], [34, 18, 38], [62, 24, 27], [92, 18, 20], [276, 14, 21], [302, 20, 29], [330, 18, 36], [354, 12, 27]]) {
    const cluster = svg($('wisteria'), 'g', { style: `animation-delay:${-(x % 7)}s` })
    for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
      const spread = 8.500 * (1 - i / count) + 1
      svg(cluster, 'ellipse', { cx: n(x + side * spread * (0.350 + rand() * 0.650)), cy: n(y + i * 6), rx: 4.200, ry: 3.100, class: rand() > 0.600 ? 'pale' : '' })
    }
  }
  addWideScenery(document, rand)
  const hair = [0, 1, 2].map((i) => svg($('tail'), 'path', { class: `hairTail ${i === 0 ? 'b' : ''}` }))
  const scarf = [0, 1].map((i) => svg($('scarfTail'), 'path', { class: `scarfTail ${i === 0 ? 'b' : ''}` }))

  let width = 0, height = 0, scale = 1, left = 0, top = 0
  let stream = STREAMS.water
  let mood = 'night', power = 1, water = 0, cut = -1, last = 0, frame = 0, carry = 0, disposed = false
  /** @type {{kind:string,x:number,y:number,vx:number,vy:number,r:number,a:number,life:number,age:number}[]} */
  let motes = []

  function resize() {
    width = window.innerWidth
    height = window.innerHeight
    const wide = isWide(width, height)
    document.documentElement.toggleAttribute('data-wide', wide)
    $('land').setAttribute('viewBox', wide ? `${WIDE.x} ${WIDE.y} ${WIDE.width} ${WIDE.height}` : '0 0 360 720')
    if (wide) {
      const place = placeWide(width, height)
      scale = place.unit * 0.950
      left = place.left + 400 * place.unit
      top = height - 399 * place.unit
      for (const [id, x] of [['wisteria', -55], ['wisteriaRight', 740]])
        Object.assign($(id).style, { left: `${place.left + x * place.unit}px`, top: `${-13 * place.unit}px`, width: `${450 * place.unit}px`, height: `${325 * place.unit}px` })
    } else {
      scale = Math.min(width / 320, (height * 0.680) / 420)
      left = (width - 320 * scale) / 2
      top = height - 420 * scale
      $('wisteria').removeAttribute('style')
    }
    Object.assign(figure.style, { left: `${left}px`, top: `${top}px`, width: `${320 * scale}px`, height: `${420 * scale}px` })
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    for (const canvas of canvases) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      canvas.getContext('2d').setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio)
    }
    if (still.matches) paint(0, 0)
  }

  function cloth(t) {
    const s = Math.sin(t * 1.300) * 7, q = Math.sin(t * 1.300 - 0.900) * 5
    const right = `M196 139C220 143 231 151 237 168L235 236Q${n(246 + s * 0.300)} 284 ${n(278 + s)} ${n(312 + q)}Q${n(244 + s * 0.600)} ${n(338 + q)} ${n(212 + s * 0.300)} 325Q206 250 199 190Q197 160 196 139Z`
    const leftSide = `M152 138C130 143 120 152 114 168L119 240Q${n(113 + s * 0.300)} 288 ${n(102 + s * 0.700)} ${n(320 + q * 0.500)}Q${n(118 + s * 0.500)} 335 ${n(141 + s * 0.300)} 326Q146 250 155 190Q158 160 159 141Z`
    for (const id of ['coatRight', 'wavesRight']) $(id).setAttribute('d', right)
    for (const id of ['coatLeft', 'wavesLeft']) $(id).setAttribute('d', leftSide)
    $('coatBack').setAttribute('d', `M128 200L222 200L${n(262 + s)} ${n(322 + q)}Q180 ${n(342 + q * 0.500)} 116 326Z`)
    hair.forEach((path, i) => path.setAttribute('d', strip(192, 94 + i * 5, 96 - i * 14, 34 + i * 20, 19 - i * 3, t, { phase: i * 0.900, tip: 0.040 })))
    scarf.forEach((path, i) => path.setAttribute('d', strip(196, 131 + i * 3, 104 - i * 20, 34 + i * 24, 17, t, { phase: 2 + i, swing: 8, tip: 0.750 })))
  }

  /** The stream rises from the blade tip and coils round him; half passes behind, half in front. */
  function streamAt(u, t) {
    const angle = Math.PI - TAU * 1.500 * u
    const reach = 132 - 26 * u + Math.sin(t * 1.400 + u * 8) * 3
    // It climbs while it circles, so the right-hand turn is tight: the band narrows there, as a
    // twisting ribbon does, or its edges would cross.
    const twist = 1 - 0.680 * Math.pow(Math.max(0, Math.cos(angle)), 5)
    return { x: 164 + Math.cos(angle) * reach, y: 348 - 150 * u - Math.sin(angle) * 44 + Math.sin(t * 2 + u * 11) * 2.500, front: Math.sin(angle) <= 0, twist }
  }

  /** Tongues of fire along the coil, drawn under it so only the flames show. */
  function drawTongues(c, points, side, t) {
    const flame = (x, y, wide, tall, bend) => {
      c.beginPath()
      c.moveTo(x - wide, y)
      c.bezierCurveTo(x - wide * 1.150, y - tall * 0.450, x + bend * 0.200, y - tall * 0.500, x + bend, y - tall)
      c.bezierCurveTo(x + bend * 0.600 + wide * 0.300, y - tall * 0.620, x + wide * 1.250, y - tall * 0.450, x + wide, y)
      c.closePath()
    }
    for (const core of [false, true]) for (let i = 2; i < points.length - 1; i += 4) {
      const p = points[i]
      if (p.w < 4) continue
      const size = Math.min(1, p.w / 13), own = Math.abs(Math.sin(p.u * 131))
      const lick = 0.720 + 0.280 * Math.sin(t * 8 + p.u * 90)
      const wide = (7.500 + 4 * own) * size, tall = p.w * 1.150 + (15 + 27 * own) * size * lick
      const bend = (6 + 5 * Math.sin(t * 5 + p.u * 50)) * size
      flame(p.x, p.y, core ? wide * 0.500 : wide, core ? p.w + (tall - p.w) * 0.500 : tall, core ? bend * 0.400 : bend)
      c.fillStyle = core ? stream.light[side] : stream.crestFill[side]; c.fill()
      if (!core) { c.lineWidth = 1; c.strokeStyle = stream.crestEdge; c.stroke() }
    }
  }

  function drawWater(t) {
    if (water <= 0.010) return
    const steps = 110, points = []
    for (let i = 0; i <= steps; i++) {
      const u = i / steps, a = streamAt(u, t), b = streamAt(u + 0.004, t)
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const taper = Math.pow(Math.sin(Math.PI * clamp(u * 0.940 + 0.040)), 0.700) * clamp((water - u) * 9)
      points.push({ ...a, u, nx: -(b.y - a.y) / length, ny: (b.x - a.x) / length, w: 17 * power * a.twist * taper * (0.920 + 0.080 * Math.sin(u * 40 - t * 7)) })
    }
    const runs = []
    points.forEach((point, i) => {
      const run = runs.at(-1)
      if (run && run.front === point.front) run.points.push(point)
      else { if (run) run.points.push(point); runs.push({ front: point.front, points: [points[Math.max(0, i - 1)], point] }) }
    })
    for (const run of runs) {
      const c = run.front ? front : behind, side = run.front ? 0 : 1
      const band = (from, to, colour) => {
        c.beginPath()
        run.points.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x + p.nx * p.w * from, p.y + p.ny * p.w * from))
        for (let i = run.points.length - 1; i >= 0; i--) { const p = run.points[i]; c.lineTo(p.x + p.nx * p.w * to, p.y + p.ny * p.w * to) }
        c.closePath(); c.fillStyle = colour; c.fill()
      }
      if (stream.crest === 'flame') drawTongues(c, run.points, side, t)
      band(-1.120, 1.120, stream.edge)
      band(-1, 1, stream.deep[side])
      band(-0.450, 0.950, stream.mid[side])
      band(0.250, 0.900, stream.light[side])
      // Carved lines running with the current.
      c.lineCap = 'round'
      for (const [lane, dash, speed, colour, line] of [[-0.620, [26, 20], 95, stream.lines[0], 1.500], [-0.100, [44, 30], 120, stream.lines[1], 1.900], [0.560, [18, 26], 140, stream.lines[2], 1.600]]) {
        c.beginPath()
        let drawing = false
        for (const p of run.points) {
          if (p.w > 4.500) c[drawing ? 'lineTo' : 'moveTo'](p.x + p.nx * p.w * lane, p.y + p.ny * p.w * lane)
          drawing = p.w > 4.500
        }
        c.setLineDash(dash); c.lineDashOffset = -t * speed; c.strokeStyle = colour; c.lineWidth = line; c.globalAlpha = run.front ? 0.950 : 0.550; c.stroke()
      }
      c.setLineDash([]); c.globalAlpha = 1
      if (stream.crest === 'flame') continue
      // Foam, or blossoms, along the crest.
      for (const p of run.points) {
        const k = p.u * 34 - t * 1.600, local = k - Math.floor(k)
        if (local > 0.340 || p.w < 5) continue
        const r = (1.600 + 2.900 * Math.sin(local / 0.340 * Math.PI)) * Math.min(1, p.w / 13)
        c.beginPath()
        if (stream.crest === 'petal') c.ellipse(p.x + p.nx * p.w * 1.080, p.y + p.ny * p.w * 1.080, r * 1.500, r * 0.800, p.u * 60 + t, 0, TAU)
        else c.arc(p.x + p.nx * p.w * 1.080, p.y + p.ny * p.w * 1.080, r, 0, TAU)
        c.fillStyle = stream.crestFill[side]; c.fill(); c.lineWidth = 0.800; c.strokeStyle = stream.crestEdge; c.stroke()
      }
    }
  }

  function spawn(dt) {
    const rate = { night: 2.200, tide: 7, ember: 15, dawn: 5 }[mood]
    const reachX = left / scale, reachTop = top / scale
    for (carry += rate * dt; carry >= 1; carry--) {
      if (motes.length > 90) continue
      const r = Math.random
      if (mood === 'ember') {
        const blade = r() < 0.450, u = r()
        motes.push({ kind: 'ember', x: blade ? 80 - 67 * u : r() * 380 - 30, y: blade ? 243 + 118 * u : 380 + r() * 20, vx: 6 + r() * 14, vy: -26 - r() * 44, r: 0.900 + r() * 1.900, a: r() * TAU, life: 2.400 + r() * 2.600, age: 0 })
      } else if (mood === 'tide') {
        const p = streamAt(r() * water, last)
        motes.push({ kind: 'drop', x: p.x, y: p.y, vx: (r() - 0.500) * 42, vy: -24 - r() * 36, r: 0.900 + r() * 2.100, a: 0, life: 0.900 + r() * 0.900, age: 0 })
      } else {
        motes.push({ kind: mood === 'dawn' ? 'gold' : 'petal', x: r() * (380 + reachX) - 60 - reachX, y: -reachTop * r() * 0.700 - 10, vx: 8 + r() * 13, vy: 17 + r() * 17, r: 2.200 + r() * 2, a: r() * TAU, life: 18, age: 0 })
      }
    }
  }

  function drawMotes(dt, t) {
    motes = motes.filter((m) => (m.age += dt) < m.life && m.y < 430)
    const colours = { petal: stream.petal, gold: '#fff0c4', drop: stream.spark, ember: '#ffb253' }
    // Drops fall back; sparks and blossoms float.
    const weight = { foam: 95, flame: -22, petal: 12 }[stream.crest]
    for (const m of motes) {
      if (m.kind === 'drop') m.vy += weight * dt
      m.x += (m.vx + (m.kind === 'drop' ? 0 : Math.sin(t * 1.500 + m.a) * 11)) * dt
      m.y += m.vy * dt
      front.globalAlpha = Math.min(1, m.age * 3, (m.life - m.age) * 1.500)
      front.fillStyle = m.kind === 'ember' && m.age / m.life > 0.550 ? '#ff5a2a' : colours[m.kind]
      front.beginPath()
      if (m.kind === 'petal' || m.kind === 'gold' || (m.kind === 'drop' && stream.crest === 'petal')) front.ellipse(m.x, m.y, m.r * 1.500, m.r * (0.350 + 0.450 * Math.abs(Math.sin(t + m.a))), t * 0.700 + m.a, 0, TAU)
      else front.arc(m.x, m.y, m.r, 0, TAU)
      front.fill()
    }
    front.globalAlpha = 1
  }

  /** One crescent, right to left, then a thin line of light that closes. */
  function drawCut(dt) {
    if (cut < 0) return
    cut += dt
    if (cut > 0.950) { cut = -1; return }
    const sweep = 1 - Math.pow(1 - clamp(cut / 0.220), 3), fade = 1 - clamp((cut - 0.260) / 0.650)
    const from = -0.950, to = from + 3.350 * sweep, tail = from + 3.350 * clamp((cut - 0.160) / 0.700)
    for (const [thick, colour, alpha] of [[46, stream.cut, 0.450], [30, '#ffffff', 1]]) {
      front.beginPath()
      for (let i = 0; i <= 40; i++) { const a = tail + (to - tail) * (i / 40); front.lineTo(150 + Math.cos(a) * 196, 214 + Math.sin(a) * 150) }
      for (let i = 40; i >= 0; i--) { const u = i / 40, a = tail + (to - tail) * u, d = thick * Math.sin(Math.PI * Math.pow(u, 1.700)); front.lineTo(150 + Math.cos(a) * (196 - d), 214 + Math.sin(a) * (150 - d)) }
      front.globalAlpha = alpha * fade; front.fillStyle = colour; front.fill()
    }
    front.globalAlpha = 1
  }

  function paint(t, dt) {
    for (const c of [behind, front]) c.clearRect(-left / scale - 1, -top / scale - 1, width / scale + 2, height / scale + 2)
    const target = mood === 'tide' ? 1.150 : 0
    water = still.matches ? target : water + Math.sign(target - water) * Math.min(Math.abs(target - water), dt * (target ? 0.900 : 1.800))
    cloth(t)
    drawWater(t)
    if (still.matches) return
    spawn(dt)
    drawMotes(dt, t)
    drawCut(dt)
  }

  function loop(ms) {
    if (disposed || still.matches) return
    frame = window.requestAnimationFrame(loop)
    const now = ms / 1000
    if (now - last < FRAME_MS / 1000 - 0.004) return
    const dt = Math.min(0.100, now - last)
    last = now
    paint(now, dt)
    onFrame(now, dt)
  }

  function start() {
    window.cancelAnimationFrame(frame)
    motes = []
    if (still.matches) paint(0, 0)
    else frame = window.requestAnimationFrame(loop)
  }

  window.addEventListener('resize', resize)
  still.addEventListener('change', start)
  resize()
  start()

  return {
    setOutfit(name) {
      stream = STREAMS[name]
      document.documentElement.dataset.outfit = name
      if (still.matches) paint(0, 0)
    },
    /** `strike` plays the finishing cut, for work seen finishing rather than already done. */
    setMood(next, { strike = false, agents = 1 } = {}) {
      power = Math.min(1.350, 0.900 + agents * 0.100)
      if (strike && !still.matches) cut = 0
      mood = next
      document.documentElement.dataset.mood = next
      if (still.matches) paint(0, 0)
    },
    dispose() {
      disposed = true
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      still.removeEventListener('change', start)
    }
  }
}
