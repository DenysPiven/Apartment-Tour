import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const PI = Math.PI
const ball = (b, c, x, y, z, r, scale = [1, 1, 1], detail = 16) => b.geo(c, new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7)), { pos: [x, y, z], scale })
const round = (b, c, x0, y0, z0, x1, y1, z1, r = 0.01) => b.geo(c, new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, Math.min(r, (x1 - x0) / 2.1, (y1 - y0) / 2.1, (z1 - z0) / 2.1)), { pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] })
const disc = (b, c, x, y, z, r, depth = 0.002, sides = 24) => b.geo(c, new THREE.CylinderGeometry(r, r, depth, sides), { pos: [x, y, z], rot: [PI / 2, 0, 0] })
const poly = (b, c, x, y, z, r, sides, turn = 0) => b.geo(c, new THREE.CylinderGeometry(r, r, 0.002, sides), { pos: [x, y, z], rot: [PI / 2, turn, 0] })

// Simple cover illustrations, drawn in relief on the front of a box around (x, y).
const COVERS = {
  sun(b, x, y, z, s, [c, d]) { disc(b, c, x, y, z, s * 0.5); disc(b, d, x, y, z + 0.0015, s * 0.3) },
  hills(b, x, y, z, s, [c, d]) { poly(b, c, x - s * 0.25, y - s * 0.1, z, s * 0.42, 3, PI); poly(b, d, x + s * 0.25, y - s * 0.16, z + 0.001, s * 0.32, 3, PI) },
  castle(b, x, y, z, s, [c, d]) {
    for (const [dx, h] of [[-0.35, 0.6], [0, 0.9], [0.35, 0.6]]) {
      b.box(c, [x + (dx - 0.12) * s, y - s * 0.45, z - 0.001], [x + (dx + 0.12) * s, y + (h - 0.45) * s, z + 0.001])
      poly(b, d, x + dx * s, y + (h - 0.38) * s, z + 0.001, s * 0.16, 3, PI)
    }
  },
  skull(b, x, y, z, s, [c, d, e]) {
    disc(b, c, x, y + s * 0.08, z, s * 0.4); b.box(c, [x - s * 0.2, y - s * 0.45, z - 0.001], [x + s * 0.2, y - s * 0.2, z + 0.001])
    for (const k of [-1, 1]) { disc(b, d, x + k * s * 0.16, y + s * 0.08, z + 0.002, s * 0.12); disc(b, e, x + k * s * 0.16, y + s * 0.08, z + 0.003, s * 0.05) }
  },
  dots(b, x, y, z, s, colors) { for (let i = 0; i < 9; i++) disc(b, colors[i % colors.length], x + ((i % 3) - 1) * s * 0.32, y + (Math.floor(i / 3) - 1) * s * 0.32, z, s * 0.12, 0.002, 14) },
  tiles(b, x, y, z, s, colors) { for (let i = 0; i < 12; i++) b.box(colors[(i * 5) % colors.length], [x + ((i % 4) - 2) * s * 0.28, y + (Math.floor(i / 4) - 1.5) * s * 0.28, z - 0.001], [x + ((i % 4) - 2) * s * 0.28 + s * 0.25, y + (Math.floor(i / 4) - 1.5) * s * 0.28 + s * 0.25, z + 0.001]) },
}

// Board game box standing with its cover towards local +z.
function coverBox(b, color, [x0, y0, z0], [x1, y1, z1], cover, colors, { title = '#f2e9d2', size } = {}) {
  b.box(color, [x0, y0, z0], [x1, y1, z1])
  const [w, h] = [x1 - x0, y1 - y0]
  b.box(title, [x0 + w * 0.14, y1 - h * 0.2, z1], [x1 - w * 0.14, y1 - h * 0.09, z1 + 0.0015])
  COVERS[cover](b, (x0 + x1) / 2, y0 + h * 0.4, z1 + 0.001, size ?? Math.min(w, h) * 0.62, colors)
}

const STRIPES = ['#b9402f', '#3c8f86', '#d9922f', '#4a67a8', '#8a9a3c', '#c8b27a', '#7d4c93', '#c9552c', '#4f8fc0', '#a82f45', '#d8c14a', '#5f8f57']

// Stack of matching black boxes with a colourful picture on every spine, spines towards local +z.
function spineStack(b, x0, x1, z0, z1, y0, y1, height = 0.062) {
  for (let y = y0, i = Math.floor(b.random() * 12); y + height <= y1; y += height, i++) {
    const shift = (b.random() - 0.5) * 0.012
    b.box('#17181c', [x0 + shift, y, z0], [x1 + shift, y + height - 0.003, z1])
    const [a, c] = [x0 + shift + 0.02, x1 + shift - 0.065]
    b.box(STRIPES[i % 12], [a, y + 0.009, z1], [c, y + height - 0.012, z1 + 0.0015])
    disc(b, STRIPES[(i + 5) % 12], a + (c - a) * (0.3 + 0.4 * b.random()), y + height / 2 - 0.002, z1 + 0.002, height * 0.28, 0.0015, 16)
    b.box('#e9e6dd', [c + 0.015, y + 0.016, z1], [x1 + shift - 0.014, y + 0.024, z1 + 0.0015])
    b.box('#e9e6dd', [c + 0.015, y + 0.034, z1], [x1 + shift - 0.026, y + 0.04, z1 + 0.0015])
  }
}

// Big-headed collectible figure facing local +z, about 10 cm tall.
function figure(b, x, z, y, { skin = '#e8b894', hair = '#222', body = '#444', style = 'cap', eyes = '#0c0c0d' }) {
  b.at(x, y, z, 0, () => {
    for (const s of [-1, 1]) {
      b.cyl(body, s * 0.011, 0, 0, 0.009, 0.022, { sides: 12 })
      b.bar(skin, [s * 0.02, 0.042, 0], [s * 0.028, 0.024, 0.008], 0.006, 8)
      disc(b, eyes, s * 0.016, 0.072, 0.0265, 0.0065, 0.003, 14)
    }
    round(b, body, -0.019, 0.018, -0.012, 0.019, 0.05, 0.012, 0.009)
    round(b, skin, -0.033, 0.047, -0.025, 0.033, 0.097, 0.026, 0.02)
    if (style === 'spikes') for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; b.geo(hair, new THREE.ConeGeometry(0.012, 0.034, 8), { pos: [0.026 * Math.cos(a), 0.094 + 0.012 * Math.abs(Math.sin(a)), -0.006 + 0.016 * Math.sin(a)], rot: [0.5 * Math.sin(a), 0, -0.9 * Math.cos(a)] }) }
    else if (style === 'horns') for (const s of [-1, 1]) b.geo(hair, new THREE.ConeGeometry(0.01, 0.05, 10), { pos: [s * 0.034, 0.094, -0.005], rot: [0, 0, -s * 0.9] })
    else {
      ball(b, hair, 0, 0.084, -0.004, 0.035, [1, 0.72, 0.9])
      if (style === 'cap') b.cyl(hair, 0, 0.082, 0, 0.038, 0.008, { sides: 24 })
      if (style === 'bun') { ball(b, hair, 0, 0.114, -0.006, 0.013); b.cyl('#7ea64a', 0, 0.083, -0.002, 0.036, 0.008, { sides: 24 }) }
    }
  })
}

// Shelf top with the cap, the big green box and small figures. Origin: shelf centre, +z towards the room.
export function gamesTop(b) {
  artBox(b, 'games', 4, [-0.2, 0, 0.015], [0.18, 0.3, 0.065], '#e6d7ac')
  // Trucker cap resting on top.
  b.at(0, 0.3, 0.03, 0, () => {
    b.geo('#17181b', new THREE.SphereGeometry(0.095, 28, 10, 0, PI * 2, 0, PI / 2), { pos: [0, 0.004, -0.015], scale: [1, 1.15, 1] })
    b.geo('#f0b21f', new THREE.SphereGeometry(0.0965, 24, 10, PI * 0.12, PI * 0.76, 0, PI / 2), { pos: [0, 0.004, -0.015], scale: [1, 1.16, 1.02] })
    b.geo('#17181b', new THREE.CylinderGeometry(0.092, 0.1, 0.008, 28), { pos: [0, 0.008, 0.035], scale: [1, 1, 0.95] })
    b.geo('#1d1e22', new THREE.SphereGeometry(0.085, 24, 8), { pos: [0, 0.006, 0.085], rot: [0.16, 0, 0], scale: [1, 0.07, 0.95] })
    disc(b, '#2f4f9c', 0, 0.06, 0.079, 0.02, 0.006)
  })
  artBox(b, 'games', 29, [-0.36, 0, 0.03], [-0.215, 0.23, 0.08])
  artBox(b, 'games', 21, [0.205, 0, 0.0], [0.35, 0.21, 0.06])
  artBox(b, 'games', 23, [0.235, 0, 0.09], [0.35, 0.13, 0.13])
  // Long red detective game.
  b.box('#cf3a22', [-0.235, 0, 0.1], [0.2, 0.125, 0.14])
  disc(b, '#f0a53a', 0.0, 0.066, 0.141, 0.045)
  disc(b, '#22150f', 0.0, 0.066, 0.1425, 0.034)
  b.bar('#f0a53a', [0.03, 0.036, 0.143], [0.07, 0.008, 0.143], 0.006)
  for (let i = 0; i < 4; i++) b.box('#f3d9a8', [0.085 + i * 0.026, 0.04 + 0.01 * (i % 2), 0.14], [0.103 + i * 0.026, 0.085, 0.142])
  // Velvet pouch with a golden emblem.
  ball(b, '#651423', -0.17, 0.052, 0.175, 0.05, [0.95, 1.05, 0.5])
  b.cyl('#651423', -0.17, 0.095, 0.175, 0.017, 0.03, { top: 0.026 })
  b.geo('#d6a94a', new THREE.TorusGeometry(0.026, 0.003, 8, 28), { pos: [-0.17, 0.052, 0.2] })
  b.bar('#d6a94a', [-0.17, 0.036, 0.202], [-0.17, 0.068, 0.202], 0.002)
  b.bar('#d6a94a', [-0.184, 0.06, 0.202], [-0.156, 0.06, 0.202], 0.002)
  // Panda.
  b.at(-0.055, 0, 0.19, 0.2, () => {
    ball(b, '#f2f1ec', 0, 0.026, 0, 0.026)
    ball(b, '#f7f6f2', 0, 0.062, 0.004, 0.024, [1.1, 0.95, 1])
    for (const s of [-1, 1]) {
      ball(b, '#131314', s * 0.02, 0.082, 0, 0.009)
      ball(b, '#131314', s * 0.01, 0.064, 0.025, 0.0065)
      ball(b, '#131314', s * 0.025, 0.032, 0.012, 0.011)
      ball(b, '#131314', s * 0.016, 0.008, 0.02, 0.012)
    }
    ball(b, '#131314', 0, 0.056, 0.028, 0.004)
  })
  // Wooden dinosaur on a red box.
  b.box('#a82a1c', [0.06, 0, 0.16], [0.21, 0.035, 0.24])
  b.box('#e8c15a', [0.08, 0.012, 0.24], [0.19, 0.022, 0.2415])
  ball(b, '#a67a4c', 0.13, 0.07, 0.2, 0.026, [1.5, 0.85, 0.8])
  ball(b, '#a67a4c', 0.178, 0.076, 0.2, 0.015, [1.3, 0.9, 0.9])
  b.bar('#a67a4c', [0.1, 0.068, 0.2], [0.068, 0.056, 0.2], 0.007)
  for (const x of [0.112, 0.148]) for (const z of [0.19, 0.21]) b.bar('#8f663c', [x, 0.035, z], [x, 0.06, z], 0.006)
  for (let i = 0; i < 5; i++) b.geo('#8f663c', new THREE.ConeGeometry(0.007, 0.02, 4), { pos: [0.103 + i * 0.014, 0.096, 0.2] })
  ball(b, '#e7e4c8', -0.29, 0.02, 0.17, 0.02, [1.1, 1, 1])
  ball(b, '#f2efe8', -0.23, 0.022, 0.22, 0.016)
  ball(b, '#c43a2d', -0.23, 0.036, 0.22, 0.012)
}

// Corner shelf with the red-haired doll and the little tower.
export function collectionTop(b) {
  artBox(b, 'games', 25, [-0.33, 0, 0.02], [-0.13, 0.26, 0.05])
  artBox(b, 'games', 46, [-0.19, 0, 0.06], [0.04, 0.26, 0.09])
  artBox(b, 'games', 30, [0.05, 0, 0.03], [0.21, 0.26, 0.07])
  b.at(-0.06, 0, 0.16, 0, () => {
    for (const s of [-1, 1]) b.cyl('#e9b69a', s * 0.013, 0, 0, 0.008, 0.045, { sides: 10 })
    b.geo('#8ba6dc', new THREE.CylinderGeometry(0.016, 0.044, 0.085, 20), { pos: [0, 0.08, 0] })
    for (const s of [-1, 1]) b.bar('#e9b69a', [s * 0.018, 0.11, 0], [s * 0.046, 0.075, 0.01], 0.007)
    ball(b, '#d8201c', 0, 0.162, -0.012, 0.052, [1.1, 1.05, 0.9], 20)
    for (const s of [-1, 1]) ball(b, '#d8201c', s * 0.05, 0.12, -0.008, 0.026, [0.8, 1.7, 0.8])
    ball(b, '#f0c3a6', 0, 0.156, 0.008, 0.041, [1, 1, 0.9], 20)
    for (const [x, r] of [[-0.016, 0.014], [0.017, 0.011]]) { disc(b, '#f7f7f2', x, 0.162, 0.044, r, 0.006); disc(b, '#2a5f9e', x, 0.162, 0.048, r * 0.5, 0.003) }
    ball(b, '#d8201c', 0, 0.187, 0.02, 0.028, [1.3, 0.5, 0.8])
  })
  // Stone-like robot.
  round(b, '#6b4d33', 0.035, 0.02, 0.14, 0.105, 0.085, 0.19, 0.016)
  round(b, '#775739', 0.045, 0.082, 0.143, 0.095, 0.115, 0.187, 0.014)
  for (const s of [-1, 1]) { round(b, '#5c4129', 0.07 + s * 0.02 - 0.012, 0, 0.15, 0.07 + s * 0.02 + 0.012, 0.03, 0.185, 0.008); round(b, '#5c4129', 0.07 + s * 0.045 - 0.011, 0.02, 0.15, 0.07 + s * 0.045 + 0.011, 0.075, 0.18, 0.008); disc(b, '#e9c46a', 0.07 + s * 0.011, 0.1, 0.188, 0.005) }
  // White dog.
  round(b, '#f4f2ec', 0.14, 0.05, 0.14, 0.215, 0.092, 0.175, 0.016)
  for (const x of [0.15, 0.205]) for (const z of [0.147, 0.168]) b.bar('#f4f2ec', [x, 0, z], [x, 0.065, z], 0.007, 8)
  b.bar('#f4f2ec', [0.147, 0.08, 0.157], [0.135, 0.118, 0.157], 0.013, 10)
  round(b, '#f4f2ec', 0.108, 0.105, 0.144, 0.15, 0.13, 0.17, 0.01)
  for (const z of [0.148, 0.166]) b.geo('#f4f2ec', new THREE.ConeGeometry(0.006, 0.02, 8), { pos: [0.142, 0.138, z] })
  b.bar('#f4f2ec', [0.213, 0.085, 0.157], [0.232, 0.112, 0.157], 0.005, 8)
  // Tower: four curved legs that meet at the top.
  b.at(0.275, 0, 0.13, 0, () => {
    const at = (t) => 0.034 * (1 - t) ** 2.2 + 0.0015
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 0; i < 6; i++) {
      const [t, u] = [i / 6, (i + 1) / 6]
      b.bar('#4a4036', [sx * at(t), t * 0.2, sz * at(t)], [sx * at(u), u * 0.2, sz * at(u)], 0.0032, 6)
    }
    for (const [y, w] of [[0.045, 0.026], [0.095, 0.015], [0.17, 0.006]]) b.box('#4a4036', [-w, y, -w], [w, y + 0.005, w])
    b.cyl('#4a4036', 0, 0.19, 0, 0.002, 0.04, { sides: 6 })
  })
  const bits = ['#c43232', '#2f9b4a', '#2c56b8', '#e0c22b']
  for (let i = 0; i < 12; i++) ball(b, bits[i % 4], -0.3 + i * 0.017, 0.007, 0.19 + 0.03 * b.random(), 0.007, [1, 1, 1], 8)
}

// Tall rack: spines face the room, a few covers fill the open front.
export function spineRack(b, levels, width) {
  for (const [y0, y1] of levels) spineStack(b, -width / 2, width / 2, -0.3, 0, y0, y1)
}

// Row of books with five figures in front. Origin: middle of the shelf, +z towards the room.
export function comicRow(b, width) {
  const row = [['#111214', 0.04, 0.27, '#f2d21f'], ['#b3202a', 0.024, 0.25, '#f4efe4'], ['#15161a', 0.026, 0.255, '#e8e4da'], ['#15161a', 0.026, 0.255, '#e8e4da'], ['#1f7a52', 0.03, 0.26, '#8fd6c2'], ['#1f7a52', 0.03, 0.26, '#8fd6c2'],
    ['#2c8fb8', 0.032, 0.262, '#bfe6d0'], ['#2c8fb8', 0.032, 0.262, '#bfe6d0'], ['#a3283a', 0.032, 0.262, '#8fd6c2'], ['#4b3a86', 0.032, 0.262, '#8fd6c2'], ['#2f9a86', 0.026, 0.25, '#f4efe4'],
    ...Array.from({ length: 3 }, () => ['#eeeae0', 0.02, 0.24, '#3c7fb0']), ...Array.from({ length: 8 }, () => ['#f0c41c', 0.023, 0.235, '#1d3f8f']), ['#23285e', 0.05, 0.25, '#c9432f']]
  let x = -width / 2
  for (const [c, w, h, ink] of row) {
    if (x + w > width / 2) break
    b.box(c, [x + 0.001, 0, -0.15], [x + w - 0.001, h, 0])
    b.box(ink, [x + w * 0.28, h * 0.3, 0], [x + w * 0.72, h * 0.72, 0.0012])
    b.box(ink, [x + w * 0.28, h * 0.84, 0], [x + w * 0.72, h * 0.9, 0.0012])
    x += w
  }
  const cast = [
    { skin: '#8fa0bf', hair: '#5d6f94', body: '#49536b', style: 'horns', eyes: '#f0702a' },
    { skin: '#d9b99a', hair: '#9fd4dc', body: '#eef0ee', style: 'spikes' },
    { skin: '#efc49c', hair: '#17181a', body: '#5f8a3c', style: 'bun' },
    { skin: '#efc49c', hair: '#e58a94', body: '#22305a', style: 'spikes' },
    { skin: '#d9a47c', hair: '#efece2', body: '#e0b93a', style: 'cap' },
  ]
  cast.forEach((c, i) => figure(b, -0.2 + i * 0.13, 0.035, 0, c))
}

export function blueBooks(b, width, n = 8) {
  const w = width / n
  for (let i = 0; i < n; i++) {
    b.box(i % 2 ? '#2f6f9c' : '#2a6390', [i * w + 0.001, 0, -0.15], [(i + 1) * w - 0.001, 0.178 - 0.004 * (i % 3), 0])
    b.quad('witcherSpine', [i * w + 0.002, 0.004, 0.0012], [w - 0.004, 0, 0], [0, 0.168, 0], { unit: true, step: 0.2 })
  }
}

// Box art atlases in public/photos: covers in a grid, side strips below them.
const ATLASES = {
  unmatched: { cw: 256, ch: 352, spineY: 1408, sw: 512, sh: 56 },
  games: { cw: 256, ch: 256, spineY: 1536, sw: 512, sh: 40 },
}
// Width / height of every cover in the games atlas.
const GAME_ASPECT = [0.95, 0.89, 1.19, 1.04, 1.27, 0.66, 0.69, 0.9, 1.06, 0.74, 1.01, 1.03, 0.83, 1.12, 0.61, 1.14, 0.64, 1.0, 1.0, 0.59, 0.75, 0.72, 2.15, 0.89, 0.57, 1.0, 0.73, 1.36, 0.62, 0.84, 1.14, 0.61, 0.68, 0.61, 0.63, 0.64, 1.21, 0.7, 0.65, 0.65, 0.63, 0.78, 0.62, 0.8, 0.86, 0.86, 0.97, 0.39]
const SIZE = 2048
const cover = (atlas, i) => {
  const { cw, ch } = ATLASES[atlas]
  const [x, y] = [(i % 8) * cw, Math.floor(i / 8) * ch]
  return [x / SIZE, 1 - (y + ch) / SIZE, (x + cw) / SIZE, 1 - y / SIZE]
}
// Side strip, cropped around its middle so the lettering keeps its proportions on a face of the given aspect.
const strip = (atlas, i, aspect) => {
  const { spineY, sw, sh } = ATLASES[atlas]
  const [x, y] = [(i % 4) * sw, spineY + Math.floor(i / 4) * sh]
  const keep = Math.min(1, aspect / (sw / sh))
  const [a, c] = [x + (sw * (1 - keep)) / 2, x + (sw * (1 + keep)) / 2]
  return [a / SIZE, 1 - (y + sh) / SIZE, c / SIZE, 1 - y / SIZE]
}

// Box standing with its cover towards local +z.
export function artBox(b, atlas, i, [x0, y0, z0], [x1, y1, z1], body = '#1d1d20') {
  b.box(body, [x0, y0, z0], [x1, y1, z1])
  b.quad(`photo:${atlas}`, [x0, y0, z1 + 0.0008], [x1 - x0, 0, 0], [0, y1 - y0, 0], { unit: true, region: cover(atlas, i) })
}
export const gameAspect = (i) => GAME_ASPECT[i] ?? 1

// Boxes lying flat in a pile, side strips towards local +z, the top cover facing up.
// `size` gives [thickness, share of the shelf width] for a box.
export function artStack(b, atlas, ids, x0, x1, z0, z1, y0, y1, size = () => [0.06, 1], end = false) {
  let y = y0
  ids.forEach((i, k) => {
    const [h, share] = size(i)
    if (y + h > y1 + 1e-6) return
    const shift = (b.random() - 0.5) * 0.012 * share
    const [a, c] = [x0 + shift, x0 + shift + (x1 - x0) * share]
    const back = z1 - (z1 - z0) * Math.min(1, share + 0.15)
    b.box('#1d1d20', [a, y, back], [c, y + h - 0.002, z1])
    b.quad(`photo:${atlas}`, [a, y, z1 + 0.0008], [c - a, 0, 0], [0, h - 0.002, 0], { unit: true, region: strip(atlas, i, (c - a) / (h - 0.002)) })
    // The same strip on the right end, for piles seen from two sides.
    if (end) b.quad(`photo:${atlas}`, [c + 0.0008, y, z1], [0, 0, back - z1], [0, h - 0.002, 0], { unit: true, region: strip(atlas, i, (z1 - back) / (h - 0.002)) })
    const next = ids[k + 1]
    const last = next === undefined || y + h + size(next)[0] > y1 + 1e-6 || size(next)[1] < share
    if (last) b.quad(`photo:${atlas}`, [a, y + h - 0.0012, z1], [c - a, 0, 0], [0, 0, back - z1], { unit: true, region: cover(atlas, i) })
    y += h
  })
}
