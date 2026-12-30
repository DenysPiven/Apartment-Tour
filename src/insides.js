import * as THREE from 'three'
import { soft, slide, drawer } from './fronts.js'

const PI = Math.PI
const CHROME = '#c3c6c8'

const cloth = (b, color, a, c, r = 0.02) => soft(b, color, a, c, r, undefined, 0)
const cup = (b, color, x, y, z, r, h, top = r) => b.cyl(color, x, y, z, r, h, { top, sides: 18 })

function rail(b, a, c, y, z) {
  b.bar(CHROME, [a, y, z], [c, y, z], 0.011, 10)
}

// Garment on a hanger, seen edge-on.
function garment(b, color, x, y, long, [z0, z1], thick = 0.044) {
  const zm = (z0 + z1) / 2
  b.bar('#1b1b1d', [x, y - 0.05, zm], [x, y + 0.012, zm], 0.0025, 5)
  soft(b, color, [x - thick / 2, y - 0.05 - long, z0], [x + thick / 2, y - 0.045, z1], 0.02, undefined, 0.25)
}

function backpack(b, x, y, z, w = 0.3, h = 0.44) {
  cloth(b, '#17181b', [x, y, z], [x + w, y + h, z + 0.17], 0.07)
  cloth(b, '#1e2023', [x + 0.04, y + 0.04, z + 0.13], [x + w - 0.04, y + h * 0.5, z + 0.21], 0.04)
  b.geo('#0f1012', new THREE.TorusGeometry(0.035, 0.008, 6, 14), { pos: [x + w / 2, y + h, z + 0.08] })
}

// Drawers one above the other with a finger notch in the upper edge of each front.
function chest(b, id, room, mat, [a, c], y0, n, h, zf, depth, load, first = 1) {
  b.at(0, 0, zf, 0, () => {
    for (let i = 0; i < n; i++) {
      const y = y0 + i * h
      drawer(b, `${id}@drawer-${first + n - 1 - i}`, room, mat, [a, c], [y, y + h], depth, {
        handle: () => b.geo('#2b1d10', new THREE.CylinderGeometry(0.055, 0.055, 0.0016, 20, 1, false, -PI / 2, PI), { pos: [(a + c) / 2, y + h - 0.003, 0.001], rot: [PI / 2, 0, 0], scale: [1, 1, 0.45] }),
        load: (x0, x1, floor) => load(i, x0, x1, floor),
      })
    }
  })
}

// Pull-out shoe shelf with a chrome rail in front.
function basket(b, id, room, mat, [a, c], y, zf, depth, fill) {
  b.at(0, 0, zf, 0, () => slide(b, id, room, [0, 0, depth * 0.8], () => {
    b.box(mat, [a + 0.005, y, -depth], [c - 0.005, y + 0.014, -0.01])
    b.box(mat, [a + 0.005, y, -0.012], [c - 0.005, y + 0.04, 0])
    for (const x of [a + 0.012, c - 0.012]) {
      b.bar(CHROME, [x, y + 0.02, -0.006], [x, y + 0.1, -0.006], 0.005)
      b.bar(CHROME, [x, y + 0.1, -0.006], [x, y + 0.1, -depth], 0.005)
    }
    b.bar(CHROME, [a + 0.012, y + 0.1, -0.006], [c - 0.012, y + 0.1, -0.006], 0.005)
    fill(y + 0.015)
  }))
}

function pair(b, color, x, y, z, long = 0.26) {
  for (const s of [0, 0.095]) {
    cloth(b, color, [x + s, y, z], [x + s + 0.085, y + 0.06, z + long], 0.028)
    cloth(b, color, [x + s, y + 0.03, z], [x + s + 0.085, y + 0.1, z + long * 0.5], 0.03)
  }
}

const folded = (b, colors, x0, x1, y, z0, z1, h = 0.05) => colors.forEach((c, i) => cloth(b, c, [x0, y + i * h, z0], [x1, y + (i + 1) * h - 0.003, z1]))

// Hall wardrobe seen from local +z: coats, pots and an empty rail, and dishes over drawers with a store of boxes at the end.
export function hallWardrobe(b, id, room, x1, y0, y1, z1) {
  const [mat, z0, w] = ['alder', 0.012, x1 / 3]
  const shelf = (a, c, y) => b.box(mat, [a, y, z0], [c, y + 0.016, z1 - 0.01])
  b.box('#dcd6c4', [0, y0, 0.002], [x1, y1, z0], { step: 0.25 })
  const at = [0, w, 2 * w, 2 * w + 0.36, x1]
  for (const x of at.slice(1, 4)) b.box(mat, [x - 0.008, y0, z0], [x + 0.008, y1, z1])
  const back = [0.07, z1 - 0.09]

  let [a, c] = [0.004, w - 0.01]
  for (const y of [0.45, 1.66, 1.93]) shelf(a, c, y)
  b.box('#c39a63', [a + 0.03, 1.948, 0.06], [a + 0.41, 2.12, 0.4])
  b.box('#2b4f9c', [a + 0.05, 2.121, 0.08], [a + 0.36, 2.19, 0.38])
  b.box('#b8232a', [a + 0.44, 1.948, 0.2], [a + 0.55, 2.02, 0.38])
  for (const [x, h] of [[0.05, 0.12], [0.2, 0.17], [0.37, 0.1]]) cloth(b, '#141417', [a + x, 1.678, 0.1], [a + x + 0.19, 1.678 + h, 0.42], 0.05)
  rail(b, a, c, 1.6, 0.25)
  for (const [k, x] of [0.06, 0.13].entries()) {
    b.bar('#1b1b1d', [a + x, 1.55, 0.25], [a + x, 1.612, 0.25], 0.0025, 5)
    for (const s of [-1, 1]) b.bar('#1b1b1d', [a + x, 1.55, 0.25], [a + x + k * 0.02, 1.46, 0.25 + s * 0.18], 0.005, 6)
  }
  backpack(b, a + 0.19, 1.02, 0.16)
  b.bar('#141417', [a + 0.34, 1.46, 0.24], [a + 0.34, 1.6, 0.25], 0.01, 6)
  garment(b, '#191b22', a + 0.53, 1.6, 0.82, back, 0.05)
  cup(b, '#7fb3c9', a + 0.12, 0.466, 0.3, 0.075, 0.24)
  cup(b, '#7fb3c9', a + 0.12, 0.706, 0.3, 0.075, 0.07, 0.025)
  cup(b, '#c22b30', a + 0.12, 0.776, 0.3, 0.028, 0.03)
  b.box('#c9b4dc', [a + 0.37, 0.466, 0.22], [a + 0.55, 0.74, 0.32])
  for (const [k, y] of [0.27, 0.1].entries()) basket(b, `${id}@shoes-${k + 1}`, room, mat, [a, c], y, z1 - 0.02, 0.4, (floor) => { for (const [i, x] of [0.03, 0.31].entries()) pair(b, ['#15161a', '#22262e', '#2f2620', '#15161a'][k * 2 + i], a + x, floor, -0.34) })

  ;[a, c] = [w + 0.009, 2 * w - 0.009]
  for (const y of [0.3, 1.58, 1.93]) shelf(a, c, y)
  b.box(mat, [a + 0.28, 1.946, z0], [a + 0.295, y1, z1 - 0.02])
  const s = 1.597
  cup(b, '#b3232a', a + 0.11, s, 0.25, 0.1, 0.12)
  cup(b, '#7f181d', a + 0.11, s + 0.12, 0.25, 0.103, 0.012, 0.05)
  cup(b, '#efe9d8', a + 0.29, s, 0.25, 0.075, 0.08)
  cup(b, '#e9e2cd', a + 0.29, s + 0.082, 0.25, 0.06, 0.07, 0.09)
  cup(b, '#efe9d8', a + 0.46, s, 0.25, 0.075, 0.11, 0.105)
  for (const [x, color] of [[a + 0.25, '#c22b30'], [a + 0.33, '#4f8f45'], [a + 0.43, '#d9a32c']]) b.geo(color, new THREE.SphereGeometry(0.016, 10, 8), { pos: [x, s + 0.045, x > a + 0.4 ? 0.325 : 0.315], scale: [1, 1, 0.5] })
  cup(b, '#4a4d50', a + 0.13, 1.947, 0.28, 0.05, 0.05)
  cup(b, '#1c1c1e', a + 0.13, 1.997, 0.28, 0.018, 0.14)
  rail(b, a, c, 1.5, 0.25)
  cloth(b, '#27418c', [a + 0.02, 1.24, 0.2], [a + 0.09, 1.49, 0.32], 0.03)
  pair(b, '#b9b4aa', a + 0.34, y0 + 0.004, 0.14)

  ;[a, c] = [at[2] + 0.009, at[3] - 0.009]
  for (const y of [1.13, 1.4, 1.66, 1.93]) shelf(a, c, y)
  cup(b, '#f1ede2', a + 0.08, 1.417, 0.34, 0.036, 0.1, 0.045)
  b.geo('#f1ede2', new THREE.TorusGeometry(0.028, 0.006, 8, 16), { pos: [a + 0.135, 1.47, 0.34] })
  b.geo('#c22b30', new THREE.SphereGeometry(0.015, 10, 8), { pos: [a + 0.08, 1.47, 0.382], scale: [1, 1, 0.4] })
  for (let i = 0; i < 5; i++) cup(b, '#f1efe8', a + 0.24, 1.417 + i * 0.013, 0.32, 0.05, 0.01, 0.075)
  b.box('#2f6b3f', [a + 0.06, 1.417, 0.05], [a + 0.27, 1.55, 0.18])
  for (const [i, x] of [0.04, 0.1, 0.16].entries()) for (const z of [0.36, 0.28]) cup(b, i === 1 ? '#e6dccb' : '#cfd9da', a + x, 1.147, z, 0.022, 0.09, 0.026)
  cup(b, '#cfe0dc', a + 0.265, 1.147, 0.32, 0.035, 0.07, 0.07)
  cup(b, '#c9552c', a + 0.24, 1.147, 0.17, 0.035, 0.09)
  cup(b, '#a9adb0', a + 0.13, 1.677, 0.28, 0.04, 0.07, 0.05)
  const things = ['#dfe3e6', '#d9b13a', '#8f3a36', '#3f5a73']
  chest(b, id, room, mat, [a, c], 0.45, 4, 0.17, z1 - 0.02, 0.4, (i, p, q, y) => {
    b.box(things[i], [p + 0.02, y, -0.34], [p + 0.13, y + 0.05, -0.12])
    b.box(things[(i + 2) % 4], [p + 0.15, y, -0.3], [q - 0.02, y + 0.03, -0.08])
  })
  for (const [k, y] of [0.27, 0.1].entries()) basket(b, `${id}@basket-${k + 1}`, room, mat, [a, c], y, z1 - 0.02, 0.4, (floor) => {
    if (k) pair(b, '#26282d', a + 0.07, floor, -0.34)
    else cloth(b, '#e6e3da', [a + 0.05, floor, -0.33], [a + 0.28, floor + 0.07, -0.06], 0.03)
  })

  ;[a, c] = [at[3] + 0.009, at[4]]
  for (const y of [1.36, 1.93]) shelf(a, c, y)
  b.box('#2f2a3a', [a + 0.015, 1.377, 0.12], [a + 0.17, 1.6, 0.4])
  b.box('#cfd3d8', [a + 0.03, 1.4, 0.4], [a + 0.155, 1.58, 0.402])
  const boxes = ['#b98a55', '#8a5a3a', '#6e1f2a', '#d9d6cf', '#a87847', '#3b3f46']
  for (let i = 0, y = y0; i < 6; i++) {
    const h = [0.26, 0.22, 0.2, 0.16, 0.24, 0.14][i]
    b.box(boxes[i], [a + 0.01, y, 0.06], [a + 0.18 - (i % 2) * 0.015, y + h - 0.004, 0.42 - (i % 3) * 0.02])
    y += h
  }
}

// Bedroom wardrobe seen from local +z: both halves mirror each other, shelves over drawers outside and coats in the middle.
export function bedroomWardrobe(b, id, room, x0, x1, y0, y1, z0, z1) {
  const mat = 'maple'
  b.box('#ddd3bb', [x0, y0, z0], [x1, y1, z0 + 0.01], { step: 0.25 })
  const mid = (x0 + x1) / 2
  const side = (x1 - x0) * 0.2
  const shelf = (a, c, y) => b.box(mat, [a, y, z0 + 0.01], [c, y + 0.018, z1 - 0.01])
  const at = [x0, x0 + side, mid, x1 - side, x1]
  for (const x of at.slice(1, 4)) b.box(mat, [x - 0.009, y0, z0 + 0.01], [x + 0.009, x === mid ? y1 : 2.0, z1])
  shelf(x0, mid - 0.009, 2.0)
  shelf(mid + 0.009, x1, 2.0)
  const [za, zb] = [z0 + 0.06, z1 - 0.07]
  const coats = [za, zb]
  const zf = z1 - 0.02
  const linen = ['#e9e6de', '#23262e', '#5f6f86', '#8b8f94']

  // Left end: blankets.
  let [a, c] = [at[0], at[1] - 0.009]
  for (const y of [0.98, 1.32, 1.66]) shelf(a, c, y)
  folded(b, ['#2f4f94', '#6f8fc4'], a + 0.03, c - 0.03, 1.68, za, zb, 0.06)
  cloth(b, '#6a2a2c', [a + 0.03, 1.0, za], [c - 0.03, 1.13, zb], 0.05)
  cloth(b, '#cdb894', [a + 0.07, 1.13, za + 0.02], [c - 0.05, 1.23, zb - 0.02], 0.045)
  const fill = (i, p, q, y) => folded(b, [linen[i], linen[i + 1]], p + 0.03, q - 0.03, y, -0.36, -0.06, 0.035)
  chest(b, id, room, mat, [a, c], 0.41, 3, 0.19, zf, 0.42, fill)

  // Left of the middle: bags.
  ;[a, c] = [at[1] + 0.009, at[2] - 0.009]
  shelf(a, c, 0.36)
  rail(b, a, c, 1.9, (za + zb) / 2)
  backpack(b, c - 0.36, 0.379, za + 0.05, 0.31, 0.46)
  garment(b, '#1a1c21', c - 0.3, 1.9, 0.62, coats, 0.1)
  garment(b, '#8d9196', c - 0.18, 1.9, 0.55, coats, 0.07)
  for (const x of [0.06, 0.11]) for (const s of [-1, 1]) b.bar('#2f8f58', [c - x, 1.86, (za + zb) / 2], [c - x, 1.79, (za + zb) / 2 + s * 0.18], 0.005, 6)

  // Right of the middle: coats over the oil radiator, shirts next to the shelves.
  ;[a, c] = [at[2] + 0.009, at[3] - 0.009]
  rail(b, a, c, 1.9, (za + zb) / 2)
  garment(b, '#a9abac', a + 0.2, 1.9, 1.02, coats, 0.09)
  for (const [i, color] of ['#e6e5e0', '#1e2433', '#2c3350', '#4b5270', '#17181c'].entries()) garment(b, color, c - 0.28 + i * 0.055, 1.9, 0.8 + (i % 3) * 0.08, coats)
  for (let i = 0; i < 7; i++) cloth(b, '#d9d6cc', [a + 0.1 + i * 0.045, y0 + 0.08, za + 0.1], [a + 0.135 + i * 0.045, y0 + 0.6, za + 0.25], 0.016)
  cloth(b, '#cfccc2', [a + 0.03, y0 + 0.1, za + 0.1], [a + 0.09, y0 + 0.62, za + 0.25], 0.012)
  for (const x of [0.08, 0.38]) for (const z of [0.06, 0.28]) b.cyl('#1b1b1d', a + x, y0 + 0.03, za + z, 0.028, 0.02, { rot: [0, 0, PI / 2], sides: 12 })
  for (const x of [0.08, 0.38]) b.box('#cfccc2', [a + x - 0.01, y0 + 0.04, za + 0.05], [a + x + 0.02, y0 + 0.08, za + 0.3])

  // Right end: clothes and shoe boxes.
  ;[a, c] = [at[3] + 0.009, at[4]]
  for (const y of [0.98, 1.32, 1.66]) shelf(a, c, y)
  folded(b, ['#17181c', '#1f2127', '#121316'], a + 0.02, a + 0.26, 1.0, za, zb, 0.055)
  folded(b, ['#15161a', '#22242b', '#17181c', '#101114'], a + 0.28, c - 0.02, 1.0, za, zb, 0.055)
  for (const [x, y] of [[0.02, 1.34], [0.04, 1.43]]) cloth(b, y > 1.4 ? '#141518' : '#55585e', [a + x, y, za], [a + x + 0.2, y + 0.1, zb], 0.05)
  b.box('#c2935a', [a + 0.25, 1.34, za], [c - 0.02, 1.44, zb])
  cloth(b, '#17181c', [a + 0.27, 1.44, za + 0.04], [c - 0.05, 1.47, zb - 0.04], 0.012)
  cloth(b, '#17181c', [a + 0.02, 1.68, za], [a + 0.2, 1.8, zb], 0.05)
  folded(b, ['#d9d4cc', '#5a2440'], a + 0.24, c - 0.02, 1.68, za, zb, 0.045)
  chest(b, id, room, mat, [a, c], 0.41, 3, 0.19, zf, 0.42, fill, 4)

  // Above the shelves: a bright bag and spare bedding.
  cloth(b, '#c9641f', [x1 - 0.75, 2.02, za], [x1 - 0.2, 2.2, zb - 0.1], 0.07)
  cloth(b, '#15161a', [x1 - 0.72, 2.02, zb - 0.12], [x1 - 0.36, 2.12, zb], 0.04)
  cloth(b, '#22345a', [x1 - 0.22, 2.02, za + 0.06], [x1 - 0.03, 2.13, zb], 0.04)
  cloth(b, '#8a5a3a', [x0 + 0.1, 2.02, za], [x0 + 0.6, 2.19, zb], 0.06)
}
