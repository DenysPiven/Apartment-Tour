import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gamesTop, collectionTop, comicRow, blueBooks, artStack } from './props.js'
import { BLIND } from './plan.js'

const PI = Math.PI
const soft = (b, mat, a, c, r = 0.05, rot, tess = 0.16) => {
  const size = c.map((v, i) => v - a[i])
  b.geo(mat, new RoundedBoxGeometry(...size, 3, Math.min(r, ...size.map((s) => s / 2.05))), {
    pos: a.map((v, i) => (v + c[i]) / 2), rot, tess,
  })
}

// Flat shape in the x/z plane extruded upwards.
function slab(b, mat, y, thickness, draw, tess = 0.15) {
  const shape = new THREE.Shape()
  draw(shape)
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 14 })
  g.rotateX(PI / 2)
  b.geo(mat, g, { pos: [0, y + thickness, 0], tess })
}

// Flips a surface so that its inner side is the visible one.
function inward(g) {
  g.index.array.reverse()
  g.attributes.normal.array.forEach((v, i, a) => { a[i] = -v })
  return g
}

// Cloth draped as a height field.
function drape(b, mat, x0, z0, x1, z1, height, step = 0.05) {
  const nx = Math.round((x1 - x0) / step)
  const nz = Math.round((z1 - z0) / step)
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz)
  g.rotateX(-PI / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i) + (x0 + x1) / 2, p.getZ(i) + (z0 + z1) / 2]
    p.setXYZ(i, x, height(x, z), z)
  }
  g.computeVertexNormals()
  b.geo(mat, g)
}

const wrinkle = (x, z) => 0.5 * Math.sin(x * 9 + 3 * Math.sin(z * 5)) + 0.3 * Math.sin(z * 14 + 2 * Math.sin(x * 8)) + 0.2 * Math.sin((x + z) * 23)

const GAME_COLORS = ['#7d1f22', '#1f3d63', '#d9832b', '#23242a', '#3f6b42', '#5c3d77', '#c9b48a', '#14161c', '#b43a2f', '#2d6d84', '#e3bf3d', '#d8d4c9']

// Stack of board game boxes filling the given volume from the bottom up.
function games(b, x0, x1, z0, z1, y0, y1, thin = 0.055) {
  let y = y0
  while (true) {
    const h = thin * (0.75 + b.random() * 0.7)
    if (y + h > y1) break
    const j = () => b.random() * 0.02
    b.box(GAME_COLORS[Math.floor(b.random() * GAME_COLORS.length)], [x0 + j(), y, z0 + j()], [x1 - j(), y + h - 0.003, z1 - j()])
    y += h
  }
}

// Black metal frame with wooden shelves.
function rack(b, x0, x1, z0, z1, levels, top, { mat = 'oak', post = 0.022 } = {}) {
  for (const x of [x0, x1 - post]) for (const z of [z0, z1 - post]) b.box('#141416', [x, 0, z], [x + post, top, z + post])
  for (const y of levels) {
    b.box(mat, [x0 + post, y, z0 + 0.005], [x1 - post, y + 0.016, z1 - 0.005])
    b.box('#141416', [x0, y - 0.02, z0], [x1, y, z0 + post])
    b.box('#141416', [x0, y - 0.02, z1 - post], [x1, y, z1])
    b.box('#141416', [x0, y - 0.02, z0], [x0 + post, y, z1])
    b.box('#141416', [x1 - post, y - 0.02, z0], [x1, y, z1])
  }
}

function radiator(b, x0, x1, z0, z1, y0 = 0.14, y1 = 0.66, color = '#eeeeea') {
  const alongX = x1 - x0 > z1 - z0
  const len = alongX ? x1 - x0 : z1 - z0
  const n = Math.round(len / 0.085)
  for (let i = 0; i < n; i++) {
    const t = (i * len) / n
    const a = alongX ? [x0 + t, y0, z0] : [x0, y0, z0 + t]
    const c = alongX ? [x0 + t + 0.066, y1, z1] : [x1, y1, z0 + t + 0.066]
    soft(b, color, a, c, 0.025, undefined, 0)
  }
}

function socket(b, x, y, z, rotation, n = 1) {
  b.at(x, y, z, rotation, () => {
    b.box('#f6f6f3', [-0.04 * n, -0.04, 0], [0.04 * n, 0.04, 0.009])
    for (let i = 0; i < n; i++) b.cyl('#dadad6', -0.04 * (n - 1) + i * 0.08, -0.004, 0.0095, 0.024, 0.006, { rot: [PI / 2, 0, 0], sides: 16 })
  })
}

// Light switch with two rockers, face towards local +z.
function lightSwitch(b, x, y, z, rotation) {
  b.at(x, y, z, rotation, () => {
    b.box('#f6f6f3', [-0.042, -0.042, 0], [0.042, 0.042, 0.009])
    for (const s of [-1, 1]) b.box('#ecece8', [s * 0.019 - 0.017, -0.026, 0.009], [s * 0.019 + 0.017, 0.026, 0.014])
  })
}

// Old cream switch with one wide key.
export function lightSwitchOld(b, x, y, z, rotation) {
  b.at(x, y, z, rotation, () => {
    b.box('#e8e1cc', [-0.04, -0.04, 0], [0.04, 0.04, 0.012])
    b.box('#ded6be', [-0.028, -0.025, 0.012], [0.028, 0.025, 0.018])
  })
}

// White dining chair with a crossed back, facing local +z.
function chair(b, x, z, rotation, reach = 0.2) {
  b.at(x, 0, z, rotation, () => {
    const c = '#e9e8e3'
    for (const s of [-1, 1]) {
      b.box(c, [s * 0.19 - 0.018, 0, 0.16], [s * 0.19 + 0.018, 0.44, 0.196])
      b.bar(c, [s * 0.19, 0, -0.2], [s * 0.19, 0.45, -0.185], 0.02, 6)
      b.bar(c, [s * 0.19, 0.45, -0.185], [s * 0.19, 0.93, -0.25], 0.02, 6)
      b.box(c, [s * 0.19 - 0.01, 0.2, -0.18], [s * 0.19 + 0.01, 0.23, 0.17])
    }
    b.box(c, [-0.21, 0.42, -0.2], [0.21, 0.455, 0.2])
    soft(b, '#a7a6a2', [-0.2, 0.455, -0.17], [0.2, 0.5, 0.2], 0.022)
    b.box(c, [-0.2, 0.83, -0.262], [0.2, 0.92, -0.232])
    b.box(c, [-0.19, 0.53, -0.212], [0.19, 0.565, -0.188])
    b.bar(c, [-0.18, 0.56, -0.2], [0.18, 0.84, -0.24], 0.013, 6)
    b.bar(c, [0.18, 0.56, -0.2], [-0.18, 0.84, -0.24], 0.013, 6)
    b.solid(-reach, -reach, reach, reach)
  })
}

// Board games from the shelf list: index in the games atlas -> [thickness, share of the shelf width].
const GAME_SIZE = {
  0: [0.075, 1], 1: [0.075, 1], 2: [0.09, 1], 5: [0.06, 0.95], 6: [0.06, 1], 7: [0.08, 0.95], 8: [0.06, 0.8], 9: [0.05, 0.85], 10: [0.07, 0.9],
  11: [0.07, 1], 12: [0.06, 1], 14: [0.05, 0.75], 15: [0.07, 1], 16: [0.07, 0.95], 17: [0.075, 1], 19: [0.05, 0.6], 20: [0.055, 0.8], 22: [0.07, 0.95],
  25: [0.05, 1], 26: [0.06, 0.85], 27: [0.05, 0.7], 28: [0.05, 0.8], 29: [0.045, 0.55], 30: [0.05, 0.7], 31: [0.04, 0.5], 32: [0.05, 0.8], 33: [0.045, 0.7],
  34: [0.045, 0.6], 35: [0.04, 0.55], 36: [0.05, 0.7], 37: [0.06, 0.9], 38: [0.045, 0.9], 39: [0.04, 0.55], 40: [0.05, 0.65], 41: [0.035, 0.5],
  42: [0.03, 0.45], 43: [0.03, 0.5], 44: [0.03, 0.5], 45: [0.04, 0.55], 46: [0.05, 0.6], 18: [0.05, 0.8], 47: [0.075, 0.4],
}
const gameSize = (i) => GAME_SIZE[i] ?? [0.055, 0.8]
// Unmatched sets, sorted by series and release.
const UNMATCHED = [0, 1, 2, 6, 23, 22, 8, 3, 21, 4, 16, 17, 18, 19, 20, 14, 5, 10, 13, 12, 15, 7, 11, 9, 24]

function kitchen(b) {
  const room = 'kitchen'
  b.item('kitchen-backsplash', { room, name: 'Stone backsplash' }, () => {
    // Tiles of 120 x 60 cm. From the right: a piece of 80, a whole one and the rest, so the joints are at 2.71 and 1.51.
    b.quad('marble', [9.94, 0.85, 0.5], [0, 0, 3.01], [0, 0.6, 0], { step: 0.1, offset: [0.19, 0] })
    b.quad('marble', [9.95, 0.85, 3.5], [-0.62, 0, 0], [0, 0.6, 0], { step: 0.1, offset: [2.42, 0] })
    b.quad('marble', [9.5, 0.85, 0.501], [0.44, 0, 0], [0, 0.6, 0], { step: 0.1, offset: [-0.44, 0] })
    b.quad('#eceae3', [9.943, 0.03, 0.5], [0, 0, 3.01], [0, 0.81, 0], { step: 0.1 })
    for (const z of [1.82, 3.03]) socket(b, 9.938, 1.085, z, -PI / 2, 4)
    socket(b, 9.94, 2.24, 1.8, -PI / 2, 2)
    // Four sockets one above the other for the dishwasher.
    for (let i = 0; i < 4; i++) socket(b, 9.94, 0.505 + i * 0.077, 0.87, -PI / 2)
    b.cyl('#2a2420', 9.935, 2.29, 2.4, 0.05, 0.012, { rot: [0, 0, PI / 2] })
  })
  b.item('kitchen-pipes', { room, name: 'Gas pipe' }, () => {
    // White riser; next to the window a branch goes down through a valve and the round meter to the yellow hose.
    b.bar('#e8e6dd', [9.89, 0, 0.725], [9.89, 2.5, 0.725], 0.018, 12)
    b.cyl('#e8e6dd', 9.89, 1.31, 0.725, 0.022, 0.07, { sides: 14 })
    b.bar('#e8e6dd', [9.89, 1.95, 0.725], [9.89, 1.97, 0.68], 0.013, 10)
    b.bar('#e8e6dd', [9.89, 1.97, 0.68], [9.89, 1.93, 0.635], 0.013, 10)
    b.bar('#e8e6dd', [9.89, 1.5, 0.63], [9.89, 1.93, 0.635], 0.013, 10)
    b.cyl('#b08d4c', 9.89, 1.81, 0.633, 0.019, 0.06, { sides: 12 })
    b.box('#d08a2a', [9.855, 1.83, 0.63], [9.87, 1.842, 0.67])
    b.cyl('#c4c3bc', 9.925, 1.68, 0.63, 0.055, 0.075, { rot: [0, 0, PI / 2], sides: 24 })
    b.cyl('#e9e8e1', 9.852, 1.68, 0.63, 0.044, 0.006, { rot: [0, 0, PI / 2], sides: 24 })
    b.box('#8d8c86', [9.87, 1.605, 0.61], [9.91, 1.63, 0.65])
    b.bar('#d9c46a', [9.89, 0.9, 0.615], [9.89, 1.5, 0.63], 0.009)
    b.bar('#d9c46a', [9.89, 0.35, 0.58], [9.89, 0.9, 0.615], 0.009)
    b.bar('#d9c46a', [9.89, 0.06, 0.6], [9.89, 0.35, 0.58], 0.009)
    b.bar('#e8e6dd', [7.62, 0, 0.56], [7.62, 2.5, 0.56], 0.02, 12)
    radiator(b, 8.35, 9.2, 0.52, 0.62)
  })
  b.item('fridge', { room, name: 'Fridge' }, () => {
    b.box('steel', [7.58, 0.03, 0.62], [8.2, 2.0, 1.22], { step: 0.12 })
    b.box('steel', [8.2, 0.05, 0.625], [8.24, 0.74, 1.215], { step: 0.12 })
    b.box('steel', [8.2, 0.755, 0.625], [8.24, 2.0, 1.215], { step: 0.12 })
    const magnets = [['#e6c235', 7.95, 1.76], ['#f0efe9', 7.86, 1.74], ['#d0562e', 7.99, 1.6], ['#5e9c48', 7.88, 1.58], ['#c23b3b', 7.94, 1.51], ['#e8e4d8', 7.68, 1.5], ['#e8e4d8', 7.67, 1.38], ['#97c23c', 7.67, 1.22]]
    for (const [c, x, y] of magnets) b.box(c, [x, y, 1.22], [x + 0.07, y + 0.05, 1.226])
    b.solid(7.55, 0.5, 8.24, 1.22)
  })
  b.item('dining-table', { room, name: 'Dining table' }, () => {
    for (const x of [7.66, 8.32]) for (const z of [1.78, 2.82]) b.box('#e9e8e3', [x, 0, z], [x + 0.055, 0.71, z + 0.055])
    b.box('#e9e8e3', [7.64, 0.62, 1.76], [8.4, 0.72, 2.9])
    b.box('cloth', [7.6, 0.72, 1.7], [8.43, 0.737, 2.95], { grain: false, step: 0.09 })
    for (const [o, u] of [[[7.6, 0.53, 2.953], [0.833, 0, 0]], [[8.433, 0.53, 2.953], [0, 0, -1.256]], [[8.433, 0.53, 1.697], [-0.833, 0, 0]]]) {
      b.quad('cloth', o, u, [0, 0.207, 0])
    }
    b.solid(7.55, 1.7, 8.43, 2.95)
    const y = 0.737
    // Kettle on its base.
    b.cyl('#20201f', 7.76, y, 1.86, 0.08, 0.02, { sides: 28 })
    b.cyl('#eeeeea', 7.76, y + 0.02, 1.86, 0.075, 0.19, { top: 0.06, sides: 28 })
    b.cyl('#20201f', 7.76, y + 0.21, 1.86, 0.045, 0.015, { sides: 20 })
    b.geo('#20201f', new THREE.TorusGeometry(0.065, 0.013, 8, 18, PI), { pos: [7.76, y + 0.12, 1.94], rot: [0, PI / 2, -PI / 2] })
    b.bar('#eeeeea', [7.76, y + 0.17, 1.79], [7.76, y + 0.2, 1.76], 0.014, 8)
    // Teapot, cups, plates, sugar bowl and a bowl of fruit.
    b.geo('#f3f1ea', new THREE.SphereGeometry(0.075, 20, 14), { pos: [7.96, y + 0.065, 2.18], scale: [1, 0.85, 1] })
    b.cyl('#f3f1ea', 7.96, y + 0.12, 2.18, 0.03, 0.02)
    b.bar('#f3f1ea', [8.02, y + 0.06, 2.18], [8.1, y + 0.12, 2.18], 0.012, 8)
    b.geo('#f3f1ea', new THREE.TorusGeometry(0.035, 0.009, 8, 16), { pos: [7.89, y + 0.07, 2.18], rot: [0, 0, 0] })
    for (const [x, z] of [[8.18, 2.0], [7.82, 2.6]]) {
      b.cyl('#f6f5f0', x, y, z, 0.11, 0.012, { top: 0.12, sides: 32 })
      b.cyl('#2f6f9c', x + 0.1, y, z - 0.12, 0.038, 0.09, { sides: 20 })
    }
    b.cyl('#c9b48a', 8.0, y, 2.45, 0.045, 0.06, { sides: 20 })
    b.cyl('#f6f5f0', 8.14, y, 2.62, 0.12, 0.06, { top: 0.15, sides: 32 })
    for (const [c, dx, dz] of [['#e08a1f', -0.04, 0], ['#d6c23a', 0.04, 0.03], ['#c8352c', 0.0, -0.05], ['#e08a1f', 0.03, -0.02]]) {
      b.geo(c, new THREE.SphereGeometry(0.035, 14, 10), { pos: [8.14 + dx, y + 0.07 + (dz < -0.03 ? 0.02 : 0), 2.62 + dz] })
    }
    b.box('#b98955', [7.68, y, 2.28], [7.86, y + 0.018, 2.42])
    // Fridge sockets: two at chest height and two low.
    // Fridge side: two pairs one above the other, at the kettle and below the chair seat.
    for (const y of [0.92, 1.0, 0.26, 0.34]) socket(b, 7.556, y, 1.45, PI / 2)
  })
  b.item('dining-chairs', { room, name: 'Dining chairs' }, () => {
    // Smaller obstacle: this chair stands right in the doorway and must let people pass.
    chair(b, 8.02, 3.13, PI, 0.1)
    chair(b, 8.58, 2.55, -PI / 2)
    chair(b, 8.58, 2.0, -PI / 2)
    chair(b, 7.9, 1.48, 0)
  })
}

function toilet(b) {
  const room = 'toilet'
  const z = 4.01
  b.item('toilet', { room, name: 'Toilet' }, () => {
    const c = '#eeefec'
    soft(b, c, [9.7, 0.4, z - 0.18], [9.88, 0.8, z + 0.18], 0.04)
    b.cyl('#c8cacb', 9.79, 0.8, z, 0.022, 0.008)
    b.geo(c, new THREE.CylinderGeometry(0.19, 0.12, 0.38, 28, 4), { pos: [9.52, 0.2, z], scale: [1.35, 1, 0.95] })
    b.geo('#f6f6f3', new THREE.CylinderGeometry(0.19, 0.19, 0.035, 30), { pos: [9.5, 0.41, z], scale: [1.38, 1, 1] })
    b.bar('#d7d8d4', [9.9, 0.55, 3.64], [9.9, 0.55, 4.38], 0.013)
    b.bar('#d7d8d4', [9.9, 0.5, 3.75], [9.9, 1.6, 3.78], 0.01)
    b.cyl('#161617', 9.75, 0, 3.72, 0.045, 0.2)
    b.bar('#161617', [9.75, 0.2, 3.72], [9.75, 0.4, 3.72], 0.008)
    b.solid(9.22, 3.8, 9.95, 4.2)
  })
  b.item('toilet-mosaic', { room, name: 'Mosaic' }, () => b.quad('mosaic', [9.944, 0.5, 3.62], [0, 0, 0.78], [0, 1.0, 0]))
  b.item('boiler', { room, name: 'Water heater' }, () => {
    b.geo('#e9eef0', new THREE.CapsuleGeometry(0.215, 0.62, 5, 32), { pos: [9.71, 2.0, z], scale: [1, 0.92, 1], tess: 0.2 })
    b.box('#d3d8d8', [9.49, 1.66, z - 0.04], [9.5, 1.8, z + 0.04])
  })
  b.item('toilet-small', { room, name: 'WC accessories' }, () => {
    b.box('#151516', [8.95, 0.78, 3.61], [9.13, 0.8, 3.72])
    b.box('#151516', [8.97, 0.7, 3.61], [9.11, 0.78, 3.625])
    slab(b, '#7b736f', 0.001, 0.014, (s) => {
      s.moveTo(8.62, 3.74); s.lineTo(9.12, 3.74); s.bezierCurveTo(9.24, 3.74, 9.24, 3.86, 9.12, 3.88)
      s.bezierCurveTo(8.98, 3.92, 8.98, 4.1, 9.12, 4.14); s.bezierCurveTo(9.24, 4.16, 9.24, 4.28, 9.12, 4.28); s.lineTo(8.62, 4.28)
    })
  })
}

function bath(b) {
  const room = 'bath'
  b.item('bathtub', { room, name: 'Bathtub' }, () => {
    const c = '#efebdc'
    const [x0, x1, z0, z1, h] = [9.24, 9.95, 4.51, 6.21, 0.58]
    b.quad('tile', [x0, 0, z0], [0, 0, z1 - z0], [0, h - 0.03, 0], { offset: [z0, 0] })
    b.box(c, [x0 - 0.02, h - 0.03, z0], [x0 + 0.06, h, z1])
    b.box(c, [x1 - 0.04, h - 0.03, z0], [x1, h, z1])
    b.box(c, [x0, h - 0.03, z0], [x1, h, z0 + 0.06])
    b.box(c, [x0, h - 0.03, z1 - 0.06], [x1, h, z1])
    const [a0, a1, c0, c1, y] = [x0 + 0.06, x1 - 0.04, z0 + 0.06, z1 - 0.06, 0.18]
    const [f0, f1, g0, g1] = [a0 + 0.08, a1 - 0.08, c0 + 0.1, c1 - 0.25]
    const face = (p, q, r, s) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...q, ...r, ...p, ...r, ...s], 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2))
      g.computeVertexNormals()
      b.geo(c, g, { tess: 0.14 })
    }
    const top = [[a0, h, c0], [a1, h, c0], [a1, h, c1], [a0, h, c1]]
    const low = [[f0, y, g0], [f1, y, g0], [f1, y, g1], [f0, y, g1]]
    for (let i = 0; i < 4; i++) face(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i])
    face(low[0], low[3], low[2], low[1])
    b.bar('#c3c6c8', [9.24, 2.12, 4.51], [9.24, 2.12, 6.21], 0.012)
    // Shower column: thermostatic mixer, a rain head on an arm and a hand shower on a slider.
    const [sx, sz] = [9.6, 4.515]
    b.box('steel', [sx - 0.16, 0.86, sz], [sx + 0.16, 0.93, sz + 0.06])
    for (const s of [-1, 1]) b.cyl('steel', sx + s * 0.17, 0.895, sz + 0.035, 0.03, 0.04, { rot: [0, 0, PI / 2], sides: 20 })
    b.bar('steel', [sx, 0.86, sz + 0.06], [sx, 0.82, sz + 0.16], 0.012, 10)
    b.bar('steel', [sx, 0.93, sz + 0.035], [sx, 2.08, sz + 0.035], 0.012, 12)
    b.bar('steel', [sx, 2.08, sz + 0.035], [sx, 2.1, sz + 0.3], 0.01, 10)
    b.cyl('steel', sx, 2.06, sz + 0.32, 0.12, 0.012, { sides: 40 })
    b.cyl('#9a9d9f', sx, 2.058, sz + 0.32, 0.11, 0.002, { sides: 40 })
    b.box('steel', [sx - 0.02, 1.48, sz + 0.03], [sx + 0.02, 1.54, sz + 0.07])
    b.bar('steel', [sx, 1.5, sz + 0.075], [sx, 1.68, sz + 0.11], 0.014, 10)
    b.cyl('steel', sx, 1.69, sz + 0.115, 0.04, 0.025, { rot: [0.35, 0, 0], sides: 24 })
    for (let i = 0; i < 8; i++) b.bar('#c3c6c8', [sx, 1.5 - i * 0.07, sz + 0.07 + 0.06 * Math.sin(i * 0.7)], [sx, 1.43 - i * 0.07, sz + 0.07 + 0.06 * Math.sin((i + 1) * 0.7)], 0.006, 6)
    // Wire shelf in the corner with shampoos.
    b.box('steel', [9.7, 1.1, 4.515], [9.94, 1.11, 4.68])
    for (const [c, x, z, h, r] of [['#1f5fa8', 9.76, 4.58, 0.2, 0.03], ['#f2f0ea', 9.83, 4.56, 0.17, 0.028], ['#d8452a', 9.9, 4.58, 0.15, 0.025], ['#79b24a', 9.79, 4.64, 0.13, 0.024], ['#e8d24a', 9.88, 4.65, 0.12, 0.022]]) {
      b.cyl(c, x, 1.11, z, r, h, { sides: 18 })
      b.cyl('#1b1b1d', x, 1.11 + h, z, r * 0.55, 0.025, { sides: 12 })
    }
    b.cyl('#b3242c', 9.86, 0.58, 4.6, 0.03, 0.17)
    b.solid(x0 - 0.02, z0, x1, z1)
  })
  // Drawn along the rail when tapped; built closed and squeezed towards the wall when open.
  b.item('shower-curtain', { room, name: 'Shower curtain', door: 'curtain' }, () => {
    const g = new THREE.PlaneGeometry(1.64, 1.72, 120, 10)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 19))
    g.computeVertexNormals()
    b.geo('curtainPrint', g, { pos: [9.22, 1.25, 6.19 - 0.82], rot: [0, -PI / 2, 0] })
    for (let i = 0; i < 12; i++) b.geo('#c3c6c8', new THREE.TorusGeometry(0.018, 0.003, 6, 12), { pos: [9.22, 2.12, 4.56 + i * 0.14], rot: [0, 0, 0] })
  })
  b.item('washing-machine', { room, name: 'Washing machine' }, () => {
    const [x0, x1, z0, z1] = [8.6, 9.19, 5.76, 6.18]
    soft(b, '#e4e6ea', [x0, 0.01, z0], [x1, 0.85, z1], 0.025)
    b.box('#f0f1f3', [x0 + 0.01, 0.7, z0 - 0.006], [x1 - 0.01, 0.82, z0 + 0.01])
    b.geo('#f4f5f6', new THREE.TorusGeometry(0.16, 0.035, 12, 40), { pos: [8.895, 0.42, z0 - 0.005] })
    b.cyl('gloss', 8.895, 0.415, z0 - 0.002, 0.14, 0.02, { rot: [PI / 2, 0, 0], sides: 36 })
    for (const x of [8.72, 8.8, 9.02]) b.cyl('#fbfbfb', x, 0.75, z0 - 0.012, 0.022, 0.02, { rot: [PI / 2, 0, 0] })
    b.geo('#2745b4', new THREE.CylinderGeometry(0.225, 0.15, 0.15, 36, 2, true), { pos: [8.9, 0.927, 5.94] })
    b.geo('#2745b4', inward(new THREE.CylinderGeometry(0.221, 0.146, 0.15, 36, 2, true)), { pos: [8.9, 0.928, 5.94] })
    b.geo('#2745b4', new THREE.TorusGeometry(0.225, 0.008, 8, 40), { pos: [8.9, 1.002, 5.94], rot: [PI / 2, 0, 0] })
    b.cyl('#2745b4', 8.9, 0.852, 5.94, 0.148, 0.006)
    b.solid(x0, z0, x1, 6.21)
  })
  b.item('bath-towel', { room, name: 'Towel rail' }, () => {
    b.bar('#d9d9d3', [8.52, 1.78, 6.195], [9.2, 1.72, 6.195], 0.014)
    b.box('#b3242c', [8.58, 1.77, 6.11], [8.68, 1.8, 6.17])
    const g = new THREE.PlaneGeometry(0.46, 0.85, 22, 12)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.012 * Math.sin(p.getX(i) * 34) + 0.006 * Math.sin(p.getX(i) * 71))
    g.computeVertexNormals()
    b.geo('#2b2523', g, { pos: [8.92, 1.33, 6.185], rot: [0, PI, 0] })
  })
  b.item('bath-vanity', { room, name: 'Vanity and mirror' }, () => {
    b.box('#f0f0ee', [8.64, 0.08, 4.53], [9.18, 0.78, 4.88])
    b.box('#c9c9c6', [8.908, 0.1, 4.88], [8.912, 0.74, 4.883])
    for (const x of [8.88, 8.94]) b.bar('#b9bcbe', [x, 0.55, 4.9], [x, 0.66, 4.9], 0.005)
    soft(b, '#f7f7f5', [8.6, 0.78, 4.51], [9.21, 0.86, 4.95], 0.035)
    b.geo('#dfe2e2', new THREE.CylinderGeometry(0.19, 0.13, 0.004, 32), { pos: [8.905, 0.862, 4.76], scale: [1.2, 1, 0.72] })
    b.cyl('#a9acae', 8.905, 0.863, 4.76, 0.022, 0.004)
    b.bar('#c3c6c8', [8.905, 0.86, 4.58], [8.905, 0.97, 4.58], 0.015)
    b.bar('#c3c6c8', [8.905, 0.95, 4.58], [8.905, 0.93, 4.7], 0.011)
    b.cyl('#dfe2e2', 8.72, 0.862, 4.6, 0.055, 0.012, { top: 0.06, sides: 24 })
    soft(b, '#f0eee6', [8.68, 0.874, 4.575], [8.76, 0.9, 4.625], 0.012)
    soft(b, '#e0c23a', [8.99, 0.862, 4.54], [9.09, 0.9, 4.6], 0.012)
    soft(b, '#3c8a3c', [8.99, 0.9, 4.54], [9.09, 0.915, 4.6], 0.006)
    b.cyl('#eceae6', 9.14, 0.862, 4.58, 0.032, 0.13, { sides: 20 })
    b.cyl('#2a2a2c', 9.14, 0.992, 4.58, 0.01, 0.04, { sides: 10 })
    b.bar('#2a2a2c', [9.14, 1.025, 4.58], [9.14, 1.025, 4.62], 0.006, 6)
    b.box('#f2f2f0', [8.6, 1.18, 4.51], [8.83, 1.98, 4.68])
    b.box('#f2f2f0', [8.6, 1.15, 4.51], [9.22, 1.18, 4.69])
    b.box('#f2f2f0', [8.6, 1.98, 4.51], [9.22, 2.01, 4.74])
    b.box('#d8dbd9', [8.83, 1.18, 4.512], [9.2, 1.98, 4.52])
    b.bar('#b9bcbe', [8.81, 1.3, 4.695], [8.81, 1.42, 4.695], 0.006)
    b.solid(8.6, 4.51, 9.22, 4.95)
  })
  b.item('bath-mat', { room, name: 'Bath mat' }, () => b.box('#2d2826', [8.62, 0, 5.02], [9.16, 0.012, 5.7]))
  b.item('bath-sockets', { room, quiet: true }, () => {
    socket(b, 8.502, 1.1, 4.78, PI / 2)
    socket(b, 8.502, 1.1, 5.66, PI / 2)
  })
}

function hall(b) {
  const room = 'hall'
  b.item('inverter', { room, name: 'Inverter and battery' }, () => {
    soft(b, '#e9e9e4', [8.2, 1.15, 5.72], [8.39, 1.85, 6.1], 0.025)
    b.cyl('#a9abac', 8.197, 1.6, 5.91, 0.1, 0.006, { rot: [0, 0, PI / 2], sides: 32 })
    b.box('#454b4f', [8.19, 1.57, 5.87], [8.194, 1.64, 5.95])
    b.box('#cfcfca', [8.197, 1.36, 5.73], [8.199, 1.364, 6.09])
    b.box('#e7a92a', [8.194, 1.25, 5.89], [8.197, 1.28, 5.93])
    b.box('#2b35ff', [8.24, 1.36, 5.712], [8.26, 1.38, 5.718])
    b.bar('#b3272a', [8.36, 1.15, 5.95], [8.34, 0.58, 6.05], 0.007)
    b.bar('#1b1b1c', [8.36, 1.15, 5.98], [8.35, 0.58, 6.1], 0.007)
    soft(b, '#ecece8', [8.235, 0.02, 5.947], [8.397, 0.58, 6.307], 0.015)
    b.box('#d8602c', [8.255, 0.582, 6.07], [8.335, 0.586, 6.15])
    b.solid(8.2, 5.72, 8.4, 6.31)
  })
  b.item('vacuum', { room, name: 'Cordless vacuum' }, () => {
    soft(b, '#1d6d78', [8.1, 0.92, 6.08], [8.3, 1.1, 6.2], 0.05)
    b.cyl('#5d5f60', 8.15, 0.78, 6.14, 0.05, 0.16)
    b.bar('#1c1c1e', [8.2, 0.92, 6.15], [8.02, 0.07, 6.12], 0.016)
    b.box('#1c2c30', [7.9, 0.0, 6.06], [8.14, 0.06, 6.16])
    socket(b, 8.05, 0.3, 6.308, PI)
  })
  b.item('hall-stand', { room, name: 'Hall stand with mirror' }, () => {
    // Open rounded shelves at the door end, mirror in the middle, coat hooks next to the wardrobe.
    const [z1, zf] = [6.31, 5.95]
    b.box('alder', [6.18, 0.03, 6.28], [6.46, 2.02, 6.31])
    for (const y of [0.03, 0.98, 1.22, 1.5]) {
      slab(b, 'alder', y, 0.022, (s) => {
        s.moveTo(6.18, z1); s.lineTo(6.45, z1); s.bezierCurveTo(6.47, 6.12, 6.36, y < 0.5 ? 6.0 : 6.1, 6.18, y < 0.5 ? 5.98 : 6.1)
      })
    }
    soft(b, '#35b49c', [6.22, 1.52, 6.14], [6.42, 1.6, 6.28], 0.035)
    b.box('#1f1f20', [6.24, 1.245, 6.26], [6.3, 1.33, 6.28])
    b.cyl('#f0efeb', 6.3, 1.0, 6.2, 0.03, 0.14)
    b.box('alder', [5.72, 0.03, zf], [6.18, 0.8, z1])
    b.box('alder', [5.7, 0.8, zf - 0.03], [6.2, 0.83, z1])
    b.box('#8a5a25', [5.948, 0.05, zf - 0.003], [5.952, 0.62, zf])
    b.box('#8a5a25', [5.73, 0.62, zf - 0.003], [6.17, 0.624, zf])
    for (const x of [5.92, 5.98]) b.bar('#c3c6c8', [x, 0.42, zf - 0.02], [x, 0.52, zf - 0.02], 0.005)
    // Framed mirror standing off the back panel.
    b.box('alder', [5.73, 0.84, 6.1], [6.17, 1.97, 6.3])
    b.box('#cfd3d2', [5.75, 0.86, 6.096], [6.15, 1.95, 6.1])
    b.box('alder', [5.03, 0.03, zf], [5.7, 0.42, z1])
    b.box('#8a5a25', [5.363, 0.05, zf - 0.003], [5.367, 0.4, zf])
    for (const x of [5.2, 5.53]) b.bar('#c3c6c8', [x - 0.04, 0.3, zf - 0.02], [x + 0.04, 0.3, zf - 0.02], 0.005)
    b.box('alder', [5.03, 1.62, 6.28], [5.7, 1.74, 6.31])
    b.box('alder', [5.03, 1.1, 6.285], [5.7, 1.2, 6.31])
    slab(b, 'alder', 2.02, 0.025, (s) => {
      s.moveTo(5.03, z1); s.lineTo(6.48, z1); s.bezierCurveTo(6.5, 6.1, 6.4, 6.0, 6.2, 6.0); s.lineTo(5.7, 6.04); s.lineTo(5.03, 5.98)
    })
    for (let i = 0; i < 4; i++) b.bar('#c3c6c8', [5.15 + i * 0.15, 1.68, 6.28], [5.15 + i * 0.15, 1.66, 6.22], 0.008)
    b.solid(5.0, zf, 6.2, z1)
    b.solid(6.2, 6.02, 6.46, z1)
  })
  b.item('coat', { room, name: 'Coat' }, () => {
    soft(b, '#15161a', [5.1, 0.86, 6.03], [5.42, 1.52, 6.22], 0.08)
    soft(b, '#15161a', [5.16, 1.48, 6.08], [5.36, 1.7, 6.22], 0.07)
    for (const s of [-1, 1]) b.bar('#17181c', [5.26 + s * 0.15, 1.47, 6.12], [5.26 + s * 0.19, 0.95, 6.1], 0.05, 12)
  })
  b.item('hall-wardrobe', { room, name: 'Sliding wardrobe' }, () => {
    const [x0, x1, z0, z1, h] = [3.22, 5.0, 5.78, 6.31, 2.36]
    b.box('alder', [x1 - 0.02, 0, z0 - 0.02], [x1, h, z1])
    b.box('alder', [x0, h - 0.08, z0 - 0.03], [x1, h, z1])
    b.box('alder', [x0, 0, z0 - 0.02], [x1, 0.06, z0 + 0.06])
    const w = (x1 - 0.02 - x0) / 3
    for (let i = 0; i < 3; i++) {
      const a = x0 + i * w
      const z = i === 1 ? z0 + 0.03 : z0
      b.box(i === 1 ? 'mirrorBack' : 'alder', [a + 0.02, 0.08, z], [a + w - 0.02, h - 0.1, z + 0.02], { grain: i !== 1 })
      for (const e of [a, a + w - 0.025]) b.box('#c5c8ca', [e, 0.06, z - 0.008], [e + 0.025, h - 0.08, z + 0.02])
    }
    b.solid(x0 - 0.02, z0 - 0.02, x1, z1)
  })
  b.item('doormat', { room, name: 'Doormat' }, () => {
    b.box('#39383a', [5.0, 0, 5.3], [6.3, 0.01, 5.85])
    b.box('#39383a', [6.6, 0, 6.2], [7.3, 0.01, 6.5])
  })
  b.item('shoes', { room, name: 'Shoes' }, () => {
    for (const x of [5.82, 5.95]) {
      soft(b, '#131314', [x, 0.01, 5.66], [x + 0.1, 0.09, 5.93], 0.04)
      soft(b, '#131314', [x, 0.06, 5.82], [x + 0.1, 0.2, 5.93], 0.04)
    }
  })
  b.item('hall-sockets', { room, quiet: true }, () => {
    socket(b, 8.396, 0.3, 5.5, -PI / 2)
    // Switches for the WC and the bathroom between their doors, and the living room switch.
    for (const z of [4.52, 4.67]) lightSwitch(b, 8.396, 0.9, z, -PI / 2)
    // Living room switch on the hall stand, left of the mirror.
    lightSwitch(b, 6.25, 0.9, 6.279, PI)
  })
}

function living(b) {
  const room = 'living'
  b.item('sofa', { room, name: 'Sofa' }, () => {
    b.box('wenge', [3.24, 0.05, 2.12], [4.1, 0.26, 4.3])
    soft(b, 'sofa', [3.46, 0.24, 2.14], [4.16, 0.46, 4.3], 0.06)
    soft(b, 'sofa', [3.23, 0.24, 2.14], [3.5, 0.84, 4.3], 0.07)
    b.box('wenge', [3.24, 0, 2.02], [4.14, 0.56, 2.12])
    soft(b, 'wenge', [3.24, 0.55, 1.99], [4.18, 0.6, 2.17], 0.02)
    b.box('#1a1a1c', [3.86, 0.6, 2.05], [4.02, 0.618, 2.1])
    const pillow = (p, r) => {
      const g = new RoundedBoxGeometry(0.44, 0.42, 0.13, 6, 0.06)
      const q = g.attributes.position
      for (let i = 0; i < q.count; i++) {
        const k = 1 - 1.6 * Math.max(Math.abs(q.getX(i) / 0.44), Math.abs(q.getY(i) / 0.42)) ** 2
        q.setZ(i, q.getZ(i) * Math.max(0.2, k + 0.45))
      }
      g.computeVertexNormals()
      b.geo('#15253f', g, { pos: p, rot: r })
    }
    pillow([3.42, 1.02, 2.55], [0, PI / 2, 0.08])
    pillow([3.72, 0.62, 4.16], [0.3, 0, 0])
    b.solid(3.2, 1.99, 4.16, 4.35)
  })
  b.item('armchair', { room, name: 'Armchair' }, () => {
    soft(b, 'armchair', [3.3, 0.08, 1.31], [4.08, 0.42, 1.95], 0.06)
    soft(b, 'armchair', [3.5, 0.36, 1.43], [4.12, 0.52, 1.83], 0.07)
    soft(b, 'armchair', [3.28, 0.4, 1.4], [3.56, 1.08, 1.86], 0.1)
    soft(b, 'armchair', [3.3, 0.85, 1.42], [3.6, 1.1, 1.84], 0.1)
    for (const z of [1.28, 1.82]) soft(b, 'armchair', [3.36, 0.2, z], [4.06, 0.62, z + 0.16], 0.07)
    b.solid(3.25, 1.28, 4.12, 1.98)
  })
  b.item('air-conditioner', { room, name: 'Air conditioner' }, () => {
    soft(b, '#f1f1ee', [3.3, 2.08, 0.5], [4.15, 2.38, 0.72], 0.04)
    b.box('#bdbebc', [3.36, 2.1, 0.718], [4.09, 2.106, 0.722])
  })
  b.item('living-blind', { room, name: 'Roller blind' }, () => {
    b.box('#f4f3ee', [5.82, BLIND, 0.36], [6.46, 2.2, 0.364])
    b.cyl('#e9e8e2', 6.14, BLIND, 0.37, 0.012, 0.64, { rot: [0, 0, PI / 2] })
  })
  b.item('living-radiator', { room }, () => radiator(b, 4.6, 6.2, 0.52, 0.6))
  b.item('tv-trolley', { room, name: 'Side table' }, () => {
    b.box('oak', [4.72, 0.74, 0.62], [5.42, 0.765, 1.02])
    for (const x of [4.8, 5.32]) b.box('oak', [x, 0.06, 0.68], [x + 0.02, 0.74, 0.96])
    for (const y of [0.1, 0.38, 0.6]) b.box('oak', [4.82, y, 0.66], [5.32, y + 0.018, 0.98])
    b.solid(4.72, 0.6, 5.42, 1.02)
  })
  b.item('folded-table', { room, name: 'Folding table' }, () => {
    b.box('maple', [5.62, 0.05, 0.64], [6.42, 0.74, 0.88])
    b.box('maple', [5.6, 0.74, 0.62], [6.44, 0.762, 0.9])
    b.solid(5.6, 0.6, 6.44, 0.9)
  })
  b.item('shelf-north', { room, name: 'Collection shelves' }, () => {
    rack(b, 6.72, 7.38, 0.53, 0.87, [0.06, 0.42, 0.78, 1.14, 1.5, 1.8], 1.82)
    b.box('#2b5c8c', [6.78, 0.08, 0.58], [7.12, 0.32, 0.8])
    artStack(b, 'games', [27, 32, 33, 34, 31], 6.8, 7.2, 0.57, 0.83, 0.44, 0.7, gameSize)
    b.cyl('#1d5fc0', 7.28, 0.436, 0.74, 0.05, 0.05)
    b.box('#1b1c22', [6.98, 0.8, 0.6], [7.28, 0.97, 0.82])
    b.cyl('#dcc39b', 6.84, 0.796, 0.74, 0.045, 0.1)
    for (const x of [-0.03, 0, 0.03]) {
      b.bar('#5d8a4d', [6.84, 0.89, 0.74], [6.84 + x * 1.5, 1.04, 0.74 + x / 2], 0.004, 6)
      b.geo('#e39a8c', new THREE.SphereGeometry(0.022, 10, 8), { pos: [6.84 + x * 1.5, 1.055, 0.74 + x / 2], scale: [1, 1.4, 1] })
    }
    artStack(b, 'games', [37, 38, 36, 35], 6.76, 7.04, 0.57, 0.83, 1.16, 1.4, gameSize)
    soft(b, '#c22a22', [7.1, 1.16, 0.66], [7.28, 1.42, 0.78], 0.06)
    artStack(b, 'games', [30, 40, 39, 41], 6.78, 7.06, 0.57, 0.83, 1.52, 1.76, gameSize)
    artStack(b, 'games', [46, 45, 44, 43, 42], 7.08, 7.34, 0.57, 0.83, 1.52, 1.76, gameSize)
    b.geo('#0d0d0f', new THREE.ConeGeometry(0.12, 0.58, 20, 5), { pos: [7.2, 2.1, 0.68] })
    b.geo('#efeee9', new THREE.SphereGeometry(0.06, 16, 12), { pos: [7.17, 1.98, 0.79], scale: [1, 1.3, 0.35] })
    // LEGO model of the Sun and the Earth with its Moon.
    b.box('#1f56b8', [6.76, 1.816, 0.6], [7.06, 1.85, 0.82])
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) b.cyl('#1f56b8', 6.785 + i * 0.05, 1.85, 0.635 + j * 0.075, 0.009, 0.008, { sides: 10 })
    b.cyl('#2a2b30', 6.84, 1.85, 0.71, 0.012, 0.13, { sides: 12 })
    b.geo('#f2b21c', new THREE.SphereGeometry(0.065, 20, 14), { pos: [6.84, 2.04, 0.71] })
    b.geo('#2a2b30', new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16), { pos: [6.84, 1.96, 0.71] })
    b.bar('#2a2b30', [6.84, 1.96, 0.71], [7.02, 1.96, 0.71], 0.01, 8)
    b.cyl('#2a2b30', 7.02, 1.85, 0.71, 0.008, 0.11, { sides: 10 })
    b.geo('#2f7fd6', new THREE.SphereGeometry(0.035, 16, 12), { pos: [7.02, 2.0, 0.71] })
    b.geo('#4fae4a', new THREE.SphereGeometry(0.0355, 8, 6, 0.4, 1.4, 0.6, 1.2), { pos: [7.02, 2.0, 0.71] })
    b.bar('#2a2b30', [7.02, 2.0, 0.71], [7.02, 2.0, 0.79], 0.004, 6)
    b.geo('#c9c9c4', new THREE.SphereGeometry(0.014, 10, 8), { pos: [7.02, 2.0, 0.8] })
    b.solid(6.7, 0.5, 7.4, 0.88)

    rack(b, 7.06, 7.38, 0.92, 1.62, [0.06, 0.35, 0.62, 0.88], 0.9)
    b.at(7.37, 0.897, 1.27, -PI / 2, () => collectionTop(b))
    b.at(7.12, 0, 0.98, -PI / 2, () => artStack(b, 'games', [22, 18, 47], 0, 0.28, -0.22, 0, 0.08, 0.3, gameSize))
    b.box('#131418', [7.12, 0.08, 1.32], [7.34, 0.24, 1.56])
    b.box('#e6e2d6', [7.1, 0.37, 1.0], [7.22, 0.5, 1.14])
    b.box('#1f3f78', [7.2, 0.37, 1.2], [7.34, 0.55, 1.36])
    b.cyl('#d9d2c1', 7.2, 0.37, 1.45, 0.05, 0.14)
    const cube = ['#2f9b4a', '#d4562a', '#e0c22b', '#2c56b8', '#c43232']
    cube.forEach((c, i) => b.at(7.18 + (i % 2) * 0.08, 0.636, 1.02 + i * 0.11, i, () => b.box(c, [-0.028, 0, -0.028], [0.028, 0.056, 0.028])))
    b.solid(7.04, 0.9, 7.4, 1.64)
  })
  b.item('tv-stand', { room, name: 'TV stand' }, () => {
    const [x0, z0, z1] = [6.97, 1.7, 3.02]
    for (const z of [z0 + 0.06, z1 - 0.09]) for (const x of [x0 + 0.03, 7.32]) b.box('#151517', [x, 0, z], [x + 0.03, 0.14, z + 0.03])
    b.box('oak', [x0, 0.14, z0], [7.39, 0.16, z1])
    b.box('oak', [x0, 0.5, z0], [7.39, 0.52, z1])
    b.box('oak', [x0 + 0.005, 0.16, z0], [7.39, 0.5, z0 + 0.36])
    b.box('oak', [x0 + 0.005, 0.16, z1 - 0.36], [7.39, 0.5, z1])
    b.box('oak', [x0 + 0.005, 0.16, z0 + 0.37], [7.39, 0.32, z1 - 0.37])
    b.box('#19140f', [7.3, 0.32, z0 + 0.36], [7.34, 0.5, z1 - 0.36])
    b.box('#35363a', [6.99, 0.52, 2.1], [7.1, 0.57, 2.62])
    b.solid(x0, z0, 7.4, z1)
  })
  b.item('playstation', { room, name: 'PlayStation' }, () => {
    // Lying flat in the open niche: white covers around a black core, front towards the room.
    const [x0, x1, z0, z1, y] = [7.03, 7.29, 2.16, 2.55, 0.322]
    b.box('#111114', [x0 + 0.02, y + 0.012, z0 + 0.01], [x1, y + 0.09, z1 - 0.01])
    soft(b, '#f1f1ef', [x0, y, z0], [x1, y + 0.03, z1], 0.012)
    soft(b, '#f1f1ef', [x0, y + 0.075, z0], [x1, y + 0.105, z1], 0.012)
    b.box('#2c6fe0', [x0 + 0.015, y + 0.03, z0 + 0.05], [x0 + 0.017, y + 0.034, z1 - 0.05])
    b.box('#1b1b1e', [x0 - 0.002, y + 0.045, z0 + 0.06], [x0 + 0.002, y + 0.06, z0 + 0.12])
    // Controller on the shelf top.
    soft(b, '#f1f1ef', [7.05, 0.52, 2.66], [7.2, 0.565, 2.8], 0.02)
    b.box('#111114', [7.08, 0.565, 2.69], [7.17, 0.567, 2.77])
  })
  b.item('tv', { room, name: 'TV' }, () => {
    b.box('#0a0a0b', [7.2, 0.6, 1.74], [7.235, 1.31, 2.98])
    b.quad('gloss', [7.198, 0.61, 1.75], [0, 0, 1.22], [0, 0.69, 0])
    b.box('#0a0a0b', [7.16, 0.52, 2.2], [7.3, 0.6, 2.52])
  })
  b.item('tv-fireplace', { room, name: 'Fireplace on the TV' }, () => {
    b.quad('glow:fireplace', [7.197, 0.61, 1.75], [0, 0, 1.22], [0, 0.69, 0], { unit: true })
  })
  b.item('xmas-tree', { room, name: 'New Year tree' }, () => {
    // Small tree in a red pot in the corner left of the TV stand, with a warm garland and a star.
    const [x, z] = [6.8, 1.62]
    b.cyl('#9c2c25', x, 0, z, 0.08, 0.13, { top: 0.1, sides: 20 })
    b.cyl('#5a3b22', x, 0.13, z, 0.02, 0.08, { sides: 8 })
    const tiers = [[0.17, 0.28, 0.18], [0.14, 0.25, 0.33], [0.1, 0.22, 0.47], [0.065, 0.18, 0.6]]
    for (const [r, h, y] of tiers) b.geo('#1f4a2c', new THREE.CylinderGeometry(0.004, r, h, 14, 2), { pos: [x, y + h / 2, z] })
    const radius = (y) => { const t = tiers.filter(([, h, y0]) => y >= y0 && y <= y0 + h).at(-1) ?? tiers[0]; return t[0] * (1 - (y - t[2]) / t[1]) }
    for (let i = 0; i < 34; i++) {
      const t = i / 34
      const y = 0.2 + t * 0.52
      const a = t * PI * 10
      const r = radius(y) + 0.008
      b.geo('glow:bulbs', new THREE.SphereGeometry(0.011, 8, 6), { pos: [x + Math.cos(a) * r, y, z + Math.sin(a) * r] })
    }
    for (const [i, color] of ['#c8302c', '#d9b13a', '#2f5fb5', '#c8302c', '#d9b13a', '#e6e6e6'].entries()) {
      const a = i * 2.3 + 0.5
      const y = 0.26 + i * 0.07
      const r = radius(y) + 0.01
      b.geo(color, new THREE.SphereGeometry(0.022, 12, 8), { pos: [x + Math.cos(a) * r, y - 0.02, z + Math.sin(a) * r] })
    }
    b.geo('glow:bulbs', new THREE.OctahedronGeometry(0.035), { pos: [x, 0.8, z], scale: [0.4, 1, 1] })
    b.solid(x - 0.18, z - 0.18, x + 0.17, z + 0.18)
  })
  b.item('wall-art', { room, name: 'Map and posters' }, () => {
    b.quad('photo:map', [7.392, 1.42, 1.7], [0, 0, 1.24], [0, 0.8, 0], { unit: true })
    // Two finished puzzles on both sides of the map.
    for (const [name, z] of [['games', 1.0], ['museum', 3.02]]) {
      b.box('#8d7a5e', [7.391, 1.6, z], [7.399, 2.09, z + 0.66])
      b.quad(`photo:puzzle-${name}`, [7.39, 1.6, z], [0, 0, 0.66], [0, 0.49, 0], { unit: true })
    }
  })
  b.item('shelf-south', { room, name: 'Board game shelves' }, () => {
    rack(b, 7.06, 7.38, 3.08, 3.82, [0.06, 0.32, 0.55, 0.86], 0.88)
    b.at(7.37, 0.877, 3.45, -PI / 2, () => gamesTop(b))
    const shelves = [
      [3.12, 0.08, 0.3, [0, 1, 6]], [3.46, 0.08, 0.3, [2, 5, 11]],
      [3.12, 0.34, 0.53, [7, 8, 9]], [3.46, 0.34, 0.53, [10, 12, 14]],
      [3.12, 0.57, 0.84, [17, 16, 15, 19]], [3.46, 0.57, 0.84, [25, 26, 20, 28, 29]],
    ]
    for (const [z, y0, y1, ids] of shelves) b.at(7.1, 0, z, -PI / 2, () => artStack(b, 'games', ids, 0, 0.29, -0.25, 0, y0, y1, gameSize))
    b.solid(7.04, 3.06, 7.4, 3.84)

    rack(b, 6.66, 7.38, 4.0, 4.33, [0.06, 0.4, 0.76, 1.14, 1.5, 1.86], 1.88)
    const levels = [[0.078, 0.36], [0.418, 0.72], [0.778, 1.1], [1.158, 1.46], [1.518, 1.82]]
    // Unmatched sets with their spines towards the room, read from the top shelf down.
    const piles = levels.slice().reverse().flatMap(([y0, y1]) => [[7.0, y0, y1], [7.34, y0, y1]])
    piles.forEach(([x, y0, y1], k) => {
      const ids = UNMATCHED.slice(k * 3, k * 3 + 3)
      if (ids.length) b.at(x, 0, 4.03, PI, () => artStack(b, 'unmatched', ids, 0, 0.28, -0.22, 0, y0, y1, () => [0.064, 1]))
    })
    // Model ship on top.
    soft(b, '#0e0e10', [6.75, 1.9, 4.1], [7.25, 2.0, 4.22], 0.04)
    for (const [x, h] of [[6.86, 0.3], [7.0, 0.38], [7.14, 0.28]]) {
      b.bar('#0e0e10', [x, 1.98, 4.16], [x, 1.98 + h, 4.16], 0.006, 6)
      for (let i = 1; i < 4; i++) b.box('#121214', [x - 0.055, 1.96 + (h * i) / 4, 4.1], [x + 0.055, 1.96 + (h * i) / 4 + 0.06, 4.112])
    }
    b.solid(6.64, 3.98, 7.4, 4.35)
  })
  b.item('guitar', { room, name: 'Guitar' }, () => {
    b.at(6.86, 0, 3.78, -2.1, () => {
      const tilt = [-0.14, 0, 0]
      b.geo('#131315', new THREE.CylinderGeometry(0.2, 0.2, 0.13, 32), { pos: [0, 0.3, 0.02], rot: [PI / 2 - 0.14, 0, 0] })
      b.geo('#131315', new THREE.CylinderGeometry(0.15, 0.15, 0.13, 32), { pos: [0, 0.6, -0.02], rot: [PI / 2 - 0.14, 0, 0] })
      b.geo('#131315', new RoundedBoxGeometry(0.33, 0.4, 0.128, 4, 0.06), { pos: [0, 0.45, 0], rot: tilt })
      b.geo('#131315', new RoundedBoxGeometry(0.18, 0.62, 0.11, 4, 0.05), { pos: [0, 0.93, -0.07], rot: tilt })
      b.geo('#b5332f', new THREE.BoxGeometry(0.07, 0.03, 0.004), { pos: [0, 1.06, -0.035], rot: tilt })
      // Front: sound hole with a rosette, bridge and strings.
      b.geo('#e9e4d6', new THREE.TorusGeometry(0.052, 0.006, 6, 32), { pos: [0, 0.58, 0.048], rot: [-0.14, 0, 0] })
      b.geo('#050506', new THREE.CylinderGeometry(0.045, 0.045, 0.004, 28), { pos: [0, 0.58, 0.047], rot: [PI / 2 - 0.14, 0, 0] })
      b.geo('#5a3a22', new THREE.BoxGeometry(0.13, 0.025, 0.012), { pos: [0, 0.34, 0.088], rot: tilt })
      for (let i = 0; i < 6; i++) b.bar('#d9d6cc', [-0.025 + i * 0.01, 0.345, 0.095], [-0.018 + i * 0.007, 1.2, -0.06], 0.0012, 4)
      b.geo('#131315', new RoundedBoxGeometry(0.09, 0.17, 0.03, 3, 0.012), { pos: [0, 1.3, -0.08], rot: tilt })
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.cyl('#c9c6bd', s * 0.055, 1.25 + i * 0.045, -0.08, 0.008, 0.02, { rot: [0, 0, PI / 2], sides: 8 })
      for (const s of [-1, 1]) b.bar('#0e0e0f', [s * 0.12, 0.12, 0], [s * 0.16, 0.01, 0.14], 0.012)
    })
    b.solid(6.7, 3.6, 7.0, 3.95)
  })
  b.item('tower-fan', { room, name: 'Humidifier' }, () => {
    b.cyl('#d6d7d8', 6.3, 0, 4.12, 0.15, 0.025, { sides: 36 })
    b.cyl('#eeeeec', 6.3, 0.025, 4.12, 0.105, 0.84, { sides: 36 })
    b.cyl('#cfd1d2', 6.3, 0.865, 4.12, 0.107, 0.025, { sides: 36 })
    b.cyl('#1a1a1b', 6.3, 0.889, 4.12, 0.03, 0.004)
    b.box('#141416', [6.26, 0.12, 4.012], [6.33, 0.78, 4.02])
    socket(b, 5.95, 0.28, 4.346, PI)
    socket(b, 5.95, 1.05, 4.346, PI)
    b.solid(6.17, 4.0, 6.44, 4.35)
  })
}

// Wardrobe with three sliding frosted doors. Local: length along +x, doors face +z, back at z = -0.59.
function wardrobe(b, L, h = 2.44) {
  const D = 0.59
  b.box('maple', [0, 0, -D], [0.02, h, 0])
  b.box('maple', [L - 0.02, 0, -D], [L, h, 0])
  b.box('maple', [0, h - 0.07, -D], [L, h, 0])
  b.box('maple', [0, 0, -D], [L, 0.05, 0])
  const w = (L - 0.04) / 3
  for (let i = 0; i < 3; i++) {
    const x = 0.02 + i * w
    const z = i === 1 ? -0.045 : -0.015
    b.box('frosted', [x, 0.06, z - 0.012], [x + w + (i === 1 ? 0.03 : 0), h - 0.08, z], { grain: false })
    for (const e of [x, x + w - 0.025]) b.box('#c9cccd', [e, 0.06, z - 0.014], [e + 0.025, h - 0.07, z + 0.012])
    for (const [y0, y1] of [[0.06, 0.1], [h - 0.12, h - 0.08]]) b.box('#c9cccd', [x, y0, z - 0.014], [x + w, y1, z + 0.01])
  }
  b.solid(0, -D, L, 0)
}

function bedroom(b) {
  const room = 'bedroom'
  b.item('bed', { room, name: 'Bed' }, () => {
    const [x0, x1, z0, z1] = [0.52, 2.12, 4.12, 6.2]
    soft(b, '#5c6468', [x0, 0.04, z0], [x1, 0.36, z1], 0.04)
    soft(b, '#5c6468', [x0 - 0.01, 0.04, z1 - 0.02], [x1 + 0.01, 1.12, z1 + 0.09], 0.04)
    for (const s of [0, 1]) b.bar('#474e52', [x0 + 0.05 + s * 0.8, 0.5, z1 - 0.022], [x0 + 0.75 + s * 0.8, 1.08, z1 - 0.022], 0.004, 5)
    soft(b, '#d8d2c6', [x0 + 0.04, 0.3, z0 + 0.04], [x1 - 0.04, 0.46, z1 - 0.02], 0.05)
    const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
    drape(b, 'duvet', x0 + 0.01, z0 + 0.02, x1 - 0.01, z1 - 0.06, (x, z) => {
      // Made bed: smooth duvet that drops over the edges, folded back under the pillows.
      const edge = Math.min(0.79 - Math.abs(x - cx), 1.0 - Math.abs(z - cz))
      const fold = z > 5.5 && z < 5.68 ? 0.03 : 0
      return 0.48 - (edge < 0.05 ? (0.05 - edge) * 3 : 0) + fold + 0.004 * wrinkle(x, z)
    }, 0.045)
    for (const x of [0.6, 1.36]) soft(b, '#2a2c31', [x, 0.48, 5.74], [x + 0.68, 0.64, 6.14], 0.08)
    b.solid(0.49, z0, x1 + 0.01, 6.31)
  })
  b.item('nightstand', { room, name: 'Bedside tables' }, () => {
    // Two identical tables side by side filling the gap from the bed to the wall, four sockets above.
    for (const x0 of [2.14, 2.615]) rack(b, x0, x0 + 0.475, 5.93, 6.27, [0.2, 0.6], 0.6, { mat: 'maple' })
    socket(b, 2.75, 0.78, 6.306, PI, 4)
    b.box('#0d0d0f', [2.22, 0.617, 6.0], [2.3, 0.627, 6.16])
    b.solid(2.14, 5.93, 3.09, 6.31)
  })
  b.item('floor-lamp', { room, name: 'Floor lamp' }, () => {
    // Small dark uplighter on the floor by the head of the bed: a domed oval base,
    // a short curved arm and a cone head that throws light up at the wall.
    const body = '#3b3c40'
    b.geo(body, new THREE.SphereGeometry(0.1, 24, 12, 0, 2 * PI, 0, PI / 2), { pos: [2.32, 0, 5.8], scale: [1, 0.45, 0.72] })
    b.bar(body, [2.3, 0.035, 5.77], [2.29, 0.16, 5.77], 0.008)
    b.bar(body, [2.29, 0.16, 5.77], [2.32, 0.25, 5.8], 0.008)
    const dir = new THREE.Vector3(0.25, 0.6, 0.75).normalize()
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    const at = (d) => new THREE.Vector3(2.32, 0.27, 5.8).addScaledVector(dir, d).toArray()
    b.geo(body, new THREE.CylinderGeometry(0.06, 0.03, 0.09, 24, 1, true).applyQuaternion(turn), { pos: at(0) })
    b.geo(body, new THREE.CircleGeometry(0.03, 20).rotateX(PI / 2).applyQuaternion(turn), { pos: at(-0.045) })
    b.geo('lamp', new THREE.CircleGeometry(0.056, 24).rotateX(-PI / 2).applyQuaternion(turn), { pos: at(0.035) })
    b.solid(2.21, 5.72, 2.43, 5.88)
  })
  // Closed wardrobe along the east wall; before the renovation it stood by the outer wall.
  b.item('bedroom-wardrobe', { room, name: 'Bedroom wardrobe' }, () => b.at(2.5, 0, 1.81, -PI / 2, () => wardrobe(b, 2.69)))
  b.item('old-bedroom-wardrobe', { room, name: 'Wardrobe' }, () => b.at(2.89, 0, 5.72, PI, () => wardrobe(b, 2.4)))
  b.item('desk', { room, name: 'Corner desk with shelves' }, () => {
    const [X, Z] = [0.49, 1.81]
    const corner = (wide, reach, southEnd) => (s) => {
      s.moveTo(X, Z); s.lineTo(X + reach, Z); s.lineTo(X + reach, Z + wide * 0.8)
      s.bezierCurveTo(X + reach - 0.25, Z + wide, X + wide + 0.2, Z + wide + 0.05, X + wide + 0.02, Z + wide + 0.35)
      s.bezierCurveTo(X + wide, Z + southEnd - 0.1, X + wide - 0.02, Z + southEnd, X + wide - 0.15, Z + southEnd); s.lineTo(X, Z + southEnd)
    }
    slab(b, 'maple', 0.735, 0.028, corner(0.62, 1.3, 1.6))
    b.box('maple', [X + 0.04, 0, Z + 1.08], [X + 0.52, 0.735, Z + 1.54])
    b.box('#9b8456', [X + 0.52, 0.02, Z + 1.305], [X + 0.523, 0.6, Z + 1.309])
    b.box('#9b8456', [X + 0.52, 0.6, Z + 1.09], [X + 0.523, 0.604, Z + 1.53])
    for (const y of [0.5, 0.67]) b.bar('#b9bcbe', [X + 0.54, y, Z + 1.25], [X + 0.54, y, Z + 1.36], 0.005)
    b.box('maple', [X + 1.24, 0, Z + 0.03], [X + 1.26, 0.735, Z + 0.48])
    b.solid(X, Z, X + 0.62, Z + 1.6)
    b.solid(X, Z, X + 1.3, Z + 0.5)

    const curvy = (depth, reach, southEnd) => (s) => {
      s.moveTo(X, Z); s.lineTo(X + reach, Z); s.bezierCurveTo(X + reach + 0.05, Z + depth, X + reach - 0.1, Z + depth, X + depth + 0.2, Z + depth)
      s.bezierCurveTo(X + depth + 0.02, Z + depth, X + depth, Z + depth + 0.05, X + depth, Z + depth + 0.2)
      s.lineTo(X + depth, Z + southEnd - 0.12); s.bezierCurveTo(X + depth, Z + southEnd, X + 0.1, Z + southEnd + 0.02, X, Z + southEnd)
    }
    slab(b, 'maple', 1.2, 0.022, curvy(0.25, 0.95, 1.42))
    slab(b, 'maple', 1.5, 0.022, (s) => { s.moveTo(X, Z + 0.46); s.lineTo(X + 0.25, Z + 0.46); s.lineTo(X + 0.25, Z + 1.34); s.bezierCurveTo(X + 0.2, Z + 1.44, X + 0.1, Z + 1.44, X, Z + 1.42) })
    slab(b, 'maple', 1.82, 0.022, curvy(0.25, 1.0, 1.48))
    slab(b, 'maple', 2.12, 0.022, curvy(0.25, 0.7, 1.22))
    b.box('maple', [X, 1.22, Z + 0.44], [X + 0.24, 1.82, Z + 0.46])
    b.box('maple', [X, 1.22, Z + 0.004], [X + 0.4, 1.82, Z + 0.02])
    for (const [x, z, y0, y1] of [[X + 0.2, Z + 1.32, 0.763, 1.82], [X + 0.2, Z + 0.72, 0.763, 1.2], [X + 0.86, Z + 0.18, 0.763, 1.82], [X + 0.2, Z + 1.1, 1.84, 2.12], [X + 0.6, Z + 0.18, 1.84, 2.12]]) {
      b.bar('#c5c9cb', [x, y0, z], [x, y1, z], 0.012, 12)
    }
    b.at(X + 0.165, 1.523, Z + 0.89, PI / 2, () => comicRow(b, 0.82))
    b.at(X + 0.3, 1.843, Z + 0.17, 0, () => blueBooks(b, 0.26))
    const spines = ['#15161b', '#15161b', '#1b1b22', '#5c1a20', '#5c1a20', '#20304f', '#23242c', '#d9d2c0', '#cfc8b6']
    spines.forEach((c, i) => b.box(c, [X + 0.02, 1.842, Z + 0.95 - i * 0.045], [X + 0.18, 2.04 - (i % 3) * 0.02, Z + 0.99 - i * 0.045]))
    b.box('#1d2027', [X + 0.01, 1.842, Z + 1.0], [X + 0.22, 2.11, Z + 1.04])
    b.box('#17181b', [X + 0.62, 1.842, Z + 0.03], [X + 0.95, 1.87, Z + 0.2])
    ;['#6f1f22', '#e8e4da', '#1b1c20', '#e8e4da', '#1b1c20'].forEach((c, i) => b.box(c, [X + 0.03, 1.222 + i * 0.025, Z + 0.52], [X + 0.2, 1.245 + i * 0.025, Z + 0.74]))
    soft(b, '#202329', [X + 0.06, 1.35, Z + 0.54], [X + 0.14, 1.42, Z + 0.72], 0.034)
    b.box('#6fb58c', [X + 0.55, 1.222, Z + 0.06], [X + 0.75, 1.31, Z + 0.18])
  })
  b.item('workstation', { room, name: 'Monitor and laptop' }, () => {
    b.at(0.83, 0.763, 2.12, PI / 4, () => {
      b.box('#0c0c0e', [-0.3, 0.1, -0.01], [0.3, 0.42, 0.02])
      b.quad('#101113', [-0.29, 0.11, 0.021], [0.58, 0, 0], [0, 0.3, 0])
      b.cyl('#0c0c0e', 0, 0, -0.03, 0.09, 0.012)
      b.box('#0c0c0e', [-0.03, 0.01, -0.04], [0.03, 0.2, -0.01])
    })
    b.at(1.1, 0.763, 2.36, PI / 4, () => {
      b.box('#131315', [-0.42, 0, -0.12], [0.42, 0.004, 0.18])
      b.box('#5d6064', [-0.15, 0.004, -0.09], [0.15, 0.016, 0.12])
      b.box('#17181a', [-0.13, 0.016, -0.08], [0.13, 0.017, 0.03])
      b.geo('#1b1c1e', new THREE.BoxGeometry(0.3, 0.2, 0.006), { pos: [0, 0.113, -0.12], rot: [-0.28, 0, 0] })
      b.geo('glow:screen', new THREE.PlaneGeometry(0.285, 0.185), { pos: [0, 0.114, -0.115], rot: [-0.28, 0, 0] })
      soft(b, '#232427', [0.27, 0.004, 0.0], [0.33, 0.035, 0.1], 0.016)
    })
    b.bar('#b9bcbe', [0.72, 0.763, 3.2], [0.72, 1.04, 3.2], 0.007)
    b.cyl('#b9bcbe', 0.72, 0.763, 3.2, 0.06, 0.008)
    b.geo('#161618', new THREE.TorusGeometry(0.075, 0.012, 8, 24, PI), { pos: [0.72, 1.0, 3.2], rot: [0, PI / 2, 0] })
    for (const z of [3.125, 3.275]) b.cyl('#161618', 0.72, 0.965, z, 0.038, 0.035, { rot: [PI / 2, 0, 0] })
  })
  b.item('office-chair', { room, name: 'Office chair' }, () => {
    b.at(1.95, 0, 3.05, -1.2, () => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2
        b.bar('#a5a8ab', [0, 0.14, 0], [0.31 * Math.cos(a), 0.08, 0.31 * Math.sin(a)], 0.022)
        b.geo('#18181a', new THREE.SphereGeometry(0.032, 12, 8), { pos: [0.31 * Math.cos(a), 0.033, 0.31 * Math.sin(a)] })
      }
      b.cyl('#18181a', 0, 0.12, 0, 0.03, 0.3)
      soft(b, '#5c5b5d', [-0.27, 0.42, -0.25], [0.27, 0.54, 0.27], 0.06)
      b.geo('#5c5b5d', new RoundedBoxGeometry(0.5, 0.64, 0.14, 4, 0.065), { pos: [0, 0.86, -0.3], rot: [-0.16, 0, 0] })
      b.geo('#5c5b5d', new RoundedBoxGeometry(0.4, 0.2, 0.13, 4, 0.06), { pos: [0, 1.12, -0.31], rot: [-0.16, 0, 0] })
      for (const s of [-1, 1]) {
        soft(b, '#6b6a6c', [s * 0.3 - 0.035, 0.68, -0.2], [s * 0.3 + 0.035, 0.73, 0.18], 0.022)
        b.bar('#6b6a6c', [s * 0.3, 0.7, 0.14], [s * 0.26, 0.48, 0.12], 0.018)
      }
      b.solid(-0.26, -0.26, 0.26, 0.26)
    })
  })
  b.item('poster', { room, name: 'Poster' }, () => {
    b.box('#141416', [0.491, 1.32, 3.66], [0.497, 2.0, 4.12])
    b.quad('scratchPoster', [0.498, 1.32, 4.12], [0, 0, -0.46], [0, 0.68, 0], { unit: true })
  })
  b.item('bedroom-radiator', { room, name: 'Radiator' }, () => radiator(b, 0.52, 0.62, 3.46, 3.82))
}

// Tube through a list of points.
const tube = (b, mat, points, r = 0.011) => {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
  b.geo(mat, new THREE.TubeGeometry(curve, points.length * 4, r, 8))
}

// Canvas stretched between the side rails: a [z, y] profile extruded across the chair.
function sling(b, mat, profile, half) {
  const line = new THREE.CatmullRomCurve3(profile.map(([z, y]) => new THREE.Vector3(z, y, 0))).getPoints(10)
  const shape = new THREE.Shape()
  line.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y)))
  for (const p of line.reverse()) shape.lineTo(p.x, p.y - 0.008)
  const g = new THREE.ExtrudeGeometry(shape, { depth: half * 2, steps: 6, bevelEnabled: false })
  // Profile runs along z, extrusion along x.
  g.rotateY(-PI / 2)
  b.geo(mat, g, { pos: [half, 0, 0] })
}

const CANVAS = '#34363b'
const FRAME = '#27292d'
// U-shaped tube: down one side from `top`, across at `foot`, up the other side. Ends are [z, y].
function hoop(b, half, top, foot, corner = 0.07) {
  const [dz, dy] = [top[0] - foot[0], top[1] - foot[1]]
  const len = Math.hypot(dz, dy)
  const up = (d) => [foot[0] + (dz * d) / len, foot[1] + (dy * d) / len]
  const side = (s) => [[s * half, len], [s * half, corner * 1.6], [s * half, corner], [s * (half - corner * 0.3), corner * 0.3], [s * (half - corner), 0], [s * (half - corner * 1.6), 0]]
    .map(([x, d]) => { const [z, y] = up(d); return [x, y, z] })
  tube(b, FRAME, [...side(-1), ...side(1).reverse()], 0.01)
}

// Folding camp chair, 55 x 54 x 81 cm with the seat at 39 cm; faces -z.
function campChair(b) {
  sling(b, CANVAS, [[-0.247, 0.396], [-0.08, 0.38], [0.12, 0.376]], 0.225)
  sling(b, CANVAS, [[0.15, 0.4], [0.19, 0.55], [0.243, 0.735]], 0.2)
  hoop(b, 0.245, [-0.045, 0.478], [-0.222, 0.011])
  hoop(b, 0.23, [0.14, 0.375], [0.249, 0.011])
  // Seat rails close into a loop behind the seat; the front bar bows down.
  hoop(b, 0.235, [-0.25, 0.386], [0.2, 0.362], 0.05)
  tube(b, FRAME, [[-0.235, 0.386, -0.247], [-0.14, 0.362, -0.253], [0, 0.35, -0.255], [0.14, 0.362, -0.253], [0.235, 0.386, -0.247]], 0.01)
  tube(b, FRAME, [[-0.21, 0.768, 0.253], [-0.13, 0.785, 0.259], [0, 0.803, 0.265], [0.13, 0.785, 0.259], [0.21, 0.768, 0.253]], 0.01)
  for (const s of [-1, 1]) {
    b.bar(FRAME, [s * 0.21, 0.37, 0.14], [s * 0.21, 0.778, 0.256], 0.011)
    b.bar(FRAME, [s * 0.252, 0.478, 0.075], [s * 0.24, 0.36, 0.14], 0.009)
    b.box(FRAME, [s * 0.25 - 0.009, 0.468, -0.055], [s * 0.25 + 0.009, 0.484, 0.18])
    soft(b, 'maple', [s * 0.26 - 0.015, 0.484, -0.078], [s * 0.26 + 0.015, 0.498, 0.202], 0.006)
  }
}

// The same chair folded: 53 x 73 x 7.5 cm, standing upright with its thickness along z.
function foldedCampChair(b) {
  b.box(CANVAS, [-0.2, 0.3, 0.012], [0.2, 0.65, 0.02])
  b.box(CANVAS, [-0.225, 0.24, -0.014], [0.225, 0.62, -0.006])
  hoop(b, 0.245, [-0.028, 0.6], [-0.022, 0.011])
  hoop(b, 0.23, [0.004, 0.5], [0.004, 0.09])
  hoop(b, 0.235, [-0.01, 0.64], [-0.01, 0.185], 0.05)
  tube(b, FRAME, [[-0.21, 0.688, 0.016], [-0.13, 0.704, 0.016], [0, 0.72, 0.016], [0.13, 0.704, 0.016], [0.21, 0.688, 0.016]], 0.01)
  for (const s of [-1, 1]) {
    b.bar(FRAME, [s * 0.21, 0.27, 0.016], [s * 0.21, 0.698, 0.016], 0.011)
    b.box(FRAME, [s * 0.25 - 0.007, 0.33, -0.034], [s * 0.25 + 0.007, 0.59, -0.02])
    soft(b, 'maple', [s * 0.25 - 0.015, 0.32, -0.048], [s * 0.25 + 0.015, 0.6, -0.034], 0.006)
  }
}

function balcony(b) {
  const room = 'balcony'
  // The rack stands right behind the folded chair, which touches the window frame.
  b.item('balcony-rack', { room, name: 'Storage rack' }, () => b.at(0, 0, -0.115, 0, () => {
    const [x0, x1, z0, z1, top, post] = [0.51, 0.91, 0.56, 1.46, 1.8, 0.038]
    for (const x of [x0, x1 - post]) for (const z of [z0, z1 - post]) b.box('#141416', [x, 0, z], [x + post, top, z + post])
    for (const y of [0.14, 0.42, 0.74, 1.36, 1.79]) {
      b.box('#b3895a', [x0 + 0.012, y - 0.014, z0 + 0.012], [x1 - 0.012, y, z1 - 0.012])
      for (const x of [x0 + 0.004, x1 - 0.016]) b.box('#141416', [x, y - 0.052, z0 + post], [x + 0.012, y + 0.004, z1 - post])
      for (const z of [z0 + 0.004, z1 - 0.016]) b.box('#141416', [x0 + post, y - 0.052, z], [x1 - post, y + 0.004, z + 0.012])
    }
    // Toolbox with an orange lid and grey latches.
    soft(b, '#1c1d1f', [0.585, 0.74, 0.81], [0.835, 0.91, 1.27], 0.015)
    soft(b, '#e4531c', [0.575, 0.905, 0.795], [0.845, 0.965, 1.285], 0.018)
    soft(b, '#1c1d1f', [0.63, 0.96, 0.88], [0.79, 0.98, 1.2], 0.009)
    for (const z of [0.92, 1.16]) soft(b, '#8f9396', [0.835, 0.855, z - 0.032], [0.855, 0.95, z + 0.032], 0.008)
    for (const z of [0.805, 1.245]) b.box('#a6a9ab', [0.8, 0.742, z], [0.84, 0.785, z + 0.03])
    // Drill case with red latches.
    soft(b, '#26272a', [0.6, 1.36, 0.87], [0.85, 1.46, 1.21], 0.02)
    for (const z of [0.93, 1.15]) b.box('#cf3322', [0.845, 1.385, z - 0.014], [0.856, 1.44, z + 0.014])
    b.bar('#17181a', [0.866, 1.43, 0.98], [0.866, 1.43, 1.1], 0.009)
    for (const z of [0.98, 1.1]) b.bar('#17181a', [0.845, 1.43, z], [0.866, 1.43, z], 0.009)
    b.solid(0.49, 0.54, 0.93, 1.48)
  }))
  b.item('camp-chair', { room, name: 'Camp chair' }, () => {
    b.at(1.36, 0, 1.13, -0.16, () => {
      campChair(b)
      b.solid(-0.27, -0.27, 0.27, 0.27)
    })
  })
  b.item('camp-chair-folded', { room, name: 'Folded camp chair' }, () => {
    b.at(0.8, 0, 0.389, PI, () => foldedCampChair(b))
    b.solid(0.53, 0.34, 1.07, 0.45)
  })
  // Boxed-in beams under the ceiling, above the brick.
  b.item('balcony-beams', { room, quiet: true }, () => {
    b.box('#f1f0ec', [0.491, 2.28, 0.3], [0.54, 2.499, 1.499])
    b.box('#f1f0ec', [0.54, 2.32, 1.36], [2.9, 2.499, 1.499])
  })
}

export { soft, rack, radiator, drape, wrinkle, games }

export function buildFurniture(b) {
  kitchen(b)
  toilet(b)
  bath(b)
  hall(b)
  living(b)
  bedroom(b)
  balcony(b)
}
