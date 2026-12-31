import * as THREE from 'three'

// Procedural textures. Each entry: metres covered by one tile, and a painter for a square canvas.
let seed = 11
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const pick = (list) => list[Math.floor(rnd() * list.length)]

function speckle(c, s, count, colors, size, alpha) {
  c.globalAlpha = alpha
  for (let i = 0; i < count; i++) {
    c.fillStyle = pick(colors)
    c.fillRect(rnd() * s, rnd() * s, size * (0.4 + rnd()), size * (0.4 + rnd()))
  }
  c.globalAlpha = 1
}

// Wood grain inside a rectangle, running along its x axis.
function grain(c, x, y, w, h, base, dark, strength = 0.25) {
  c.save()
  c.beginPath(); c.rect(x, y, w, h); c.clip()
  c.fillStyle = base; c.fillRect(x, y, w, h)
  for (let i = 0; i < h / 1.6; i++) {
    const yy = y + rnd() * h
    c.globalAlpha = strength * rnd()
    c.strokeStyle = dark
    c.lineWidth = 0.5 + rnd() * 1.6
    c.beginPath(); c.moveTo(x, yy)
    c.bezierCurveTo(x + w * 0.3, yy + (rnd() - 0.5) * 7, x + w * 0.6, yy + (rnd() - 0.5) * 7, x + w, yy + (rnd() - 0.5) * 4)
    c.stroke()
  }
  c.restore()
}

// Wood that tiles in both directions: lines are periodic in x and wrapped in y.
function board(base, dark, strength, waves = 5) {
  return (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s)
    c.strokeStyle = dark
    for (let i = 0; i < 260; i++) {
      const y = rnd() * s
      const phase = rnd() * 6.28
      const amp = rnd() * waves
      c.globalAlpha = strength * rnd()
      c.lineWidth = 0.6 + rnd() * 2.2
      for (const shift of [-s, 0, s]) {
        c.beginPath()
        for (let x = 0; x <= s; x += 16) c.lineTo(x, y + shift + amp * Math.sin((x / s) * 6.283 + phase))
        c.stroke()
      }
    }
    c.globalAlpha = 1
  }
}

// Prints of the bedroom wardrobe. Units are centimetres on a door of 82 x 222, y pointing down.
function printed(c, s) {
  c.fillStyle = '#d9ddd6'; c.fillRect(0, 0, s, s)
  c.setTransform(s / 82, 0, 0, s / 222, 0, 0)
  c.lineCap = 'round'
}
const GREENS = ['#5fae2b', '#86c93c', '#a9da5c', '#3f9440']
// Line that swells in the middle and tapers to both ends.
function stem(c, points, width, color) {
  const [p0, p1, p2, p3] = points
  const at = (t) => [0, 1].map((k) => (1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t * t * p2[k] + t ** 3 * p3[k])
  c.strokeStyle = color
  for (let i = 0; i < 48; i++) {
    c.lineWidth = width * (0.25 + 0.75 * Math.sin(((i + 0.5) / 48) * Math.PI))
    c.beginPath(); c.moveTo(...at(i / 48)); c.lineTo(...at((i + 1.2) / 48)); c.stroke()
  }
}
function curl(c, x, y, r, from, turns, width, color) {
  c.strokeStyle = color
  const n = Math.ceil(Math.abs(turns) * 40)
  for (let i = 0; i < n; i++) {
    const p = (t) => { const a = from + t * turns * 6.283; const q = r * (1 - 0.55 * t); return [x + q * Math.cos(a), y + q * Math.sin(a)] }
    c.lineWidth = width * (1 - 0.7 * (i / n))
    c.beginPath(); c.moveTo(...p(i / n)); c.lineTo(...p((i + 1.2) / n)); c.stroke()
  }
}
function foliage(c, x, y, long, angle, color = '#6db52f') {
  c.save(); c.translate(x, y); c.rotate(angle)
  const fill = c.createLinearGradient(0, -long * 0.3, long, long * 0.3)
  fill.addColorStop(0, '#4f9f2c'); fill.addColorStop(0.5, color); fill.addColorStop(1, '#b5e06a')
  c.fillStyle = fill
  c.beginPath(); c.moveTo(0, 0)
  c.bezierCurveTo(long * 0.15, -long * 0.45, long * 0.7, -long * 0.38, long, 0)
  c.bezierCurveTo(long * 0.65, long * 0.3, long * 0.2, long * 0.35, 0, 0); c.fill()
  c.strokeStyle = 'rgba(232,240,222,.85)'; c.lineWidth = long * 0.035
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(long * 0.5, -long * 0.08, long * 0.92, 0); c.stroke()
  for (const [t, k] of [[0.3, -1], [0.5, -1], [0.4, 1], [0.6, 1]]) { c.beginPath(); c.moveTo(long * t, -long * 0.05); c.lineTo(long * (t + 0.16), k * long * 0.17 - long * 0.03); c.stroke() }
  c.restore()
}
function twig(c, x, y, long, angle, color) {
  c.save(); c.translate(x, y); c.rotate(angle)
  c.strokeStyle = color; c.lineWidth = 0.6
  c.beginPath(); c.moveTo(0, 0); c.lineTo(long, 0); c.stroke()
  c.fillStyle = color
  for (let i = 1; i < 8; i++) for (const k of [-1, 1]) { c.beginPath(); c.ellipse((i / 8) * long + 1, k * 1.9, 2.3 * (1.1 - i / 12), 0.9, k * 0.75, 0, 7); c.fill() }
  c.restore()
}
function vine(c, s) {
  printed(c, s)
  const [a, d, e, f] = GREENS
  c.globalAlpha = 0.9
  stem(c, [[62, 206], [14, 214], [16, 178], [38, 146]], 4.4, a)
  stem(c, [[70, 196], [22, 206], [26, 172], [42, 140]], 2.6, e)
  stem(c, [[38, 146], [52, 126], [82, 118], [84, 92]], 2.4, a)
  stem(c, [[38, 150], [58, 128], [70, 100], [60, 74]], 2.2, d)
  stem(c, [[62, 100], [60, 62], [24, 48], [10, 78]], 2.6, a)
  stem(c, [[66, 92], [66, 54], [30, 44], [18, 66]], 1.5, e)
  stem(c, [[52, 58], [48, 36], [66, 24], [52, 2]], 1.6, d)
  stem(c, [[40, 142], [56, 134], [70, 128], [84, 132]], 2.2, f)
  curl(c, 18, 92, 13, 0.4, 0.9, 1.3, d)
  curl(c, 23, 112, 14, 5.2, -0.95, 1.6, a)
  curl(c, 72, 38, 13, 2.6, -0.9, 1.7, d)
  curl(c, 34, 74, 11, 0.2, -0.8, 1.2, e)
  curl(c, 14, 168, 9, 0.9, 0.95, 1.3, d)
  curl(c, 44, 186, 10, 3.6, 0.9, 1.1, e)
  curl(c, 66, 152, 9, 2.2, -0.85, 1.2, d)
  for (const [x, y, long, angle] of [[36, 152, 26, -2.2], [40, 170, 27, -0.45], [66, 84, 27, -1.95], [78, 88, 20, -1.35], [20, 76, 13, 2.0], [14, 70, 12, -2.1], [53, 46, 16, -1.9], [66, 44, 17, -1.0], [50, 20, 14, -0.9], [54, 22, 11, -2.5]]) foliage(c, x, y, long, angle)
  twig(c, 50, 128, 26, -1.75, d)
  twig(c, 20, 176, 22, 2.2, a)
  twig(c, 58, 22, 20, -1.45, e)
  c.globalAlpha = 1
}
function butterfly(c, x, y, size, turn, alpha) {
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size); c.globalAlpha = alpha
  const wing = (points, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(0, 0); for (const p of points) c.bezierCurveTo(...p); c.stroke() }
  wing([[-0.08, -0.45, 0.22, -0.85, 0.5, -1.1], [0.62, -0.75, 0.6, -0.35, 0, 0]], '#6db52f', 0.05)
  wing([[0.02, -0.42, 0.26, -0.72, 0.46, -0.94], [0.52, -0.66, 0.48, -0.34, 0.06, -0.06]], '#a9da5c', 0.03)
  wing([[0.4, -0.35, 0.95, -0.5, 1.0, -0.28], [1.0, -0.12, 0.8, -0.08, 0.78, -0.02], [0.9, 0.14, 0.7, 0.36, 0.5, 0.32], [0.3, 0.3, 0.12, 0.16, 0, 0]], '#5fae2b', 0.045)
  wing([[0.36, -0.26, 0.8, -0.38, 0.88, -0.26], [0.86, -0.14, 0.66, -0.08, 0.66, 0], [0.7, 0.14, 0.56, 0.26, 0.44, 0.22], [0.28, 0.2, 0.14, 0.1, 0, 0]], '#b5e06a', 0.03)
  c.strokeStyle = '#86c93c'; c.lineWidth = 0.028
  for (const [px, py, r] of [[0.36, -0.66, 0.08], [0.24, -0.46, 0.07], [0.38, -0.42, 0.06], [0.16, -0.26, 0.05], [0.7, -0.24, 0.07], [0.5, -0.16, 0.06], [0.48, 0.1, 0.07], [0.3, 0.06, 0.05]]) { c.beginPath(); c.arc(px, py, r, 0.6, 5.6); c.stroke() }
  c.fillStyle = '#5fae2b'
  c.beginPath(); c.ellipse(-0.02, 0.06, 0.055, 0.2, -0.5, 0, 7); c.fill()
  c.beginPath(); c.arc(-0.1, -0.12, 0.055, 0, 7); c.fill()
  c.restore()
}
function butterflies(c, s) {
  printed(c, s)
  butterfly(c, 14, 62, 36, 0.12, 0.95)
  butterfly(c, 74, 122, 20, -0.05, 0.75)
  butterfly(c, 13, 162, 15, 0.1, 0.7)
}

function tilePainter(lower) {
  return (c, s, x, y, w, h) => {
    const palette = lower ? ['#237466', '#2b8071', '#1f6a5e', '#318a79'] : ['#dbe6dc', '#e2ebe1', '#d3e1d6']
    c.fillStyle = pick(palette); c.fillRect(x, y, w, h)
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    for (let i = 0; i < 9; i++) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, lower ? 'rgba(90,178,158,.22)' : 'rgba(150,196,170,.28)')
      g.addColorStop(1, lower ? 'rgba(90,178,158,0)' : 'rgba(150,190,168,0)')
      c.save()
      c.translate(x + rnd() * w, y + rnd() * h); c.rotate(rnd() * 3); c.scale(50 + rnd() * 90, 30 + rnd() * 50)
      c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
    }
    c.restore()
  }
}

function paper(base, ink, motif) {
  return (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s)
    speckle(c, s, 1500, ['#ffffff', ink], 2, 0.12)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) motif(c, (i + 0.5) * (s / 2), (j + 0.5) * (s / 2) + (i ? s / 8 : 0), s / 8, ink)
  }
}

function sprig(c, x, y, r, ink) {
  c.strokeStyle = c.fillStyle = ink
  c.globalAlpha = 0.45
  c.lineWidth = 2
  c.beginPath(); c.moveTo(x, y + r); c.quadraticCurveTo(x + r * 0.4, y, x, y - r); c.stroke()
  for (let k = -3; k < 4; k++) { c.beginPath(); c.ellipse(x + (k % 2 ? 1 : -1) * r * 0.35, y + k * r * 0.28, r * 0.3, r * 0.1, k % 2 ? -0.6 : 0.6, 0, 7); c.fill() }
  c.globalAlpha = 1
}

// Rough stripped wall: layered blotches of old paint, plaster and filler.
function stripped(base, patches) {
  return (c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s)
    for (let i = 0; i < 70; i++) {
      const [x, y, r] = [rnd() * s, rnd() * s, 12 + rnd() * 70]
      c.globalAlpha = 0.1 + rnd() * 0.22; c.fillStyle = pick(patches)
      for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
        c.beginPath()
        for (let k = 0; k < 11; k++) { const q = r * (0.65 + 0.35 * Math.sin(k * 7.3 + i * 3)); c.lineTo(x + dx + q * Math.cos(k * 0.571), y + dy + q * 1.4 * Math.sin(k * 0.571)) }
        c.fill()
      }
    }
    c.globalAlpha = 1
    speckle(c, s, 4000, ['#ffffff', '#8c7c68'], 3, 0.2)
  }
}

function herringbone(colors) {
  return (c, s) => {
    // Planks of 6:1 laid as a tiling zigzag; 12 plank widths per tile keep the edges seamless.
    const u = s / 12
    for (let d = -24; d < 24; d++) for (let k = -4; k < 5; k++) {
      seed = ((((d % 12) + 12) % 12) * 31 + 5) * 97 + 1
      rnd(); rnd()
      const [a, b] = [pick(colors), pick(colors)]
      const [x, y] = [(d + k * 12) * u, d * u]
      grain(c, x, y, 6 * u, u, a, '#5e3416', 0.3)
      c.strokeStyle = 'rgba(50,24,8,.55)'; c.lineWidth = 1.3; c.strokeRect(x, y, 6 * u, u)
      c.save(); c.translate(x, y + 7 * u); c.rotate(-Math.PI / 2)
      grain(c, 0, 0, 6 * u, u, b, '#5e3416', 0.3)
      c.strokeRect(0, 0, 6 * u, u); c.restore()
    }
  }
}

function blockParquet(border, colors) {
  return (c, s) => {
    const t = s / 2
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      c.save(); c.translate(i * t + t / 2, j * t + t / 2)
      if ((i + j) % 2) c.rotate(Math.PI / 2)
      grain(c, -t / 2, -t / 2, t, t * 0.08, border, '#6d3c1b')
      for (let r = 0; r < 8; r++) grain(c, -t / 2, -t / 2 + t * (0.08 + r * 0.115), t, t * 0.112, pick(colors), '#5a2c12', 0.3)
      c.restore()
    }
  }
}

// Wood-look tiles of 120 x 20 cm.
function planks(c, s) {
  const rows = 6
  const h = s / rows
  const colors = ['#4a372e', '#42312a', '#503c32', '#3d2d27', '#473530']
  for (let r = 0; r < rows; r++) {
    const shift = (r % 3) * (s / 3)
    const color = pick(colors)
    for (const x of [shift - s, shift]) grain(c, x, r * h, s, h, color, '#1f1512', 0.4)
    c.strokeStyle = '#85776b'; c.lineWidth = 2.4
    c.beginPath(); c.moveTo(0, r * h + 1); c.lineTo(s, r * h + 1); c.moveTo(shift + 1, r * h); c.lineTo(shift + 1, (r + 1) * h); c.stroke()
  }
}

// Touch panel of the microwave on the left, the marks of its door on the right.
function microwavePanel(c, s) {
  c.fillStyle = '#2b2c2e'; c.fillRect(0, 0, s, s)
  // The panel is 82 x 261 mm; draw it in millimetres.
  c.save()
  c.scale((s * 0.36) / 82, s / 261)
  const text = (value, x, y, size, color = '#a3a5a7', weight = 500) => {
    c.font = `${weight} ${size}px "Avenir Next", Montserrat, "Helvetica Neue", sans-serif`
    c.fillStyle = color
    c.textAlign = 'center'
    c.fillText(value, x, y)
  }
  c.fillStyle = '#121314'; c.fillRect(9, 25, 64, 31)
  // Clock in seven segments: a, b, c, d, e, f, g.
  c.strokeStyle = '#ffffff'; c.lineWidth = 1.3; c.lineCap = 'round'
  const [w, h] = [6.6, 6.2]
  const segments = [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 1, 2], [0, 2, 1, 2], [0, 1, 0, 2], [0, 0, 0, 1], [0, 1, 1, 1]]
  const digit = (on, x) => {
    for (const i of on) {
      const [x0, y0, x1, y1] = segments[i]
      const [dx, dy] = [x0 === x1 ? 0 : 1, y0 === y1 ? 0 : 1]
      c.beginPath(); c.moveTo(x + x0 * w + dx, 35 + y0 * h + dy); c.lineTo(x + x1 * w - dx, 35 + y1 * h - dy); c.stroke()
    }
  }
  digit([0, 1, 3, 4, 6], 22); for (const x of [32, 45, 55]) digit([0, 1, 2, 3, 4, 5], x)
  c.fillStyle = '#ffffff'; for (const y of [38, 44]) c.fillRect(41.2, y, 1.4, 1.6)
  const columns = [20, 41, 62]
  const pairs = [['Cooking', 'Time'], ['Time', 'Defrost'], ['Weight', 'Defrost'], ['Power', 'Level'], ['Clock', 'Setting'], ['Kitchen', 'Timer']]
  pairs.forEach(([top, low], i) => {
    const y = 73 + Math.floor(i / 3) * 18
    text(top, columns[i % 3], y, 4.3); text(low, columns[i % 3], y + 4.6, 4.3)
  })
  c.fillStyle = '#a3a5a7'
  for (const y of [105, 153]) c.fillRect(11, y, 60, 0.5)
  // Programs: popcorn, potatoes, pizza, vegetables, a drink and dinner.
  c.strokeStyle = '#a3a5a7'; c.lineWidth = 0.55
  const icon = (i, draw) => { c.save(); c.translate(columns[i % 3], 118 + Math.floor(i / 3) * 22); c.beginPath(); draw(); c.stroke(); c.restore() }
  const ring = (x, y, rx, ry, a = 0, from = 0, to = Math.PI * 2) => { c.moveTo(x + rx * Math.cos(a) * Math.cos(from) - ry * Math.sin(a) * Math.sin(from), y + rx * Math.sin(a) * Math.cos(from) + ry * Math.cos(a) * Math.sin(from)); c.ellipse(x, y, rx, ry, a, from, to) }
  icon(0, () => { c.moveTo(-3, -0.5); c.lineTo(-2, 4.5); c.lineTo(2, 4.5); c.lineTo(3, -0.5); c.closePath(); c.moveTo(-0.7, -0.5); c.lineTo(-0.5, 4.5); c.moveTo(0.7, -0.5); c.lineTo(0.5, 4.5); ring(-1.8, -2, 1.6, 1.5); ring(1.8, -2, 1.6, 1.5); ring(0, -3.4, 1.6, 1.5) })
  icon(1, () => { ring(-1, 0.8, 3.2, 2.2, -0.4); ring(2, -1, 3, 2, 0.3) })
  icon(2, () => { ring(0, 0, 4.4, 3); c.moveTo(0, 0); c.lineTo(4, 1.4); c.moveTo(0, 0); c.lineTo(1, 3); ring(-2, -0.6, 0.6, 0.5); ring(0.8, -1.4, 0.6, 0.5) })
  icon(3, () => { ring(-1.6, 0, 2.6, 3.2, -0.5); c.moveTo(1, 1); c.lineTo(5, 1); c.moveTo(2.4, 1); c.lineTo(2.4, 4); c.lineTo(3.6, 4); c.lineTo(3.6, 1); ring(3, 1, 2, 2, 0, Math.PI, Math.PI * 2) })
  icon(4, () => { c.moveTo(-3, -0.5); c.lineTo(-2.4, 4); c.lineTo(2.2, 4); c.lineTo(2.8, -0.5); c.closePath(); ring(3.4, 1.4, 1.2, 1.2); for (const x of [-1.3, 0, 1.3]) { c.moveTo(x, -2); c.lineTo(x + 0.4, -4) } })
  icon(5, () => { c.moveTo(-4.4, 1.4); c.lineTo(4.4, 1.4); c.lineTo(3, 4); c.lineTo(-3, 4); c.closePath(); ring(-1.4, 1.2, 2.2, 2.6, 0, Math.PI, Math.PI * 2); ring(1.8, 1.2, 2, 2, 0, Math.PI, Math.PI * 2) })
  for (let i = 0; i < 9; i++) text(String(i + 1), columns[i % 3], 164.5 + Math.floor(i / 3) * 13.8, 6.4)
  text('0', 41, 206, 6.4)
  for (const [x, top, low] of [[20, 'STOP', 'Cancel'], [62, 'START', '+30 Sec']]) {
    text(top, x, 206, 5, '#b4b6b8', 600); c.fillRect(x - 9, 208.2, 18, 0.4); text(low, x, 212.8, 3.6)
  }
  c.restore()
  // Marks: 44 x 11 mm and 30 x 7.5 mm on the door.
  const mark = (value, y, weight) => {
    c.save()
    c.translate(s * 0.7, y); c.font = `${weight} 100px "Avenir Next", Montserrat, "Helvetica Neue", sans-serif`
    const k = (s * 0.56) / c.measureText(value).width
    c.scale(k, k * (0.15 / 0.6) * 4); c.fillStyle = '#85888a'; c.textAlign = 'center'; c.fillText(value, 0, 0)
    c.restore()
  }
  mark('Hisense', s * 0.225, 700)
  mark('InverterTech', s * 0.45, 500)
}

// Lettering of the appliance makers, one per row on the colour of the part it sits on.
function marks(c, s) {
  const row = s / 8
  c.fillStyle = '#777a7d'; c.fillRect(0, 0, s, s)
  for (const [i, [value, weight, color, ground]] of [
    ['BOSCH', 700, '#2b2d30', '#777a7d'], ['Tefal', 700, '#1a1b1d', '#777a7d'], ['PHILIPS', 800, '#1a1b1d', '#777a7d'],
    ['LG', 700, '#a5a8ac', '#23262d'], ['Tefal', 600, '#a9acae', '#f1f1ef'], ['Liberton', 700, '#49606b', '#8fc0d3'],
  ].entries()) {
    c.fillStyle = ground; c.fillRect(0, i * row, s / 2, row)
    c.font = `${weight} ${row * 0.95}px "Avenir Next", Montserrat, "Helvetica Neue", sans-serif`
    c.fillStyle = color; c.textAlign = 'center'
    c.fillText(value, s / 4, (i + 0.84) * row, s * 0.48)
  }
}

const PAINTERS = {
  paperOld: { size: 1.06, px: 512, paint: paper('#e2dccd', '#c3b79b', sprig) },
  paperBeige: { size: 0.9, px: 512, paint(c, s) {
    c.fillStyle = '#e0cdb0'; c.fillRect(0, 0, s, s)
    for (let i = 0; i < 10; i++) {
      c.strokeStyle = i % 2 ? 'rgba(200,170,125,.5)' : 'rgba(246,235,214,.7)'; c.lineWidth = 12
      c.beginPath(); for (let y = 0; y <= s; y += 8) c.lineTo((i + 0.5) * (s / 10) + 9 * Math.sin((y / s) * 12.566 + i), y); c.stroke()
    }
  } },
  paperGreen: { size: 1.06, px: 512, paint: paper('#d8d8b4', '#9fa874', sprig) },
  paperFlower: { size: 1.06, px: 1024, paint(c, s) {
    c.fillStyle = '#e6dcc0'; c.fillRect(0, 0, s, s)
    c.lineWidth = 2.5
    for (let i = 0; i < 26; i++) { c.strokeStyle = pick(['rgba(190,168,120,.7)', 'rgba(160,140,105,.45)']); const w = 50 + rnd() * 110; c.strokeRect(rnd() * (s - w), rnd() * (s - w), w, w * (0.7 + rnd() * 0.5)) }
    for (const [x, y] of [[0.2, 0.22], [0.7, 0.35], [0.35, 0.68], [0.82, 0.82]]) {
      const [cx, cy, r] = [x * s, y * s, s * 0.055]
      c.strokeStyle = '#6c5b3d'; c.lineWidth = 4
      c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo(cx + r, cy + r * 1.8, cx - r * 0.5, cy + r * 3); c.stroke()
      c.fillStyle = '#74683f'
      for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(cx + (k % 2 ? 1 : -1) * r * 0.8, cy + r * (1 + k * 0.4), r * 0.55, r * 0.22, k % 2 ? -0.7 : 0.7, 0, 7); c.fill() }
      for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#7fa6c4' : '#97bad2'; c.beginPath(); c.ellipse(cx + r * 0.62 * Math.cos(k * 1.047), cy + r * 0.62 * Math.sin(k * 1.047), r * 0.62, r * 0.42, k * 1.047, 0, 7); c.fill() }
      c.fillStyle = '#44556b'; c.beginPath(); c.arc(cx, cy, r * 0.24, 0, 7); c.fill()
    }
  } },
  bare: { size: 1.7, px: 1024, paint: stripped('#c9b8a2', ['#d8cbb8', '#c99f7c', '#b5a692', '#e4ddd0', '#a99883']) },
  bareGreen: { size: 1.7, px: 1024, paint: stripped('#cdd0a8', ['#b9cfa6', '#dedbb9', '#a58c72', '#e2e0d2', '#c9c98f']) },
  putty: { size: 2, px: 512, paint(c, s) {
    c.fillStyle = '#efede8'; c.fillRect(0, 0, s, s)
    for (let i = 0; i < 60; i++) { c.globalAlpha = 0.12; c.strokeStyle = pick(['#ffffff', '#c9c5bb']); c.lineWidth = 3 + rnd() * 16; const [x, y] = [rnd() * s, rnd() * s]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + rnd() * 80, y + (rnd() - 0.5) * 30); c.stroke() }
    c.globalAlpha = 1
  } },
  lino: { size: 1, px: 512, paint(c, s) { c.fillStyle = '#b29a6c'; c.fillRect(0, 0, s, s); speckle(c, s, 2600, ['#c8b384', '#94794c', '#a98d5c', '#d2c096'], 22, 0.3) } },
  linoTile: { size: 0.66, px: 512, paint(c, s) {
    const t = s / 2
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      c.save(); c.translate((i + 0.5) * t, (j + 0.5) * t)
      c.fillStyle = '#8e5731'; c.fillRect(-t / 2, -t / 2, t, t)
      c.strokeStyle = '#5b3119'; c.lineWidth = 6; c.strokeRect(-t / 2 + 4, -t / 2 + 4, t - 8, t - 8)
      c.lineWidth = 4; c.strokeStyle = '#c08a55'; c.strokeRect(-t * 0.36, -t * 0.36, t * 0.72, t * 0.72)
      c.rotate(Math.PI / 4); c.strokeRect(-t * 0.22, -t * 0.22, t * 0.44, t * 0.44); c.fillStyle = '#b57a45'
      for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.ellipse(t * 0.1, 0, t * 0.1, t * 0.045, 0, 0, 7); c.fill() }
      c.restore()
    }
  } },
  stoneLino: { size: 1.2, px: 1024, paint(c, s) {
    c.fillStyle = '#8a7660'; c.fillRect(0, 0, s, s)
    for (let r = 0; r < 6; r++) for (let i = -1; i < 5; i++) {
      const [w, h] = [s / 5, s / 6]
      c.fillStyle = pick(['#c4ad8b', '#b8a07d', '#cdb898', '#ab9270']); c.fillRect(i * w + (r % 2 ? w / 2 : 0) + 4, r * h + 4, w - 8, h - 8)
    }
    speckle(c, s, 2600, ['#d8c7aa', '#8a6d48', '#e2d5bd'], 12, 0.25)
  } },
  screed: { size: 2, px: 1024, paint: stripped('#969490', ['#a3a19c', '#858380', '#8f8c87', '#aaa8a2']) },
  boardsRed: { size: 1, px: 512, paint(c, s) {
    for (let i = 0; i < 9; i++) grain(c, 0, (i * s) / 9, s, s / 9 - 3, pick(['#7a2a22', '#6f251e', '#832f26']), '#3d100c', 0.3)
  } },
  balconyOld: { size: 2.5, px: 1024, paint(c, s) {
    c.fillStyle = '#e4e4dd'; c.fillRect(0, 0, s, s)
    c.strokeStyle = 'rgba(150,150,140,.5)'; c.lineWidth = 2
    for (let r = 0; r < 34; r++) { const y = (r * s) / 34; c.beginPath(); c.moveTo(0, y); c.lineTo(s, y); c.stroke(); for (let i = 0; i < 10; i++) { const x = (i + (r % 2) / 2) * (s / 10); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + s / 34); c.stroke() } }
    c.fillStyle = 'rgba(86,146,160,.92)'; c.fillRect(0, s * 0.6, s, s * 0.4)
  } },
  herringboneOld: { size: 0.78, px: 1024, paint: herringbone(['#7c4426', '#88492a', '#743d22', '#915232', '#663219']), rotate: Math.PI / 4 },
  parquetOld: { size: 1.0, px: 1024, paint: blockParquet('#7a5033', ['#74472d', '#805033', '#6a4029', '#8a5a3a']) },
  // Scratch-off poster with a hundred little tiles.
  scratchPoster: { size: 1, px: 1024, paint(c, s) {
    c.fillStyle = '#141416'; c.fillRect(0, 0, s, s)
    c.fillStyle = '#e9e6dd'; c.fillRect(s * 0.14, s * 0.035, s * 0.72, s * 0.022)
    const bright = ['#d8432f', '#e7a33a', '#4f9fd0', '#58a86a', '#c85a94', '#e9d25a', '#8a6fc0']
    for (let r = 0; r < 10; r++) for (let i = 0; i < 10; i++) {
      const [x, y, w, h] = [s * (0.05 + i * 0.091), s * (0.085 + r * 0.089), s * 0.08, s * 0.07]
      const done = rnd() < 0.2
      c.fillStyle = done ? pick(bright) : '#a9aaad'; c.fillRect(x, y, w, h)
      c.fillStyle = done ? '#f6f1e4' : '#8c8d91'; c.beginPath(); c.arc(x + w / 2, y + h / 2, h * 0.28, 0, 7); c.fill()
      if (done) { c.fillStyle = pick(bright); c.fillRect(x + w * 0.2, y + h * 0.7, w * 0.6, h * 0.16) }
    }
  } },
  // Pale curtain with grey-green reeds.
  curtainPrint: { size: 1, px: 1024, paint(c, s) {
    c.fillStyle = '#dfe9e4'; c.fillRect(0, 0, s, s)
    for (let i = 0; i < 26; i++) {
      const [x, y, h, lean] = [rnd() * s, s * (0.3 + rnd() * 0.75), s * (0.15 + rnd() * 0.3), (rnd() - 0.5) * 90]
      c.strokeStyle = c.fillStyle = pick(['#7d9a90', '#93b0a5', '#5f7f78', '#a9c2b8'])
      c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h / 2, x + lean, y - h); c.stroke()
      for (let k = 1; k < 8; k++) { const t = k / 8; const side = k % 2 ? 1 : -1; c.beginPath(); c.ellipse(x + lean * t * t + side * 15, y - h * t, 20, 5, side * -0.7, 0, 7); c.fill() }
    }
  } },
  // Laptop wallpaper: a starry night sky.
  'glow:screen': { size: 1, px: 512, paint(c, s) {
    const g = c.createLinearGradient(0, 0, s, s)
    g.addColorStop(0, '#050816'); g.addColorStop(0.6, '#101a3a'); g.addColorStop(1, '#2a1f4a')
    c.fillStyle = g; c.fillRect(0, 0, s, s)
    c.fillStyle = 'rgba(150,170,255,.08)'
    for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(s * (0.2 + i * 0.016), s * (0.9 - i * 0.02), s * 0.12, s * 0.03, -0.8, 0, 7); c.fill() }
    for (let i = 0; i < 420; i++) {
      const r = rnd() < 0.93 ? 0.6 + rnd() * 0.8 : 1.6 + rnd() * 1.4
      c.fillStyle = pick(['#ffffff', '#dfe6ff', '#fff2d6', '#cfe0ff'])
      c.globalAlpha = 0.5 + rnd() * 0.5
      c.beginPath(); c.arc(rnd() * s, rnd() * s, r, 0, 7); c.fill()
    }
    c.globalAlpha = 1
  } },
  // Spine of a Witcher book: silver title running down a blue spine, a wolf medallion and the volume mark.
  witcherSpine: { size: 1, px: 256, paint(c, s) {
    c.fillStyle = '#26557f'; c.fillRect(0, 0, s, s)
    c.fillStyle = '#c9d6df'
    c.fillRect(0, s * 0.04, s, s * 0.012); c.fillRect(0, s * 0.95, s, s * 0.012)
    c.save(); c.translate(s * 0.5, s * 0.2); c.rotate(Math.PI / 2); c.scale(0.72, 4.6)
    c.font = 'bold 38px Georgia, serif'; c.textBaseline = 'middle'; c.fillText('THE WITCHER', 0, 0)
    c.restore()
    c.beginPath(); c.arc(s * 0.5, s * 0.12, s * 0.3, 0, 7); c.fill()
    c.fillStyle = '#26557f'; c.beginPath(); c.arc(s * 0.5, s * 0.12, s * 0.18, 0, 7); c.fill()
  } },
  // View from the north windows on a winter night: a snowy yard with parked cars and bare trees,
  // a five-storey block across the yard and a long nine-storey block behind it. Eye level is the middle row.
  'glow:city': { size: 1, px: 2048, paint(c, s) {
    const k = s / 2048
    const R = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x * k, y * k, w * k, h * k) }
    const sky = c.createLinearGradient(0, 0, 0, 1100 * k)
    sky.addColorStop(0, '#121318'); sky.addColorStop(0.7, '#23232a'); sky.addColorStop(1, '#3a332d')
    c.fillStyle = sky; c.fillRect(0, 0, s, s)
    const lit = () => pick(['#f3c77a', '#ffd38c', '#f6e3b5', '#e9b56a', '#ffd38c', '#9fe08f', '#ffe9c2'])
    // Long block far behind: ten floors, small windows.
    R(160, 930, 1760, 400, '#35332f')
    R(160, 922, 1760, 10, '#2c2a27')
    for (let f = 0; f < 10; f++) for (let x = 176; x < 1900; x += 30) R(x, 940 + f * 26, 14, 14, rnd() < 0.32 ? lit() : '#1d1c1b')
    // Five-storey block across the yard with balconies.
    const [top, floor, left, right] = [1060, 92, 60, 1990]
    R(left, top, right - left, floor * 5 + 20, '#57524a')
    R(left - 10, top - 12, right - left + 20, 14, '#3f3b35')
    for (let f = 0; f < 5; f++) {
      const y = top + 18 + f * floor
      for (let bay = 0, x = left + 20; x < right - 90; bay++, x += 104) {
        R(x, y, 34, 48, rnd() < 0.4 ? lit() : '#24221f')
        R(x + 44, y, 34, 48, rnd() < 0.35 ? lit() : '#24221f')
        if (bay % 3 === 1) { R(x - 6, y + 30, 96, 26, '#6b665c'); R(x - 6, y + 28, 96, 4, '#8a857a') }
        R(x, y + 52, 80, 4, '#46423b')
      }
    }
    for (const x of [300, 820, 1340, 1820]) { R(x, top + floor * 5 - 40, 60, 60, '#2a2723'); R(x + 22, top + floor * 5 - 52, 16, 8, '#ffd89a') }
    // Snowy yard, the road and parked cars.
    const ground = top + floor * 5 + 20
    const snow = c.createLinearGradient(0, ground * k, 0, s)
    snow.addColorStop(0, '#6f6d69'); snow.addColorStop(1, '#a9a7a2')
    c.fillStyle = snow; c.fillRect(0, ground * k, s, s)
    R(0, ground + 70, 2048, 60, '#3a3936')
    R(0, ground + 66, 2048, 6, '#8d8b86')
    for (let i = 0; i < 16; i++) {
      const x = 80 + i * 122 + rnd() * 30
      const y = ground + 150 + (i % 2) * 8
      c.fillStyle = pick(['#1d1e22', '#2b2d33', '#3a3530', '#262a30']); c.beginPath(); c.roundRect(x * k, y * k, 104 * k, 48 * k, 14 * k); c.fill()
      c.fillStyle = '#d9d8d4'; c.beginPath(); c.roundRect((x + 14) * k, (y - 10) * k, 72 * k, 18 * k, 8 * k); c.fill()
    }
    // Street lamps with a warm pool of light on the snow.
    for (const x of [240, 980, 1720]) {
      R(x, ground - 40, 6, 120, '#2a2928')
      const g = c.createRadialGradient(x * k, (ground - 44) * k, 0, x * k, (ground - 44) * k, 160 * k)
      g.addColorStop(0, 'rgba(255,214,150,.95)'); g.addColorStop(0.15, 'rgba(255,200,130,.45)'); g.addColorStop(1, 'rgba(255,190,110,0)')
      c.fillStyle = g; c.fillRect((x - 160) * k, (ground - 200) * k, 320 * k, 360 * k)
    }
    // Bare trees in front, drawn as branching strokes.
    c.strokeStyle = '#0f0e0d'; c.lineCap = 'round'
    const branch = (x, y, angle, length, width, depth) => {
      const [x2, y2] = [x + Math.cos(angle) * length, y - Math.sin(angle) * length]
      c.lineWidth = width * k; c.beginPath(); c.moveTo(x * k, y * k); c.lineTo(x2 * k, y2 * k); c.stroke()
      if (depth === 0) return
      for (let i = 0; i < 2 + (rnd() < 0.4); i++) branch(x2, y2, angle + (rnd() - 0.5) * 1.1, length * (0.62 + rnd() * 0.18), width * 0.66, depth - 1)
    }
    for (const x of [380, 1120, 1560]) branch(x, 2048, Math.PI / 2 + (rnd() - 0.5) * 0.2, 260, 18, 7)
  } },
  // Fireplace video on the TV: a brick surround, burning logs and a warm glow. Drawn in 1600x900
  // and squeezed into a square texture, which the 16:9 screen stretches back.
  'glow:fireplace': { size: 1, px: 1024, paint(c, s) {
    c.save(); c.scale(s / 1600, s / 900)
    c.fillStyle = '#0b0705'; c.fillRect(0, 0, 1600, 900)
    for (let row = 0; row < 15; row++) for (let x = -(row % 2) * 60; x < 1600; x += 120) {
      c.fillStyle = pick(['#4a2219', '#55281c', '#3f1d16', '#5d2e1f', '#47231a'])
      c.fillRect(x + 4, row * 60 + 4, 112, 52)
    }
    c.fillStyle = '#2b2522'; c.fillRect(160, 120, 1280, 60)
    c.fillStyle = '#050302'; c.beginPath(); c.moveTo(330, 900); c.lineTo(330, 330); c.quadraticCurveTo(800, 220, 1270, 330); c.lineTo(1270, 900); c.fill()
    const glow = c.createRadialGradient(800, 760, 20, 800, 760, 560)
    glow.addColorStop(0, 'rgba(255,150,40,.85)'); glow.addColorStop(0.45, 'rgba(200,70,15,.35)'); glow.addColorStop(1, 'rgba(120,30,5,0)')
    c.fillStyle = glow; c.fillRect(330, 260, 940, 640)
    // Flames: overlapping teardrops from deep orange to a pale yellow core.
    const flame = (x, w, h, color) => {
      c.fillStyle = color; c.beginPath(); c.moveTo(x - w, 780)
      c.bezierCurveTo(x - w, 780 - h * 0.5, x - w * 0.2, 780 - h * 0.7, x + (rnd() - 0.5) * w * 0.6, 780 - h)
      c.bezierCurveTo(x + w * 0.3, 780 - h * 0.7, x + w, 780 - h * 0.5, x + w, 780); c.fill()
    }
    for (let i = 0; i < 9; i++) flame(450 + i * 88 + rnd() * 30, 70, 260 + rnd() * 160, '#d2470f')
    for (let i = 0; i < 8; i++) flame(490 + i * 88 + rnd() * 30, 50, 190 + rnd() * 120, '#f57d1c')
    for (let i = 0; i < 7; i++) flame(530 + i * 90 + rnd() * 30, 34, 120 + rnd() * 80, '#ffc24a')
    for (let i = 0; i < 6; i++) flame(570 + i * 92 + rnd() * 30, 18, 60 + rnd() * 40, '#fff0b8')
    // Logs and embers.
    c.fillStyle = '#2a170d'
    for (const [x, y, w, a] of [[800, 800, 620, -0.06], [760, 830, 660, 0.08], [820, 770, 420, 0.18]]) {
      c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.roundRect(-w / 2, -26, w, 52, 26); c.fill(); c.restore()
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = pick(['#ff7a1a', '#ffb347', '#c8320a']); c.beginPath()
      c.arc(470 + rnd() * 660, 790 + rnd() * 90, 3 + rnd() * 7, 0, Math.PI * 2); c.fill()
    }
    c.restore()
  } },
  // Warm garland bulbs and the star of the little tree.
  // Lock screen of a phone, drawn in points: 402 x 874.
  'glow:phone': { size: 1, px: 1024, paint(c, s) {
    c.save()
    c.scale(s / 402, s / 874)
    const sky = c.createLinearGradient(0, 0, 402, 874)
    for (const [at, color] of [[0, '#0b1230'], [0.4, '#27376f'], [0.7, '#8a4a5e'], [1, '#d98a52']]) sky.addColorStop(at, color)
    c.fillStyle = sky; c.fillRect(0, 0, 402, 874)
    for (const [y, h, color] of [[610, 90, '#3a2c52'], [690, 70, '#241d3c'], [770, 50, '#120f22']]) {
      c.fillStyle = color; c.beginPath(); c.moveTo(0, 874)
      for (let x = 0; x <= 402; x += 6) c.lineTo(x, y + h * 0.5 * Math.sin(x * 0.013 + y) + h * 0.22 * Math.sin(x * 0.037 + y * 2))
      c.lineTo(402, 874); c.fill()
    }
    c.fillStyle = '#000000'; c.beginPath(); c.roundRect(138, 14, 126, 37, 18.5); c.fill()
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    const font = '-apple-system, "SF Pro Display", "Helvetica Neue", sans-serif'
    c.font = `600 22px ${font}`; c.fillText('Thursday, 31 December', 201, 112)
    c.font = `600 104px ${font}`; c.fillText('20:27', 201, 208)
    // Signal, battery, both quick buttons and the home bar.
    for (let i = 0; i < 4; i++) c.fillRect(304 + i * 5, 38 - i * 2.6, 3.4, 4 + i * 2.6)
    c.beginPath(); c.roundRect(336, 29, 26, 13, 4); c.fill()
    for (const x of [72, 330]) { c.fillStyle = 'rgba(20,20,28,.55)'; c.beginPath(); c.arc(x, 796, 25, 0, 7); c.fill() }
    c.fillStyle = '#ffffff'
    c.beginPath(); c.moveTo(65, 784); c.lineTo(79, 784); c.lineTo(76, 793); c.lineTo(76, 808); c.lineTo(68, 808); c.lineTo(68, 793); c.fill()
    c.beginPath(); c.roundRect(318, 789, 24, 17, 4); c.fill(); c.fillRect(325, 785, 10, 5)
    c.fillStyle = '#3a3a46'; c.beginPath(); c.arc(330, 797, 5, 0, 7); c.fill()
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(131, 860, 140, 5, 2.5); c.fill()
    c.restore()
  } },
  'glow:bulbs': { size: 1, px: 16, paint(c, s) { c.fillStyle = '#ffd27a'; c.fillRect(0, 0, s, s) } },
  redwood: { size: 1.2, px: 512, paint: board('#7a351e', '#3a140a', 0.45, 12) },
  oldDoor: { size: 1.2, px: 512, paint: board('#b3632f', '#7d3d17', 0.28, 8) },
  plaster: { size: 0.8, px: 512, paint(c, s) {
    c.fillStyle = '#e2ddc9'; c.fillRect(0, 0, s, s)
    for (let i = 0; i < 2600; i++) {
      const [x, y, l, a] = [rnd() * s, rnd() * s, 4 + rnd() * 12, (rnd() - 0.5) * 1.1]
      c.globalAlpha = 0.16 * rnd(); c.strokeStyle = rnd() > 0.5 ? '#fffdf2' : '#bdb69f'; c.lineWidth = 1 + rnd() * 2
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); c.stroke()
    }
    c.globalAlpha = 1
  } },
  ceiling: { size: 2, px: 64, paint(c, s) { c.fillStyle = '#f2f1ee'; c.fillRect(0, 0, s, s) } },
  herringbone: { size: 0.78, px: 1024, paint: herringbone(['#b87a42', '#c08448', '#ad6f3a', '#c98f52', '#a56632', '#bb7e45', '#8e512a']), rotate: Math.PI / 4 },
  parquetBlock: { size: 1.0, px: 1024, paint: blockParquet('#c38a50', ['#a9602f', '#b87140', '#96502a', '#c08049', '#a5582c', '#8a4725']) },
  // The shifts make the rows start at the corner where the hall turns to the kitchen.
  plank: { size: 1.2, px: 1024, paint: planks, shift: [0.875, 0.05] },
  plankTurned: { size: 1.2, px: 1024, paint: planks, shift: [0.05, 0.125], rotate: Math.PI / 2 },
  // One texture spans floor to ceiling: dark tiles, a patterned border, pale tiles.
  tile: { size: 2.5, px: 2048, paint(c, s) {
    const m = s / 2.5
    const [w, h] = [s / 10, 0.2 * m]
    const low = tilePainter(true)
    const high = tilePainter(false)
    const Y = (y) => s - y * m
    for (let i = 0; i < 10; i++) {
      for (let r = 0; r < 5; r++) low(c, s, i * w, Y((r + 1) * 0.2), w, h)
      c.fillStyle = '#dfe8dd'; c.fillRect(i * w, Y(1.07), w, 0.07 * m)
      c.fillStyle = '#2b7a69'
      for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(i * w + (k + 0.5) * (w / 5), Y(1.035 + 0.012 * (k % 2 ? 1 : -1)), w / 12, 0.014 * m, k, 0, 7); c.fill() }
      for (let r = 0; r < 8; r++) high(c, s, i * w, Y(1.07 + (r + 1) * 0.2), w, h)
    }
    c.strokeStyle = '#9cc7cc'; c.lineWidth = 2.5
    for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * w, 0); c.lineTo(i * w, s); c.stroke() }
    for (const y of [0, 0.2, 0.4, 0.6, 0.8, 1, 1.07, 1.27, 1.47, 1.67, 1.87, 2.07, 2.27, 2.47]) { c.beginPath(); c.moveTo(0, Y(y)); c.lineTo(s, Y(y)); c.stroke() }
  } },
  tileFloor: { size: 0.9, px: 512, paint(c, s) {
    const t = s / 3
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tilePainter(true)(c, s, i * t, j * t, t, t)
    c.strokeStyle = '#8fc0bd'; c.lineWidth = 2
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(i * t, 0); c.lineTo(i * t, s); c.moveTo(0, i * t); c.lineTo(s, i * t); c.stroke() }
  } },
  mosaic: { size: 0.6, px: 512, paint(c, s) {
    const t = s / 24
    c.fillStyle = '#b5cfd3'; c.fillRect(0, 0, s, s)
    for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { c.fillStyle = pick(['#4f929f', '#69a8b3', '#3f7f8d', '#7db6be', '#5a9ca8']); c.fillRect(i * t + 1, j * t + 1, t - 2, t - 2) }
  } },
  brick: { size: 0.9, px: 1024, paint(c, s) {
    c.fillStyle = '#d3d2cd'; c.fillRect(0, 0, s, s)
    const [rows, cols] = [12, 4]
    const [w, h] = [s / cols, s / rows]
    for (let r = 0; r < rows; r++) for (let i = -1; i < cols; i++) {
      const x = i * w + (r % 2 ? w / 2 : 0)
      const wob = () => (rnd() - 0.5) * 5
      c.fillStyle = pick(['#f2f1ed', '#ecebe6', '#f6f5f2', '#e6e5df'])
      c.shadowColor = 'rgba(60,60,55,.55)'; c.shadowBlur = 5; c.shadowOffsetY = 3
      c.beginPath(); c.moveTo(x + 4 + wob(), r * h + 5 + wob()); c.lineTo(x + w - 4 + wob(), r * h + 5 + wob()); c.lineTo(x + w - 4 + wob(), (r + 1) * h - 5 + wob()); c.lineTo(x + 4 + wob(), (r + 1) * h - 5 + wob()); c.fill()
    }
    c.shadowColor = 'transparent'
    speckle(c, s, 2200, ['#fff', '#cfcec8'], 6, 0.25)
  } },
  // Two porcelain tiles of 120 x 60 cm side by side; the wall shows the bottom quarter of the picture.
  marble: { size: 2.4, px: 2048, paint(c, s) {
    c.fillStyle = '#493a2e'; c.fillRect(0, 0, s, s)
    speckle(c, s, 9000, ['#584738', '#3c2e24', '#62503f'], 7, 0.16)
    const [w, h] = [s / 2, s / 4]
    const vein = (x0, points, alpha, width) => {
      c.strokeStyle = '#c0a88c'; c.lineJoin = 'round'
      for (let k = 0; k < points.length - 1; k++) {
        const [[ax, ay], [bx, by]] = [points[k], points[k + 1]]
        c.globalAlpha = alpha * (0.55 + rnd() * 0.45); c.lineWidth = width * (0.6 + rnd() * 0.9)
        c.beginPath(); c.moveTo(x0 + ax * w, s - h + ay * h)
        for (let i = 1; i <= 6; i++) { const e = i < 6 ? (rnd() - 0.5) * 8 : 0; c.lineTo(x0 + (ax + ((bx - ax) * i) / 6) * w, s - h + (ay + ((by - ay) * i) / 6) * h + e) }
        c.stroke()
      }
    }
    for (const [x0, lift] of [[0, 0], [w, 0.12]]) {
      vein(x0, [[0, 0.47], [0.16, 0.43], [0.26, 0.44], [0.36, 0.42], [0.46, 0.34], [0.63, 0.36], [0.7, 0.28], [0.78, 0.18], [0.92, 0.07], [1, 0]].map(([x, y]) => [x, y + lift]), 0.5, 4)
      vein(x0, [[0.36, 0.72], [0.42, 0.62], [0.48, 0.54]], 0.35, 3)
      vein(x0, [[0.62, 0.95], [0.75, 0.86], [0.83, 0.84]], 0.18, 2)
    }
    c.globalAlpha = 1
    c.fillStyle = '#7a6350'
    for (const x of [0, w]) c.fillRect(x, 0, 3, s)
  } },
  wenge: { size: 1.2, px: 512, paint: board('#321c15', '#140906', 0.5) },
  // The backsplash stone without its joints, for the worktop.
  stoneTop: { size: 1.6, px: 1024, paint(c, s) {
    c.fillStyle = '#47382c'; c.fillRect(0, 0, s, s)
    speckle(c, s, 6000, ['#5d4436', '#3a271f', '#6a4e3e'], 3, 0.25)
    for (let i = 0; i < 7; i++) {
      let [x, y] = [rnd() * s * 0.7, s * (0.1 + rnd() * 0.8)]
      c.globalAlpha = 0.15 + rnd() * 0.3; c.strokeStyle = '#b99a80'; c.lineWidth = 0.7 + rnd() * 1.6
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 9; k++) { x += 8 + rnd() * 24; y += (rnd() - 0.5) * 18; c.lineTo(x, y) }
      c.stroke()
    }
    c.globalAlpha = 1
  } },
  mahogany: { size: 1.2, px: 1024, paint: board('#5a2415', '#2a0d07', 0.4, 14) },
  quartz: { size: 0.8, px: 512, paint(c, s) { c.fillStyle = '#e8e6e1'; c.fillRect(0, 0, s, s); speckle(c, s, 5000, ['#ffffff', '#c9c6bf', '#d8d5ce', '#b5b1a9'], 2.4, 0.5) } },
  oldTop: { size: 0.7, px: 512, paint(c, s) { c.fillStyle = '#ab6a40'; c.fillRect(0, 0, s, s); speckle(c, s, 4200, ['#c98a5c', '#8a4c2a', '#d6a075', '#74401f'], 9, 0.28) } },
  beigeTile: { size: 0.5, px: 512, paint(c, s) {
    c.fillStyle = '#b79f80'; c.fillRect(0, 0, s, s)
    const t = s / 5
    for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) { c.fillStyle = pick(['#dcc6a6', '#d6bf9d', '#e0ccae', '#d9c2a0']); c.fillRect(i * t + 1.5, r * t + 1.5, t - 3, t - 3) }
    speckle(c, s, 1200, ['#ffffff', '#c4aa86'], 5, 0.12)
  } },
  oak: { size: 1.2, px: 512, paint: board('#c99650', '#8f5f28', 0.3) },
  alder: { size: 1.2, px: 512, paint: board('#cf9445', '#a8702a', 0.22, 14) },
  maple: { size: 1.2, px: 512, paint: board('#e6cb9c', '#c8a56d', 0.25) },
  cloth: { size: 0.16, px: 256, paint(c, s) {
    c.fillStyle = '#c2d3e4'; c.fillRect(0, 0, s, s)
    c.fillStyle = 'rgba(96,136,180,.45)'
    for (let i = 0; i < 8; i++) { c.fillRect((i * s) / 8, 0, s / 16, s); c.fillRect(0, (i * s) / 8, s, s / 16) }
  } },
  sofa: { size: 0.3, px: 256, paint(c, s) { c.fillStyle = '#8f8376'; c.fillRect(0, 0, s, s); speckle(c, s, 7000, ['#a39788', '#756a5e'], 3, 0.35) } },
  armchair: { size: 0.3, px: 256, paint(c, s) { c.fillStyle = '#8a8783'; c.fillRect(0, 0, s, s); speckle(c, s, 7000, ['#9d9a95', '#716f6b'], 3, 0.35) } },
  duvet: { size: 0.4, px: 128, paint(c, s) { c.fillStyle = '#1d1e22'; c.fillRect(0, 0, s, s) } },
  laundry: { size: 0.4, px: 128, paint(c, s) { c.fillStyle = '#1b2c4d'; c.fillRect(0, 0, s, s) } },
  steel: { size: 0.5, px: 256, paint(c, s) {
    c.fillStyle = '#777a7d'; c.fillRect(0, 0, s, s)
    for (let i = 0; i < s; i++) { c.globalAlpha = rnd() * 0.035; c.fillStyle = rnd() > 0.5 ? '#fff' : '#333'; c.fillRect(0, i, s, 1) }
    c.globalAlpha = 1
  } },
  frosted: { size: 1.5, px: 256, paint(c, s) { c.fillStyle = '#d9ddd6'; c.fillRect(0, 0, s, s) } },
  marks: { size: 1, px: 1024, paint: marks },
  microwavePanel: { size: 1, px: 1024, paint: microwavePanel },
  vine: { size: 1, px: 2048, paint: vine },
  butterflies: { size: 1, px: 2048, paint: butterflies },
}

const cache = new Map()
const loader = new THREE.TextureLoader()

export function texture(name, anisotropy) {
  if (cache.has(name)) return cache.get(name)
  let map = null
  if (name.startsWith('photo:')) {
    map = loader.load(`${import.meta.env.BASE_URL}photos/${name.split(':')[1]}.jpg`)
  } else if (PAINTERS[name]) {
    const { size, px, paint, rotate = 0, shift = [0, 0] } = PAINTERS[name]
    seed = 11 + name.length * 131
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = px
    paint(canvas.getContext('2d'), px)
    map = new THREE.CanvasTexture(canvas)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(1 / size, 1 / size)
    map.rotation = rotate
    map.offset.set(...shift)
  }
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = anisotropy
  }
  cache.set(name, map)
  return map
}
