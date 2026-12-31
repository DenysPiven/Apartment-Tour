import * as THREE from 'three'
import { Builder } from './builder.js'
import { toaster, kitchenScale } from './appliances.js'

// The new kitchen on the east wall. It respects what is already in the wall: the gas pipe by the window,
// the hood socket at z 1.55 and the water at the sink. The dishwasher stands between the oven and the sink.
const PI = Math.PI
const WALL = 9.938
const FRONT = 9.37
const UPPER = 9.6
const TOP = 0.85
const SHELF = 1.45

const BLACK = '#17181a'
const STEEL = '#b9bdc0'

// `hides` lists parts of the flat that make way for the set.
export const KITCHENS = [{ id: 'new', hides: ['cornice-kitchen'], build: newKitchen, lit: true }]

const kitchenOf = (id) => KITCHENS.find((k) => k.id === id)
export const hiddenBy = (id) => new Set(kitchenOf(id).hides)

// Paint of every part. `edge` is the line in the gap between two fronts, `mat` a stone instead of plain paint.
const WHITE = { color: '#f1f0ed', edge: '#8f8d88' }
const DARK = { color: '#1d1e20', edge: '#0c0c0d' }
const PAINTS = { lower: WHITE, upper: WHITE, handles: DARK, top: { color: '#4a3325', edge: '#141414', mat: 'stoneTop' }, sink: DARK, tap: DARK, hob: DARK, oven: DARK, hood: DARK, microwave: { ...DARK, color: '#2b2c2e' } }
const LOWER = 'paint:lower'
const RAISED = 'paint:upper'

// Material and tint of a painted part.
function painted(name) {
  const [id, edge] = name.split('-')
  const { color, mat, edge: line } = PAINTS[id]
  const { r, g, b } = new THREE.Color(edge ? line : mat ? '#ffffff' : color)
  return { mat: mat && !edge ? mat : 'paint', tint: [r, g, b] }
}

// Base vertices whose light depends on the chosen set. The limits keep clear of every vertex row.
export const inKitchen = (x, y, z) => x > 7.463 && x < 10.2 && z > 0.1 && z < 3.627

const LED_Z = [0.7, 1.79, 2.39, 3.09]
export const kitchenLights = (id) => (kitchenOf(id).lit
  ? LED_Z.map((z) => ({ pos: [9.72, SHELF - 0.02, z], r: 0.045, color: [15, 11.6, 7.6] })) : [])

const box = (b, mat, x0, y0, z0, x1, y1, z1, options) => b.box(mat, [x0, y0, z0], [x1, y1, z1], options)
// Cabinet fronts have an upright grain.
const UP = { grain: 'up' }

// Bow handle; doors that open sideways carry it at the free edge.
function handle(b, S, x, y0, y1, z0, z1, place) {
  if (place === null) return
  if (place === 'pair') {
    const m = (z0 + z1) / 2
    handle(b, S, x, y0, y1, z0, m, 'top')
    return handle(b, S, x, y0, y1, m, z1, 'top')
  }
  const flat = place === 'top' || place === 'bottom'
  const z = flat ? (z0 + z1) / 2 : place.includes('left') ? z0 + 0.035 : z1 - 0.035
  const y = place === 'top' ? y1 - 0.055 : place === 'bottom' ? y0 + 0.05 : place.includes('low') ? y0 + 0.12 : y1 - 0.13
  const half = 0.055
  const at = (t, out) => (flat ? [x - out, y, z + t] : [x - out, y + t, z])
  b.bar(S.metal, at(-half, 0), at(-half * 0.6, 0.026), 0.0065, 8)
  b.bar(S.metal, at(-half * 0.6, 0.026), at(half * 0.6, 0.026), 0.0065, 8)
  b.bar(S.metal, at(half * 0.6, 0.026), at(half, 0), 0.0065, 8)
}

// One door or drawer front facing west.
function front(b, S, mat, x, y0, y1, z0, z1, place, { glass = false } = {}) {
  const g = 0.0015
  ;[y0, y1, z0, z1] = [y0 + g, y1 - g, z0 + g, z1 - g]
  const [w, h] = [z1 - z0, y1 - y0]
  const framed = w > 0.2 && h > 0.1
  if (!framed && !glass) box(b, mat, x, y0, z0, x + 0.02, y1, z1, UP)
  else {
    const f = h < 0.2 ? 0.032 : 0.06
    box(b, mat, x, y0, z0, x + 0.02, y1, z0 + f, UP)
    box(b, mat, x, y0, z1 - f, x + 0.02, y1, z1, UP)
    box(b, mat, x, y0, z0 + f, x + 0.02, y0 + f, z1 - f, UP)
    box(b, mat, x, y1 - f, z0 + f, x + 0.02, y1, z1 - f, UP)
    const [a0, a1, c0, c1] = [y0 + f, y1 - f, z0 + f, z1 - f]
    if (glass) {
      box(b, 'glass', x + 0.008, a0, c0, x + 0.011, a1, c1, { skip: 'nstb' })
      if (S.grid) {
        const m = (c0 + c1) / 2
        box(b, mat, x + 0.002, a0, m - 0.009, x + 0.018, a1, m + 0.009, UP)
        for (const k of [1, 2]) box(b, mat, x + 0.002, a0 + (k * (a1 - a0)) / 3 - 0.009, c0, x + 0.018, a0 + (k * (a1 - a0)) / 3 + 0.009, c1, UP)
      }
    } else {
      box(b, mat, x + 0.01, a0, c0, x + 0.02, a1, c1, UP)
      // Raised field in the middle, with an arched moulding on the old-style doors.
      if (h > 0.3) box(b, mat, x + 0.005, a0 + 0.03, c0 + 0.03, x + 0.011, a1 - (S.arch ? 0.07 : 0.03), c1 - 0.03, UP)
    }
    if (S.arch && h > 0.3) {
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
  front(b, S, mat, UPPER, SHELF, y1, z0, m, 'right low', { glass: true })
  front(b, S, mat, UPPER, SHELF, y1, m, z1, 'left low', { glass: true })
}

function closed(b, S, mat, z0, z1, y0, y1, place) {
  box(b, mat, UPPER + 0.022, y0, z0, WALL, y1, z1)
  box(b, '#141414', UPPER + 0.0205, y0 + 0.002, z0 + 0.002, UPPER + 0.022, y1 - 0.002, z1 - 0.002)
  front(b, S, mat, UPPER, y0, y1, z0, z1, place)
}

// Plain microwave of the old kitchen with its door facing west.
function microwave(b, x, y0, y1, z0, z1, color, depth) {
  box(b, color, x + 0.02, y0, z0, x + depth, y1, z1)
  box(b, color, x, y0, z0, x + 0.02, y1, z1)
  microwaveFace(b, x, y0, y1, z0, z1)
}

function microwaveFace(b, x, y0, y1, z0, z1) {
  const split = z1 - 0.12
  box(b, 'night', x - 0.005, y0 + 0.035, z0 + 0.03, x, y1 - 0.035, split - 0.015)
  box(b, '#26282b', x - 0.004, y0 + 0.035, split, x, y1 - 0.035, z1 - 0.025)
  box(b, '#0c0c0d', x - 0.005, y1 - 0.08, split + 0.015, x - 0.004, y1 - 0.055, z1 - 0.04)
  for (let i = 0; i < 2; i++) b.cyl('#c9ccce', x - 0.008, y0 + 0.08 + i * 0.075, (split + z1 - 0.025) / 2, 0.02, 0.012, { rot: [0, 0, PI / 2], sides: 18 })
}

// Black 23 l microwave, 469 x 280 x 379 mm: a touch panel on the right, a steel handle and a door that opens to the left.
function touchMicrowave(b, room, x, z0) {
  const [paint, seam, y0, y1, z1, split, face, back] = ['paint:microwave', '#0c0c0d', TOP + 0.012, 1.127, z0 + 0.469, z0 + 0.382, x + 0.025, x + 0.349]
  const [a, c, low, high, deep] = [z0 + 0.026, split - 0.026, y0 + 0.034, y1 - 0.034, back - 0.02]
  const enamel = '#4a4c4f'
  b.item('set-microwave', { room, wave: 3, opens: 'set-front-microwave' }, () => {
    for (const fx of [x + 0.05, back - 0.05]) for (const fz of [z0 + 0.06, z1 - 0.06]) b.cyl(seam, fx, TOP, fz, 0.018, 0.012, { sides: 14 })
    box(b, paint, face, y0, z0, back, low, z1)
    box(b, paint, face, high, z0, back, y1, z1)
    box(b, paint, face, low, z0, back, high, a)
    box(b, paint, face, low, c, back, high, z1)
    box(b, paint, deep, low, a, back, high, c)
    box(b, paint, x + 0.04, y1, z0 + 0.04, back - 0.03, y1 + 0.003, z1 - 0.04)
    // Enamelled chamber with a glass turntable on its roller ring.
    const e = 0.002
    box(b, enamel, face + 0.004, low, a, deep, low + e, c)
    box(b, enamel, face + 0.004, high - e, a, deep, high, c)
    box(b, enamel, face + 0.004, low + e, a, deep, high - e, a + e)
    box(b, enamel, face + 0.004, low + e, c - e, deep, high - e, c)
    box(b, enamel, deep - e, low + e, a + e, deep, high - e, c - e)
    box(b, '#7d8184', face + 0.09, low + 0.07, c - e - 0.001, face + 0.19, low + 0.13, c - e)
    const [cx, cz] = [(face + deep) / 2, (a + c) / 2]
    b.cyl('#2c2e30', cx, low + e, cz, 0.022, 0.012, { sides: 16 })
    b.cyl('#8e9a9b', cx, low + 0.014, cz, 0.13, 0.008, { top: 0.1425, sides: 40 })
    b.cyl('#a9b4b4', cx, low + 0.022, cz, 0.118, 0.001, { sides: 40 })
    // Touch panel.
    box(b, seam, x + 0.002, y0, split, face, y1, split + 0.0015)
    box(b, paint, x, y0, split + 0.0015, face, y1, z1)
    b.quad('microwavePanel', [x - 0.0006, y0 + 0.002, split + 0.003], [0, 0, z1 - split - 0.005], [0, y1 - y0 - 0.004, 0], { unit: true, region: [0, 0, 0.36, 1] })
  })
  b.item('set-front-microwave', { room, wave: 3, move: { pivot: [face - 0.002, 0, z0], axis: 'y', amount: -1.7 } }, () => {
    const end = split - 0.0015
    box(b, paint, x, y0, z0, face - 0.003, y1, end)
    b.quad('microwavePanel', [x - 0.0006, y0 + 0.016, z0 + 0.024], [0, 0, 0.044], [0, 0.011, 0], { unit: true, region: [0.4, 0.75, 1, 0.9] })
    b.quad('microwavePanel', [x - 0.0006, y0 + 0.017, z0 + 0.283], [0, 0, 0.03], [0, 0.0075, 0], { unit: true, region: [0.4, 0.5, 1, 0.65] })
    // Window with its frame on the inner side.
    box(b, '#2b2d30', face - 0.003, low, a, face - 0.001, high, c)
    box(b, 'night', face - 0.001, low + 0.022, a + 0.03, face - 0.0004, high - 0.022, c - 0.03)
    const [h0, h1] = [z0 + 0.344, z0 + 0.361]
    const [bottom, top] = [y0 + 0.012, y1 - 0.02]
    box(b, seam, x - 0.0008, bottom + 0.012, h0 - 0.004, x, top + 0.005, h1 - 0.003)
    for (const y of [bottom, top - 0.02]) box(b, seam, x - 0.022, y, h0 + 0.002, x, y + 0.02, h1 - 0.002)
    box(b, '#8d9092', x - 0.03, bottom, h0, x - 0.022, top, h1)
  })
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

// The flat has a gas riser, so every set cooks on gas.
function hob(b, z0, z1) {
  const m = (z0 + z1) / 2
  box(b, 'paint:hob', 9.385, TOP, z0, 9.9, TOP + 0.007, z1)
  grates(b, TOP + 0.007, z0, z1, 9.46, 9.88)
  // Black knobs in a row along the front edge, each with a light mark.
  for (let i = 0; i < 4; i++) {
    const z = m + (i - 1.5) * 0.08
    b.cyl(BLACK, 9.42, TOP + 0.007, z, 0.016, 0.02, { sides: 16 })
    box(b, '#c9ccce', 9.422, TOP + 0.027, z - 0.001, 9.434, TOP + 0.0275, z + 0.001)
  }
}

// White free-standing cooker with its own hob.
function cooker(b, z0, z1) {
  const body = '#ecebe6'
  const x = 9.34
  box(b, body, x, 0.03, z0, WALL - 0.03, 0.85, z1)
  box(b, '#f3f2ee', x + 0.01, 0.85, z0, WALL - 0.03, 0.858, z1)
  grates(b, 0.858, z0, z1, 9.42, 9.86)
  box(b, '#f1f0ec', WALL - 0.05, 0.85, z0, WALL - 0.032, 1.05, z1)
  box(b, '#d9cfb4', x - 0.004, 0.745, z0 + 0.01, x, 0.835, z1 - 0.01)
  for (let i = 0; i < 5; i++) b.cyl('#3b2219', x - 0.018, 0.775, z0 + 0.06 + (i * (z1 - z0 - 0.12)) / 4, 0.019, 0.026, { rot: [0, 0, PI / 2], sides: 16 })
  box(b, '#f2f1ed', x - 0.012, 0.24, z0 + 0.008, x, 0.725, z1 - 0.008)
  box(b, 'night', x - 0.014, 0.36, z0 + 0.09, x - 0.012, 0.62, z1 - 0.09)
  b.bar('#26272a', [x - 0.045, 0.685, z0 + 0.04], [x - 0.045, 0.685, z1 - 0.04], 0.009, 10)
  for (const z of [z0 + 0.06, z1 - 0.06]) b.bar('#26272a', [x - 0.045, 0.685, z], [x, 0.685, z], 0.007, 8)
  box(b, body, x - 0.01, 0.06, z0 + 0.008, x, 0.225, z1 - 0.008)
}

// Wedge-shaped hood with a slanted front.
function slantHood(b, y, z0, z1, color) {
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

// One spout with two levers: tap water on the right, filtered water on the left. The filter itself sits under the sink.
function filterTap(b, x, z, metal, h = 0.27) {
  const [r, pipe] = [0.08, 0.012]
  b.cyl(metal, x, TOP, z, 0.027, 0.012, { sides: 18 })
  b.cyl(metal, x, TOP + 0.012, z, 0.021, 0.1, { sides: 18 })
  b.bar(metal, [x, TOP + 0.1, z], [x, TOP + h, z], pipe, 12)
  b.geo(metal, new THREE.TorusGeometry(r, pipe * 0.95, 10, 20, PI), { pos: [x - r, TOP + h, z] })
  b.bar(metal, [x - 2 * r, TOP + h, z], [x - 2 * r, TOP + h - 0.05, z], pipe, 12)
  for (const s of [1, -1]) {
    b.bar(metal, [x, TOP + 0.065, z], [x, TOP + 0.065, z + s * 0.05], 0.013, 14)
    b.bar(metal, [x, TOP + 0.065, z + s * 0.042], [x - 0.012, TOP + 0.125, z + s * 0.075], 0.005, 8)
  }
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
function worktop(b, mat, z0, z1, hole, t = 0.038) {
  const x0 = 9.345
  const [h0, h1, h2, h3] = hole
  const piece = (a, c, d, f) => box(b, mat, a, TOP - t, d, c, TOP, f)
  if (z0 < 0.8) piece(x0, 9.85, z0, 0.8)
  piece(x0, WALL, Math.max(0.8, z0), h2)
  piece(x0, h0, h2, h3)
  piece(h1, WALL, h2, h3)
  piece(x0, WALL, h3, z1)
}

function outlet(b, z, n = 4) {
  b.at(9.937, 1.08, z, -PI / 2, () => {
    b.box('#f6f6f3', [-0.04 * n, -0.04, 0], [0.04 * n, 0.04, 0.009])
    for (let i = 0; i < n; i++) b.cyl('#dadad6', -0.04 * (n - 1) + i * 0.08, -0.004, 0.0095, 0.024, 0.006, { rot: [PI / 2, 0, 0], sides: 16 })
  })
}

// Unit borders along the wall. From the right: 80 cm of drawers, 60 sink, 60 dishwasher, 60 oven and what is left up to the window.
const Z = [0.512, 0.89, 1.49, 2.09, 2.69, 3.49]
const INSIDE = '#dedbd3'
const PULL = 0.4

// Wraps a front into its own item that moves when tapped. `hinge` is the edge it turns on, or 'slide' for a drawer.
function moving(b, hinge, x, y0, y1, z0, z1, wave, fn) {
  const sideways = hinge === 'z0' || hinge === 'z1'
  // Side hinges turn on the front edge, so an open door stays within its own unit; it stops short of a right angle
  // to leave room for its handle next to the open door of the neighbour. The same goes for the oven above its drawer.
  const wide = PI / 2 - Math.atan(0.037 / (z1 - z0 - 0.05))
  const pivot = new THREE.Vector3(sideways ? x : hinge === 'down' ? x - 0.004 : x + 0.02, hinge === 'up' ? y1 : hinge === 'down' ? y0 : 0, hinge === 'z1' ? z1 : z0).applyMatrix4(b.matrix)
  const turn = { z0: ['y', -wide], z1: ['y', wide], up: ['z', -1.35], down: ['z', 1.5], slide: [] }[hinge]
  b.fronts = (b.fronts ?? 0) + 1
  b.item(`set-front-${b.fronts}`, { room: 'kitchen', wave, move: { pivot: pivot.toArray(), axis: turn[0], amount: turn[1], shift: hinge === 'slide' ? [-PULL, 0, 0] : undefined } }, fn)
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
  for (const [a, c, d, e] of [[y0, y1, z0, z0 + t], [y0, y1, z1 - t, z1], [y0, y0 + t, z0 + t, z1 - t], [y1 - t, y1, z0 + t, z1 - t]]) box(b, inner === INSIDE ? `${mat}-edge` : '#141414', x + 0.0205, a, d, f, c, e, { skip: 'e' })
}

// Cutlery seen from above, the handle at x and the head pointing away from whoever opens the drawer.
const METAL = '#b4b8bb'
const stem = (b, x, y, z, long, color = METAL, w = 0.006) => {
  box(b, color, x, y, z - w, x + long * 0.6, y + 0.0035, z + w)
  if (color === METAL) box(b, METAL, x + long * 0.6, y, z - 0.003, x + long, y + 0.0035, z + 0.003)
}
const bowl = (b, x, y, z, long, wide) => b.geo(METAL, new THREE.SphereGeometry(0.5, 14, 8), { pos: [x, y + 0.004, z], scale: [long, 0.008, wide] })
const fork = (b, x, y, z) => {
  stem(b, x, y, z, 0.13)
  box(b, METAL, x + 0.13, y, z - 0.012, x + 0.152, y + 0.0035, z + 0.012)
  for (let i = 0; i < 4; i++) box(b, METAL, x + 0.152, y, z - 0.012 + i * 0.007, x + 0.195, y + 0.003, z - 0.009 + i * 0.007)
}
const spoon = (b, x, y, z) => { stem(b, x, y, z, 0.14); bowl(b, x + 0.166, y, z, 0.062, 0.04) }
const teaspoon = (b, x, y, z) => { stem(b, x, y, z, 0.1); bowl(b, x + 0.118, y, z, 0.044, 0.028) }
const knife = (b, x, y, z) => { box(b, METAL, x, y, z - 0.007, x + 0.09, y + 0.006, z + 0.007); box(b, '#d3d6d8', x + 0.09, y + 0.001, z - 0.008, x + 0.21, y + 0.003, z + 0.008) }
const chefKnife = (b, x, y, z) => { box(b, '#1d1e20', x, y, z - 0.011, x + 0.11, y + 0.014, z + 0.011); box(b, '#d3d6d8', x + 0.11, y + 0.004, z - 0.014, x + 0.26, y + 0.007, z + 0.014) }
const turner = (b, x, y, z) => { box(b, '#1d1e20', x, y, z - 0.008, x + 0.19, y + 0.009, z + 0.008); box(b, '#1d1e20', x + 0.19, y, z - 0.03, x + 0.27, y + 0.005, z + 0.03) }
const ladle = (b, x, y, z) => { box(b, METAL, x, y + 0.004, z - 0.006, x + 0.2, y + 0.009, z + 0.006); b.cyl(METAL, x + 0.235, y, z, 0.026, 0.026, { top: 0.036, sides: 20 }); b.cyl('#7d8184', x + 0.235, y + 0.0262, z, 0.033, 0.0004, { sides: 20 }) }

// Grey plastic tray: one long compartment for every kind and one across the front for small things.
function cutleryTray(b, x0, x1, z0, z1, y, kinds) {
  const [plastic, t, h, cross] = ['#d9dbdb', 0.004, 0.048, x0 + 0.085]
  box(b, plastic, x0, y, z0, x1, y + 0.003, z1)
  for (const x of [x0, cross, x1 - t]) box(b, plastic, x, y + 0.003, z0, x + t, y + h, z1)
  const w = (z1 - z0 - t) / kinds.length
  for (let i = 0; i <= kinds.length; i++) {
    const outer = i === 0 || i === kinds.length
    box(b, plastic, outer ? x0 + t : cross + t, y + 0.003, z0 + i * w, x1 - t, y + h, z0 + i * w + t)
  }
  kinds.forEach((draw, i) => {
    const big = kinds.length === 3
    const n = big ? 2 : 6
    for (let k = 0; k < n; k++) draw(b, cross + 0.014 + (k % 3) * 0.008, y + 0.004 + Math.floor(k / 3) * 0.009 + (big ? k * 0.016 : 0), z0 + (i + 0.5) * w + t / 2 + (big ? k * 0.012 - 0.006 : ((k % 3) - 1) * w * 0.24))
  })
  // Across the front: a peeler and a corkscrew on one side, small forks on the other.
  const m = (z0 + z1) / 2
  if (kinds.length === 3) {
    b.bar('#1d1e20', [x0 + 0.03, y + 0.013, m - 0.12], [x0 + 0.03, y + 0.013, m - 0.03], 0.009, 10)
    b.bar(METAL, [x0 + 0.03, y + 0.013, m - 0.03], [x0 + 0.03, y + 0.013, m + 0.03], 0.004, 8)
    b.bar('#9c6a3c', [x0 + 0.055, y + 0.015, m + 0.04], [x0 + 0.055, y + 0.015, m + 0.13], 0.011, 12)
    b.bar(METAL, [x0 + 0.055, y + 0.012, m + 0.085], [x0 + 0.02, y + 0.008, m + 0.085], 0.004, 8)
  } else for (const [i, x] of [0.024, 0.042, 0.06].entries()) b.bar(i === 1 ? '#9c6a3c' : METAL, [x0 + x, y + 0.01, m - 0.12 + i * 0.03], [x0 + x, y + 0.01, m + 0.04 + i * 0.03], 0.005, 8)
}

function drawer(b, S, mat, y0, y1, z0, z1, load, place = 'top') {
  moving(b, 'slide', FRONT, y0, y1, z0, z1, 0, () => {
    front(b, S, mat, FRONT, y0, y1, z0, z1, place)
    const [a, c, d, e] = [FRONT + 0.021, FRONT + 0.47, z0 + 0.024, z1 - 0.024]
    const h = Math.min(0.15, y1 - y0 - 0.05)
    const y = y0 + 0.02
    box(b, INSIDE, a, y, d, c, y + 0.01, e)
    box(b, '#c9c7c1', a, y + 0.01, d, c, y + h, d + 0.012)
    box(b, '#c9c7c1', a, y + 0.01, e - 0.012, c, y + h, e)
    box(b, '#c9c7c1', c - 0.012, y + 0.01, d + 0.012, c, y + h, e - 0.012)
    const m = (d + e) / 2
    if (load === 'cutlery') {
      cutleryTray(b, a + 0.012, c - 0.02, d + 0.016, m - 0.004, y + 0.01, [fork, spoon, knife, teaspoon])
      cutleryTray(b, a + 0.012, c - 0.02, m + 0.004, e - 0.016, y + 0.01, [turner, ladle, chefKnife])
    } else {
      // Baking trays.
      box(b, '#2b2c2f', a + 0.03, y + 0.012, d + 0.03, c - 0.03, y + 0.03, e - 0.03)
      box(b, '#8d9194', a + 0.05, y + 0.031, d + 0.05, c - 0.06, y + 0.042, e - 0.07)
    }
  })
}

// As in the old kitchen: a wide cutlery drawer with two handles over a pair of doors.
function wideUnit(b, S, mat, y1, z0, z1) {
  const [m, split, shelf] = [(z0 + z1) / 2, 0.62, 0.36]
  hollow(b, mat, FRONT, WALL - 0.008, 0.1, 0.812, z0, z1, { lid: false, shelves: [shelf] })
  drawer(b, S, mat, split, y1, z0, z1, 'cutlery', 'pair')
  door(b, S, mat, FRONT, 0.1, split, z0, m, 'right', 'z0', 0)
  door(b, S, mat, FRONT, 0.1, split, m, z1, 'left', 'z1', 0)
  b.cyl('#a5a9ab', 9.6, 0.116, m - 0.22, 0.1, 0.13, { sides: 26 })
  b.cyl('#c3c6c8', 9.6, 0.246, m - 0.22, 0.102, 0.012, { top: 0.03, sides: 26 })
  b.cyl('#a5a9ab', 9.62, 0.116, m + 0.02, 0.08, 0.1, { sides: 26 })
  b.cyl('#2b2c2f', 9.6, 0.116, m + 0.25, 0.1, 0.05, { top: 0.12, sides: 28 })
  plates(b, 9.58, shelf + 0.014, m - 0.24, 7)
  plates(b, 9.6, shelf + 0.014, m, 4, '#d9c9b2')
  bowls(b, 9.58, shelf + 0.014, m + 0.24, '#7f9aa6')
}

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

function ovenUnit(b, x, y0, y1, z0, z1) {
  const [mid, y, top] = [(z0 + z1) / 2, y1 - 0.06, y1 - 0.115]
  const dark = '#3b3d41'
  hollow(b, dark, x - 0.004, WALL - 0.03, y0, top, z0 + 0.002, z1 - 0.002, { inner: dark })
  box(b, 'paint:oven', x - 0.004, top, z0 + 0.002, WALL - 0.03, y1 - 0.002, z1 - 0.002)
  for (const z of [mid - 0.17, mid + 0.17]) {
    b.cyl(BLACK, x - 0.016, y - 0.012, z, 0.02, 0.024, { rot: [0, 0, PI / 2], sides: 20 })
    box(b, '#c9ccce', x - 0.0285, y + 0.002, z - 0.001, x - 0.028, y + 0.017, z + 0.001)
  }
  box(b, '#34373b', x - 0.006, y - 0.012, mid - 0.04, x - 0.004, y + 0.012, mid + 0.04)
  const h = y0 + (top - y0) * 0.45
  for (let i = 0; i < 12; i++) b.bar('#a9adb0', [x + 0.05, h, z0 + 0.04 + i * ((z1 - z0 - 0.08) / 11)], [WALL - 0.06, h, z0 + 0.04 + i * ((z1 - z0 - 0.08) / 11)], 0.003, 5)
  for (const a of [x + 0.05, WALL - 0.06]) b.bar('#a9adb0', [a, h, z0 + 0.03], [a, h, z1 - 0.03], 0.004, 5)
  box(b, '#1f2022', x + 0.05, y0 + 0.07, z0 + 0.04, WALL - 0.07, y0 + 0.085, z1 - 0.04)
  moving(b, 'down', x - 0.004, y0, top, z0, z1, 0, () => {
    box(b, 'steel', x - 0.002, y0 + 0.002, z0 + 0.004, x + 0.016, top - 0.002, z1 - 0.004)
    box(b, 'paint:oven', x - 0.007, y0 + 0.002, z0 + 0.004, x - 0.002, top - 0.002, z1 - 0.004)
    box(b, 'night', x - 0.008, y0 + 0.07, z0 + 0.07, x - 0.007, top - 0.1, z1 - 0.07)
    box(b, '#2a2b2e', x + 0.016, y0 + 0.05, z0 + 0.05, x + 0.018, top - 0.05, z1 - 0.05)
    b.bar(BLACK, [x - 0.045, top - 0.035, z0 + 0.06], [x - 0.045, top - 0.035, z1 - 0.06], 0.008, 10)
    for (const z of [z0 + 0.08, z1 - 0.08]) b.bar(BLACK, [x - 0.045, top - 0.035, z], [x - 0.006, top - 0.035, z], 0.006, 8)
  })
}

// Upper cabinet at the window: the gas meter and the riser run through it, so its shelves stop in front of them.
function pipeUnit(b, S, mat, z0, z1, y0, y1, place) {
  hollow(b, mat, UPPER, WALL - 0.004, y0, y1, z0, z1)
  const n = Math.floor((z1 - z0 - 0.06) / 0.09)
  for (const [i, y] of (y1 > 2.3 ? [1.7, 1.95, 2.2] : [1.7, 1.95]).entries()) {
    box(b, INSIDE, UPPER + 0.043, y, z0 + 0.016, 9.8, y + 0.014, z1 - 0.016)
    for (let k = 0; k < n; k++) b.cyl(['#c9a272', '#7a4a32', '#9fae7a'][(i + k) % 3], 9.73, y + 0.014, z0 + 0.075 + k * 0.09, 0.034, 0.1 + 0.02 * ((i + k) % 2), { sides: 16 })
  }
  // The door swings under the cornice of the window wall, a fixed strip closes the rest.
  const top = Math.min(y1, 2.44)
  door(b, S, mat, UPPER, y0, top, z0, z1, place, 'z0', 2)
  if (top < y1) box(b, mat, UPPER, top, z0, UPPER + 0.02, y1, z1)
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
function mezzanine(b, S, mat, high) {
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

// Slim hood under its cabinet: the black body stays, the front with the grease filter pulls out over the hob.
function hood(b, room, z0, z1) {
  const [x, y0, y1, paint] = [UPPER - 0.03, 1.545, 1.6, 'paint:hood']
  const pull = 0.24
  b.item('set-hood', { room, wave: 2, opens: 'set-front-hood' }, () => {
    box(b, paint, x + 0.024, 1.574, z0, WALL, y1, z1)
    for (const [a, c] of [[z0, z0 + 0.014], [z1 - 0.014, z1]]) box(b, paint, x + 0.024, y0, a, 9.86, 1.574, c)
    box(b, paint, 9.86, y0, z0, WALL, 1.574, z1)
    box(b, 'lamp', 9.88, y0 - 0.003, z0 + 0.12, 9.9, y0, z1 - 0.12)
  })
  b.item('set-front-hood', { room, wave: 2, move: { pivot: [x, y0, z0], shift: [-pull, 0, 0] } }, () => {
    const [a, c, end] = [z0 + 0.016, z1 - 0.016, x + 0.024 + pull + 0.02]
    box(b, paint, x, y0, z0, x + 0.022, y1 - 0.002, z1)
    box(b, '#3a3c40', x - 0.001, y0 + 0.009, z0 + 0.012, x, y0 + 0.012, z1 - 0.012)
    box(b, paint, x + 0.022, y0 + 0.017, a, end, y0 + 0.027, c)
    // Two metal filters with slots and a latch each.
    const m = (z0 + z1) / 2
    for (const [f, g] of [[a + 0.012, m - 0.006], [m + 0.006, c - 0.012]]) {
      box(b, '#a6aaad', x + 0.034, y0 + 0.011, f, end - 0.012, y0 + 0.017, g)
      for (let i = 0; i < 9; i++) box(b, '#5d6165', x + 0.05 + i * 0.024, y0 + 0.01, f + 0.012, x + 0.06 + i * 0.024, y0 + 0.011, g - 0.012)
    }
  })
}

// Our kitchen: the old layout made new. Glass only at the far right, lift-up panels to the ceiling.
function newKitchen(b) {
  const room = 'kitchen'
  const S = { metal: 'paint:handles', grid: true }
  const end = Z[5]
  // Middle of the sink unit and the cut-out for the bowl.
  const mid = (Z[3] + Z[4]) / 2
  const hole = [9.47, 9.81, mid - 0.185, mid + 0.185]
  const high = 2.2
  const y1 = 0.808

  b.item('set-base', { room, wave: 0 }, () => {
    box(b, LOWER, FRONT + 0.06, 0, Z[0], FRONT + 0.075, 0.1, end)
    hollow(b, LOWER, FRONT, 9.85, 0.1, 0.812, Z[0], Z[1], { lid: false, shelves: [0.46] })
    for (const [x, z, c] of [[9.46, 0.6, '#4f5a22'], [9.46, 0.71, '#c9a24a'], [9.58, 0.6, '#7a2b24'], [9.58, 0.71, '#e8e4d8']]) {
      b.cyl(c, x, 0.116, z, 0.035, 0.2, { sides: 14 })
      b.cyl(c, x, 0.316, z, 0.033, 0.05, { top: 0.013, sides: 14 })
      b.cyl('#c9b48a', x, 0.474, z, 0.036, 0.13, { sides: 14 })
    }
    door(b, S, LOWER, FRONT, 0.1, y1, Z[0], Z[1], 'right', 'z0', 0)
    hollow(b, LOWER, FRONT, WALL - 0.008, 0.1, 0.2, Z[1], Z[2], { lid: false })
    drawer(b, S, LOWER, 0.1, 0.2, Z[1], Z[2], 'trays')
    ovenUnit(b, FRONT, 0.2, 0.806, Z[1], Z[2])
    dishwasher(b, S, LOWER, y1, Z[2], Z[3])
    underSink(b, LOWER, Z[3], Z[4], hole)
    door(b, S, LOWER, FRONT, 0.1, y1, Z[3], mid, 'right', 'z0', 0)
    door(b, S, LOWER, FRONT, 0.1, y1, mid, Z[4], 'left', 'z1', 0)
    wideUnit(b, S, LOWER, y1, Z[4], end)
    for (const [z0, z1] of [[0.496, Z[0]], [end, 3.514]]) box(b, LOWER, FRONT, 0, z0, FRONT + 0.02, 0.812, z1, UP)
    b.solid(9.35, 0.5, 9.95, 3.51)
  })

  // What is left of the cornice: it ends at the cabinets.
  b.item('set-cornice', { room, wave: 0 }, () => {
    for (const [x0, z0, x1, z1] of [[7.55, 0.5, UPPER, 0.54], [7.55, 3.47, UPPER, 3.51], [7.55, 0.54, 7.59, 3.47]]) box(b, '#f3f1ea', x0, 2.45, z0, x1, 2.5, z1, { skip: 't' })
  })

  b.item('set-top', { room, wave: 1 }, () => {
    worktop(b, 'paint:top', 0.496, 3.514, hole)
    basin(b, 'paint:sink', hole)
    filterTap(b, 9.86, mid, 'paint:tap')
    hob(b, Z[1] + 0.015, Z[2] - 0.015)
  })

  b.item('set-uppers', { room, wave: 2 }, () => {
    pipeUnit(b, S, RAISED, Z[0], Z[1], SHELF, high, 'right low')
    for (const [z0, z1] of [[0.496, Z[0]], [end, 3.514]]) box(b, RAISED, UPPER, SHELF, z0, UPPER + 0.02, CEILING, z1, UP)
    // Hood between the window and the shelves.
    wallUnit(b, S, RAISED, Z[1], Z[2], 1.6, high, [[Z[1], Z[2], 'bottom', 'up']], { load: false })
    b.cyl('#b4b7b9', 9.79, 1.616, (Z[1] + Z[2]) / 2, 0.06, high - 1.632, { sides: 18 })
    // As in the old kitchen, only the pair at the far right is glazed.
    for (const i of [2, 3, 4]) {
      const [z0, z1] = [Z[i], Z[i + 1]]
      const m = (z0 + z1) / 2
      wallUnit(b, S, RAISED, z0, z1, SHELF, high, [[z0, m, 'right low', 'z0'], [m, z1, 'left low', 'z1']], { glass: i === 4 })
    }
    mezzanine(b, S, RAISED, high)
    for (const [z0, z1] of [[Z[0], Z[1]], [Z[2], end]]) box(b, 'lamp', 9.71, SHELF - 0.006, z0 + 0.04, 9.725, SHELF - 0.001, z1 - 0.04)
  })

  hood(b, room, Z[1] + 0.002, Z[2] - 0.002)

  b.item('set-things', { room, wave: 3 }, () => {
    for (const z of [3.05, 3.16]) cup(b, 9.68, 1.13, z)
    plant(b, 9.71, TOP, 0.64, 0.9)
  })
  touchMicrowave(b, room, 9.52, 2.955)
  b.item('set-toaster', { room, wave: 3 }, () => b.at(9.79, TOP, 2.772, PI / 2, () => toaster(b)))
  b.item('set-scale', { room, wave: 3 }, () => b.at(9.47, TOP, 0.785, -PI / 2, () => kitchenScale(b)))
}

// The old set from the photos: dark arched doors with porcelain handles, a white cooker, a steel sink and glazed cabinets.
export function oldKitchenParts(b) {
  const S = { arch: true, metal: '#e6dcc6' }
  const W = 'mahogany'
  // From the right: 80, 60, 60, the cooker in 50 and about 45 up to the window.
  const units = [[0.498, 0.98, 9.85], [1.49, 2.09, 9.93], [2.09, 2.69, 9.93], [2.69, 3.51, 9.93]]
  b.quad('beigeTile', [9.941, TOP, 0.5], [0, 0, 3.01], [0, 0.62, 0], { step: 0.1 })
  for (const [z0, z1, back] of units) {
    box(b, W, FRONT + 0.022, 0.08, z0, back, 0.812, z1, { skip: 't' })
    box(b, '#1c0a05', FRONT + 0.0205, 0.082, z0 + 0.002, FRONT + 0.022, 0.81, z1 - 0.002)
    box(b, W, FRONT + 0.05, 0, z0, FRONT + 0.065, 0.08, z1)
  }
  front(b, S, W, FRONT, 0.66, 0.81, 0.498, 0.98, 'top')
  front(b, S, W, FRONT, 0.08, 0.66, 0.498, 0.98, 'right')
  for (const [z0, z1] of [[1.49, 2.09], [2.09, 2.69]]) {
    const m = (z0 + z1) / 2
    front(b, S, W, FRONT, 0.08, 0.81, z0, m, 'right')
    front(b, S, W, FRONT, 0.08, 0.81, m, z1, 'left')
  }
  const m = (2.69 + 3.51) / 2
  front(b, S, W, FRONT, 0.66, 0.81, 2.69, 3.51, 'pair')
  front(b, S, W, FRONT, 0.08, 0.66, 2.69, m, 'right')
  front(b, S, W, FRONT, 0.08, 0.66, m, 3.51, 'left')
  cooker(b, 0.985, 1.485)
  // Worktop, with the steel sink and its draining board let in.
  const hole = [9.48, 9.8, 2.13, 2.47]
  box(b, 'oldTop', 9.345, TOP - 0.03, 0.498, 9.85, TOP, 0.8)
  box(b, 'oldTop', 9.345, TOP - 0.03, 0.8, WALL, TOP, 0.98)
  box(b, 'oldTop', 9.345, TOP - 0.03, 1.49, WALL, TOP, 2.07)
  box(b, 'oldTop', 9.345, TOP - 0.03, 2.69, WALL, TOP, 3.51)
  for (const [z0, z1] of [[1.49, 2.07], [2.69, 3.51]]) box(b, 'oldTop', WALL - 0.02, TOP, z0, WALL, TOP + 0.03, z1)
  for (const [x0, x1, z0, z1] of [[9.345, hole[0], 2.07, 2.69], [hole[1], WALL, 2.07, 2.69], [hole[0], hole[1], 2.07, hole[2]], [hole[0], hole[1], hole[3], 2.69]]) box(b, '#a4a9ac', x0, TOP - 0.03, z0, x1, TOP + 0.004, z1)
  basin(b, '#969b9e', hole, 0.15)
  for (let i = 0; i < 6; i++) box(b, '#83888b', 9.5, TOP + 0.004, 2.52 + i * 0.024, 9.8, TOP + 0.006, 2.528 + i * 0.024)
  tap(b, 9.86, 2.35, STEEL, 0.2)
  // Upper row: a cabinet that hides the pipes up to the window wall, a short one above the hood, two pairs of doors and the glazed pair.
  closed(b, S, W, 0.498, 0.99, SHELF, 2.2, 'right low')
  closed(b, S, W, 0.99, 1.49, 1.85, 2.2, 'bottom')
  slantHood(b, 1.72, 0.995, 1.485, '#33201c')
  for (const [z0, z1] of [[1.49, 2.09], [2.09, 2.69]]) {
    const c = (z0 + z1) / 2
    closed(b, S, W, z0, c, SHELF, 2.2, 'right low')
    closed(b, S, W, c, z1, SHELF, 2.2, 'left low')
  }
  glazed(b, S, W, 2.69, 3.51, 2.2)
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

// Same output as buildScene, but only for one kitchen set.
export function buildKitchen(id) {
  const b = new Builder()
  b.seed = 90210
  kitchenOf(id).build(b)
  const parts = [...b.parts.values()]
  for (const part of parts) {
    if (part.mat.startsWith('paint:')) {
      const { mat, tint } = painted(part.mat.slice(6))
      part.mat = mat
      part.tint = part.tint.map((_, i) => tint[i % 3])
    }
    const { move } = b.items.get(part.item)
    // Fronts cast no baked shade, otherwise the cabinets would be black inside once opened.
    part.moves = Boolean(move)
    // The edges of a front touch its neighbours, so they take the light just in front of the cabinets.
    if (move && Math.abs(move.pivot[0] - 0.02 - FRONT) + Math.abs(move.pivot[0] - 0.02 - UPPER) < UPPER - FRONT + 0.01) {
      for (let i = 0; i < part.position.length; i += 3) if (Math.abs(part.normal[i]) < 0.3 && Math.abs(part.position[i] - move.pivot[0] + 0.01) < 0.0105) part.sample[i] = move.pivot[0] - 0.07
    }
    // A drawer is lit as if pulled out, except for its face.
    if (move?.shift) for (let i = 0; i < part.position.length; i += 3) if (part.position[i] > FRONT + 0.0205) part.sample[i] += move.shift[0]
  }
  return { parts, items: b.items, solids: b.solids }
}
