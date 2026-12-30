import * as THREE from 'three'
import { Builder } from './builder.js'

// Kitchen sets to try on the empty east wall. All of them respect what is already in the wall: the gas pipe by the window,
// the hood socket at z 1.55 and the water at the sink. The dishwasher stands between the oven and the sink.
const PI = Math.PI
const WALL = 9.938
const FRONT = 9.37
const UPPER = 9.6
const TOP = 0.85
const SHELF = 1.45

const BLACK = '#17181a'
const STEEL = '#b9bdc0'
const BRASS = '#b08d4c'

// `hides` lists parts of the flat that make way for the set.
export const KITCHENS = [
  { id: 'empty', name: 'Empty', note: 'The wall as it is today.' },
  {
    id: 'white-stone', name: 'White with dark stone', note: 'The old layout made new, mid-range: film-coated fronts, dark laminate worktop, glass only on the right, lift-up panels to the ceiling.',
    base: '#f1f0ed', door: 'frame', handle: 'bow', metal: BLACK, tap: STEEL, hoodColor: '#ecebe7', top: 'stoneTop', grid: true, hob: 'black', led: true, mezzanine: true,
  },
  {
    id: 'handleless', name: 'Plain white with dark stone', note: 'The same with smooth fronts, no handles and cabinets up to the ceiling. Costs more.',
    base: '#f2f1ee', handle: 'none', metal: STEEL, hoodColor: '#ecebe7', top: 'stoneTop', grid: true, hob: 'black', high: true, led: true,
  },
  {
    id: 'showroom-oak', name: 'White, oak and black tile', note: 'From the showroom photo. Oven and microwave in a tall unit.',
    base: '#f3f3f2', handle: 'bar', metal: '#3a3b3e', tap: STEEL, top: 'sonoma', splash: 'subway', hob: 'black', tall: true,
  },
  {
    id: 'showroom-frame', name: 'White frames, graphite wall', note: 'From the showroom photo. Glazed doors with bars, white hob.',
    base: '#f1f1ef', door: 'frame', handle: 'bow', metal: BLACK, top: 'sonoma', splash: '#4c4b4a', hob: 'white', grid: true, crown: true,
  },
  {
    id: 'renewed', name: 'The old one, made new', note: 'Same dark wood and layout, with a built-in oven and dishwasher.',
    base: 'mahogany', door: 'arch', handle: 'bow', metal: BRASS, top: 'quartz', hob: 'gas', led: true, crown: true,
  },
  {
    id: 'concept', name: 'White and walnut', note: 'From the concept picture. Walnut worktop and wall, light under the cabinets.',
    base: '#e4e2de', handle: 'lip', metal: STEEL, top: 'walnut', splash: 'walnut', cooker: 'steel', hood: 'slant', led: true,
  },
  {
    id: 'graphite', name: 'Graphite and oak', note: 'Dark below, warm wood above, light under the cabinets.',
    base: '#36383b', upper: 'sonoma', handle: 'none', metal: BLACK, top: 'quartz', hob: 'black', led: true,
  },
  {
    id: 'sage', name: 'Sage with brass', note: 'Framed fronts, brass knobs, oak worktop.',
    base: '#8c9a82', door: 'frame', handle: 'knob', metal: BRASS, top: 'sonoma', hob: 'gas', crown: true,
  },
  {
    id: 'navy', name: 'Navy and white', note: 'Blue below, white above, brass handles.',
    base: '#2f3d52', upper: '#efeeea', door: 'frame', handle: 'bow', metal: BRASS, top: 'quartz', hob: 'gas', grid: true, led: true,
  },
  {
    id: 'wenge', name: 'Wenge and cream', note: 'Matches the doors and skirting of the flat.',
    base: 'wenge', upper: '#e8e0cf', handle: 'long', metal: STEEL, top: 'quartz', hob: 'black', led: true,
  },
  {
    id: 'loft', name: 'Loft with open shelves', note: 'Black fronts and wooden shelves instead of upper cabinets.',
    base: '#35373a', handle: 'lip', metal: BRASS, top: 'walnut', hob: 'gas', open: true, tall: true,
  },
  {
    id: 'bar', name: 'Bar by the window', note: 'The worktop turns under the window. Two stools and a pantry replace the table.',
    base: '#b9afa1', upper: 'walnut', handle: 'none', metal: BLACK, top: 'quartz', hob: 'black', led: true, bar: true,
    hides: ['dining-table', 'dining-chairs'],
  },
  {
    id: 'mint', name: 'Mint', note: 'From the photo: mint wood, long rails, frosted lift-up doors.',
    base: 'mint', handle: 'long', metal: STEEL, top: 'travertine', splash: 'travertine', hob: 'black', frosted: true,
  },
  { id: 'old', name: 'The old kitchen', note: 'As it was until 2026, for comparison.', hides: ['kitchen-backsplash'], build: oldKitchen },
  { id: 'early', name: 'The one before it', note: 'White cabinets with metal trims and an enamel sink.', hides: ['kitchen-backsplash'], build: earlyKitchen },
]

const kitchenOf = (id) => KITCHENS.find((k) => k.id === id)
// Cabinets up to the ceiling need the cornice cut away behind them.
const toCeiling = (S) => Boolean(S.mezzanine || S.high)
export const hiddenBy = (id) => new Set([...(kitchenOf(id).hides ?? []), ...(toCeiling(kitchenOf(id)) ? ['cornice-kitchen'] : []), ...(kitchenOf(id).splash ? ['kitchen-backsplash'] : [])])

// Base vertices whose light depends on the chosen set. The limits keep clear of every vertex row.
export const inKitchen = (x, y, z) => x > 7.463 && x < 10.2 && z > 0.1 && z < 3.627

const LED_Z = [0.7, 1.79, 2.39, 3.09]
export const kitchenLights = (id) => (kitchenOf(id).led
  ? LED_Z.map((z) => ({ pos: [9.72, SHELF - 0.02, z], r: 0.045, color: [15, 11.6, 7.6] })) : [])

const box = (b, mat, x0, y0, z0, x1, y1, z1, options) => b.box(mat, [x0, y0, z0], [x1, y1, z1], options)
// Cabinet fronts have an upright grain.
const UP = { grain: 'up' }

function handle(b, S, x, y0, y1, z0, z1, place) {
  const { handle: type, metal } = S
  if (type === 'none' || place === null) return
  const horizontal = place === 'top' || place === 'bottom'
  const mid = (z0 + z1) / 2
  if (type === 'lip') {
    const y = place === 'bottom' ? y0 : y1
    const half = Math.min(0.09, (z1 - z0) / 2 - 0.03)
    box(b, metal, x - 0.018, y - 0.004, mid - half, x + 0.004, y + 0.002, mid + half)
    return
  }
  // Doors that open sideways carry the handle at the free edge.
  const z = horizontal ? mid : place.includes('left') ? z0 + 0.035 : z1 - 0.035
  const low = place.includes('low')
  const y = place === 'top' ? y1 - 0.055 : place === 'bottom' ? y0 + 0.05 : low ? y0 + (type === 'bar' ? 0.024 : type === 'long' ? 0.19 : 0.12) : y1 - (type === 'long' ? 0.19 : 0.13)
  if (type === 'knob') {
    b.bar(metal, [x, y, z], [x - 0.018, y, z], 0.006, 8)
    b.geo(metal, new THREE.SphereGeometry(0.014, 14, 10), { pos: [x - 0.024, y, z], scale: [0.75, 1, 1] })
    return
  }
  const half = type === 'long' ? (horizontal ? Math.min(0.17, (z1 - z0) / 2 - 0.05) : 0.14) : type === 'bar' ? 0.075 : 0.055
  const flat = horizontal || type === 'bar'
  const at = (t, out) => (flat ? [x - out, y, (type === 'bar' ? mid : z) + t] : [x - out, y + t, z])
  if (type === 'bar') {
    box(b, metal, x - 0.03, y - 0.006, mid - half, x - 0.02, y + 0.006, mid + half)
    for (const s of [-1, 1]) box(b, metal, x - 0.02, y - 0.006, mid + s * half - 0.006, x, y + 0.006, mid + s * half + 0.006)
  } else if (type === 'long') {
    b.bar(metal, at(-half, 0.032), at(half, 0.032), 0.006, 10)
    for (const s of [-1, 1]) b.bar(metal, at(s * half * 0.8, 0), at(s * half * 0.8, 0.032), 0.004, 8)
  } else {
    // Bow.
    b.bar(metal, at(-half, 0), at(-half * 0.6, 0.026), 0.0065, 8)
    b.bar(metal, at(-half * 0.6, 0.026), at(half * 0.6, 0.026), 0.0065, 8)
    b.bar(metal, at(half * 0.6, 0.026), at(half, 0), 0.0065, 8)
  }
}

// One door or drawer front facing west.
function front(b, S, mat, x, y0, y1, z0, z1, place, { glass = false } = {}) {
  const g = 0.0015
  ;[y0, y1, z0, z1] = [y0 + g, y1 - g, z0 + g, z1 - g]
  const [w, h] = [z1 - z0, y1 - y0]
  const framed = (S.door === 'frame' || S.door === 'arch') && w > 0.2 && h > 0.1
  if (!framed && !glass) box(b, mat, x, y0, z0, x + 0.02, y1, z1, UP)
  else {
    const f = h < 0.2 ? 0.032 : S.door ? 0.06 : 0.045
    const edge = S.frosted && glass ? STEEL : mat
    box(b, mat, x, y0, z0, x + 0.02, y1, z0 + f, UP)
    box(b, mat, x, y0, z1 - f, x + 0.02, y1, z1, UP)
    box(b, mat, x, y0, z0 + f, x + 0.02, y0 + f, z1 - f, UP)
    box(b, mat, x, y1 - f, z0 + f, x + 0.02, y1, z1 - f, UP)
    const [a0, a1, c0, c1] = [y0 + f, y1 - f, z0 + f, z1 - f]
    if (glass) {
      if (S.frosted) {
        box(b, '#8a9295', x + 0.008, a0, c0, x + 0.012, a1, c1)
        for (const [p, q, r, s] of [[a0, a0 + 0.012, c0, c1], [a1 - 0.012, a1, c0, c1], [a0, a1, c0, c0 + 0.012], [a0, a1, c1 - 0.012, c1]]) box(b, edge, x - 0.002, p, r, x + 0.009, q, s)
      } else box(b, 'glass', x + 0.008, a0, c0, x + 0.011, a1, c1, { skip: 'nstb' })
      if (S.grid) {
        const m = (c0 + c1) / 2
        box(b, mat, x + 0.002, a0, m - 0.009, x + 0.018, a1, m + 0.009, UP)
        for (const k of [1, 2]) box(b, mat, x + 0.002, a0 + (k * (a1 - a0)) / 3 - 0.009, c0, x + 0.018, a0 + (k * (a1 - a0)) / 3 + 0.009, c1, UP)
      }
    } else {
      box(b, mat, x + 0.01, a0, c0, x + 0.02, a1, c1, UP)
      // Raised field in the middle, with an arched moulding on the old-style doors.
      if (h > 0.3) box(b, mat, x + 0.005, a0 + 0.03, c0 + 0.03, x + 0.011, a1 - (S.door === 'arch' ? 0.07 : 0.03), c1 - 0.03, UP)
    }
    if (S.door === 'arch' && h > 0.3) {
      const r = (c1 - c0) / 2
      b.geo(mat, new THREE.TorusGeometry(r - 0.004, 0.007, 6, 18, PI), { pos: [x + 0.006, a1 - r * 0.45 - 0.006, (c0 + c1) / 2], rot: [0, PI / 2, 0], scale: [1, 0.45, 1] })
    }
  }
  handle(b, S, x, y0, y1, z0, z1, place)
}

function cup(b, x, y, z, color = '#f4f2ec') {
  b.cyl(color, x, y, z, 0.03, 0.075, { top: 0.037, sides: 16 })
  b.geo(color, new THREE.TorusGeometry(0.022, 0.005, 6, 12), { pos: [x, y + 0.04, z + 0.045], rot: [0, PI / 2, 0] })
}
function plates(b, x, y, z, n = 5, color = '#f4f2ec') {
  for (let i = 0; i < n; i++) b.cyl(color, x, y + i * 0.012, z, 0.07, 0.009, { top: 0.1, sides: 24 })
}
function glasses(b, x, y, z, n = 3) {
  for (let i = 0; i < n; i++) b.cyl('#c5d3d6', x, y, z + i * 0.08, 0.026, 0.1, { top: 0.032, sides: 14 })
}
function bowls(b, x, y, z, color) {
  for (let i = 0; i < 3; i++) b.cyl(color, x, y + i * 0.022, z, 0.04, 0.045, { top: 0.08, sides: 22 })
}
function plant(b, x, y, z, s = 1) {
  b.cyl('#d8d2c6', x, y, z, 0.045 * s, 0.09 * s, { top: 0.06 * s })
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4
    const r = (0.05 + 0.05 * (i % 3)) * s
    b.geo(i % 2 ? '#4d7a45' : '#5f8f50', new THREE.SphereGeometry(0.035 * s, 8, 6), { pos: [x + r * Math.cos(a), y + (0.13 + 0.03 * (i % 4)) * s, z + r * Math.sin(a)], scale: [1, 0.35, 0.6], rot: [0, -a, 0.5] })
  }
}

// Two shelves of crockery between z0 and z1, starting from the bottom board.
function crockery(b, levels, z0, z1) {
  const mid = (z0 + z1) / 2
  levels.forEach((y, i) => {
    if (i % 3 === 0) { plates(b, 9.78, y, z0 + 0.13); for (let z = mid + 0.05; z < z1 - 0.08; z += 0.1) cup(b, 9.76, y, z) }
    if (i % 3 === 1) { glasses(b, 9.76, y, z0 + 0.08, Math.floor((z1 - z0 - 0.12) / 0.08)) }
    if (i % 3 === 2) { bowls(b, 9.78, y, z0 + 0.14, '#7f9aa6'); if (z1 - z0 > 0.4) bowls(b, 9.78, y, z1 - 0.14, '#f4f2ec') }
  })
}

function glazed(b, S, mat, z0, z1, y1) {
  const t = 0.016
  box(b, mat, UPPER + 0.021, SHELF, z0, WALL, SHELF + t, z1)
  box(b, mat, UPPER + 0.021, y1 - t, z0, WALL, y1, z1)
  box(b, mat, UPPER + 0.021, SHELF + t, z0, WALL, y1 - t, z0 + t)
  box(b, mat, UPPER + 0.021, SHELF + t, z1 - t, WALL, y1 - t, z1)
  box(b, '#e9e6df', WALL - 0.016, SHELF + t, z0 + t, WALL, y1 - t, z1 - t)
  const levels = [SHELF + t]
  const n = y1 > 2.3 ? 4 : 3
  for (let i = 1; i < n; i++) {
    const y = SHELF + (i * (y1 - SHELF)) / n
    box(b, 'glass', UPPER + 0.03, y, z0 + t, WALL - 0.016, y + 0.006, z1 - t, { skip: 'nsb' })
    box(b, '#b8cfca', UPPER + 0.028, y, z0 + t, UPPER + 0.031, y + 0.006, z1 - t)
    levels.push(y + 0.006)
  }
  crockery(b, levels, z0 + t, z1 - t)
  const m = (z0 + z1) / 2
  if (S.frosted) front(b, S, mat, UPPER, SHELF, y1, z0, z1, 'bottom', { glass: true })
  else {
    front(b, S, mat, UPPER, SHELF, y1, z0, m, 'right low', { glass: true })
    front(b, S, mat, UPPER, SHELF, y1, m, z1, 'left low', { glass: true })
  }
}

function closed(b, S, mat, z0, z1, y0, y1, place) {
  box(b, mat, UPPER + 0.022, y0, z0, WALL, y1, z1)
  box(b, '#141414', UPPER + 0.0205, y0 + 0.002, z0 + 0.002, UPPER + 0.022, y1 - 0.002, z1 - 0.002)
  front(b, S, mat, UPPER, y0, y1, z0, z1, place)
}

// Built-in or free-standing microwave with its door facing west.
export const MICROWAVES = { Black: '#1d1e20', White: '#efeeea', Silver: '#a9adb0', Red: '#8c1f1c' }

// Without a color the body is an item of its own, which the visitor can repaint.
function microwave(b, x, y0, y1, z0, z1, color, depth = 0) {
  const body = (mat) => {
    if (depth) box(b, mat, x + 0.02, y0, z0, x + depth, y1, z1)
    box(b, mat, x, y0, z0, x + 0.02, y1, z1)
  }
  if (!color) {
    b.item('set-microwave', { room: 'kitchen', wave: 3 }, () => body(MICROWAVES.Black))
    return b.item('set-microwave-face', { room: 'kitchen', wave: 3 }, () => microwaveFace(b, x, y0, y1, z0, z1))
  }
  body(color)
  microwaveFace(b, x, y0, y1, z0, z1)
}

function microwaveFace(b, x, y0, y1, z0, z1) {
  const split = z1 - 0.12
  box(b, 'night', x - 0.005, y0 + 0.035, z0 + 0.03, x, y1 - 0.035, split - 0.015)
  box(b, '#26282b', x - 0.004, y0 + 0.035, split, x, y1 - 0.035, z1 - 0.025)
  box(b, '#8fd0c4', x - 0.005, y1 - 0.08, split + 0.015, x - 0.004, y1 - 0.055, z1 - 0.04)
  for (let i = 0; i < 2; i++) b.cyl('#c9ccce', x - 0.008, y0 + 0.08 + i * 0.075, (split + z1 - 0.025) / 2, 0.02, 0.012, { rot: [0, 0, PI / 2], sides: 18 })
}

function grates(b, y, z0, z1, x0 = 9.44, x1 = 9.86) {
  const c = '#1b1b1c'
  for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.13, z1 - 0.13]) {
    b.cyl('#2c2c2e', x, y, z, 0.038, 0.014, { sides: 18 })
    b.cyl(c, x, y + 0.014, z, 0.028, 0.006, { sides: 18 })
    for (const [dx, dz] of [[0.09, 0], [0, 0.09]]) for (const s of [-1, 1]) b.bar(c, [x + s * dx, y + 0.034, z + s * dz], [x + s * dx * 0.25, y + 0.034, z + s * dz * 0.25], 0.005, 6)
  }
  const m = (z0 + z1) / 2
  for (const [a, d] of [[z0 + 0.03, m - 0.008], [m + 0.008, z1 - 0.03]]) {
    for (const x of [x0, x1]) b.bar(c, [x, y + 0.034, a], [x, y + 0.034, d], 0.005, 6)
    for (const z of [a, d]) { b.bar(c, [x0, y + 0.034, z], [x1, y + 0.034, z], 0.005, 6); for (const x of [x0, x1]) b.bar(c, [x, y, z], [x, y + 0.034, z], 0.005, 6) }
  }
}

function hob(b, S, z0, z1) {
  if (S.hob === 'gas') {
    box(b, 'gloss', 9.41, TOP, z0, 9.89, TOP + 0.007, z1)
    grates(b, TOP + 0.007, z0, z1 - 0.06, 9.44, 9.86)
    for (let i = 0; i < 4; i++) b.cyl(S.metal === BRASS ? BRASS : '#c9ccce', 9.49 + i * 0.1, TOP + 0.007, z1 - 0.035, 0.016, 0.02, { sides: 16 })
    return
  }
  const white = S.hob === 'white'
  box(b, white ? '#eef0f0' : 'gloss', 9.41, TOP, z0, 9.89, TOP + 0.006, z1)
  for (const [x, z, r] of [[9.54, z0 + 0.15, 0.09], [9.54, z1 - 0.15, 0.07], [9.76, z0 + 0.15, 0.07], [9.76, z1 - 0.15, 0.09]]) {
    b.geo(white ? '#a7abad' : '#6c6f72', new THREE.TorusGeometry(r, 0.0012, 4, 36), { pos: [x, TOP + 0.006, z], rot: [PI / 2, 0, 0] })
  }
}

// Free-standing cooker with its own hob.
function cooker(b, z0, z1, kind) {
  const steel = kind === 'steel'
  const body = steel ? 'steel' : '#ecebe6'
  const x = 9.34
  const m = (z0 + z1) / 2
  box(b, body, x, 0.03, z0, WALL - 0.03, 0.85, z1)
  box(b, steel ? '#8b8f92' : '#f3f2ee', x + 0.01, 0.85, z0, WALL - 0.03, 0.858, z1)
  grates(b, 0.858, z0, z1, 9.42, 9.86)
  if (!steel) box(b, '#f1f0ec', WALL - 0.05, 0.85, z0, WALL - 0.032, 1.05, z1)
  box(b, steel ? '#9ca0a3' : '#d9cfb4', x - 0.004, 0.745, z0 + 0.01, x, 0.835, z1 - 0.01)
  const n = steel ? 6 : 5
  for (let i = 0; i < n; i++) b.cyl(steel ? '#d5d7d8' : '#3b2219', x - 0.018, 0.775, z0 + 0.06 + (i * (z1 - z0 - 0.12)) / (n - 1), 0.019, 0.026, { rot: [0, 0, PI / 2], sides: 16 })
  box(b, steel ? 'gloss' : '#f2f1ed', x - 0.012, 0.24, z0 + 0.008, x, 0.725, z1 - 0.008)
  box(b, 'night', x - 0.014, steel ? 0.3 : 0.36, z0 + 0.09, x - 0.012, 0.62, z1 - 0.09)
  b.bar(steel ? STEEL : '#26272a', [x - 0.045, 0.685, z0 + 0.04], [x - 0.045, 0.685, z1 - 0.04], 0.009, 10)
  for (const z of [z0 + 0.06, z1 - 0.06]) b.bar(steel ? STEEL : '#26272a', [x - 0.045, 0.685, z], [x, 0.685, z], 0.007, 8)
  box(b, body, x - 0.01, 0.06, z0 + 0.008, x, 0.225, z1 - 0.008)
  return m
}

// Wedge-shaped hood with a slanted front.
function slantHood(b, y, z0, z1, color = '#1d1e20') {
  const s = new THREE.Shape([[0, 0], [0.5, 0], [0.5, 0.05], [0.33, 0.13], [0, 0.13]].map(([a, c]) => new THREE.Vector2(a, c)))
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false })
  // The profile runs from the wall into the room.
  b.geo(color, g.rotateY(PI), { pos: [WALL, y, z1], tess: 0.14 })
  box(b, STEEL, WALL - 0.44, y - 0.003, z0 + 0.05, WALL - 0.06, y, z1 - 0.05)
}

function tap(b, x, z, metal, h = 0.27) {
  b.cyl(metal, x, TOP, z, 0.022, 0.025, { sides: 16 })
  b.bar(metal, [x, TOP, z], [x, TOP + h, z], 0.011, 12)
  b.geo(metal, new THREE.TorusGeometry(0.075, 0.01, 10, 20, PI), { pos: [x - 0.075, TOP + h, z] })
  b.bar(metal, [x - 0.15, TOP + h, z], [x - 0.15, TOP + h - 0.05, z], 0.011, 12)
  b.bar(metal, [x, TOP + 0.07, z], [x, TOP + 0.09, z + 0.07], 0.006, 8)
}

function basin(b, color, [x0, x1, z0, z1], depth = 0.17) {
  const y = TOP - depth
  const h = depth + 0.002
  // The bowl sits just inside the cut-out so that the two never coincide.
  ;[x0, x1, z0, z1] = [x0 + 0.0015, x1 - 0.0015, z0 + 0.0015, z1 - 0.0015]
  b.quad(color, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: 0.08 })
  b.quad(color, [x0, y, z0], [x1 - x0, 0, 0], [0, h, 0], { step: 0.08 })
  b.quad(color, [x1, y, z1], [x0 - x1, 0, 0], [0, h, 0], { step: 0.08 })
  b.quad(color, [x0, y, z1], [0, 0, z0 - z1], [0, h, 0], { step: 0.08 })
  b.quad(color, [x1, y, z0], [0, 0, z1 - z0], [0, h, 0], { step: 0.08 })
  const e = 0.012
  for (const [a, c, d, f] of [[x0 - e, x0, z0 - e, z1 + e], [x1, x1 + e, z0 - e, z1 + e], [x0, x1, z0 - e, z0], [x0, x1, z1, z1 + e]]) box(b, color, a, TOP, d, c, TOP + 0.003, f)
  b.cyl('#5d6163', (x0 + x1) / 2, y, (z0 + z1) / 2, 0.03, 0.003, { sides: 18 })
}

// Worktop with a cut-out for the sink. Behind z 0.8 it stops short of the gas pipe.
function worktop(b, mat, z0, z1, hole, t = 0.038, gap = null) {
  const x0 = 9.345
  const [h0, h1, h2, h3] = hole
  const piece = (a, c, d, f) => box(b, mat, a, TOP - t, d, c, TOP, f)
  if (z0 < 0.8) piece(x0, 9.85, z0, 0.8)
  if (gap) { piece(x0, WALL, 0.8, gap[0]); piece(x0, WALL, gap[1], h2) } else piece(x0, WALL, Math.max(0.8, z0), h2)
  piece(x0, h0, h2, h3)
  piece(h1, WALL, h2, h3)
  piece(x0, WALL, h3, z1)
}

function splashback(b, mat) {
  const y1 = SHELF + 0.01
  b.quad(mat, [9.941, TOP, 0.5], [0, 0, 3.01], [0, y1 - TOP, 0], { step: 0.1 })
  b.quad(mat, [9.95, TOP, 3.502], [-0.6, 0, 0], [0, y1 - TOP, 0], { step: 0.1 })
  b.quad(mat, [9.5, TOP, 0.501], [0.44, 0, 0], [0, y1 - TOP, 0], { step: 0.1 })
  b.quad('#eceae3', [9.941, 0.03, 0.5], [0, 0, 3.01], [0, TOP - 0.03, 0], { step: 0.2 })
}

function outlet(b, z, n = 4) {
  b.at(9.937, 1.08, z, -PI / 2, () => {
    b.box('#f6f6f3', [-0.04 * n, -0.04, 0], [0.04 * n, 0.04, 0.009])
    for (let i = 0; i < n; i++) b.cyl('#dadad6', -0.04 * (n - 1) + i * 0.08, -0.004, 0.0095, 0.024, 0.006, { rot: [PI / 2, 0, 0], sides: 16 })
  })
}

// Unit borders along the wall. From the right: 80 cm of drawers, 60 sink, 60 dishwasher, 60 oven and
// what is left up to the window. With a tall oven unit: 60 tall, 60 sink, 60 dishwasher, 60 drawers, the rest.
const LINEAR = [0.512, 0.89, 1.49, 2.09, 2.69, 3.49]
const TALL = [0.512, 1.09, 1.69, 2.29, 2.89, 3.49]
const INSIDE = '#dedbd3'
const PULL = 0.4

// Wraps a front into its own item that moves when tapped. `hinge` is the edge it turns on, or 'slide' for a drawer.
function moving(b, hinge, x, y0, y1, z0, z1, wave, fn) {
  const pivot = new THREE.Vector3(x + 0.02, hinge === 'up' ? y1 : hinge === 'down' ? y0 : 0, hinge === 'z1' ? z1 : z0).applyMatrix4(b.matrix)
  // Next to the window wall a door stops just short of it.
  const turn = { z0: ['y', z0 < 0.55 ? -1.48 : -1.55], z1: ['y', 1.55], up: ['z', -1.35], down: ['z', 1.5], slide: ['x', -PULL] }[hinge]
  b.fronts = (b.fronts ?? 0) + 1
  b.item(`set-front-${b.fronts}`, { room: 'kitchen', wave, move: { pivot: pivot.toArray(), axis: turn[0], amount: turn[1], slide: hinge === 'slide' } }, fn)
}
const door = (b, S, mat, x, y0, y1, z0, z1, place, hinge, wave, options) => moving(b, hinge, x, y0, y1, z0, z1, wave, () => front(b, S, mat, x, y0, y1, z0, z1, place, options))

// Open box behind a front: sides, floor, back and a dark line around the edge.
function hollow(b, mat, x, back, y0, y1, z0, z1, { lid = true, inner = INSIDE, shelves = [] } = {}) {
  const t = 0.016
  const f = x + 0.023
  box(b, mat, f, y0, z0, back, y1, z0 + t)
  box(b, mat, f, y0, z1 - t, back, y1, z1)
  box(b, mat, f, y0, z0 + t, back, y0 + t, z1 - t)
  if (lid) box(b, mat, f, y1 - t, z0 + t, back, y1, z1 - t)
  box(b, inner, back - 0.012, y0 + t, z0 + t, back - 0.002, y1 - (lid ? t : 0), z1 - t)
  for (const y of shelves) box(b, inner, f + 0.02, y, z0 + t, back - 0.012, y + 0.014, z1 - t)
  for (const [a, c, d, e] of [[y0, y1, z0, z0 + t], [y0, y1, z1 - t, z1], [y0, y0 + t, z0 + t, z1 - t], [y1 - t, y1, z0 + t, z1 - t]]) box(b, inner === INSIDE ? '#8f8d88' : '#141414', x + 0.0205, a, d, f, c, e, { skip: 'e' })
}

function drawer(b, S, mat, y0, y1, z0, z1, load) {
  moving(b, 'slide', FRONT, y0, y1, z0, z1, 0, () => {
    front(b, S, mat, FRONT, y0, y1, z0, z1, 'top')
    const [a, c, d, e] = [FRONT + 0.021, FRONT + 0.47, z0 + 0.024, z1 - 0.024]
    const h = Math.min(0.15, y1 - y0 - 0.05)
    const y = y0 + 0.02
    box(b, INSIDE, a, y, d, c, y + 0.01, e)
    box(b, '#c9c7c1', a, y + 0.01, d, c, y + h, d + 0.012)
    box(b, '#c9c7c1', a, y + 0.01, e - 0.012, c, y + h, e)
    box(b, '#c9c7c1', c - 0.012, y + 0.01, d + 0.012, c, y + h, e - 0.012)
    const m = (d + e) / 2
    if (load === 'cutlery') {
      const n = Math.floor((e - d - 0.04) / 0.075)
      for (let i = 0; i <= n; i++) {
        const z = d + 0.02 + i * ((e - d - 0.04) / n)
        box(b, '#a98256', a + 0.03, y + 0.01, z - 0.003, c - 0.03, y + 0.05, z + 0.003)
        if (i < n) for (const k of [0.022, 0.04, 0.058]) b.bar('#c3c6c8', [a + 0.06, y + 0.02, z + k], [c - 0.18 - 0.03 * (i % 3), y + 0.02, z + k], 0.004, 6)
      }
    } else if (load === 'plates') {
      plates(b, a + 0.14, y + 0.012, m - 0.1, 6)
      bowls(b, a + 0.14, y + 0.012, m + 0.1, '#7f9aa6')
      plates(b, a + 0.33, y + 0.012, m, 4, '#d9c9b2')
    } else {
      b.cyl('#a5a9ab', a + 0.15, y + 0.01, m - 0.08, 0.09, 0.1, { sides: 26 })
      b.cyl('#c3c6c8', a + 0.15, y + 0.11, m - 0.08, 0.092, 0.01, { top: 0.03, sides: 26 })
      b.cyl('#2b2c2f', a + 0.31, y + 0.01, m + 0.06, 0.1, 0.045, { top: 0.12, sides: 28 })
    }
  })
}

function drawers(b, S, mat, y1, z0, z1, rows) {
  hollow(b, mat, FRONT, WALL - 0.008, 0.1, 0.812, z0, z1, { lid: false })
  rows.forEach(([a, c, load]) => drawer(b, S, mat, a, c ?? y1, z0, z1, load))
}

const ROWS = [[0.1, 0.36, 'pots'], [0.36, 0.62, 'plates'], [0.62, undefined, 'cutlery']]

function dishwasher(b, S, mat, y1, z0, z1) {
  const back = WALL - 0.02
  hollow(b, '#aeb2b4', FRONT, back, 0.1, 0.812, z0, z1, { inner: '#b9bdbf' })
  const wire = '#d5d8da'
  for (const y of [0.24, 0.52]) {
    for (let i = 0; i < 9; i++) b.bar(wire, [FRONT + 0.05, y, z0 + 0.035 + i * ((z1 - z0 - 0.07) / 8)], [back - 0.04, y, z0 + 0.035 + i * ((z1 - z0 - 0.07) / 8)], 0.0025, 5)
    for (const x of [FRONT + 0.05, back - 0.04]) for (const h of [0, 0.07]) b.bar(wire, [x, y + h, z0 + 0.03], [x, y + h, z1 - 0.03], 0.0035, 5)
    for (const z of [z0 + 0.03, z1 - 0.03]) b.bar(wire, [FRONT + 0.05, y + 0.07, z], [back - 0.04, y + 0.07, z], 0.0035, 5)
  }
  for (let i = 0; i < 6; i++) b.cyl('#f4f2ec', FRONT + 0.12 + i * 0.045, 0.34, (z0 + z1) / 2 - 0.06, 0.09, 0.008, { rot: [0, 0, PI / 2 - 0.2], sides: 24 })
  for (const x of [FRONT + 0.12, FRONT + 0.22, FRONT + 0.32]) for (const z of [z0 + 0.1, z1 - 0.1]) b.cyl('#c5d3d6', x, 0.53, z, 0.032, 0.1, { top: 0.027, sides: 14 })
  moving(b, 'down', FRONT, 0.1, y1, z0, z1, 0, () => {
    front(b, S, mat, FRONT, 0.1, y1, z0, z1, 'top')
    box(b, '#c3c7c9', FRONT + 0.0202, 0.12, z0 + 0.02, FRONT + 0.05, y1 - 0.01, z1 - 0.02)
    box(b, '#2a2b2e', FRONT + 0.05, 0.42, z0 + 0.12, FRONT + 0.056, 0.52, z1 - 0.16)
  })
}

// Bowl from below, siphon, the three filter flasks with their tank, and a bin.
function underSink(b, mat, z0, z1, hole) {
  hollow(b, mat, FRONT, WALL - 0.008, 0.1, 0.812, z0, z1, { lid: false })
  const [h0, h1, h2, h3] = hole
  const m = (z0 + z1) / 2
  box(b, '#8f9497', h0 - 0.004, TOP - 0.176, h2 - 0.004, h1 + 0.004, 0.811, h3 + 0.004, { skip: 't' })
  const pipe = '#e9e9e6'
  b.cyl(pipe, 9.64, 0.5, m, 0.03, 0.17, { sides: 16 })
  b.bar(pipe, [9.64, 0.51, m], [9.9, 0.48, m], 0.018, 10)
  for (const [i, z] of [m + 0.07, m + 0.16, m + 0.25].entries()) {
    b.cyl(i ? '#f4f5f5' : '#a9cfe6', 9.84, 0.36, z, 0.036, 0.22, { sides: 20 })
    b.cyl('#2f7fc0', 9.84, 0.58, z, 0.04, 0.045, { sides: 20 })
  }
  box(b, '#e4e6e6', 9.8, 0.625, m + 0.03, 9.9, 0.645, m + 0.28)
  b.bar('#3f8fd0', [9.865, 0.645, m + 0.24], [9.865, 0.81, m + 0.24], 0.005, 6)
  b.cyl('#f0f1f1', 9.8, 0.116, m + 0.17, 0.1, 0.2, { sides: 28 })
  b.cyl('#4a4d51', 9.58, 0.116, m - 0.13, 0.1, 0.3, { top: 0.115, sides: 24 })
  b.cyl('#3f9a4b', 9.52, 0.116, m + 0.06, 0.032, 0.2, { sides: 14 })
}

function ovenUnit(b, S, x, y0, y1, z0, z1) {
  const metal = S.metal === BRASS ? BRASS : STEEL
  const [mid, y, top] = [(z0 + z1) / 2, y1 - 0.06, y1 - 0.115]
  const dark = '#3b3d41'
  hollow(b, dark, x - 0.004, WALL - 0.03, y0, top, z0 + 0.002, z1 - 0.002, { inner: dark })
  box(b, '#1b1c1f', x - 0.004, top, z0 + 0.002, WALL - 0.03, y1 - 0.002, z1 - 0.002)
  for (const s of [-1, 1]) b.cyl('#d5d7d8', x - 0.016, y - 0.012, mid + s * 0.17, 0.02, 0.024, { rot: [0, 0, PI / 2], sides: 20 })
  box(b, '#8fd0c4', x - 0.006, y - 0.012, mid - 0.04, x - 0.004, y + 0.012, mid + 0.04)
  const h = y0 + (top - y0) * 0.45
  for (let i = 0; i < 12; i++) b.bar('#a9adb0', [x + 0.05, h, z0 + 0.04 + i * ((z1 - z0 - 0.08) / 11)], [WALL - 0.06, h, z0 + 0.04 + i * ((z1 - z0 - 0.08) / 11)], 0.003, 5)
  for (const a of [x + 0.05, WALL - 0.06]) b.bar('#a9adb0', [a, h, z0 + 0.03], [a, h, z1 - 0.03], 0.004, 5)
  box(b, '#1f2022', x + 0.05, y0 + 0.07, z0 + 0.04, WALL - 0.07, y0 + 0.085, z1 - 0.04)
  moving(b, 'down', x - 0.004, y0, top, z0, z1, 0, () => {
    box(b, 'steel', x - 0.002, y0 + 0.002, z0 + 0.004, x + 0.016, top - 0.002, z1 - 0.004)
    box(b, 'gloss', x - 0.007, y0 + 0.002, z0 + 0.004, x - 0.002, top - 0.002, z1 - 0.004)
    box(b, 'night', x - 0.008, y0 + 0.07, z0 + 0.07, x - 0.007, top - 0.1, z1 - 0.07)
    box(b, '#2a2b2e', x + 0.016, y0 + 0.05, z0 + 0.05, x + 0.018, top - 0.05, z1 - 0.05)
    b.bar(metal, [x - 0.045, top - 0.035, z0 + 0.06], [x - 0.045, top - 0.035, z1 - 0.06], 0.008, 10)
    for (const z of [z0 + 0.08, z1 - 0.08]) b.bar(metal, [x - 0.045, top - 0.035, z], [x - 0.006, top - 0.035, z], 0.006, 8)
  })
}

// Upper cabinet at the window: the gas meter and the riser run through it, so its shelves stop in front of them.
function pipeUnit(b, S, mat, z0, z1, y1, place) {
  hollow(b, mat, UPPER, WALL - 0.004, SHELF, y1, z0, z1)
  const n = Math.floor((z1 - z0 - 0.06) / 0.09)
  for (const [i, y] of [1.7, 1.95].entries()) {
    box(b, INSIDE, UPPER + 0.043, y, z0 + 0.016, 9.8, y + 0.014, z1 - 0.016)
    for (let k = 0; k < n; k++) b.cyl(['#c9a272', '#7a4a32', '#9fae7a'][(i + k) % 3], 9.73, y + 0.014, z0 + 0.075 + k * 0.09, 0.034, 0.1 + 0.02 * ((i + k) % 2), { sides: 16 })
  }
  door(b, S, mat, UPPER, SHELF, y1, z0, z1, place, 'z0', 2)
}

// Foil duct through the given points, with ribs.
function duct(b, points) {
  const foil = '#b4b7b9'
  points.slice(1).forEach((to, i) => {
    const from = points[i]
    b.bar(foil, from, to, 0.05, 16)
    if (i) b.geo(foil, new THREE.SphereGeometry(0.054, 16, 12), { pos: from })
    const [a, c] = [new THREE.Vector3(...from), new THREE.Vector3(...to)]
    const n = Math.floor(a.distanceTo(c) / 0.03)
    const dir = c.clone().sub(a).normalize()
    for (let k = 1; k < n; k++) {
      const m = a.clone().lerp(c, k / n)
      b.bar(foil, m.clone().addScaledVector(dir, -0.005).toArray(), m.clone().addScaledVector(dir, 0.005).toArray(), 0.055, 16)
    }
  })
}

// Row from the upper cabinets to the ceiling: lift-up panels that hide the hood duct.
const CEILING = 2.498
function mezzanine(b, S, mat, high, Z) {
  const [z0, end] = [Z[0], Z.at(-1)]
  hollow(b, mat, UPPER, WALL - 0.004, high, CEILING, z0, end)
  const mid = (Z[1] + Z[2]) / 2
  duct(b, [[9.79, high - 0.02, mid], [9.79, 2.29, mid], [9.8, 2.29, 2.4], [9.93, 2.29, 2.4]])
  for (const [a, c, h, color] of [[2.72, 3.02, 0.17, '#b9a88c'], [3.08, 3.4, 0.13, '#8f9aa0']]) box(b, color, 9.67, high + 0.018, a, 9.9, high + 0.018 + h, c)
  Z.slice(1).forEach((c, i) => door(b, S, mat, UPPER, high, CEILING, Z[i], c, 'bottom', 'up', 2))
}

// Upper cabinet with crockery, closed by the given doors: [z0, z1, handle, hinge].
function wallUnit(b, S, mat, z0, z1, y0, y1, doors, { glass = false, load = true } = {}) {
  const n = Math.max(1, Math.round((y1 - y0) / 0.25))
  const levels = Array.from({ length: n }, (_, i) => y0 + (i * (y1 - y0)) / n)
  hollow(b, mat, UPPER, WALL - 0.004, y0, y1, z0, z1, { shelves: glass ? [] : levels.slice(1) })
  if (glass) for (const y of levels.slice(1)) {
    box(b, 'glass', UPPER + 0.03, y, z0 + 0.016, WALL - 0.016, y + 0.006, z1 - 0.016, { skip: 'nsb' })
    box(b, '#b8cfca', UPPER + 0.028, y, z0 + 0.016, UPPER + 0.031, y + 0.006, z1 - 0.016)
  }
  if (load) crockery(b, levels.map((y, i) => y + (i ? (glass ? 0.006 : 0.014) : 0.016)), z0 + 0.016, z1 - 0.016)
  for (const [a, c, place, hinge] of doors) door(b, S, mat, UPPER, y0, y1, a, c, place, hinge, 2, { glass })
}

function modernKitchen(b, S) {
  const room = 'kitchen'
  const base = S.base
  const upper = S.upper ?? S.base
  const Z = S.tall ? TALL : LINEAR
  const end = S.tall ? Z[4] : Z[5]
  // Middle of the sink unit and the cut-out for the bowl.
  const mid = (Z[3] + Z[4]) / 2
  const hole = [9.47, 9.81, mid - 0.185, mid + 0.185]
  const high = S.high ? CEILING : 2.2
  const pins = [
    { label: 'Dishwasher', point: [FRONT, 0.45, (Z[2] + Z[3]) / 2] },
    { label: 'Oven', point: S.tall ? [FRONT, 1.05, 3.19] : [FRONT, 0.5, 1.19] },
    { label: 'Water filter', point: [9.86, 1.03, mid + 0.24] },
    { label: 'Microwave', point: S.tall ? [FRONT, 1.55, 3.19] : [9.5, 1.0, 3.17] },
    { label: S.open ? 'Open shelves' : 'Glass shelves', point: [UPPER, 1.95, S.tall ? 2.59 : 3.09] },
  ]

  if (S.splash) b.item('set-splash', { room }, () => {
    splashback(b, S.splash)
    outlet(b, 1.82)
    outlet(b, 3.03)
  })

  b.item('set-base', { room, wave: 0 }, () => {
    // Without handles a recessed dark channel under the worktop opens the fronts.
    const y1 = S.handle === 'none' ? 0.775 : 0.808
    const side = S.handle === 'bow' || S.handle === 'knob'
    for (const [z0, z1] of S.cooker ? [[Z[0], Z[1]], [Z[2], end]] : [[Z[0], end]]) box(b, S.door ? base : '#2a2a2b', FRONT + 0.06, 0, z0, FRONT + 0.075, 0.1, z1)
    hollow(b, base, FRONT, 9.85, 0.1, 0.812, Z[0], Z[1], { lid: false, shelves: [0.46] })
    for (const [x, z, c] of [[9.46, 0.6, '#4f5a22'], [9.46, 0.71, '#c9a24a'], [9.58, 0.6, '#7a2b24'], [9.58, 0.71, '#e8e4d8']]) {
      b.cyl(c, x, 0.116, z, 0.035, 0.2, { sides: 14 })
      b.cyl(c, x, 0.316, z, 0.033, 0.05, { top: 0.013, sides: 14 })
      b.cyl('#c9b48a', x, 0.474, z, 0.036, 0.13, { sides: 14 })
    }
    door(b, S, base, FRONT, 0.1, y1, Z[0], Z[1], side ? 'right' : 'top', 'z0', 0)
    if (S.cooker) cooker(b, Z[1] + 0.004, Z[2] - 0.004, S.cooker)
    else if (S.tall) drawers(b, S, base, y1, Z[1], Z[2], [[0.1, 0.44, 'pots'], [0.44, undefined, 'plates']])
    else {
      front(b, S, base, FRONT, 0.1, 0.2, Z[1], Z[2], null)
      ovenUnit(b, S, FRONT, 0.2, 0.806, Z[1], Z[2])
    }
    if (S.handle === 'none') for (const [z0, z1] of [[Z[0], Z[1]], [Z[2], end]]) box(b, '#1b1b1b', FRONT + 0.0235, y1 - 0.005, z0, FRONT + 0.03, 0.812, z1)
    dishwasher(b, S, base, y1, Z[2], Z[3])
    underSink(b, base, Z[3], Z[4], hole)
    door(b, S, base, FRONT, 0.1, y1, Z[3], mid, 'right', 'z0', 0)
    door(b, S, base, FRONT, 0.1, y1, mid, Z[4], 'left', 'z1', 0)
    if (!S.tall) drawers(b, S, base, y1, Z[4], Z[5], ROWS)
    for (const [z0, z1] of S.tall ? [[0.496, Z[0]]] : [[0.496, Z[0]], [end, 3.514]]) box(b, base, FRONT, 0, z0, FRONT + 0.02, 0.812, z1, UP)
    b.solid(9.35, 0.5, 9.95, 3.51)
  })

  // What is left of the cornice: it ends at the cabinets.
  if (toCeiling(S)) b.item('set-cornice', { room, wave: 0 }, () => {
    for (const [x0, z0, x1, z1] of [[7.55, 0.5, UPPER, 0.54], [7.55, 3.47, UPPER, 3.51], [7.55, 0.54, 7.59, 3.47]]) box(b, '#f3f1ea', x0, 2.45, z0, x1, 2.5, z1, { skip: 't' })
  })

  if (S.tall) b.item('set-tall', { room, wave: 0 }, () => {
    const [z0, z1] = [Z[4], Z[5]]
    box(b, '#2a2a2b', FRONT + 0.06, 0, z0, FRONT + 0.075, 0.1, z1)
    hollow(b, base, FRONT, WALL, 0.1, 0.8, z0, z1)
    drawer(b, S, base, 0.1, 0.45, z0, z1, 'pots')
    drawer(b, S, base, 0.45, 0.8, z0, z1, 'plates')
    // Side panels next to the appliances.
    for (const [a, c] of [[z0, z0 + 0.002], [z1 - 0.002, z1]]) box(b, base, FRONT + 0.021, 0.8, a, WALL, 1.782, c)
    ovenUnit(b, S, FRONT, 0.802, 1.398, z0 + 0.002, z1 - 0.002)
    microwave(b, FRONT, 1.402, 1.78, z0 + 0.003, z1 - 0.003, null, 0.4)
    hollow(b, base, FRONT, WALL, 1.782, high, z0, z1)
    plates(b, 9.6, 1.8, z0 + 0.18, 7)
    bowls(b, 9.6, 1.8, z1 - 0.18, '#7f9aa6')
    door(b, S, base, FRONT, 1.782, high, z0, z1, 'bottom', 'up', 0)
    box(b, base, FRONT, 0, z1, FRONT + 0.02, high, 3.514, UP)
  })

  b.item('set-top', { room, wave: 1 }, () => {
    worktop(b, S.top, 0.496, S.tall ? end : 3.514, hole, S.top === 'quartz' ? 0.025 : 0.038, S.cooker ? [Z[1], Z[2]] : null)
    if (S.top === 'quartz') box(b, '#1b1b1b', FRONT + 0.024, 0.8, Z[0], FRONT + 0.03, 0.826, end)
    basin(b, S.metal === BLACK ? '#33353a' : '#a4a9ac', hole)
    const metal = S.tap ?? S.metal
    tap(b, 9.86, mid, metal)
    const f = mid + 0.24
    // Slim separate tap for filtered water; the filter itself sits under the sink.
    b.cyl(metal, 9.865, TOP, f, 0.014, 0.02, { sides: 14 })
    b.bar(metal, [9.865, TOP, f], [9.865, TOP + 0.17, f], 0.006, 10)
    b.bar(metal, [9.865, TOP + 0.17, f], [9.79, TOP + 0.185, f - 0.01], 0.005, 10)
    b.bar(metal, [9.79, TOP + 0.185, f - 0.01], [9.785, TOP + 0.16, f - 0.01], 0.005, 10)
    b.geo('#3f8fd0', new THREE.SphereGeometry(0.009, 10, 8), { pos: [9.865, TOP + 0.185, f] })
    if (!S.cooker) hob(b, S, Z[1] + 0.015, Z[2] - 0.015)
  })

  b.item('set-uppers', { room, wave: 2 }, () => {
    // Hood between the window and the shelves.
    if (S.open) {
      box(b, BLACK, 9.66, 1.62, (Z[1] + Z[2]) / 2 - 0.13, WALL, 2.45, (Z[1] + Z[2]) / 2 + 0.13)
      box(b, BLACK, 9.46, 1.55, Z[1], WALL, 1.62, Z[2])
      for (const y of [1.5, 1.82, 2.14]) {
        box(b, S.top, 9.7, y, 1.76, WALL, y + 0.03, 2.83)
        for (const z of [1.9, 2.7]) box(b, BLACK, 9.71, y - 0.012, z, WALL, y, z + 0.02)
      }
      crockery(b, [1.53, 1.85, 2.17], 1.76, 2.83)
      return
    }
    const sideways = S.handle === 'bow' || S.handle === 'knob' || S.handle === 'long'
    pipeUnit(b, S, upper, Z[0], Z[1], high, sideways ? 'right low' : 'bottom')
    const slant = S.hood === 'slant'
    wallUnit(b, S, upper, Z[1], Z[2], slant ? 1.72 : 1.6, high, [[Z[1], Z[2], slant ? null : 'bottom', 'up']], { load: false })
    b.cyl('#b4b7b9', 9.79, slant ? 1.736 : 1.616, (Z[1] + Z[2]) / 2, 0.06, high - (slant ? 1.752 : 1.632), { sides: 18 })
    if (slant) slantHood(b, 1.59, Z[1] + 0.002, Z[2] - 0.002)
    else {
      box(b, S.hoodColor ?? (S.metal === BLACK ? '#232427' : 'steel'), UPPER - 0.03, 1.55, Z[1] + 0.002, WALL, 1.6, Z[2] - 0.002)
      box(b, 'lamp', 9.7, 1.546, Z[1] + 0.12, 9.72, 1.549, Z[2] - 0.12)
    }
    // As in the old kitchen, only the pair at the far right is glazed.
    const pair = (z0, z1) => {
      const m = (z0 + z1) / 2
      return [[z0, m, sideways ? 'right low' : 'bottom', 'z0'], [m, z1, sideways ? 'left low' : 'bottom', 'z1']]
    }
    const borders = Z.slice(2, S.tall ? 5 : 6)
    borders.slice(1).forEach((z1, i) => {
      const z0 = borders[i]
      const glass = z1 === end
      wallUnit(b, S, upper, z0, z1, SHELF, high, glass && S.frosted ? [[z0, z1, 'bottom', 'up']] : pair(z0, z1), { glass })
    })
    if (S.mezzanine) mezzanine(b, S, upper, high, Z)
    // Strips that close the gaps to the walls.
    for (const [z0, z1] of S.tall ? [[0.496, Z[0]]] : [[0.496, Z[0]], [end, 3.514]]) box(b, upper, UPPER, SHELF, z0, UPPER + 0.02, S.mezzanine ? CEILING : high, z1, UP)
    if (S.crown) {
      box(b, upper, UPPER - 0.02, high, 0.504, WALL, high + 0.025, end)
      box(b, upper, UPPER - 0.045, high + 0.025, 0.503, WALL, high + 0.05, end)
    }
    if (S.led) for (const [z0, z1] of [[Z[0], Z[1]], [Z[2], end]]) box(b, 'lamp', 9.71, SHELF - 0.006, z0 + 0.04, 9.725, SHELF - 0.001, z1 - 0.04)
  })

  if (S.bar) barCorner(b, S)

  b.item('set-things', { room, wave: 3 }, () => {
    // Chopping board, oil and a plant.
    b.geo('oak', new THREE.BoxGeometry(0.018, 0.32, 0.22, 1, 3, 2), { pos: [9.888, TOP + 0.158, 2.1], rot: [0, 0, -0.16] })
    b.cyl('#4f5a22', 9.84, TOP, 1.57, 0.028, 0.16, { sides: 16 })
    b.cyl('#4f5a22', 9.84, TOP + 0.16, 1.57, 0.026, 0.04, { top: 0.011, sides: 16 })
    b.cyl('#c8a25c', 9.84, TOP + 0.2, 1.57, 0.012, 0.03, { sides: 12 })
    if (!S.tall) {
      microwave(b, 9.5, TOP + 0.012, 1.13, 2.95, 3.43, null, 0.36)
      for (const z of [3.05, 3.16]) cup(b, 9.68, 1.13, z)
    }
    plant(b, 9.62, TOP, 0.67, 0.9)
  })
  return pins
}

// Worktop along the window for two, and a pantry next to the fridge.
function barCorner(b, S) {
  b.item('set-bar', { room: 'kitchen' }, () => {
    box(b, S.top, 8.36, TOP - 0.025, 0.565, 9.345, TOP, 0.98)
    box(b, S.upper, 8.36, 0, 0.64, 8.39, TOP - 0.025, 0.96)
    b.solid(8.36, 0.5, 9.36, 0.98)
    plant(b, 8.5, TOP, 0.7, 0.9)
    // The pantry faces east, so it is built in a mirrored frame.
    b.at(7.56, 0, 1.24, PI, () => {
      const x = -0.58
      hollow(b, S.base, x, 0, 0.08, 2.0, -0.6, 0, { shelves: [0.45, 0.8, 1.15, 1.5, 1.78] })
      box(b, '#2a2a2b', x + 0.06, 0, -0.6, x + 0.075, 0.08, 0)
      for (const [i, y] of [0.464, 0.814, 1.164, 1.514].entries()) for (let k = 0; k < 5; k++) b.cyl(['#c9a272', '#d8c9a4', '#7a4a32', '#9fae7a'][(i + k) % 4], x + 0.16, y, -0.52 + k * 0.11, 0.042, 0.12 + 0.03 * ((i + k) % 3), { sides: 16 })
      door(b, S, S.upper, x, 0.08, 2.0, -0.6, -0.3, null, 'z0', 1)
      door(b, S, S.upper, x, 0.08, 2.0, -0.3, 0, null, 'z1', 1)
      b.solid(x, -0.6, 0, 0)
    })
  })
  b.item('bar-stools', { room: 'kitchen' }, () => {
    for (const x of [8.62, 9.06]) b.at(x, 0, 1.13, 0, () => {
      b.cyl(S.upper, 0, 0.6, 0, 0.17, 0.035, { sides: 28 })
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.bar(BLACK, [sx * 0.1, 0.6, sz * 0.1], [sx * 0.15, 0, sz * 0.15], 0.01, 8)
      b.geo(BLACK, new THREE.TorusGeometry(0.178, 0.007, 6, 28), { pos: [0, 0.22, 0], rot: [PI / 2, 0, 0] })
      b.solid(-0.12, -0.12, 0.12, 0.12)
    })
  })
}

// The old set from the photos: dark arched doors with porcelain handles, a white cooker, a steel sink and glazed cabinets.
export function oldKitchenParts(b) {
  const S = { door: 'arch', handle: 'bow', metal: '#e6dcc6' }
  const W = 'mahogany'
  // From the right: 80, 60, 60, the cooker in 50 and about 45 up to the window.
  const units = [[0.512, 0.98, 9.85], [1.49, 2.09, 9.93], [2.09, 2.69, 9.93], [2.69, 3.49, 9.93]]
  b.quad('beigeTile', [9.941, TOP, 0.5], [0, 0, 3.01], [0, 0.62, 0], { step: 0.1 })
  for (const [z0, z1, back] of units) {
    box(b, W, FRONT + 0.022, 0.08, z0, back, 0.812, z1, { skip: 't' })
    box(b, '#1c0a05', FRONT + 0.0205, 0.082, z0 + 0.002, FRONT + 0.022, 0.81, z1 - 0.002)
    box(b, W, FRONT + 0.05, 0, z0, FRONT + 0.065, 0.08, z1)
  }
  front(b, S, W, FRONT, 0.66, 0.81, 0.512, 0.98, 'top')
  front(b, S, W, FRONT, 0.08, 0.66, 0.512, 0.98, 'right')
  for (const [z0, z1] of [[1.49, 2.09], [2.09, 2.69]]) {
    const m = (z0 + z1) / 2
    front(b, S, W, FRONT, 0.08, 0.81, z0, m, 'right')
    front(b, S, W, FRONT, 0.08, 0.81, m, z1, 'left')
  }
  const m = (2.69 + 3.49) / 2
  for (const [z0, z1, place] of [[2.69, m, 'right'], [m, 3.49, 'left']]) {
    front(b, S, W, FRONT, 0.66, 0.81, z0, z1, 'top')
    front(b, S, W, FRONT, 0.08, 0.66, z0, z1, place)
  }
  cooker(b, 0.985, 1.485, 'white')
  // Worktop, with the steel sink and its draining board let in.
  const hole = [9.48, 9.8, 2.13, 2.47]
  box(b, 'oldTop', 9.345, TOP - 0.03, 0.512, 9.85, TOP, 0.8)
  box(b, 'oldTop', 9.345, TOP - 0.03, 0.8, WALL, TOP, 0.98)
  box(b, 'oldTop', 9.345, TOP - 0.03, 1.49, WALL, TOP, 2.07)
  box(b, 'oldTop', 9.345, TOP - 0.03, 2.69, WALL, TOP, 3.49)
  for (const [z0, z1] of [[1.49, 2.07], [2.69, 3.49]]) box(b, 'oldTop', WALL - 0.02, TOP, z0, WALL, TOP + 0.03, z1)
  for (const [x0, x1, z0, z1] of [[9.345, hole[0], 2.07, 2.69], [hole[1], WALL, 2.07, 2.69], [hole[0], hole[1], 2.07, hole[2]], [hole[0], hole[1], hole[3], 2.69]]) box(b, '#a4a9ac', x0, TOP - 0.03, z0, x1, TOP + 0.004, z1)
  basin(b, '#969b9e', hole, 0.15)
  for (let i = 0; i < 6; i++) box(b, '#83888b', 9.5, TOP + 0.004, 2.52 + i * 0.024, 9.8, TOP + 0.006, 2.528 + i * 0.024)
  tap(b, 9.86, 2.35, STEEL, 0.2)
  // Upper row: a narrow cabinet by the pipe, a short one above the hood, two pairs of doors and the glazed pair.
  closed(b, S, W, 0.8, 0.99, SHELF, 2.2, null)
  closed(b, S, W, 0.99, 1.49, 1.85, 2.2, 'bottom')
  slantHood(b, 1.72, 0.995, 1.485, '#33201c')
  for (const [z0, z1] of [[1.49, 2.09], [2.09, 2.69]]) {
    const c = (z0 + z1) / 2
    closed(b, S, W, z0, c, SHELF, 2.2, 'right low')
    closed(b, S, W, c, z1, SHELF, 2.2, 'left low')
  }
  glazed(b, S, W, 2.69, 3.49, 2.2)
  // Foil duct from the hood to the vent.
  b.bar('#b4b7b9', [9.78, 2.2, 1.24], [9.78, 2.27, 1.3], 0.055, 14)
  b.bar('#b4b7b9', [9.78, 2.27, 1.3], [9.82, 2.27, 2.4], 0.055, 14)
  outlet(b, 1.72, 2)
  outlet(b, 2.78, 2)
  microwave(b, 9.5, TOP + 0.012, 1.13, 2.95, 3.43, '#efeeea', 0.36)
  for (const [z, c] of [[3.05, '#f4f2ec'], [3.16, '#c98a5a'], [3.27, '#d9c25a']]) cup(b, 9.68, 1.13, z, c)
  b.cyl('#3f9a4b', 9.86, TOP, 2.61, 0.03, 0.15, { sides: 16 })
  b.solid(9.35, 0.5, 9.95, 3.51)
}

function oldKitchen(b) {
  b.item('set-old', { room: 'kitchen' }, () => oldKitchenParts(b))
  return []
}

// The kitchen before that: white fronts with grey metal trims, an enamel sink and fruit stickers.
function earlyKitchen(b) {
  const S = {}
  const [W, TRIM] = ['#f0efeb', '#9a9c9e']
  b.item('set-early', { room: 'kitchen' }, () => {
    b.quad('paperBlue', [9.941, 0.03, 0.5], [0, 0, 3.01], [0, 2.42, 0], { step: 0.1 })
    cooker(b, 0.98, 1.5, 'white')
    b.quad('paperBlue', [9.5, 0.03, 0.501], [0.44, 0, 0], [0, 2.42, 0], { step: 0.1 })
    // Enamel sink on its own white cabinet.
    const hole = [9.42, 9.8, 1.58, 2.06]
    box(b, W, FRONT + 0.022, 0.06, 1.52, 9.93, 0.66, 2.12)
    for (const [z0, z1] of [[1.52, 1.82], [1.82, 2.12]]) front(b, S, W, FRONT, 0.06, 0.66, z0, z1, null)
    for (const [x0, x1, z0, z1] of [[9.345, hole[0], 1.52, 2.12], [hole[1], WALL, 1.52, 2.12], [hole[0], hole[1], 1.52, hole[2]], [hole[0], hole[1], hole[3], 2.12]]) box(b, '#f7f6f2', x0, 0.67, z0, x1, TOP, z1)
    basin(b, '#f7f6f2', hole, 0.16)
    tap(b, 9.86, 1.82, STEEL, 0.12)
    // Counter with metal edges.
    box(b, W, FRONT + 0.022, 0.06, 2.12, 9.93, 0.812, 3.49)
    for (const [z0, z1] of [[2.12, 2.6], [2.6, 3.05], [3.05, 3.49]]) {
      for (const [y0, y1] of z0 < 2.5 ? [[0.06, 0.3], [0.3, 0.55], [0.55, 0.8]] : [[0.06, 0.8]]) {
        front(b, S, W, FRONT, y0, y1 - 0.035, z0, z1, null)
        box(b, TRIM, FRONT - 0.012, y1 - 0.035, z0 + 0.002, FRONT + 0.02, y1 - 0.003, z1 - 0.002)
      }
    }
    box(b, '#c4c4c0', 9.345, TOP - 0.035, 2.12, WALL, TOP, 3.49)
    for (const [z0, z1] of [[1.75, 2.35], [2.35, 2.92], [2.92, 3.49]]) {
      closed(b, S, W, z0, z1, 1.5, 2.2, null)
      box(b, TRIM, UPPER - 0.014, 1.46, z0, WALL, 1.5, z1)
      for (const [dz, c, d] of [[0.13, '#4467a8', '#2f8a4a'], [0.3, '#2f8a4a', '#c8452f'], [0.46, '#c8352c', '#2f8a4a']]) {
        b.cyl(c, UPPER - 0.001, 1.62, z0 + dz, 0.022, 0.003, { rot: [0, 0, PI / 2], sides: 16 })
        b.cyl(d, UPPER - 0.001, 1.65, z0 + dz + 0.012, 0.012, 0.003, { rot: [0, 0, PI / 2], sides: 12 })
      }
    }
    // Pots on the cooker, lids leaning on the wall, bottles by the window.
    b.cyl('#9da0a1', 9.76, 0.895, 1.36, 0.1, 0.11, { top: 0.12, sides: 28 })
    b.cyl('#b5b8b9', 9.76, 1.005, 1.36, 0.122, 0.012, { top: 0.03, sides: 28 })
    b.cyl('#9da0a1', 9.55, 0.895, 1.12, 0.055, 0.09, { sides: 20 })
    b.cyl('#8a2f22', 9.89, 0.98, 1.62, 0.15, 0.012, { rot: [0, 0, PI / 2 - 0.12], sides: 36 })
    b.cyl('#5bbf2f', 9.86, TOP, 2.18, 0.035, 0.17, { top: 0.03, sides: 16 })
    b.solid(9.33, 0.96, 9.95, 3.51)
  })
  return []
}

// Same output as buildScene, but only for one kitchen set.
export function buildKitchen(id) {
  const b = new Builder()
  b.seed = 90210
  const S = kitchenOf(id)
  const pins = id === 'empty' ? [] : S.build ? S.build(b) : modernKitchen(b, S)
  const parts = [...b.parts.values()]
  for (const part of parts) {
    const { move } = b.items.get(part.item)
    // Fronts cast no baked shade, otherwise the cabinets would be black inside once opened.
    part.moves = Boolean(move)
    // The edges of a front touch its neighbours, so they take the light just in front of the cabinets.
    if (move && Math.abs(move.pivot[0] - 0.02 - FRONT) + Math.abs(move.pivot[0] - 0.02 - UPPER) < UPPER - FRONT + 0.01) {
      for (let i = 0; i < part.position.length; i += 3) if (Math.abs(part.normal[i]) < 0.3 && Math.abs(part.position[i] - move.pivot[0] + 0.01) < 0.0105) part.sample[i] = move.pivot[0] - 0.07
    }
    // A drawer is lit as if pulled out, except for its face.
    if (move?.slide) for (let i = 0; i < part.position.length; i += 3) if (part.position[i] > FRONT + 0.0205) part.sample[i] += move.amount
  }
  return { parts, items: b.items, solids: b.solids, pins }
}
