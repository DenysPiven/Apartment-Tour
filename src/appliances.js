import * as THREE from 'three'
import { soft } from './fronts.js'

// Small appliances of the flat, modelled after the real ones. None of them draws random numbers, so nothing built later changes.
const PI = Math.PI
const BLACK = '#1a1b1d'
const V = (x, y, z) => new THREE.Vector3(x, y, z)

// Builds `fn` in a frame of its own; unlike `b.at` the frame may lean.
function within(b, matrix, fn) {
  const saved = b.matrix.clone()
  b.matrix.multiply(matrix)
  fn()
  b.matrix.copy(saved)
}
const turned = (b, mat, points, sides, options) => b.geo(mat, new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides), options)
const tube = (b, mat, points, r, steps = 32, sides = 10) => b.geo(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, 'centripetal'), steps, r, sides))

// Lettering of the makers: rows of one texture, four times as wide as high.
const MARKS = ['bosch', 'tefal', 'philips', 'lg', 'tefalScale', 'liberton']
export function mark(b, name, o, u, v) {
  const row = MARKS.indexOf(name)
  b.quad('marks', o, u, v, { unit: true, region: [0, 1 - (row + 1) / 8, 0.5, 1 - row / 8] })
}

// Upright block with rounded corners, w by d, between two heights.
function block(b, mat, w, d, r, y0, y1) {
  const [x, z] = [w / 2, d / 2]
  const s = new THREE.Shape()
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z)
  s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z)
  const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 8 })
  g.rotateX(PI / 2)
  b.geo(mat, g, { pos: [0, y1, 0], tess: 0.1 })
}

// Glass kettle, 1.7 l: the spout looks along -x, the handle along +x.
export function kettle(b) {
  turned(b, BLACK, [[0, 0], [0.071, 0], [0.072, 0.02], [0.07, 0.031], [0, 0.031]], 36)
  turned(b, 'steel', [[0.0695, 0.031], [0.0695, 0.06], [0.05, 0.0605], [0, 0.0605]], 36)
  turned(b, 'glassware', [[0.0695, 0.06], [0.0705, 0.09], [0.0695, 0.125], [0.066, 0.16], [0.0615, 0.193]], 36)
  turned(b, 'glassware', [[0.0665, 0.064], [0.0675, 0.09], [0.0665, 0.12], [0, 0.1205]], 36)
  turned(b, '#c9d3d6', [[0.0708, 0.06], [0.0712, 0.064], [0.0702, 0.067]], 36)
  turned(b, BLACK, [[0.0615, 0.193], [0.0625, 0.195], [0.0615, 0.198]], 36)
  turned(b, 'steel', [[0.061, 0.198], [0.058, 0.226]], 36)
  turned(b, BLACK, [[0.058, 0.226], [0.06, 0.23], [0.057, 0.237], [0.047, 0.24], [0, 0.24]], 36)
  turned(b, 'steel', [[0.046, 0.24], [0.043, 0.243], [0, 0.244]], 32)
  b.cyl(BLACK, -0.071, 0.2, 0, 0.026, 0.042, { top: 0.006, rot: [0, 0, 0.75], sides: 14 })
  tube(b, BLACK, [[0.05, 0.229, 0], [0.085, 0.231, 0], [0.112, 0.216, 0], [0.12, 0.19, 0], [0.12, 0.15, 0], [0.105, 0.12, 0], [0.08, 0.085, 0], [0.071, 0.045, 0]], 0.0115, 36)
  soft(b, '#d3d8d9', [0.07, 0.054, -0.011], [0.1, 0.061, 0.011], 0.003, undefined, 0)
  mark(b, 'tefal', [-0.021, 0.041, 0.0702], [0.042, 0, 0], [0, 0.0105, 0])
}

// Toaster for two slices, 275 x 156 x 190 mm, its lever at the +x end and the front along +z.
export function toaster(b) {
  const [w, d] = [0.275, 0.156]
  block(b, '#0f1011', w - 0.02, d - 0.02, 0.05, 0.004, 0.016)
  block(b, BLACK, w, d, 0.055, 0.016, 0.108)
  block(b, 'steel', w - 0.003, d - 0.003, 0.054, 0.108, 0.174)
  block(b, BLACK, w, d, 0.055, 0.174, 0.186)
  soft(b, '#8d9093', [-0.12, 0.183, -0.052], [0.085, 0.188, 0.052], 0.002, undefined, 0)
  for (const z of [-0.026, 0.026]) {
    soft(b, '#0b0b0c', [-0.112, 0.185, z - 0.017], [0.077, 0.1885, z + 0.017], 0.0015, undefined, 0)
    for (const s of [-1, 1]) b.bar('#a9adb0', [-0.11, 0.189, z + s * 0.012], [0.075, 0.189, z + s * 0.012], 0.0012, 5)
  }
  // Lever in its slot, the browning dial and the stop button.
  soft(b, '#08080a', [w / 2 - 0.004, 0.08, -0.014], [w / 2 + 0.0008, 0.187, 0.014], 0.002, undefined, 0)
  soft(b, '#2b2c2f', [w / 2 - 0.004, 0.158, -0.02], [w / 2 + 0.024, 0.167, 0.02], 0.004, undefined, 0)
  b.cyl('#2b2c2f', w / 2 + 0.008, 0.041, 0, 0.022, 0.018, { rot: [0, 0, PI / 2], sides: 24 })
  b.bar('#c9ccce', [w / 2 + 0.0178, 0.062, 0], [w / 2 + 0.0178, 0.069, 0], 0.0008, 4)
  b.cyl('#303236', w / 2 - 0.004, 0.042, 0.04, 0.009, 0.004, { rot: [0, 0, PI / 2], sides: 18 })
  mark(b, 'philips', [-0.092, 0.137, d / 2 - 0.0009], [0.046, 0, 0], [0, 0.0115, 0])
}

// Slim kitchen scale, 145 x 200 mm, with a touch display at the edge along +z.
export function kitchenScale(b) {
  const top = 0.018
  for (const [x, z] of [[-0.05, -0.08], [0.05, -0.08], [-0.05, 0.08], [0.05, 0.08]]) b.cyl('#4c5a61', x, 0, z, 0.008, 0.005, { sides: 12 })
  block(b, '#8fc0d3', 0.145, 0.2, 0.025, 0.004, top)
  const flat = (name, x, z, w) => mark(b, name, [x - w / 2, top + 0.0004, z + w / 8], [w, 0, 0], [0, 0, -w / 4])
  flat('liberton', 0, 0.052, 0.044)
  for (const x of [-0.042, 0.042]) b.geo('#5d8394', new THREE.TorusGeometry(0.0065, 0.0005, 4, 20), { pos: [x, top + 0.0004, 0.07], rot: [PI / 2, 0, 0] })
  for (const s of [-1, 1]) {
    b.bar('#f4fbff', [s * 0.0035, top + 0.0005, 0.0635], [s * 0.0035, top + 0.0005, 0.0765], 0.0007, 4)
    b.bar('#f4fbff', [-0.0035, top + 0.0005, 0.07 + s * 0.0068], [0.0035, top + 0.0005, 0.07 + s * 0.0068], 0.0007, 4)
  }
}

// White floor scale, 300 x 300 x 23 mm, with its display at the edge along -z.
export function floorScale(b) {
  soft(b, '#5a5d60', [-0.13, 0.002, -0.13], [0.13, 0.016, 0.13], 0.006, undefined, 0.1)
  soft(b, '#f1f1ef', [-0.15, 0.015, -0.15], [0.15, 0.022, 0.15], 0.003, undefined, 0.08)
  soft(b, '#8b8f91', [-0.036, 0.021, -0.126], [0.036, 0.0232, -0.088], 0.001, undefined, 0)
  soft(b, '#76817a', [-0.032, 0.0225, -0.122], [0.032, 0.0238, -0.092], 0.0006, undefined, 0)
  mark(b, 'tefalScale', [-0.02, 0.0224, 0.132], [0.04, 0, 0], [0, 0, -0.01])
}

// Cordless vacuum cleaner parked against a wall at z = 0 of its frame; it leans along +x and its bucket looks along -z.
export function vacuum(b) {
  const [teal, mint] = ['#0f7480', '#b7cdc8']
  // Nozzle with an orange strip, a teal line and three lights.
  soft(b, BLACK, [-0.13, 0.004, -0.17], [0.13, 0.05, -0.05], 0.014, undefined, 0.1)
  soft(b, '#d8541f', [-0.12, 0.005, -0.176], [0.12, 0.016, -0.164], 0.003, undefined, 0.1)
  soft(b, teal, [-0.126, 0.02, -0.1725], [0.126, 0.026, -0.165], 0.002, undefined, 0.1)
  for (const x of [-0.06, 0, 0.06]) b.cyl('#eef6ff', x, 0.029, -0.1705, 0.004, 0.003, { rot: [PI / 2, 0, 0], sides: 10 })
  for (const x of [-0.045, 0.045]) b.cyl('#2a2b2e', x - 0.006, 0.014, -0.05, 0.018, 0.012, { rot: [0, 0, PI / 2], sides: 16 })
  within(b, new THREE.Matrix4().makeRotationZ(-0.2).setPosition(0, 0.045, -0.1), () => {
    b.bar(BLACK, [0, 0, 0], [0, 0.09, 0], 0.02, 14)
    b.bar('#24262a', [0, 0.08, 0], [0, 0.3, 0], 0.023, 16)
    soft(b, '#3a3d41', [-0.009, 0.16, -0.029], [0.009, 0.2, -0.02], 0.004, undefined, 0)
    for (const x of [-0.027, 0.027]) b.bar(BLACK, [x, 0.25, 0], [x * 0.85, 0.35, 0], 0.006, 8)
    b.bar(mint, [0, 0.3, 0], [0, 0.7, 0], 0.0165, 16)
    b.bar('#24262a', [0, 0.68, 0], [0, 0.81, 0], 0.021, 16)
    // Body in profile: a teal wedge behind the bucket with a black foot.
    const wedge = (mat, half, points) => {
      const s = new THREE.Shape()
      points.forEach(([out, y], i) => (i ? s.lineTo(out, y) : s.moveTo(out, y)))
      const g = new THREE.ExtrudeGeometry(s, { depth: half * 2 - 0.02, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 6 })
      g.translate(0, 0, 0.01 - half).rotateY(PI / 2)
      b.geo(mat, g, { tess: 0.12 })
    }
    // The first number of each point is the distance from the wall side towards the room.
    wedge(teal, 0.042, [[0.012, 0.8], [-0.014, 0.8], [-0.05, 0.94], [-0.062, 1.07], [-0.045, 1.13], [-0.015, 1.13], [0.0, 1.05], [0.004, 0.93]])
    wedge(BLACK, 0.034, [[0.02, 0.79], [-0.004, 0.79], [-0.02, 0.9], [-0.024, 1.1], [0.0, 1.13], [0.012, 1.08], [0.014, 0.95]])
    // Handle loop above the bucket.
    tube(b, BLACK, [[0, 1.135, 0.03], [0, 1.145, -0.02], [0, 1.135, -0.07], [0, 1.09, -0.085], [0, 1.045, -0.07], [0, 1.03, -0.02]], 0.011, 30, 10)
    // Clear bucket with the teal cyclone inside and the teal lid in front.
    const across = { rot: [PI / 2, 0, 0] }
    b.geo('#3a3e41', new THREE.CylinderGeometry(0.05, 0.05, 0.012, 30), { pos: [0, 0.95, -0.02], ...across })
    b.geo('glassware', new THREE.CylinderGeometry(0.052, 0.052, 0.1, 30, 1, true), { pos: [0, 0.95, -0.07], ...across })
    b.geo('#5c6467', new THREE.CylinderGeometry(0.026, 0.03, 0.07, 24), { pos: [0, 0.95, -0.058], ...across })
    b.geo('#179fae', new THREE.CylinderGeometry(0.022, 0.012, 0.03, 20), { pos: [0, 0.95, -0.098], ...across })
    b.geo('#bfc9cb', new THREE.TorusGeometry(0.052, 0.003, 8, 34), { pos: [0, 0.95, -0.12] })
    b.geo('#179fae', new THREE.CylinderGeometry(0.036, 0.036, 0.01, 30), { pos: [0, 0.95, -0.122], ...across })
    b.geo('#0f7f8c', new THREE.TorusGeometry(0.036, 0.003, 8, 30), { pos: [0, 0.95, -0.127] })
  })
}

// iPhone 16 Pro lying face up, 71.5 x 149.6 x 8.25 mm; the top of its screen looks along -z. It rests on the camera bump.
export function phone(b) {
  const [w, d, y0, y1] = [0.0715, 0.1496, 0.0022, 0.0104]
  const titanium = '#4b4a48'
  b.box('#1b1b1d', [-0.0335, 0, -0.0725], [0.0045, 0.003, -0.0355])
  block(b, '#232325', w - 0.001, d - 0.001, 0.0125, y0, y0 + 0.0012)
  block(b, titanium, w, d, 0.013, y0 + 0.0008, y1 - 0.0008)
  block(b, '#060607', w - 0.0012, d - 0.0012, 0.0125, y1 - 0.001, y1)
  const side = (x, z0, z1) => soft(b, '#5b5a57', [x - 0.0006, y0 + 0.0027, z0], [x + 0.0006, y0 + 0.0057, z1], 0.0005, undefined, 0)
  // Action button and volume on the left, power and the camera control on the right.
  side(-w / 2, -0.049, -0.043)
  side(-w / 2, -0.037, -0.026)
  side(-w / 2, -0.023, -0.012)
  side(w / 2, -0.036, -0.018)
  side(w / 2, 0.014, 0.03)
  const [x, z, r] = [w / 2 - 0.002, d / 2 - 0.002, 0.011]
  const s = new THREE.Shape()
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.absarc(x - r, -z + r, r, -PI / 2, 0); s.lineTo(x, z - r); s.absarc(x - r, z - r, r, 0, PI / 2)
  s.lineTo(-x + r, z); s.absarc(-x + r, z - r, r, PI / 2, PI); s.lineTo(-x, -z + r); s.absarc(-x + r, -z + r, r, PI, PI * 1.5)
  const g = new THREE.ShapeGeometry(s, 8)
  const { position, uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (position.getX(i) + x) / (2 * x), (position.getY(i) + z) / (2 * z))
  b.geo('glow:phone', g, { pos: [0, y1 + 0.0003, 0], rot: [-PI / 2, 0, 0] })
}
