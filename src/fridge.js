import * as THREE from 'three'
import { mark } from './appliances.js'

const LINER = '#e9edef'
const TRIM = '#d3dadd'
// 600 x 660 x 1860 mm.
const TALL = 1.86
const SHELVES = [1.0, 1.21, 1.43, 1.63]

const ball = (b, mat, x, y, z, r, scale = [1, 1, 1]) => b.geo(mat, new THREE.SphereGeometry(r, 14, 10), { pos: [x, y + r * scale[1], z], scale })
const jar = (b, mat, lid, x, y, z, r, h) => {
  b.cyl(mat, x, y, z, r, h, { sides: 16 })
  b.cyl(lid, x, y + h, z, r * 1.02, 0.014, { sides: 16 })
}
const bottle = (b, mat, cap, x, y, z, r, h) => {
  b.cyl(mat, x, y, z, r, h * 0.66, { sides: 16 })
  b.cyl(mat, x, y + h * 0.66, z, r, h * 0.2, { top: r * 0.38, sides: 16 })
  b.cyl(cap, x, y + h * 0.86, z, r * 0.42, h * 0.14, { sides: 12 })
}
const carton = (b, mat, band, x, y, z, w, h) => {
  b.box(mat, [x - w / 2, y, z - w / 2], [x + w / 2, y + h, z + w / 2])
  b.box(band, [x - w / 2 - 0.001, y + h * 0.35, z - w / 2 - 0.001], [x + w / 2 + 0.001, y + h * 0.62, z + w / 2 + 0.001])
}
const tub = (b, mat, lid, x0, z0, x1, z1, y, h) => {
  b.box(mat, [x0, y, z0], [x1, y + h, z1])
  b.box(lid, [x0 - 0.004, y + h, z0 - 0.004], [x1 + 0.004, y + h + 0.012, z1 + 0.004])
}

function food(b) {
  // Vegetable drawer behind a clear front.
  const y = 0.812
  for (const [x, z, r] of [[8.0, 0.73, 0.036], [7.99, 0.81, 0.034], [7.92, 0.77, 0.036], [7.98, 0.77, 0.033]]) ball(b, '#c8321f', x, r === 0.033 ? y + 0.05 : y, z, r, [1, 0.88, 1])
  ball(b, '#6f9f3a', 7.95, y, 0.93, 0.07, [1, 0.9, 1])
  for (const [k, z] of [1.02, 1.055, 1.09].entries()) b.bar('#3f6b2c', [7.8, y + 0.022 + 0.004 * k, z], [8.03, y + 0.022, z], 0.019, 10)
  for (const z of [1.03, 1.065]) b.bar('#d9742a', [7.82, y + 0.062, z], [8.02, y + 0.06, z], 0.015, 10)
  for (const [x, z, c] of [[7.99, 1.13, '#e0b52e'], [7.9, 1.13, '#b9352a']]) ball(b, c, x, y, z, 0.036, [1, 1.1, 1])

  // Pot of soup, a bowl and a box with leftovers.
  let s = SHELVES[0] + 0.007
  b.cyl('#a9adb0', 7.93, s, 0.8, 0.105, 0.125, { sides: 28 })
  b.cyl('#c3c6c8', 7.93, s + 0.125, 0.8, 0.108, 0.012, { top: 0.05, sides: 28 })
  b.cyl('#26272a', 7.93, s + 0.137, 0.8, 0.014, 0.022, { sides: 12 })
  tub(b, '#dfa15a', '#3d7fb0', 7.86, 0.95, 8.05, 1.14, s, 0.07)
  tub(b, '#b7c98a', '#3d7fb0', 7.88, 0.965, 8.04, 1.125, s + 0.083, 0.055)

  // Cheese, sausage, butter and cottage cheese.
  s = SHELVES[1] + 0.007
  b.box('#e6b93c', [7.88, s, 0.69], [8.05, s + 0.07, 0.79])
  b.box('#f0d684', [7.9, s + 0.07, 0.7], [8.02, s + 0.1, 0.78])
  for (const [k, z] of [0.84, 0.885, 0.93].entries()) b.bar('#a8452f', [7.82, s + 0.021, z], [8.05, s + 0.021, z + 0.004 * k], 0.02, 12)
  for (const z of [0.862, 0.907]) b.bar('#a8452f', [7.84, s + 0.056, z], [8.04, s + 0.056, z], 0.02, 12)
  b.cyl('#f4f4f0', 7.99, s, 1.02, 0.045, 0.075, { top: 0.052, sides: 20 })
  b.cyl('#3f78b5', 7.99, s + 0.075, 1.02, 0.054, 0.008, { sides: 20 })
  tub(b, '#f3e3a4', '#e9e6da', 7.93, 1.09, 8.05, 1.165, s, 0.05)

  // Yoghurts in two rows and jars of pickles.
  s = SHELVES[2] + 0.007
  for (const x of [7.92, 8.02]) for (const [k, z] of [0.71, 0.785, 0.86].entries()) {
    b.cyl(['#e58fa6', '#f1efe8', '#8fb3d9'][k], x, s, z, 0.026, 0.07, { top: 0.033, sides: 14 })
    b.cyl('#d8dcde', x, s + 0.07, z, 0.034, 0.004, { sides: 14 })
  }
  jar(b, '#7d8f3c', '#c9a43a', 7.99, s, 0.96, 0.045, 0.14)
  jar(b, '#b23a28', '#f0f0ec', 7.99, s, 1.06, 0.04, 0.12)
  jar(b, '#8a4b7a', '#c9a43a', 7.98, s, 1.14, 0.034, 0.1)

  // Cans and a cake on the top shelf.
  s = SHELVES[3] + 0.007
  for (const x of [7.94, 8.03]) for (const [k, z] of [0.705, 0.775, 0.845].entries()) {
    b.cyl(['#c2282d', '#2f7d4f', '#d9a32c'][k], x, s, z, 0.031, 0.115, { sides: 16 })
    b.cyl('#c6cacc', x, s + 0.115, z, 0.028, 0.005, { sides: 16 })
  }
  b.cyl('#f4f4f0', 7.95, s, 1.03, 0.115, 0.008, { sides: 28 })
  b.cyl('#6b3d26', 7.95, s + 0.008, 1.03, 0.095, 0.07, { sides: 28 })
  b.cyl('#f2e8da', 7.95, s + 0.078, 1.03, 0.095, 0.012, { sides: 28 })
  for (let k = 0; k < 6; k++) ball(b, '#c22b34', 7.95 + 0.065 * Math.cos(k * 1.047), s + 0.088, 1.03 + 0.065 * Math.sin(k * 1.047), 0.013)
}

function frozen(b) {
  // Three baskets with low fronts, so the food can be seen.
  const bag = (mat, x, y, z, w, h, d) => b.geo(mat, new THREE.SphereGeometry(0.5, 14, 10), { pos: [x, y + h / 2, z], scale: [w, h, d] })
  for (const [i, y] of [0.1, 0.31, 0.52].entries()) {
    b.box(TRIM, [7.66, y, 0.675], [8.14, y + 0.008, 1.165])
    b.box(TRIM, [8.13, y + 0.008, 0.675], [8.14, y + 0.085, 1.165])
    for (const z of [0.675, 1.159]) b.box(TRIM, [7.66, y + 0.008, z], [8.13, y + 0.085, z + 0.006])
    b.box('#8fa3ad', [8.14, y + 0.05, 0.84], [8.146, y + 0.066, 1.0])
    const f = y + 0.008
    if (i === 0) {
      tub(b, '#a5473a', '#f0eee6', 7.88, 0.7, 8.1, 0.87, f, 0.12)
      bag('#d9dfe2', 7.99, f, 1.02, 0.2, 0.13, 0.24)
    } else if (i === 1) {
      bag('#4f8f45', 8.0, f, 0.79, 0.2, 0.14, 0.2)
      bag('#7a2d4a', 8.0, f, 1.0, 0.2, 0.13, 0.17)
      bag('#d98436', 7.99, f, 1.115, 0.18, 0.15, 0.09)
    } else {
      tub(b, '#efe3c4', '#5b3a29', 7.93, 0.7, 8.1, 0.86, f, 0.1)
      tub(b, '#dbe9ef', '#4d8fb8', 7.93, 0.89, 8.1, 1.02, f, 0.09)
      for (const z of [1.06, 1.1, 1.14]) b.box('#e7d9b0', [7.95, f, z - 0.015], [8.1, f + 0.12, z + 0.015])
    }
  }
}

function doorBins(b) {
  const bins = [[0.83, 0.09], [1.17, 0.06], [1.4, 0.06], [1.62, 0.05]]
  for (const [y, h] of bins) {
    b.box(TRIM, [8.1, y, 0.69], [8.194, y + 0.008, 1.15])
    b.box(TRIM, [8.1, y + 0.008, 0.69], [8.105, y + h, 1.15])
    for (const z of [0.69, 1.145]) b.box(TRIM, [8.105, y + 0.008, z], [8.194, y + h, z + 0.005])
  }
  let y = bins[0][0] + 0.008
  carton(b, '#f3f4f2', '#3f78b5', 8.15, y, 0.75, 0.072, 0.23)
  carton(b, '#e8902c', '#f6f1df', 8.15, y, 0.84, 0.072, 0.23)
  bottle(b, '#a9cfe0', '#2f6fae', 8.15, y, 0.93, 0.037, 0.31)
  bottle(b, '#2f4a2c', '#7a2432', 8.15, y, 1.02, 0.036, 0.31)
  bottle(b, '#f1f1ec', '#3b8a4c', 8.15, y, 1.105, 0.036, 0.26)
  y = bins[1][0] + 0.008
  bottle(b, '#b8281f', '#f0f0ec', 8.15, y, 0.74, 0.03, 0.19)
  bottle(b, '#dcae2f', '#b8281f', 8.15, y, 0.82, 0.028, 0.18)
  bottle(b, '#f2ecd6', '#3f78b5', 8.15, y, 0.9, 0.03, 0.19)
  bottle(b, '#3a2218', '#b8281f', 8.15, y, 0.98, 0.026, 0.17)
  jar(b, '#c98a2c', '#c9a43a', 8.15, y, 1.08, 0.036, 0.1)
  y = bins[2][0] + 0.008
  jar(b, '#a3303a', '#f0f0ec', 8.15, y, 0.74, 0.034, 0.09)
  jar(b, '#d7c08a', '#2f7d4f', 8.15, y, 0.83, 0.034, 0.1)
  jar(b, '#6d7a34', '#c9a43a', 8.15, y, 0.92, 0.034, 0.11)
  for (const z of [1.0, 1.06, 1.115]) b.cyl('#c6cacc', 8.15, y, z, 0.026, 0.1, { sides: 14 })
  y = bins[3][0] + 0.008
  for (const x of [8.128, 8.17]) for (let k = 0; k < 6; k++) ball(b, k % 3 ? '#d9b08c' : '#efe6d8', x, y, 0.725 + k * 0.046, 0.021, [0.95, 1.25, 0.95])
  tub(b, '#f0d77c', '#e4e0d2', 8.115, 1.03, 8.18, 1.125, y, 0.05)
}

// Souvenir magnets on the side of the fridge that looks into the kitchen.
function magnets(b) {
  const z = 1.22
  const flat = (mat, x0, y0, x1, y1, d = 0.006, from = 0) => b.box(mat, [x0, y0, z + from], [x1, y1, z + from + d])
  const disc = (mat, x, y, r, d, from = 0) => b.geo(mat, new THREE.CylinderGeometry(r, r, d, 28), { pos: [x, y, z + from + d / 2], rot: [Math.PI / 2, 0, 0] })
  // Round one with a village.
  disc('#22252a', 7.83, 1.82, 0.045, 0.006)
  disc('#eceae4', 7.83, 1.82, 0.041, 0.003, 0.006)
  for (const [x, y, w, h] of [[-0.024, -0.012, 0.02, 0.018], [0.002, -0.014, 0.022, 0.024], [-0.012, 0.012, 0.03, 0.006]]) flat('#4a4e55', 7.83 + x, 1.82 + y, 7.83 + x + w, 1.82 + y + h, 0.002, 0.009)
  // Leaning tower on a tricolour base.
  for (const [c, x] of [['#2f7d4f', 7.895], ['#f1efe8', 7.92], ['#c22b30', 7.945]]) flat(c, x, 1.765, x + 0.026, 1.785, 0.008)
  for (let i = 0; i < 8; i++) {
    const x = 7.928 + i * 0.0018
    b.cyl(i % 2 ? '#e4e1d8' : '#f6f4ee', x, 1.785 + i * 0.015, z + 0.012, i === 7 ? 0.012 : 0.018, 0.013, { sides: 16 })
  }
  // Golden palace with a spire.
  for (const [w, y0, y1] of [[0.044, 1.765, 1.79], [0.032, 1.79, 1.815], [0.018, 1.815, 1.86], [0.011, 1.86, 1.885]]) flat('#c9982c', 8.02 - w, y0, 8.02 + w, y1, 0.012)
  for (const x of [7.985, 8.0, 8.04, 8.055]) flat('#8a6418', x - 0.003, 1.77, x + 0.003, 1.81, 0.002, 0.012)
  b.bar('#c9982c', [8.02, 1.885, z + 0.006], [8.02, 1.925, z + 0.006], 0.003, 6)
  // Gondola.
  const hull = [[8.085, 1.815], [8.093, 1.79], [8.12, 1.782], [8.15, 1.785], [8.168, 1.8], [8.176, 1.83]]
  for (let i = 1; i < hull.length; i++) b.bar('#d9b02c', [...hull[i - 1], z + 0.008], [...hull[i], z + 0.008], 0.006, 8)
  flat('#8a2a22', 8.115, 1.788, 8.14, 1.802, 0.01)
  b.bar('#d9b02c', [8.155, 1.79, z + 0.008], [8.155, 1.835, z + 0.008], 0.003, 6)
  // Landscape, dark castle, town, castle with a red ribbon and a framed view.
  flat('#4f7f35', 7.745, 1.645, 7.825, 1.725)
  flat('#8fb04a', 7.75, 1.665, 7.82, 1.685, 0.002, 0.006)
  flat('#a9cfe0', 7.75, 1.7, 7.82, 1.72, 0.002, 0.006)
  flat('#2f3a22', 7.76, 1.685, 7.785, 1.702, 0.004, 0.006)
  for (const [x, h] of [[7.835, 0.055], [7.853, 0.075], [7.873, 0.06], [7.893, 0.08], [7.915, 0.05]]) {
    flat('#4a4636', x, 1.635, x + 0.018, 1.635 + h, 0.012)
    b.geo('#35322a', new THREE.ConeGeometry(0.011, 0.02, 4), { pos: [x + 0.009, 1.645 + h, z + 0.006] })
  }
  for (const [i, c] of ['#b9bcc4', '#d9a05a', '#b9bcc4', '#8fa9c9', '#c9b48a'].entries()) flat(c, 7.75 + i * 0.017, 1.59, 7.765 + i * 0.017, 1.625 + (i % 2) * 0.012, 0.009)
  flat('#8d90a6', 7.745, 1.565, 7.835, 1.59, 0.012)
  for (const [i, [c, h]] of [['#c8352c', 0.05], ['#5ab0dc', 0.035], ['#f1efe8', 0.045], ['#5ab0dc', 0.035], ['#e0b13a', 0.05]].entries()) flat(c, 7.848 + i * 0.019, 1.565, 7.865 + i * 0.019, 1.565 + h, 0.01)
  for (let i = 0; i < 6; i++) flat('#c8241f', 7.843 + i * 0.0175, 1.54 + Math.abs(i - 2.5) * 0.004, 7.861 + i * 0.0175, 1.563 + Math.abs(i - 2.5) * 0.004, 0.013)
  flat('#4a2a1c', 7.775, 1.465, 7.84, 1.553, 0.006)
  flat('#5a8fc0', 7.782, 1.505, 7.833, 1.546, 0.002, 0.006)
  flat('#d9a32c', 7.782, 1.472, 7.833, 1.505, 0.002, 0.006)
  // By the edge: a statue, a white holder and a tape measure.
  b.bar('#efe9dc', [7.625, 1.69, z + 0.008], [7.628, 1.745, z + 0.008], 0.009, 10)
  b.geo('#efe9dc', new THREE.SphereGeometry(0.009, 10, 8), { pos: [7.628, 1.762, z + 0.008] })
  flat('#e4dccb', 7.612, 1.68, 7.642, 1.692, 0.014)
  flat('#f4f4f1', 7.61, 1.45, 7.642, 1.655, 0.016)
  flat('#1b1c1f', 7.605, 1.375, 7.65, 1.425, 0.02)
  flat('#d9d83a', 7.613, 1.382, 7.638, 1.405, 0.002, 0.02)
}

// A front of the fridge, hinged at the window side. It is lit inside as if it stood open.
const door = (b, id, room, y0, y1, fill) => b.item(id, { room, move: { pivot: [8.24, 0, 0.625], axis: 'y', amount: 1.55, opened: 8.2005 } }, () => {
  b.box('steel', [8.2, y0, 0.625], [8.24, y1, 1.215], { step: 0.12 })
  b.box(LINER, [8.194, y0 + 0.045, 0.67], [8.1999, y1 - 0.045, 1.17], { step: 0.12 })
  fill?.(b)
})

export function buildFridge(b, room) {
  b.item('fridge', { room, name: 'Fridge' }, () => {
    b.box('steel', [7.58, 0.03, 0.62], [8.2, TALL, 0.66], { step: 0.12 })
    b.box('steel', [7.58, 0.03, 1.18], [8.2, TALL, 1.22], { step: 0.12 })
    b.box('steel', [7.58, 0.03, 0.66], [7.62, TALL, 1.18], { step: 0.12 })
    b.at(0, -0.13, 0, 0, () => magnets(b))
    b.solid(7.55, 0.5, 8.24, 1.22)
  })
  // The rest draws its own random numbers, so the flat built after it does not change.
  const { seed } = b
  b.seed = 5150
  b.item('fridge-inside', { room, quiet: true }, () => {
    for (const [y0, y1] of [[0.03, 0.08], [0.725, 0.79], [1.82, TALL]]) b.box('steel', [7.62, y0, 0.66], [8.2, y1, 1.18], { step: 0.12 })
    for (const [y0, y1] of [[0.08, 0.725], [0.79, 1.82]]) {
      b.box(LINER, [7.62, y0, 0.66], [7.628, y1, 1.18], { skip: 'wnstb', step: 0.08 })
      b.box(LINER, [7.62, y0, 0.66], [8.198, y1, 0.666], { skip: 'nwtb', step: 0.08 })
      b.box(LINER, [7.62, y0, 1.174], [8.198, y1, 1.18], { skip: 'swtb', step: 0.08 })
      b.box(LINER, [7.62, y0, 0.666], [8.198, y0 + 0.006, 1.174], { skip: 'nswb', step: 0.08 })
      b.box(LINER, [7.62, y1 - 0.006, 0.666], [8.198, y1, 1.174], { skip: 'nswt', step: 0.08 })
    }
    b.box('lamp', [7.95, 1.808, 0.82], [8.05, 1.813, 1.02])
    for (const y of SHELVES) {
      b.box('glass', [7.63, y, 0.668], [8.07, y + 0.006, 1.172], { skip: 'nsew' })
      b.box(TRIM, [8.07, y - 0.006, 0.668], [8.08, y + 0.01, 1.172])
    }
    b.box('glass', [8.07, 0.8, 0.672], [8.074, 0.97, 1.168], { skip: 'nstb' })
    b.box(TRIM, [8.068, 0.965, 0.672], [8.082, 0.985, 1.168])
    food(b)
    frozen(b)
    // Controls under the ceiling and the dark grip between the doors.
    b.box('#f4f5f6', [8.12, 1.772, 0.74], [8.19, 1.814, 1.1])
    b.box('#1d1f22', [8.19, 1.774, 0.74], [8.191, 1.784, 1.1])
    for (const z of [0.83, 0.88, 0.98, 1.03]) b.box('#e8962f', [8.19, 1.797, z], [8.191, 1.8, z + 0.012])
    b.box('#2a2c2f', [8.2, 0.762, 0.63], [8.225, 0.778, 1.21])
  })
  door(b, 'fridge-door', room, 0.778, TALL, (b) => {
    doorBins(b)
    mark(b, 'bosch', [8.2408, 1.7, 0.951], [0, 0, -0.062], [0, 0.0155, 0])
  })
  door(b, 'fridge-freezer', room, 0.05, 0.762)
  b.seed = seed
}
