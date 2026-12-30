import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gamesTop, collectionTop, comicRow, blueBooks, artStack, artBox } from './props.js'
import { soft, swing, slide, drawer, carcass } from './fronts.js'
import { hallWardrobe, bedroomWardrobe } from './insides.js'
import { buildFridge } from './fridge.js'

const PI = Math.PI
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

// Puzzle cube with coloured stickers on five sides.
function twistyCube(b, x, y, z, turn, size = 0.057) {
  const colors = ['#2f9b4a', '#d4562a', '#e0c22b', '#2c56b8', '#c43232', '#f1f1ee']
  b.at(x, y, z, turn, () => {
    const [h, s, gap] = [size / 2, size / 3, 0.0022]
    b.box('#101012', [-h, 0, -h], [h, size, h])
    for (let side = 0; side < 4; side++) b.at(0, 0, 0, (side * PI) / 2, () => {
      for (let i = 0; i < 9; i++) b.quad(colors[(i * 5 + side * 3 + Math.floor(turn * 10)) % 6], [-h + (i % 3) * s + gap, Math.floor(i / 3) * s + gap, h + 0.0006], [s - 2 * gap, 0, 0], [0, s - 2 * gap, 0])
    })
    for (let i = 0; i < 9; i++) b.quad(colors[(i * 7 + Math.floor(turn * 10)) % 6], [-h + (i % 3) * s + gap, size + 0.0006, h - Math.floor(i / 3) * s - gap], [s - 2 * gap, 0, 0], [0, 0, -(s - 2 * gap)])
  })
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

// Light switch with one wide rocker, face towards local +z.
function lightSwitch(b, x, y, z, rotation) {
  b.at(x, y, z, rotation, () => {
    b.box('#f6f6f3', [-0.042, -0.042, 0], [0.042, 0.042, 0.009])
    b.box('#ecece8', [-0.028, -0.028, 0.009], [0.028, 0.028, 0.014])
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
    // Black profile on the open ends of the tiles.
    b.box('#0b0b0c', [9.317, 0.85, 3.488], [9.331, 1.45, 3.509])
    b.box('#0b0b0c', [9.489, 0.85, 0.5], [9.5, 1.45, 0.512])
    // Vent with a straight left side and a round right one, and a blank plate further along.
    const vent = new THREE.Shape()
    vent.moveTo(-0.05, -0.085); vent.lineTo(0, -0.085); vent.absarc(0, 0, 0.085, -PI / 2, PI / 2); vent.lineTo(-0.05, 0.085)
    b.geo('#2a2420', new THREE.ExtrudeGeometry(vent, { depth: 0.006, bevelEnabled: false, curveSegments: 12 }), { pos: [9.948, 2.3, 2.42], rot: [0, -PI / 2, 0] })
    for (let i = 0; i < 9; i++) {
      const y = -0.072 + i * 0.018
      b.box('#5b5049', [9.938, 2.3 + y, 2.375], [9.942, 2.305 + y, 2.42 + Math.sqrt(0.085 ** 2 - y ** 2) - 0.006])
    }
    b.box('#f4f3ef', [9.938, 2.32, 3.03], [9.948, 2.4, 3.11])
  })
  b.item('kitchen-pipes', { room, name: 'Gas pipe' }, () => {
    // White riser; next to the window a branch goes down through a valve and the round meter to the yellow hose.
    b.bar('#e8e6dd', [9.89, 0, 0.725], [9.89, 2.5, 0.725], 0.018, 12)
    b.cyl('#e8e6dd', 9.89, 1.31, 0.725, 0.022, 0.07, { sides: 14 })
    const bend = [[1.93, 0.725], [1.965, 0.71], [1.98, 0.685], [1.975, 0.655], [1.955, 0.638], [1.92, 0.632]]
    for (let i = 1; i < bend.length; i++) b.bar('#e8e6dd', [9.89, ...bend[i - 1]], [9.89, ...bend[i]], 0.014, 10)
    b.bar('#e8e6dd', [9.89, 1.74, 0.632], [9.89, 1.92, 0.632], 0.014, 10)
    b.cyl('#a58a52', 9.89, 1.83, 0.632, 0.02, 0.055, { sides: 6 })
    b.cyl('#8d8c86', 9.89, 1.82, 0.632, 0.017, 0.075, { sides: 12 })
    b.bar('#c98a22', [9.89, 1.858, 0.632], [9.852, 1.858, 0.632], 0.007)
    b.box('#d9982a', [9.846, 1.851, 0.628], [9.853, 1.866, 0.675])
    // Meter: cast body with bolts on its flange and a round glass dial.
    b.box('#b9b6aa', [9.862, 1.625, 0.588], [9.93, 1.735, 0.676])
    b.box('#a5a297', [9.856, 1.722, 0.584], [9.932, 1.742, 0.68])
    for (const z of [0.594, 0.67]) for (const x of [9.866, 9.922]) b.cyl('#6f6e69', x, 1.742, z, 0.006, 0.01, { sides: 6 })
    b.cyl('#c9c7bd', 9.852, 1.655, 0.632, 0.054, 0.03, { rot: [0, 0, PI / 2], sides: 28 })
    b.geo('#8f8e87', new THREE.TorusGeometry(0.05, 0.006, 8, 28), { pos: [9.838, 1.67, 0.632], rot: [0, PI / 2, 0] })
    b.cyl('#ecebe4', 9.837, 1.668, 0.632, 0.046, 0.003, { rot: [0, 0, PI / 2], sides: 28 })
    b.box('#26292c', [9.834, 1.678, 0.604], [9.836, 1.691, 0.66])
    for (const [y, w] of [[1.664, 0.02], [1.652, 0.026]]) b.box('#9a9b9a', [9.834, y, 0.632 - w], [9.8355, y + 0.004, 0.632 + w])
    b.cyl('#8d8c86', 9.89, 1.585, 0.632, 0.017, 0.04, { sides: 6 })
    b.bar('#e8e6dd', [9.89, 1.5, 0.63], [9.89, 1.6, 0.632], 0.013, 10)
    b.bar('#d9c46a', [9.89, 0.9, 0.615], [9.89, 1.5, 0.63], 0.009)
    b.bar('#d9c46a', [9.89, 0.35, 0.58], [9.89, 0.9, 0.615], 0.009)
    b.bar('#d9c46a', [9.89, 0.06, 0.6], [9.89, 0.35, 0.58], 0.009)
    b.bar('#e8e6dd', [7.62, 0, 0.56], [7.62, 2.5, 0.56], 0.02, 12)
    // Five sections between the fridge and the middle of the window.
    radiator(b, 8.25, 8.675, 0.52, 0.62)
  })
  buildFridge(b, room)
  b.item('dining-table', { room, name: 'Dining table' }, () => {
    for (const x of [7.62, 8.355]) for (const z of [1.71, 2.885]) b.box('#e9e8e3', [x, 0, z], [x + 0.055, 0.71, z + 0.055])
    b.box('#e9e8e3', [7.63, 0.62, 1.72], [8.4, 0.72, 2.93])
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
    // Backs against the tablecloth. The first one stands by the doorway and is a smaller obstacle;
    // the last one stands sideways at the wall, clear of the fridge doors.
    chair(b, 7.92, 2.84, PI, 0.1)
    chair(b, 8.24, 2.42, -PI / 2)
    chair(b, 8.24, 1.985, -PI / 2)
    chair(b, 7.83, 1.455, PI / 2)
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
    // One bottle in each corner by the wall.
    for (const [c, cap, z] of [['#b3242c', '#8e1a21', 4.553], ['#1f5fa8', '#f2f0ea', 6.167]]) {
      b.cyl(c, 9.912, 0.58, z, 0.028, 0.17, { sides: 18 })
      b.cyl(cap, 9.912, 0.75, z, 0.015, 0.025, { sides: 12 })
    }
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
    carcass(b, '#f0f0ee', [8.64, 0.08, 4.53], [9.18, 0.78, 4.862], { shelves: [0.35] })
    for (const [side, x, amount] of [['left', 8.64, -1.5], ['right', 9.18, 1.5]]) {
      swing(b, `bath-vanity@${side}`, room, [x, 0, 4.88], amount, () => {
        b.box('#f0f0ee', [Math.min(x, 8.911), 0.082, 4.862], [Math.max(x, 8.909), 0.776, 4.88])
        const h = 8.91 + Math.sign(x - 8.91) * 0.03
        b.bar('#b9bcbe', [h, 0.55, 4.9], [h, 0.66, 4.9], 0.005)
        for (const y of [0.55, 0.66]) b.bar('#b9bcbe', [h, y, 4.88], [h, y, 4.9], 0.004, 6)
      })
    }
    // Trap under the basin, the drain pipe on the left, and cleaning things on both shelves.
    b.bar('#e3e4e2', [8.91, 0.764, 4.7], [8.91, 0.56, 4.7], 0.02, 14)
    b.cyl('#e3e4e2', 8.91, 0.48, 4.7, 0.036, 0.1, { sides: 18 })
    b.bar('#e3e4e2', [8.91, 0.56, 4.7], [8.91, 0.56, 4.54], 0.018, 12)
    b.bar('#eeeeec', [8.7, 0.1, 4.64], [8.7, 0.76, 4.64], 0.032, 16)
    b.box('#c9271f', [9.04, 0.366, 4.68], [9.15, 0.5, 4.8])
    b.box('#e5b52c', [9.035, 0.5, 4.675], [9.155, 0.53, 4.805])
    b.cyl('#a8d6cf', 9.0, 0.366, 4.81, 0.032, 0.11, { sides: 18 })
    soft(b, '#e08fa6', [8.95, 0.366, 4.72], [9.03, 0.45, 4.78], 0.02, undefined, 0)
    b.box('#3f8fc4', [8.82, 0.366, 4.75], [8.93, 0.4, 4.83])
    b.box('#e6e2d6', [8.73, 0.366, 4.76], [8.81, 0.4, 4.84])
    b.cyl('#3f9a5a', 9.08, 0.366, 4.61, 0.03, 0.2, { top: 0.018, sides: 16 })
    b.cyl('#f2f2ee', 8.72, 0.096, 4.76, 0.034, 0.17, { top: 0.018, sides: 18 })
    b.cyl('#d43c32', 8.72, 0.266, 4.76, 0.018, 0.035, { sides: 12 })
    b.cyl('#27418c', 8.95, 0.096, 4.79, 0.04, 0.035, { sides: 20 })
    b.box('#e5b52c', [8.82, 0.096, 4.66], [8.9, 0.2, 4.69])
    b.box('#d2553a', [8.8, 0.096, 4.79], [8.89, 0.112, 4.82])
    for (const [x, y, z] of [[9.06, 0, 4.64], [9.12, 0, 4.73], [9.09, 0.1, 4.68]]) b.cyl('#f4f3ef', x, 0.096 + y, z, 0.046, 0.098, { sides: 22 })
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
    // White cabinet beside the mirror.
    carcass(b, '#f2f2f0', [8.6, 1.18, 4.51], [8.83, 1.98, 4.664], { shelves: [1.44, 1.7] })
    swing(b, 'bath-vanity@cabinet', room, [8.6, 0, 4.68], -1.5, () => {
      b.box('#f2f2f0', [8.601, 1.182, 4.664], [8.829, 1.978, 4.68])
      b.bar('#b9bcbe', [8.81, 1.3, 4.695], [8.81, 1.42, 4.695], 0.006)
      for (const y of [1.3, 1.42]) b.bar('#b9bcbe', [8.81, y, 4.68], [8.81, y, 4.695], 0.004, 6)
    })
    for (const [c, x, y, z, r, h] of [
      ['#e9e6de', 8.67, 1.196, 4.6, 0.028, 0.15], ['#3f78b5', 8.74, 1.196, 4.6, 0.024, 0.17], ['#1d1e20', 8.79, 1.196, 4.61, 0.018, 0.12],
      ['#f0ede4', 8.66, 1.454, 4.6, 0.03, 0.07], ['#d98fa0', 8.73, 1.454, 4.6, 0.026, 0.09], ['#7fae8d', 8.785, 1.454, 4.61, 0.02, 0.14],
      ['#c9cfd2', 8.68, 1.714, 4.6, 0.032, 0.11], ['#e0a23a', 8.76, 1.714, 4.6, 0.022, 0.08],
    ]) b.cyl(c, x, y, z, r, h, { sides: 16 })
    for (const [i, c] of ['#d43c32', '#2f8fd0'].entries()) b.bar(c, [8.67 + i * 0.015, 1.73, 4.6], [8.655 + i * 0.045, 1.9, 4.595], 0.004, 6)
    b.box('#f2f2f0', [8.6, 1.15, 4.51], [9.22, 1.18, 4.69])
    b.box('#f2f2f0', [8.6, 1.98, 4.51], [9.22, 2.01, 4.74])
    b.item('bath-vanity@mirror', { room, quiet: true }, () => b.box('#d8dbd9', [8.83, 1.18, 4.512], [9.2, 1.98, 4.52]))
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
    // Open rounded shelves at the door end, a cabinet behind the mirror in the middle, coat hooks next to the wardrobe.
    const [z1, zf] = [6.31, 5.95]
    const chrome = '#c3c6c8'
    const back = z1 - 0.002
    // Board with a chrome rim: the same outline, drawn a little larger.
    const board = (y, h, draw) => {
      slab(b, 'alder', y, h, (s) => draw(s, 0))
      slab(b, chrome, y + 0.002, h - 0.004, (s) => draw(s, 0.0025))
    }
    // Wavy panel behind the two shelves; the wall shows beside it, under it and behind the intercom.
    const outline = [[6.2, 0.95], [6.35, 0.98], [6.43, 1.05], [6.43, 1.12], [6.33, 1.17], [6.26, 1.25], [6.25, 1.32], [6.31, 1.4], [6.42, 1.46], [6.44, 1.55], [6.44, 1.7], [6.44, 1.85], [6.42, 1.95], [6.34, 2.02]]
    const edge = new THREE.CatmullRomCurve3(outline.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(60)
    // `at` gives a point for every step along the outline and every step across.
    const strip = (columns, at) => {
      const g = new THREE.PlaneGeometry(1, 1, columns, 60)
      for (let row = 0; row <= 60; row++) for (let k = 0; k <= columns; k++) {
        const v = at(edge[60 - row], k / columns)
        g.attributes.position.setXYZ(row * (columns + 1) + k, ...v)
        g.attributes.uv.setXY(row * (columns + 1) + k, v[1], v[0] + v[2])
      }
      g.computeVertexNormals()
      b.geo('alder', g)
    }
    strip(4, (p, t) => [p.x + (6.17 - p.x) * t, p.y, back - 0.014])
    strip(1, (p, t) => [p.x, p.y, back - 0.014 * t])
    for (const y of [1.1, 1.5]) board(y, 0.022, (s, o) => { s.moveTo(6.17, back); s.lineTo(6.45 + o, back); s.bezierCurveTo(6.47 + o, 6.14 - o, 6.38 + o, 6.1 - o, 6.17, 6.1 - o) })
    // The lowest board runs out from under the cabinet, a hand above the floor.
    board(0.06, 0.022, (s, o) => { s.moveTo(6.17, back); s.lineTo(6.45 + o, back); s.lineTo(6.45 + o, 6.06); s.bezierCurveTo(6.45 + o, 5.99 - o, 6.41 + o, 5.96 - o, 6.34, 5.96 - o); s.lineTo(6.17, 5.96 - o) })
    soft(b, '#35b49c', [6.22, 1.522, 6.14], [6.42, 1.61, 6.28], 0.035)
    b.box('#f4f4f0', [6.27, 1.6, 6.17], [6.37, 1.612, 6.24])
    // Intercom with its curly cord, and a key with an orange tag.
    soft(b, '#f0efea', [6.32, 1.19, 6.254], [6.41, 1.42, 6.308], 0.02, undefined, 0)
    soft(b, '#f7f6f2', [6.335, 1.2, 6.224], [6.395, 1.41, 6.264], 0.022, undefined, 0)
    for (let i = 0; i < 9; i++) b.geo('#f0efea', new THREE.TorusGeometry(0.012, 0.003, 6, 12), { pos: [6.37 + 0.018 * Math.sin(i * 0.5), 1.185 - i * 0.006, 6.23 - i * 0.004], rot: [1.2, 0, 0] })
    b.cyl('#e8961f', 6.26, 1.122, 6.17, 0.018, 0.005, { sides: 18 })
    b.box('#a9a294', [6.21, 1.122, 6.165], [6.245, 1.126, 6.175])
    // On the side of the cabinet: a clock with a thermometer and two remotes.
    b.box('#f1f1ee', [6.171, 1.355, 6.165], [6.181, 1.425, 6.245])
    b.box('#30353a', [6.181, 1.363, 6.173], [6.1825, 1.417, 6.237])
    b.box('#f1f1ee', [6.171, 1.17, 6.185], [6.186, 1.31, 6.225])
    for (let i = 0; i < 4; i++) for (const z of [6.195, 6.214]) b.box(i ? '#c9d2c4' : '#e0a23a', [6.186, 1.2 + i * 0.022, z - 0.005], [6.1875, 1.211 + i * 0.022, z + 0.005])
    b.box('#f4f4f1', [6.171, 0.86, 6.18], [6.196, 0.94, 6.24])
    b.box('#f1f1ee', [6.176, 0.89, 6.188], [6.192, 1.05, 6.232])
    b.box('#23282c', [6.192, 0.995, 6.194], [6.1935, 1.04, 6.226])
    b.box('#e0702a', [6.192, 0.975, 6.206], [6.1935, 0.985, 6.216])
    b.at(6.18, 0, zf, PI, () => {
      const steel = (x0, x1, y0, y1) => () => {
        b.bar(chrome, [x0, y0, 0.02], [x1, y1, 0.02], 0.005)
        for (const [x, y] of [[x0, y0], [x1, y1]]) b.bar(chrome, [x, y, 0], [x, y, 0.02], 0.004, 6)
      }
      carcass(b, 'alder', [0, 0.06, -0.36], [0.46, 0.8, -0.018], { shelves: [0.3, 0.61] })
      for (const x of [0, 0.444]) b.box('alder', [x, 0, -0.34], [x + 0.016, 0.06, -0.04])
      swing(b, 'hall-stand@door', room, [0.46, 0, 0], 1.5, () => {
        b.box('alder', [0.001, 0.062, -0.018], [0.459, 0.618, 0], { grain: 'up' })
        steel(0.04, 0.04, 0.44, 0.54)()
      })
      drawer(b, 'hall-stand@drawer', room, 'alder', [0, 0.46], [0.622, 0.798], 0.32, {
        handle: steel(0.17, 0.29, 0.71, 0.71),
        load: (a, c, y) => {
          soft(b, '#1f2126', [a + 0.02, y, -0.28], [a + 0.13, y + 0.05, -0.08], 0.02, undefined, 0)
          b.cyl('#e2571f', a + 0.21, y, -0.12, 0.04, 0.035, { sides: 20 })
          soft(b, '#7a2f2c', [a + 0.15, y, -0.28], [a + 0.29, y + 0.05, -0.19], 0.025, undefined, 0)
          b.box('#d9b13a', [c - 0.1, y, -0.24], [c - 0.03, y + 0.03, -0.12])
        },
      })
      // An extension lead on a teal box and a can above, a router with its cables below.
      b.box('#35a8a0', [0.17, 0.315, -0.3], [0.4, 0.42, -0.08])
      b.box('#e4e3dd', [0.19, 0.42, -0.26], [0.39, 0.455, -0.2])
      for (let i = 0; i < 3; i++) b.cyl('#b9b8b2', 0.23 + i * 0.06, 0.455, -0.23, 0.02, 0.002, { sides: 14 })
      b.cyl('#c8352c', 0.09, 0.315, -0.17, 0.026, 0.14, { sides: 16 })
      b.cyl('#efeee9', 0.09, 0.455, -0.17, 0.018, 0.02, { sides: 14 })
      b.box('#1b1c1f', [0.14, 0.077, -0.28], [0.36, 0.105, -0.12])
      for (const r of [0.04, 0.05, 0.06]) b.geo('#efeeea', new THREE.TorusGeometry(r, 0.004, 6, 24), { pos: [0.27, 0.112 + r * 0.1, -0.18], rot: [PI / 2, 0, 0] })
      // Behind the mirror: the switchboard, hooks with keys and an empty shelf.
      carcass(b, 'alder', [0.01, 0.84, -0.36], [0.45, 1.97, -0.17], { shelves: [1.1, 1.4] })
      for (const [y0, y1] of [[0.857, 1.1], [1.115, 1.4], [1.415, 1.954]]) b.box('#e6e0cf', [0.027, y0, -0.351], [0.433, y1, -0.349])
      b.box('#20252b', [0.18, 1.45, -0.348], [0.42, 1.87, -0.342])
      const row = (x, y, n, red = -1) => {
        for (let i = 0; i < n; i++) {
          b.box('#f0f0ec', [x + i * 0.0175, y, -0.342], [x + 0.0165 + i * 0.0175, y + 0.05, -0.322])
          b.box(i === red ? '#c8302c' : '#3a4048', [x + 0.004 + i * 0.0175, y + 0.018, -0.322], [x + 0.0125 + i * 0.0175, y + 0.034, -0.314])
        }
      }
      row(0.19, 1.79, 12, 0)
      row(0.19, 1.72, 12)
      row(0.33, 1.63, 5)
      row(0.33, 1.56, 5, 1)
      b.box('#c9ccce', [0.19, 1.5, -0.342], [0.315, 1.69, -0.31])
      b.box('#7f8f86', [0.21, 1.635, -0.31], [0.295, 1.67, -0.3085])
      b.box('#8f959a', [0.2, 1.51, -0.31], [0.305, 1.56, -0.306])
      const keys = [['#26272a', 0.15, 1.36], ['#1f2023', 0.33, 1.36], ['#d9b72c', 0.07, 1.25], ['#8f8a3c', 0.13, 1.25], ['#4a9ac4', 0.19, 1.25], ['#4a4d50', 0.29, 1.25], ['#c22b45', 0.35, 1.25]]
      for (const y of [1.36, 1.25]) for (let i = 0; i < 6; i++) b.cyl('#a9a89f', 0.07 + i * 0.06, y + 0.006, -0.345, 0.004, 0.006, { rot: [PI / 2, 0, 0], sides: 8 })
      for (const [color, x, y] of keys) {
        b.geo('#b9bcbe', new THREE.TorusGeometry(0.008, 0.0012, 6, 14), { pos: [x, y - 0.004, -0.342] })
        soft(b, color, [x - 0.01, y - 0.04, -0.347], [x + 0.01, y - 0.012, -0.338], 0.004, undefined, 0)
        for (const s of [-1, 1]) b.box('#b9b3a4', [x + s * 0.008 - 0.003, y - 0.075, -0.345], [x + s * 0.008 + 0.003, y - 0.036, -0.343])
      }
      swing(b, 'hall-stand@mirror', room, [0.45, 0, -0.17], 1.5, () => {
        b.box('alder', [0.011, 0.842, -0.17], [0.449, 1.968, -0.152])
        b.box('#cfd3d2', [0.022, 0.853, -0.152], [0.438, 1.957, -0.149])
        // List of the breakers taped to the inner side.
        b.box('#f1efe8', [0.15, 1.5, -0.1715], [0.3, 1.71, -0.17])
        for (let i = 0; i < 9; i++) b.box('#8d93a8', [0.165, 1.53 + i * 0.018, -0.1722], [0.285 - (i % 3) * 0.02, 1.532 + i * 0.018, -0.1715])
        for (const y of [1.48, 1.7]) b.box('#d9cf5a', [0.12, y, -0.1728], [0.33, y + 0.028, -0.1722])
      })
    })
    // The worktop goes on to the left past the cabinet, over the bare wall with the socket.
    board(0.8, 0.03, (s, o) => { s.moveTo(5.7, back); s.lineTo(6.455 + o, back); s.lineTo(6.455 + o, 6.04); s.bezierCurveTo(6.455 + o, 5.96 - o, 6.41 + o, 5.92 - o, 6.33, 5.92 - o); s.lineTo(5.7, 5.92 - o) })
    // Curved sides of the coat niche, from the bench up to the top board.
    for (const x of [5.046, 5.7]) {
      const side = new THREE.Shape()
      side.moveTo(back, 0.42); side.lineTo(back, 2.02); side.lineTo(6.03, 2.02); side.bezierCurveTo(6.03, 1.82, 6.12, 1.8, 6.12, 1.55)
      side.lineTo(6.12, 0.8); side.bezierCurveTo(6.12, 0.58, 6.08, 0.45, 5.94, 0.42)
      b.geo('alder', new THREE.ExtrudeGeometry(side, { depth: 0.016, bevelEnabled: false, curveSegments: 12 }).rotateY(-PI / 2), { pos: [x, 0, 0], tess: 0.12 })
    }
    // Bench with two doors and nothing inside.
    b.at(5.7, 0, zf, PI, () => {
      carcass(b, 'alder', [0, 0.1, -0.36], [0.67, 0.39, -0.018])
      for (const x of [0, 0.654]) b.box('alder', [x, 0, -0.34], [x + 0.016, 0.1, -0.03])
      for (const [side, x, amount] of [['left', 0, -1.5], ['right', 0.67, 1.5]]) {
        swing(b, `hall-stand@bench-${side}`, room, [x, 0, 0], amount, () => {
          b.box('alder', [Math.min(x, 0.336), 0.102, -0.018], [Math.max(x, 0.334), 0.388, 0])
          const h = 0.335 + Math.sign(x - 0.335) * 0.035
          b.bar(chrome, [h, 0.26, 0.02], [h, 0.35, 0.02], 0.005)
          for (const y of [0.26, 0.35]) b.bar(chrome, [h, y, 0], [h, y, 0.02], 0.004, 6)
        })
      }
      b.box('alder', [0, 0.39, -0.36], [0.67, 0.42, 0.02])
      b.box(chrome, [0, 0.392, 0.02], [0.67, 0.418, 0.022])
      b.box('alder', [0, 0.42, -0.36], [0.67, 0.56, -0.342])
    })
    b.box('alder', [5.03, 1.62, 6.28], [5.7, 1.74, 6.31])
    slab(b, 'alder', 2.02, 0.025, (s) => {
      s.moveTo(5.03, z1); s.lineTo(6.48, z1); s.bezierCurveTo(6.5, 6.1, 6.4, 6.0, 6.2, 6.0); s.lineTo(5.7, 6.04); s.lineTo(5.03, 5.98)
    })
    for (let i = 0; i < 4; i++) b.bar(chrome, [5.15 + i * 0.15, 1.68, 6.28], [5.15 + i * 0.15, 1.66, 6.22], 0.008)
    b.solid(5.0, zf, 6.2, z1)
    b.solid(6.2, 5.96, 6.46, z1)
  })
  b.item('coat', { room, name: 'Coat' }, () => {
    soft(b, '#15161a', [5.14, 0.86, 6.03], [5.46, 1.52, 6.22], 0.08)
    soft(b, '#15161a', [5.2, 1.48, 6.08], [5.4, 1.7, 6.22], 0.07)
    for (const s of [-1, 1]) b.bar('#17181c', [5.3 + s * 0.15, 1.47, 6.12], [5.3 + s * 0.19, 0.95, 6.1], 0.05, 12)
  })
  b.item('hall-wardrobe', { room, name: 'Sliding wardrobe' }, () => {
    const [x0, x1, z0, z1, h] = [3.22, 5.0, 5.78, 6.31, 2.36]
    // Side panels at both ends; the right one stands against the bedroom wall.
    const side = x0 + 0.022
    b.box('alder', [x1 - 0.02, 0, z0 - 0.02], [x1, h, z1])
    b.box('alder', [x0, 0, z0 - 0.028], [side, h - 0.08, z1])
    b.box('alder', [x0, h - 0.08, z0 - 0.03], [x1, h, z1])
    b.box('alder', [x0, 0, z0 - 0.02], [x1, 0.06, z0 + 0.06])
    const w = (x1 - 0.02 - side) / 3
    for (let i = 0; i < 3; i++) {
      const a = side + i * w
      // The mirror runs on the front rail.
      const z = i === 1 ? z0 : z0 + 0.03
      slide(b, `hall-wardrobe@door-${i + 1}`, room, [i === 2 ? -w : w, 0, 0], () => {
        b.box(i === 1 ? 'mirrorBack' : 'alder', [a + 0.02, 0.08, z], [a + w - 0.02, h - 0.1, z + 0.02], { grain: i !== 1 })
        for (const e of [a, a + w - 0.025]) b.box('#c5c8ca', [e, 0.06, z - 0.008], [e + 0.025, h - 0.08, z + 0.02])
      }, 'hall-wardrobe')
    }
    b.at(x1 - 0.02, 0, z1, PI, () => hallWardrobe(b, 'hall-wardrobe', room, x1 - 0.02 - side, 0.06, h - 0.08, z1 - z0 - 0.06))
    b.solid(x0 - 0.02, z0 - 0.02, x1, z1)
  })
  b.item('doormat', { room, name: 'Doormat' }, () => {
    b.box('#39383a', [5.0, 0, 5.3], [6.3, 0.01, 5.85])
    b.box('#39383a', [6.6, 0, 6.2], [7.3, 0.01, 6.5])
  })
  b.item('shoes', { room, name: 'Shoes' }, () => {
    // Clear of the doors of the hall stand.
    for (const x of [5.82, 5.95]) {
      soft(b, '#131314', [x, 0.01, 5.42], [x + 0.1, 0.09, 5.69], 0.04)
      soft(b, '#131314', [x, 0.06, 5.58], [x + 0.1, 0.2, 5.69], 0.04)
    }
  })
  b.item('hall-sockets', { room, quiet: true }, () => {
    // Switches for the WC and the bathroom between their doors, and the living room switch.
    for (const z of [4.52, 4.67]) lightSwitch(b, 8.396, 0.9, z, -PI / 2)
    // Living room switch on the hall stand, left of the mirror.
    lightSwitch(b, 6.33, 0.93, 6.308, PI)
    // Socket under its worktop, with a black charger in it.
    socket(b, 6.33, 0.36, 6.308, PI)
    soft(b, '#17181a', [6.3, 0.325, 6.25], [6.36, 0.39, 6.298], 0.012, undefined, 0)
    // Socket in the corner behind the open bedroom door.
    socket(b, 3.202, 0.3, 4.62, PI / 2)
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
    rack(b, 6.72, 7.38, 0.53, 0.87, [0.06, 0.42, 0.78, 1.12, 1.4, 1.8], 1.82)
    artBox(b, 'games', 12, [6.8, 0.077, 0.68], [7.1, 0.377, 0.75])
    // Boxes standing behind a pile, a penguin in front.
    artBox(b, 'games', 22, [6.76, 0.437, 0.58], [6.98, 0.697, 0.64])
    artBox(b, 'games', 26, [6.9, 0.437, 0.66], [7.13, 0.667, 0.72])
    artStack(b, 'games', [27, 47], 7.12, 7.34, 0.57, 0.8, 0.437, 0.7, gameSize)
    b.geo('#f4f3ee', new THREE.SphereGeometry(0.035, 14, 10), { pos: [6.86, 0.482, 0.79], scale: [0.85, 1.3, 0.8] })
    for (const k of [-1, 1]) b.geo('#17181b', new THREE.SphereGeometry(0.03, 12, 8), { pos: [6.86 + k * 0.026, 0.48, 0.785], scale: [0.35, 1.2, 0.7] })
    b.geo('#17181b', new THREE.SphereGeometry(0.021, 12, 8), { pos: [6.86, 0.53, 0.785] })
    b.geo('#e08a1f', new THREE.ConeGeometry(0.006, 0.018, 8), { pos: [6.86, 0.527, 0.81], rot: [PI / 2, 0, 0] })
    b.cyl('#1d5fc0', 7.02, 0.437, 0.8, 0.04, 0.03)
    b.box('#1b1c22', [6.98, 0.797, 0.6], [7.22, 0.95, 0.76])
    artBox(b, 'games', 14, [7.24, 0.797, 0.66], [7.35, 0.977, 0.72])
    b.cyl('#5a2614', 7.05, 0.797, 0.8, 0.034, 0.1, { top: 0.04, sides: 20 })
    b.cyl('#c98a5a', 7.05, 0.83, 0.8, 0.0375, 0.03, { sides: 20 })
    b.cyl('#dcc39b', 6.84, 0.796, 0.74, 0.045, 0.1)
    for (const x of [-0.03, 0, 0.03]) {
      b.bar('#5d8a4d', [6.84, 0.89, 0.74], [6.84 + x * 1.5, 1.04, 0.74 + x / 2], 0.004, 6)
      b.geo('#e39a8c', new THREE.SphereGeometry(0.022, 10, 8), { pos: [6.84 + x * 1.5, 1.055, 0.74 + x / 2], scale: [1, 1.4, 1] })
    }
    artStack(b, 'games', [32, 33], 6.76, 7.04, 0.57, 0.83, 1.137, 1.36, gameSize)
    artBox(b, 'games', 35, [7.16, 1.137, 0.58], [7.33, 1.377, 0.63])
    soft(b, '#c22a22', [7.1, 1.137, 0.68], [7.25, 1.345, 0.77], 0.05)
    b.box('#f0ece2', [7.11, 1.17, 0.77], [7.24, 1.2, 0.775])
    artStack(b, 'games', [42, 43, 44, 45, 41], 6.76, 6.96, 0.57, 0.83, 1.417, 1.76, gameSize)
    artStack(b, 'games', [36, 34, 31, 39], 6.93, 7.18, 0.57, 0.83, 1.417, 1.76, gameSize)
    artStack(b, 'games', [38, 37, 40], 7.14, 7.35, 0.57, 0.83, 1.417, 1.76, (i) => [gameSize(i)[0], 1])
    // A small instrument case leaning in the corner and a white cat-shaped lamp.
    b.geo('#0d0d0f', new RoundedBoxGeometry(0.2, 0.36, 0.1, 4, 0.045), { pos: [7.2, 2.0, 0.65], rot: [-0.05, 0, 0.06] })
    b.geo('#0d0d0f', new RoundedBoxGeometry(0.11, 0.42, 0.08, 4, 0.035), { pos: [7.185, 2.24, 0.64], rot: [-0.05, 0, 0.06] })
    soft(b, '#efeee9', [7.12, 1.82, 0.77], [7.32, 1.98, 0.8], 0.012, undefined, 0)
    for (const x of [7.145, 7.295]) b.geo('#efeee9', new THREE.ConeGeometry(0.026, 0.05, 4), { pos: [x, 1.99, 0.785] })
    for (const [x, y] of [[7.19, 1.93], [7.24, 1.915]]) b.geo('#1b1b1d', new THREE.TorusGeometry(0.011, 0.0025, 6, 16), { pos: [x, y, 0.801] })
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
    // Two columns: cubes, a map puzzle and party games on the left, bottles and cards on the right.
    for (const y of [0.35, 0.62]) b.box('#141416', [7.06, y - 0.02, 1.27], [7.38, y, 1.29])
    for (const x of [7.06, 7.358]) b.box('#141416', [x, 0, 1.27], [x + 0.022, 0.9, 1.29])
    b.at(7.12, 0, 0.96, -PI / 2, () => artStack(b, 'games', [30, 38, 46], 0, 0.28, -0.22, 0, 0.077, 0.3, (i) => [gameSize(i)[0], 1]))
    b.box('#131418', [7.12, 0.077, 1.32], [7.34, 0.24, 1.56])
    b.box('#d9d8d0', [7.1, 0.367, 0.96], [7.24, 0.42, 1.12])
    b.box('#d9d8d0', [7.11, 0.42, 0.98], [7.23, 0.46, 1.11])
    b.box('#5aa3cf', [7.3, 0.367, 0.96], [7.32, 0.56, 1.2])
    b.box('#d9c46a', [7.298, 0.42, 1.0], [7.3, 0.5, 1.07])
    b.cyl('#cfd9da', 7.2, 0.367, 1.2, 0.04, 0.12, { sides: 20 })
    for (const [i, c] of ['#e9e6de', '#c8302c', '#1d1e22', '#e9e6de'].entries()) b.box(c, [7.11 + (i % 2) * 0.1, 0.367, 1.32 + Math.floor(i / 2) * 0.12], [7.19 + (i % 2) * 0.1, 0.4 + i * 0.006, 1.42 + Math.floor(i / 2) * 0.12])
    b.box('#1f3f78', [7.1, 0.637, 1.4], [7.2, 0.7, 1.6])
    b.cyl('#6fbf2f', 7.25, 0.637, 1.36, 0.032, 0.15, { sides: 20 })
    b.cyl('#1b1c1f', 7.25, 0.787, 1.36, 0.034, 0.06, { sides: 20 })
    b.cyl('#17181b', 7.29, 0.637, 1.47, 0.033, 0.19, { sides: 20 })
    b.cyl('#b9bcbe', 7.29, 0.827, 1.47, 0.02, 0.025, { sides: 16 })
    for (const [x, z, turn] of [[7.16, 0.99, 0.3], [7.25, 1.06, 0.9], [7.15, 1.11, 1.4], [7.24, 1.2, 0.2]]) twistyCube(b, x, 0.637, z, turn)
    b.solid(7.04, 0.9, 7.4, 1.64)
  })
  b.item('tv-stand', { room, name: 'TV stand' }, () => {
    const [x0, z0, z1] = [6.97, 1.7, 3.02]
    for (const z of [z0 + 0.06, z1 - 0.09]) for (const x of [x0 + 0.03, 7.32]) b.box('#151517', [x, 0, z], [x + 0.03, 0.14, z + 0.03])
    b.box('oak', [x0, 0.14, z0], [7.39, 0.16, z1])
    b.box('oak', [x0, 0.5, z0], [7.39, 0.52, z1])
    // Doors at both ends and a drawer under the open niche, all without handles, in a black frame.
    b.at(x0 + 0.005, 0, z0, -PI / 2, () => {
      const [L, black] = [z1 - z0, '#151517']
      for (const [y0, y1] of [[0.139, 0.161], [0.499, 0.521]]) b.box(black, [-0.001, y0, 0], [L + 0.001, y1, 0.007])
      for (const x of [-0.001, 0.36, L - 0.385, L - 0.024]) b.box(black, [x, 0.161, x > 0.1 && x < 1 ? -0.4 : -0.018], [x + 0.025, 0.499, 0.004])
      for (const [side, a, pivot, amount] of [['left', 0.024, 0.026, -1.5], ['right', L - 0.36, L - 0.026, 1.5]]) {
        carcass(b, 'oak', [a, 0.16, -0.415], [a + 0.336, 0.5, -0.018], { shelves: [0.34] })
        swing(b, `tv-stand@${side}`, room, [pivot, 0, 0], amount, () => b.box('oak', [a + 0.002, 0.163, -0.018], [a + 0.334, 0.497, 0]))
      }
      for (const [i, y] of [0.177, 0.238].entries()) b.box('#f4f4f2', [0.06 + i * 0.03, y, -0.3], [0.33, y + 0.059, -0.05])
      b.box('#26272a', [0.09, 0.355, -0.32], [0.27, 0.43, -0.14])
      b.box('#2b2622', [L - 0.27, 0.355, -0.24], [L - 0.13, 0.42, -0.12])
      carcass(b, 'oak', [0.385, 0.16, -0.415], [L - 0.385, 0.32, -0.018])
      drawer(b, 'tv-stand@drawer', room, 'oak', [0.385, L - 0.385], [0.161, 0.312], 0.36, {
        load: (a, c, y) => {
          b.box('#2a2c30', [a + 0.02, y, -0.26], [a + 0.12, y + 0.04, -0.1])
          b.geo('#5fae4a', new THREE.TorusGeometry(0.03, 0.004, 6, 18), { pos: [a + 0.07, y + 0.045, -0.18], rot: [PI / 2, 0, 0] })
          b.box('#17181b', [a + 0.14, y, -0.24], [a + 0.36, y + 0.02, -0.14])
          for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) b.box('#33363b', [a + 0.147 + i * 0.021, y + 0.02, -0.235 + j * 0.023], [a + 0.164 + i * 0.021, y + 0.024, -0.217 + j * 0.023])
          for (const [i, x] of [0.15, 0.22, 0.3].entries()) b.geo(['#efeeea', '#e2c53a', '#efeeea'][i], new THREE.TorusGeometry(0.022, 0.004, 6, 18), { pos: [a + x, y + 0.006, -0.08], rot: [PI / 2, 0, 0] })
          for (let i = 0; i < 2; i++) b.box('#f1f1ee', [c - 0.12 - i * 0.01, y + i * 0.032, -0.24], [c - 0.01, y + 0.03 + i * 0.032, -0.12])
          b.box('#f1f1ee', [c - 0.09, y, -0.1], [c - 0.02, y + 0.04, -0.04])
        },
      })
    })
    b.box('#19140f', [7.3, 0.32, z0 + 0.385], [7.34, 0.5, z1 - 0.385])
    b.box('#35363a', [6.99, 0.52, 2.1], [7.1, 0.57, 2.62])
    b.solid(x0, z0, 7.4, z1)
  })
  b.item('playstation', { room, name: 'PlayStation' }, () => {
    // Lying flat in the open niche: white covers around a black core, front towards the room.
    const [x0, x1, z0, z1, y] = [7.0, 7.26, 2.1, 2.45, 0.322]
    b.box('#111114', [x0 + 0.02, y + 0.012, z0 + 0.01], [x1, y + 0.09, z1 - 0.01])
    soft(b, '#f1f1ef', [x0, y, z0], [x1, y + 0.03, z1], 0.012)
    soft(b, '#f1f1ef', [x0, y + 0.075, z0], [x1, y + 0.105, z1], 0.012)
    b.box('#2c6fe0', [x0 + 0.015, y + 0.03, z0 + 0.05], [x0 + 0.017, y + 0.034, z1 - 0.05])
    b.box('#1b1b1e', [x0 - 0.002, y + 0.045, z0 + 0.06], [x0 + 0.002, y + 0.06, z0 + 0.12])
    // Controller standing in its charger next to the console.
    b.at(7.05, y, 2.545, -PI / 2, () => {
      b.box('#1b1b1e', [-0.03, 0, -0.04], [0.03, 0.012, 0.03])
      b.box('#e9e9e6', [-0.012, 0.01, -0.02], [0.012, 0.05, 0])
      for (const s of [-1, 1]) {
        b.geo('#f1f1ef', new THREE.CapsuleGeometry(0.016, 0.055, 6, 14), { pos: [s * 0.054, 0.055, 0], rot: [0, 0, s * 0.25] })
        b.cyl('#17171a', s * 0.024, 0.07, 0.021, 0.0095, 0.01, { rot: [PI / 2, 0, 0], sides: 16 })
      }
      soft(b, '#f1f1ef', [-0.056, 0.062, -0.016], [0.056, 0.112, 0.016], 0.014, undefined, 0)
      soft(b, '#17171a', [-0.03, 0.056, -0.012], [0.03, 0.09, 0.0185], 0.008, undefined, 0)
      b.box('#e6e6e4', [-0.024, 0.088, 0.016], [0.024, 0.108, 0.0175])
    })
  })
  b.item('tv', { room, name: 'TV' }, () => {
    b.box('#0a0a0b', [7.2, 0.6, 1.74], [7.235, 1.31, 2.98])
    b.quad('gloss', [7.198, 0.61, 1.75], [0, 0, 1.22], [0, 0.69, 0])
    b.box('#0a0a0b', [7.16, 0.52, 2.2], [7.3, 0.6, 2.52])
  })
  b.item('tv-fireplace', { room, name: 'Fireplace on the TV' }, () => {
    b.quad('glow:fireplace', [7.197, 0.61, 1.75], [0, 0, 1.22], [0, 0.69, 0], { unit: true })
  })
  b.item('xmas-tree', { room, name: 'New Year tree' }, () => b.at(6.24, 0.762, 0.765, 0, () => {
    // Tree on the folded table by the window, with a warm garland, gold and silver tinsel and a star.
    for (const a of [0, PI / 3, (2 * PI) / 3]) b.bar('#1c3a24', [-0.09 * Math.cos(a), 0.008, -0.09 * Math.sin(a)], [0.09 * Math.cos(a), 0.008, 0.09 * Math.sin(a)], 0.006, 8)
    b.cyl('#4a3524', 0, 0, 0, 0.012, 0.1, { sides: 8 })
    const tiers = [[0.155, 0.28, 0.05], [0.135, 0.26, 0.2], [0.105, 0.23, 0.34], [0.07, 0.2, 0.48]]
    for (const [r, h, y] of tiers) b.geo('#1f4a2c', new THREE.CylinderGeometry(0.004, r, h, 14, 2), { pos: [0, y + h / 2, 0] })
    const radius = (y) => { const t = tiers.filter(([, h, y0]) => y >= y0 && y <= y0 + h).at(-1) ?? tiers[0]; return t[0] * (1 - (y - t[2]) / t[1]) }
    for (const [color, turn, from] of [['#c79a2e', 0, 0.1], ['#b9bfc2', 2.2, 0.17]]) {
      const line = Array.from({ length: 30 }, (_, i) => { const t = i / 29; const r = 0.15 * (1 - t) + 0.022; return new THREE.Vector3(Math.cos(turn + t * 17) * r, from + t * 0.46, Math.sin(turn + t * 17) * r) })
      b.geo(color, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 110, 0.0085, 5))
    }
    for (let i = 0; i < 34; i++) {
      const y = 0.08 + (i / 34) * 0.54
      const a = (i / 34) * PI * 10
      const r = radius(y) + 0.008
      b.geo('glow:bulbs', new THREE.SphereGeometry(0.008, 8, 6), { pos: [Math.cos(a) * r, y, Math.sin(a) * r] })
    }
    for (const [i, color] of ['#c8302c', '#d9b13a', '#2f5fb5', '#c8302c', '#d9b13a', '#e6e6e6'].entries()) {
      const [a, y] = [i * 2.3 + 0.5, 0.13 + i * 0.075]
      const r = radius(y) + 0.008
      b.geo(color, new THREE.SphereGeometry(0.018, 12, 8), { pos: [Math.cos(a) * r, y - 0.015, Math.sin(a) * r] })
    }
    b.geo('glow:bulbs', new THREE.OctahedronGeometry(0.032), { pos: [0, 0.7, 0], scale: [1, 1, 0.4] })
  }))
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
    const shelves = [[3.12, 0.077, 0.3, [5, 11, 9]], [3.46, 0.077, 0.3, [2, 25]], [3.12, 0.337, 0.53, [31, 35, 33]], [3.46, 0.337, 0.53, [0, 1]]]
    for (const [z, y0, y1, ids] of shelves) b.at(7.1, 0, z, -PI / 2, () => artStack(b, 'games', ids, 0, 0.29, -0.25, 0, y0, y1, gameSize))
    b.at(7.1, 0, 3.12, -PI / 2, () => {
      artStack(b, 'games', [18], 0, 0.28, -0.25, 0, 0.567, 0.65, () => [0.055, 1])
      artBox(b, 'games', 28, [0.12, 0.622, -0.12], [0.3, 0.82, -0.07])
      artBox(b, 'games', 19, [0.03, 0.622, -0.06], [0.2, 0.84, -0.01])
    })
    for (const [x, z, turn] of [[7.15, 3.5, 0.2], [7.25, 3.56, 1.1], [7.14, 3.63, 0.7], [7.24, 3.7, 0.4]]) twistyCube(b, x, 0.567, z, turn)
    b.solid(7.04, 3.06, 7.4, 3.84)

    rack(b, 6.66, 7.38, 4.0, 4.33, [0.06, 0.4, 0.76, 1.14, 1.5, 1.86], 1.88)
    const levels = [[0.078, 0.36], [0.418, 0.72], [0.778, 1.1], [1.158, 1.46], [1.518, 1.82]]
    // Unmatched sets by the open side of the shelf, read from the top down; the other games stand behind them.
    levels.slice().reverse().forEach(([y0, y1], k) => {
      b.at(7.0, 0, 4.03, PI, () => artStack(b, 'unmatched', UNMATCHED.slice(k * 5, k * 5 + 5), 0, 0.29, -0.24, 0, y0, y1, () => [0.0555, 1], true))
      b.at(7.34, 0, 4.03, PI, () => artStack(b, 'games', [[6, 13, 10, 3], [15, 16, 17, 24], [20, 7, 8], [36, 27, 32], [39, 40, 34]][k], 0, 0.29, -0.24, 0, y0, y1, gameSize))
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
      b.geo('#131315', new RoundedBoxGeometry(0.17, 0.3, 0.1, 4, 0.045), { pos: [0, 1.24, -0.115], rot: tilt })
      // Closed soft case: front pocket, zip and a red label.
      b.geo('#19191c', new RoundedBoxGeometry(0.27, 0.3, 0.05, 4, 0.024), { pos: [0, 0.36, 0.08], rot: tilt })
      b.geo('#2b2b2f', new THREE.BoxGeometry(0.2, 0.004, 0.004), { pos: [0, 0.47, 0.092], rot: tilt })
      b.geo('#d2445a', new THREE.BoxGeometry(0.075, 0.028, 0.004), { pos: [0, 1.14, -0.045], rot: tilt })
      b.geo('#f1e9ea', new THREE.BoxGeometry(0.05, 0.006, 0.005), { pos: [0, 1.139, -0.0445], rot: tilt })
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
    b.solid(6.17, 4.0, 6.44, 4.35)
  })
  b.item('living-sockets', { room, quiet: true }, () => {
    socket(b, 5.95, 0.28, 4.346, PI)
    lightSwitch(b, 5.95, 0.95, 4.348, PI)
  })
}

// Wardrobe with three sliding frosted doors. Local: length along +x, doors face +z, back at z = -0.59.
function wardrobe(b, id, L, h = 2.44) {
  const D = 0.59
  // Sides and top stand out in front of the doors.
  b.box('maple', [0, 0, -D], [0.022, h, 0.025])
  b.box('maple', [L - 0.022, 0, -D], [L, h, 0.025])
  b.box('maple', [0.022, h - 0.07, -D], [L - 0.022, h, 0.02])
  b.box('maple', [0, 0, -D], [L, 0.05, 0])
  const w = (L - 0.04) / 3
  for (let i = 0; i < 3; i++) {
    const x = 0.02 + i * w
    // The middle door runs on the front rail; the outer ones reach a little behind it.
    const z = i === 1 ? -0.015 : -0.045
    slide(b, `${id}@door-${i + 1}`, 'bedroom', [i === 2 ? -w : w, 0, 0], () => {
      b.box('frosted', [x - (i === 2 ? 0.03 : 0), 0.06, z - 0.012], [x + w + (i === 0 ? 0.03 : 0), h - 0.08, z], { grain: false })
      // Printed glass: a climbing plant on the outer doors, facing each other, and butterflies on the middle one.
      b.quad(i === 1 ? 'butterflies' : 'vine', [x + 0.025, 0.1, z + 0.0008], [w - 0.05, 0, 0], [0, h - 0.22, 0], { region: i ? [0, 0, 1, 1] : [1, 0, 0, 1] })
      for (const e of [x, x + w - 0.025]) b.box('#c9cccd', [e, 0.06, z - 0.014], [e + 0.025, h - 0.07, z + 0.012])
      for (const [y0, y1] of [[0.06, 0.1], [h - 0.12, h - 0.08]]) b.box('#c9cccd', [x, y0, z - 0.014], [x + w, y1, z + 0.01])
    }, id)
  }
  bedroomWardrobe(b, id, 'bedroom', 0.02, L - 0.02, 0.05, h - 0.07, -D + 0.002, -0.07)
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
  b.item('bedroom-wardrobe', { room, name: 'Bedroom wardrobe' }, () => b.at(2.5, 0, 1.81, -PI / 2, () => wardrobe(b, 'bedroom-wardrobe', 2.69)))
  b.item('old-bedroom-wardrobe', { room, name: 'Wardrobe' }, () => b.at(2.89, 0, 5.72, PI, () => wardrobe(b, 'old-bedroom-wardrobe', 2.4)))
  b.item('desk', { room, name: 'Corner desk with shelves' }, () => {
    const [X, Z] = [0.49, 1.81]
    const corner = (wide, reach, southEnd) => (s) => {
      s.moveTo(X, Z); s.lineTo(X + reach, Z); s.lineTo(X + reach, Z + wide * 0.8)
      s.bezierCurveTo(X + reach - 0.25, Z + wide, X + wide + 0.2, Z + wide + 0.05, X + wide + 0.02, Z + wide + 0.35)
      s.bezierCurveTo(X + wide, Z + southEnd - 0.1, X + wide - 0.02, Z + southEnd, X + wide - 0.15, Z + southEnd); s.lineTo(X, Z + southEnd)
    }
    slab(b, 'maple', 0.735, 0.028, corner(0.62, 1.15, 1.6))
    // Cabinet under the desk: a drawer over a door.
    b.at(X + 0.52, 0, Z + 1.54, PI / 2, () => {
      const steel = (a, c) => {
        b.bar('#b9bcbe', [...a, 0.02], [...c, 0.02], 0.005)
        for (const p of [a, c]) b.bar('#b9bcbe', [...p, 0], [...p, 0.02], 0.004, 6)
      }
      carcass(b, 'maple', [0, 0, -0.48], [0.46, 0.735, -0.018], { shelves: [0.32, 0.59] })
      swing(b, 'desk@door', room, [0, 0, 0], -1.5, () => {
        b.box('maple', [0.002, 0.02, -0.018], [0.458, 0.6, 0], { grain: 'up' })
        steel([0.42, 0.45], [0.42, 0.55])
      })
      drawer(b, 'desk@drawer', room, 'maple', [0, 0.46], [0.603, 0.733], 0.42, {
        handle: () => steel([0.17, 0.67], [0.29, 0.67]),
        load: (a, c, y) => {
          soft(b, '#3a3d42', [a + 0.09, y, -0.34], [a + 0.18, y + 0.055, -0.15], 0.02, undefined, 0)
          b.box('#f1efe9', [a + 0.02, y, -0.33], [a + 0.075, y + 0.06, -0.2])
          soft(b, '#17181b', [a + 0.015, y, -0.17], [a + 0.075, y + 0.05, -0.03], 0.02, undefined, 0)
          b.bar('#2fb3bd', [a + 0.13, y + 0.031, -0.14], [a + 0.15, y + 0.031, -0.03], 0.03, 18)
          b.box('#e9e4da', [a + 0.24, y, -0.38], [a + 0.33, y + 0.04, -0.28])
          b.box('#c8352c', [a + 0.25, y + 0.04, -0.37], [a + 0.32, y + 0.06, -0.3])
          soft(b, '#dfe6e6', [a + 0.21, y, -0.25], [c - 0.02, y + 0.035, -0.05], 0.015, undefined, 0)
          b.box('#d98fa0', [a + 0.24, y + 0.035, -0.2], [a + 0.29, y + 0.042, -0.12])
        },
      })
      const piles = [['#7a1f24', '#e8e4da', '#8f2a2c', '#1f2126', '#e8e4da', '#2c2f36', '#5c1a20', '#d9d2c0'], ['#23242c', '#3f5a73', '#e8e4da']]
      for (const [k, y] of [0.334, 0.017].entries()) piles[k].forEach((color, i) => b.box(color, [0.1 + ((i * 7) % 3) * 0.012, y + i * 0.026, -0.38], [0.36 + ((i * 5) % 4) * 0.012, y + 0.024 + i * 0.026, -0.07]))
    })
    // Three double sockets under the desk.
    for (const y of [0.32, 0.42, 0.52]) socket(b, X + 0.002, y, 2.62, PI / 2, 2)
    b.box('maple', [X + 1.09, 0, Z + 0.03], [X + 1.11, 0.735, Z + 0.48])
    b.solid(X, Z, X + 0.62, Z + 1.6)
    b.solid(X, Z, X + 1.15, Z + 0.5)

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
      laptop(b, room)
      soft(b, '#232427', [0.27, 0.004, 0.0], [0.33, 0.035, 0.1], 0.016)
    })
    headphones(b, 0.69, 3.13)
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
  b.item('bedroom-sockets', { room, quiet: true }, () => {
    // On the piece of wall between the wardrobe and the door.
    lightSwitch(b, 3.088, 0.95, 4.65, -PI / 2)
    socket(b, 3.088, 0.3, 4.65, -PI / 2)
  })
  b.item('poster', { room, name: 'Poster' }, () => {
    b.box('#141416', [0.491, 1.32, 3.66], [0.497, 2.0, 4.12])
    b.quad('scratchPoster', [0.498, 1.32, 4.12], [0, 0, -0.46], [0, 0.68, 0], { unit: true })
  })
  b.item('bedroom-radiator', { room, name: 'Radiator' }, () => radiator(b, 0.52, 0.62, 3.46, 3.82))
}

// Headphones on a hook clamped to the desk post right under the shelf; the cable hangs down along the post.
function headphones(b, x, z) {
  const black = '#161618'
  b.cyl(black, x, 1.152, z, 0.022, 0.034, { sides: 20 })
  b.bar(black, [x + 0.015, 1.168, z], [x + 0.085, 1.168, z], 0.006, 10)
  b.bar(black, [x + 0.085, 1.168, z], [x + 0.088, 1.184, z], 0.006, 10)
  const [cx, cy, r] = [x + 0.055, 1.078, 0.084]
  b.geo(black, new THREE.TorusGeometry(r, 0.009, 10, 32, PI), { pos: [cx, cy, z], rot: [0, PI / 2, 0], scale: [1, 1, 1.5] })
  b.geo('#2a2a2d', new THREE.TorusGeometry(r - 0.011, 0.005, 8, 28, PI * 0.8), { pos: [cx, cy, z], rot: [PI * 0.1, PI / 2, 0], scale: [1, 1, 2] })
  for (const s of [-1, 1]) {
    b.bar('#a82a2a', [cx, cy, z + s * r], [cx, cy - 0.045, z + s * (r - 0.006)], 0.004, 8)
    b.geo(black, new THREE.CylinderGeometry(0.041, 0.037, 0.026, 28), { pos: [cx, cy - 0.055, z + s * (r - 0.012)], rot: [s * (PI / 2 - 0.12), 0, 0] })
    b.geo('#222225', new THREE.TorusGeometry(0.029, 0.012, 10, 28), { pos: [cx, cy - 0.055, z + s * (r - 0.034)], rot: [s * 0.12, 0, 0] })
  }
  tube(b, black, [[cx, cy - 0.09, z + r - 0.012], [cx - 0.01, 0.9, z + 0.06], [cx - 0.02, 0.81, z + 0.03], [cx - 0.035, 0.85, z + 0.015], [x + 0.016, 0.95, z + 0.01], [x + 0.016, 0.8, z + 0.008], [x + 0.02, 0.767, z - 0.03], [x - 0.02, 0.767, z - 0.2]], 0.0028)
}

// Laptop, 31 x 22 cm, standing open; a tap folds the lid down and shows the logo on it.
function laptop(b, room) {
  const [w, d, y, hinge, lean] = [0.155, 0.11, 0.004, -0.1, 0.28]
  const metal = '#6a6d71'
  soft(b, metal, [-w, y, hinge], [w, y + 0.011, hinge + 2 * d], 0.005, undefined, 0)
  b.box('#141517', [-0.137, y + 0.011, hinge + 0.022], [0.137, y + 0.0113, hinge + 0.122])
  for (let row = 0; row < 6; row++) {
    const z = hinge + 0.024 + row * 0.0163
    const keys = row === 5 ? [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1, 1] : Array(14).fill(1)
    const unit = 0.27 / keys.reduce((a, c) => a + c)
    let x = -0.135
    for (const k of keys) {
      b.box('#26282b', [x + 0.0012, y + 0.0113, z], [x + k * unit - 0.0012, y + 0.0122, z + 0.0142])
      x += k * unit
    }
  }
  b.box('#5e6165', [-0.066, y + 0.011, hinge + 0.133], [0.066, y + 0.0112, hinge + 0.21])
  const axis = new THREE.Vector3(1, 0, 0).transformDirection(b.matrix).toArray()
  const front = new THREE.Vector3(0, Math.sin(lean), Math.cos(lean)).transformDirection(b.matrix).toArray()
  const pivot = new THREE.Vector3(0, y + 0.0125, hinge + 0.003).applyMatrix4(b.matrix).toArray()
  b.item('workstation@lid', { room, quiet: true, move: { pivot, axis, amount: PI / 2 + lean, front } }, () => {
    // Parts of the lid in its own plane: x across, up from the hinge, out towards the viewer.
    const at = (x, up, out) => ({ pos: [x, y + 0.0125 + up * Math.cos(lean) + out * Math.sin(lean), hinge + 0.003 - up * Math.sin(lean) + out * Math.cos(lean)], rot: [-lean, 0, 0] })
    b.geo(metal, new RoundedBoxGeometry(2 * w, 2 * d - 0.004, 0.005, 3, 0.0022), { ...at(0, d, -0.0025), tess: 0 })
    b.geo('#0b0b0d', new THREE.PlaneGeometry(0.302, 0.208), at(0, d, 0.0003))
    b.geo('glow:screen', new THREE.PlaneGeometry(0.29, 0.186), at(0, d + 0.004, 0.0006))
    b.geo('#0b0b0d', new THREE.PlaneGeometry(0.034, 0.006), at(0, d + 0.094, 0.0009))
    // Apple with a bite and a leaf, on the outside.
    const apple = new THREE.Shape()
    apple.moveTo(0, 0.62)
    apple.bezierCurveTo(0.2, 0.62, 0.32, 0.76, 0.52, 0.74)
    apple.bezierCurveTo(0.7, 0.72, 0.82, 0.62, 0.88, 0.52)
    apple.bezierCurveTo(0.58, 0.34, 0.6, -0.12, 0.96, -0.28)
    apple.bezierCurveTo(0.84, -0.62, 0.62, -0.98, 0.38, -0.98)
    apple.bezierCurveTo(0.22, -0.98, 0.16, -0.88, 0, -0.88)
    apple.bezierCurveTo(-0.16, -0.88, -0.22, -0.98, -0.38, -0.98)
    apple.bezierCurveTo(-0.72, -0.98, -1.0, -0.36, -0.94, 0.12)
    apple.bezierCurveTo(-0.9, 0.52, -0.64, 0.75, -0.36, 0.74)
    apple.bezierCurveTo(-0.22, 0.73, -0.12, 0.62, 0, 0.62)
    const leaf = new THREE.Shape()
    leaf.moveTo(0, 0.78); leaf.bezierCurveTo(0, 1.04, 0.2, 1.22, 0.42, 1.24); leaf.bezierCurveTo(0.43, 1.0, 0.26, 0.78, 0, 0.78)
    // The lid falls forward, so seen from above the logo stands upright for whoever faces the lid from behind.
    for (const shape of [apple, leaf]) {
      const { pos } = at(0, d, -0.0053)
      b.geo('#17181a', new THREE.ShapeGeometry(shape, 10).scale(0.021, 0.021, 1), { pos, rot: [-lean, PI, 0], tess: 0 })
    }
  })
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
  b.item('balcony-sockets', { room, quiet: true }, () => {
    // In the corner to the left of the living room door, on the bedroom wall, and four sockets low behind the rack.
    lightSwitch(b, 2.74, 0.95, 1.498, PI)
    socket(b, 2.74, 0.3, 1.498, PI)
    socket(b, 0.72, 0.3, 1.498, PI, 4)
  })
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
