import * as THREE from 'three'
import { soft, radiator, drape, wrinkle, games, lightSwitchOld } from './furniture.js'

const PI = Math.PI
const BOOKS = ['#7a2b24', '#2d4a63', '#c9b994', '#3d5a41', '#8a6a3a', '#1f2430', '#b8643a', '#d8d2c0']

function oldLeaf(b, w, h, glass = false) {
  b.box('oldDoor', [0, 0.01, -0.02], [w, h, 0.02])
  if (glass) for (const s of [-1, 1]) for (const x of [0.12, w / 2 + 0.02]) b.box('#7c9194', [x, 0.9, s > 0 ? 0.02 : -0.023], [x + w / 2 - 0.14, h - 0.14, s > 0 ? 0.023 : -0.02])
  for (const s of [-1, 1]) b.bar('#b9a36a', [w - 0.15, 1, s * 0.05], [w - 0.05, 1, s * 0.05], 0.009)
}

function sack(b, x, z, y = 0, rotation = 0, color = '#dedcd5') {
  b.at(x, y, z, rotation, () => {
    soft(b, color, [-0.25, 0, -0.17], [0.25, 0.14, 0.17], 0.06)
    b.box('#4f8a57', [-0.12, 0.139, -0.08], [0.12, 0.143, 0.08])
  })
}

function bucket(b, x, z, color = '#e9e8e4') {
  b.cyl(color, x, 0, z, 0.11, 0.26, { top: 0.14 })
  b.cyl('#b9b5ab', x, 0.255, z, 0.13, 0.008)
}

function cable(b, x, z) {
  for (let i = 0; i < 5; i++) b.geo('#7f8385', new THREE.TorusGeometry(0.2 + i * 0.016, 0.009, 6, 36), { pos: [x + i * 0.006, 0.012 + i * 0.013, z], rot: [PI / 2, 0, 0] })
}

function ladder(b, x, z, rotation) {
  b.at(x, 0, z, rotation, () => {
    for (const s of [-1, 1]) {
      b.bar('#b7babc', [s * 0.2, 0, 0.3], [s * 0.16, 1.6, 0], 0.016)
      b.bar('#b7babc', [s * 0.2, 0, -0.3], [s * 0.16, 1.6, 0], 0.014)
    }
    for (let i = 1; i < 6; i++) b.box('#9da1a3', [-0.18, i * 0.27, 0.3 - i * 0.052 - 0.04], [0.18, i * 0.27 + 0.02, 0.3 - i * 0.052 + 0.04])
  })
}

function oldFlat(b) {
  b.item('old-wall-unit', { room: 'living', name: 'Wall unit' }, () => {
    // Runs the full width of the wall; the TV stands on its own little table in the middle section.
    const [x0, x1, za, zb] = [6.96, 7.4, 0.62, 4.33]
    b.box('redwood', [x0, 0, za], [x1, 0.62, zb])
    b.box('redwood', [x0, 1.86, za], [x1, 2.28, zb])
    for (const z of [za, 1.9, 1.94, 3.0, 3.04, zb - 0.02]) b.box('redwood', [x0 + 0.08, 0.62, z], [x1, 1.86, z + 0.02])
    b.box('#3a1b10', [x1 - 0.02, 0.62, za], [x1, 1.86, zb])
    for (const y of [0.92, 1.22, 1.54]) {
      b.box('redwood', [x0 + 0.1, y, za], [x1, y + 0.018, 1.9])
      b.box('redwood', [x0 + 0.1, y, 3.04], [x1, y + 0.018, zb])
    }
    b.box('redwood', [x0 + 0.1, 1.5, 1.96], [x1, 1.518, 3.0])
    b.box('#2a2622', [7.02, 0.62, 2.12], [7.34, 0.84, 2.84])
    b.box('#151514', [7.06, 0.84, 2.1], [7.38, 1.36, 2.86])
    b.quad('gloss', [7.058, 0.88, 2.15], [0, 0, 0.66], [0, 0.44, 0])
    for (const [from, to] of [[0.66, 1.88], [3.08, 4.29]]) {
      for (const y of [0.625, 0.94, 1.24, 1.56]) {
        for (let z = from; z < to - 0.05;) {
          const w = 0.025 + b.random() * 0.03
          b.box(BOOKS[Math.floor(b.random() * BOOKS.length)], [x0 + 0.14, y, z], [x1 - 0.06, y + 0.19 + b.random() * 0.06, z + w])
          z += w + 0.002
        }
      }
    }
    for (let i = 1; i < 8; i++) {
      b.box('#2f140b', [x0 - 0.002, 0.04, za + i * 0.464], [x0, 0.6, za + 0.005 + i * 0.464])
      b.box('#2f140b', [x0 - 0.002, 1.88, za + i * 0.464], [x0, 2.26, za + 0.005 + i * 0.464])
    }
    b.solid(x0, za, x1, zb)
  })
  // While the living room was redone the sofa stood in the bedroom under a sheet.
  b.item('sofa-in-bedroom', { room: 'bedroom', name: 'Sofa in storage' }, () => {
    soft(b, '#8b7f72', [0.6, 0.04, 4.78], [2.45, 0.5, 5.62], 0.06)
    drape(b, '#c9ccca', 0.55, 4.75, 2.5, 5.65, (x, z) => 0.56 + 0.03 * wrinkle(x, z), 0.06)
    b.solid(0.55, 4.75, 2.5, 5.65)
  })
  b.item('old-red-chair', { room: 'living', name: 'Red armchair' }, () => b.at(5.4, 0, 1.7, 0.5, () => {
    soft(b, '#b23a30', [-0.28, 0.34, -0.28], [0.28, 0.46, 0.28], 0.05)
    b.geo('#b23a30', new THREE.BoxGeometry(0.52, 0.6, 0.08, 4, 4, 1), { pos: [0, 0.72, -0.31], rot: [-0.25, 0, 0] })
    for (const x of [-0.3, 0.3]) {
      b.box('redwood', [x - 0.02, 0.56, -0.3], [x + 0.02, 0.6, 0.3])
      for (const z of [-0.26, 0.26]) b.bar('redwood', [x, 0, z], [x, 0.56, z], 0.018)
    }
    b.solid(-0.3, -0.3, 0.3, 0.3)
  }))
  b.item('old-living-rug', { room: 'living', name: 'Rug' }, () => {
    b.box('#5d2320', [4.4, 0, 2.0], [6.6, 0.01, 3.6])
    b.box('#a98355', [4.52, 0.01, 2.12], [6.48, 0.012, 3.48])
    b.box('#6d2a25', [4.6, 0.012, 2.2], [6.4, 0.014, 3.4])
  })
  b.item('old-lamp-living', { room: 'living', lamp: true, quiet: true }, () => {
    b.bar('#a78a4a', [5.3, 2.5, 2.45], [5.3, 2.2, 2.45], 0.01)
    for (let i = 0; i < 5; i++) {
      const [x, z] = [5.3 + 0.2 * Math.cos(i * 1.257), 2.45 + 0.2 * Math.sin(i * 1.257)]
      b.bar('#a78a4a', [5.3, 2.2, 2.45], [x, 2.24, z], 0.007)
      b.geo('lamp', new THREE.SphereGeometry(0.05, 14, 10), { pos: [x, 2.29, z] })
    }
  })
  b.item('old-door-living-left', { room: 'living', name: 'Old glass doors', door: 'livingLeft' }, () => b.at(4.4, 0, 4.47, 0, () => oldLeaf(b, 0.645, 2.04, true)))
  b.item('old-door-living-right', { room: 'living', quiet: true, door: 'livingRight' }, () => b.at(5.69, 0, 4.47, PI, () => oldLeaf(b, 0.645, 2.04, true)))
  // No bed back then: an old sofa, unfolded, along the east wall where the wardrobe stands today.
  b.item('old-bed', { room: 'bedroom', name: 'Old sofa bed' }, () => {
    const [x0, x1, z0, z1] = [1.65, 3.09, 2.35, 4.3]
    soft(b, '#6a3d33', [x1 - 0.26, 0.06, z0], [x1, 0.86, z1], 0.08)
    for (const z of [z0, z1 - 0.2]) soft(b, '#6a3d33', [x1 - 0.95, 0.06, z], [x1 - 0.2, 0.62, z + 0.2], 0.07)
    soft(b, '#6a3d33', [x0, 0.06, z0 + 0.18], [x1 - 0.24, 0.4, z1 - 0.18], 0.06)
    drape(b, '#7f9fd0', x0 + 0.02, z0 + 0.22, x1 - 0.3, z1 - 0.22, (x, z) => 0.43 + 0.035 * wrinkle(x, z), 0.05)
    drape(b, '#e6b23e', x0 + 0.2, z0 + 0.5, x1 - 0.5, z0 + 1.1, (x, z) => 0.47 + 0.03 * wrinkle(x + 1, z), 0.05)
    soft(b, '#e8e4da', [x1 - 0.7, 0.42, z0 + 0.3], [x1 - 0.32, 0.56, z0 + 0.9], 0.07)
    b.solid(x0, z0, x1, z1)
  })
  b.item('old-radiator', { room: 'bedroom' }, () => radiator(b, 0.52, 0.62, 3.46, 3.82, 0.14, 0.66, '#5f9c8c'))
  b.item('mesh-chair', { room: 'bedroom', name: 'Black chair' }, () => b.at(1.95, 0, 3.05, -1.2, () => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2
      b.bar('#9a9da0', [0, 0.12, 0], [0.29 * Math.cos(a), 0.07, 0.29 * Math.sin(a)], 0.018)
      b.geo('#18181a', new THREE.SphereGeometry(0.03, 12, 8), { pos: [0.29 * Math.cos(a), 0.03, 0.29 * Math.sin(a)] })
    }
    b.cyl('#9a9da0', 0, 0.1, 0, 0.025, 0.34)
    soft(b, '#161719', [-0.24, 0.44, -0.23], [0.24, 0.52, 0.24], 0.04)
    b.geo('#1b1c1f', new THREE.BoxGeometry(0.44, 0.62, 0.03, 4, 5, 1), { pos: [0, 0.88, -0.26], rot: [-0.12, 0, 0] })
    for (const s of [-1, 1]) b.bar('#161719', [s * 0.27, 0.7, -0.18], [s * 0.27, 0.7, 0.14], 0.018)
    b.solid(-0.24, -0.24, 0.24, 0.24)
  }))

  b.item('old-kitchen', { room: 'kitchen', name: 'Old kitchen' }, () => {
    const [xf, xw] = [9.37, 9.94]
    b.quad('#d9c19a', [9.942, 0.85, 0.95], [0, 0, 2.3], [0, 0.6, 0])
    // Cooker next to the window, then the counter with a sink.
    b.box('#ecebe6', [xf, 0, 1.0], [xw, 0.85, 1.5])
    b.box('#2a2a2b', [xf - 0.004, 0.2, 1.06], [xf, 0.56, 1.44])
    b.box('#dcdbd6', [xw - 0.02, 0.85, 1.0], [xw, 1.15, 1.5])
    for (const x of [9.5, 9.76]) for (const z of [1.13, 1.37]) b.geo('#1c1c1d', new THREE.TorusGeometry(0.075, 0.01, 8, 20), { pos: [x, 0.862, z], rot: [PI / 2, 0, 0] })
    for (let i = 0; i < 4; i++) b.cyl('#f7f7f4', xf - 0.01, 0.72, 1.1 + i * 0.1, 0.018, 0.02, { rot: [0, 0, PI / 2] })
    b.box('redwood', [xf + 0.03, 0, 1.52], [xw, 0.82, 3.46])
    b.box('#b4793a', [xf, 0.82, 1.52], [xw, 0.86, 3.48])
    b.box('redwood', [xf + 0.03, 0, 0.62], [xw, 0.82, 0.98])
    b.box('#b4793a', [xf, 0.82, 0.62], [xw, 0.86, 1.0])
    b.box('redwood', [9.62, 1.5, 0.62], [xw, 2.2, 1.0])
    b.box('#b9bcbd', [9.44, 0.861, 2.3], [9.88, 0.866, 2.85])
    b.box('#8d9193', [9.5, 0.866, 2.36], [9.78, 0.868, 2.64])
    b.bar('#c3c6c8', [9.86, 0.86, 2.5], [9.86, 1.06, 2.5], 0.011)
    b.bar('#c3c6c8', [9.86, 1.06, 2.5], [9.68, 1.04, 2.5], 0.009)
    for (let i = 1; i < 5; i++) b.box('#35140a', [xf + 0.027, 0.04, 1.52 + i * 0.39], [xf + 0.03, 0.8, 1.525 + i * 0.39])
    for (let i = 0; i < 5; i++) b.bar('#c9b27a', [xf + 0.015, 0.68, 1.71 + i * 0.39 - 0.04], [xf + 0.015, 0.68, 1.71 + i * 0.39 + 0.04], 0.006)
    b.box('redwood', [9.62, 1.5, 1.52], [xw, 2.2, 3.46])
    b.box('redwood', [9.62, 1.72, 1.0], [xw, 2.2, 1.5])
    b.box('#5a2415', [9.5, 1.6, 1.0], [xw, 1.7, 1.5])
    for (let i = 1; i < 5; i++) b.box('#35140a', [9.617, 1.52, 1.52 + i * 0.39], [9.62, 2.18, 1.525 + i * 0.39])
    b.box('#f0efec', [9.5, 0.862, 2.92], [9.9, 1.1, 3.18])
    b.box('#1e1f21', [9.496, 0.89, 2.94], [9.5, 1.07, 3.1])
    b.solid(xf, 0.6, 9.95, 3.48)
  })
  b.item('old-fridge', { room: 'kitchen', name: 'Old fridge' }, () => {
    // Door faces the window side of the kitchen.
    soft(b, '#eeede6', [7.6, 0.02, 0.64], [8.16, 1.45, 1.2], 0.03)
    b.box('#d9d8d0', [8.16, 1.1, 0.66], [8.165, 1.106, 1.18])
    b.box('#b9b8b0', [8.16, 0.7, 1.12], [8.2, 1.0, 1.15])
    b.solid(7.55, 0.6, 8.18, 1.22)
  })
  b.item('old-kitchen-table', { room: 'kitchen', name: 'White table' }, () => {
    b.box('#eeede8', [7.6, 0.7, 1.5], [8.25, 0.73, 2.5])
    for (const x of [7.64, 8.17]) for (const z of [1.54, 2.42]) b.box('#e2e0d9', [x, 0, z], [x + 0.04, 0.7, z + 0.04])
    b.cyl('#3f86c9', 7.82, 0.73, 1.75, 0.08, 0.24)
    b.cyl('#3f86c9', 7.82, 0.97, 1.75, 0.075, 0.08, { top: 0.02 })
    b.solid(7.55, 1.5, 8.25, 2.5)
  })
  b.item('old-kitchen-door', { room: 'kitchen', name: 'Kitchen door', door: 'kitchen' }, () => b.at(7.57, 0, 3.63, 0, () => oldLeaf(b, 0.81, 2.06, true)))
  // Built-in cupboard next to the front door, papered like the hall, with brown doors.
  b.item('old-hall-niche', { room: 'hall', name: 'Hall cupboard' }, () => {
    b.box('paperGreen', [7.42, 0, 5.82], [7.47, 2.5, 6.31])
    b.box('paperGreen', [7.42, 2.1, 5.82], [8.4, 2.5, 5.86])
    b.box('oldDoor', [7.47, 2.04, 5.84], [8.4, 2.1, 5.87])
    b.solid(7.42, 5.82, 8.4, 6.31)
  })
  b.item('old-hall-niche-door', { room: 'hall', quiet: true, door: 'hallNiche' }, () => b.at(7.47, 0, 5.84, 0, () => oldLeaf(b, 0.92, 2.04)))
  b.item('old-hall-rugs', { room: 'hall', name: 'Rugs' }, () => {
    b.box('#7b2a24', [4.0, 0, 4.95], [6.3, 0.008, 5.75])
    b.box('#c79b5c', [4.1, 0.008, 5.05], [6.2, 0.01, 5.65])
    b.box('#5a2a5c', [6.6, 0, 5.2], [7.35, 0.008, 6.25])
    b.box('#a8783f', [6.68, 0.008, 5.28], [7.27, 0.01, 6.17])
  })
  b.item('old-switches', { room: 'hall', quiet: true }, () => {
    for (const z of [4.52, 4.67]) lightSwitchOld(b, 8.396, 1.5, z, -PI / 2)
    lightSwitchOld(b, 6.05, 1.5, 4.464, 0)
    lightSwitchOld(b, 3.204, 1.5, 4.55, PI / 2)
  })
  // Things from the living room that waited in the bedroom while the kitchen was done.
  b.item('living-in-bedroom', { room: 'bedroom', name: 'TV and games in storage' }, () => {
    b.box('#b08655', [0.95, 0, 3.72], [2.1, 0.74, 3.86])
    b.box('#1a1a1c', [1.0, 0.06, 3.86], [2.05, 0.7, 3.88])
    games(b, 1.05, 1.4, 3.9, 4.08, 0, 0.42)
    games(b, 1.5, 1.85, 3.9, 4.08, 0, 0.36)
    b.solid(0.95, 3.7, 2.1, 4.1)
  })
  b.item('old-entry', { room: 'hall', quiet: true }, () => {
    b.box('#dcdad0', [6.49, 0, 6.58], [7.4, 2.08, 6.61])
    b.bar('#4a4a48', [6.6, 1.0, 6.55], [6.72, 1.0, 6.55], 0.01)
    b.box('#4a4a48', [6.58, 0.94, 6.57], [6.62, 1.12, 6.58])
  })
  b.item('door-bedroom-old', { door: 'bedroom', quiet: true }, () => b.at(3.2, 0, 4.69, -PI / 2, () => oldLeaf(b, 0.8, 2.03)))
  b.item('door-toilet-old', { door: 'toilet', quiet: true }, () => b.at(8.42, 0, 3.68, -PI / 2, () => oldLeaf(b, 0.64, 2.03)))
  b.item('door-bath-old', { door: 'bath', quiet: true }, () => b.at(8.42, 0, 5.53, PI / 2, () => oldLeaf(b, 0.66, 2.03)))

  b.item('old-balcony', { room: 'balcony', name: 'Old balcony front' }, () => {
    b.box('#5e98a5', [0.49, 0, 0.305], [2.9, 0.98, 0.34], { grain: false })
    for (let i = 1; i < 24; i++) b.box('#4b818e', [0.49 + i * 0.1, 0, 0.34], [0.494 + i * 0.1, 0.96, 0.342])
    b.box('#e6e6e0', [0.49, 0.96, 0.305], [2.9, 1.02, 0.44])
    for (const x of [0.49, 1.08, 1.67, 2.26, 2.84]) b.box('#e6e6e0', [x, 1.02, 0.305], [x + 0.06, 2.5, 0.36])
    for (const y of [1.02, 1.84, 2.24, 2.44]) b.box('#e6e6e0', [0.49, y, 0.305], [2.9, y + 0.06, 0.355])
    b.box('glass', [0.49, 1.08, 0.32], [2.9, 2.44, 0.324], { skip: 'ewtbn' })
  })
  b.item('old-balcony-rack', { room: 'balcony', name: 'Blue rack' }, () => {
    for (const x of [0.53, 0.91]) for (const z of [0.5, 1.28]) b.box('#2d6478', [x, 0, z], [x + 0.035, 1.85, z + 0.035])
    for (const y of [0.15, 0.45, 0.75, 1.1, 1.5]) {
      b.box('#2d6478', [0.53, y - 0.03, 0.5], [0.945, y, 1.315])
      if (y < 1) b.box('oak', [0.54, y, 0.51], [0.935, y + 0.015, 1.3])
    }
    b.box('#1e1f21', [0.61, 0.766, 0.7], [0.85, 0.88, 1.1])
    b.box('#dc4a1f', [0.59, 0.88, 0.68], [0.87, 0.96, 1.12])
    b.solid(0.49, 0.48, 0.97, 1.34)
  })
  b.item('old-balcony-door', { room: 'bedroom', quiet: true }, () => {
    b.box('#d9d7ca', [0.95, 0, 1.59], [1.64, 0.8, 1.65])
    for (const x of [0.95, 1.57]) b.box('#d9d7ca', [x, 0.8, 1.59], [x + 0.08, 2.2, 1.65])
    b.box('#d9d7ca', [1.03, 2.1, 1.59], [1.57, 2.2, 1.65])
    b.box('glass', [1.03, 0.8, 1.616], [1.57, 2.1, 1.624])
    b.at(2.37, 0, 1.66, -PI / 2, () => {
      b.box('#d9d7ca', [0, 0.02, -0.02], [0.68, 0.8, 0.02])
      for (const x of [0, 0.6]) b.box('#d9d7ca', [x, 0.8, -0.02], [x + 0.08, 2.14, 0.02])
      b.box('#d9d7ca', [0.08, 2.05, -0.02], [0.6, 2.14, 0.02])
      b.box('glass', [0.08, 0.8, -0.004], [0.6, 2.05, 0.004])
    })
  })
}

function buildingSite(b) {
  b.item('works-living', { room: 'living', quiet: true }, () => {
    for (let i = 0; i < 4; i++) sack(b, 6.8, 3.7, i * 0.135, 0.1 * (i % 2))
    for (let i = 0; i < 3; i++) sack(b, 6.2, 3.95, i * 0.135, 1.4)
    bucket(b, 5.9, 1.4)
    bucket(b, 6.3, 1.5, '#4d7fb5')
    cable(b, 4.5, 1.5)
    ladder(b, 6.4, 2.4, 0.5)
    b.solid(6.5, 3.5, 7.1, 3.95)
  })
  b.item('works-storage', { room: 'living', name: 'Furniture in storage' }, () => {
    for (let i = 0; i < 7; i++) b.box('alder', [4.9 + (i % 3) * 0.05, 0.02 + i * 0.045, 0.9], [6.9 + (i % 2) * 0.1, 0.055 + i * 0.045, 1.6])
    for (let i = 0; i < 3; i++) b.box('maple', [5.2, 0.34 + i * 0.2, 1.0], [5.9, 0.52 + i * 0.2, 1.5])
    for (let i = 0; i < 4; i++) b.geo('maple', new THREE.BoxGeometry(0.03, 2.0, 0.55, 1, 8, 3), { pos: [7.2 - i * 0.05, 0.98, 2.2 + i * 0.06], rot: [0, 0, -0.12] })
    soft(b, '#8b7f72', [3.3, 0.04, 2.2], [4.2, 0.5, 4.1], 0.06)
    drape(b, '#c9ccca', 3.25, 2.1, 4.28, 4.2, (x, z) => 0.56 + 0.03 * wrinkle(x, z), 0.06)
    for (const [x, z, s] of [[6.3, 3.0, 0.5], [6.85, 3.1, 0.42], [6.4, 3.6, 0.46]]) {
      b.box('#b08655', [x, 0, z], [x + s, s * 0.8, z + s])
      b.box('#d8c49c', [x, s * 0.8, z + s / 2 - 0.03], [x + s, s * 0.8 + 0.002, z + s / 2 + 0.03])
    }
    b.solid(4.9, 0.9, 7.0, 1.6)
    b.solid(6.9, 2.0, 7.4, 2.8)
    b.solid(3.2, 2.1, 4.28, 4.2)
    b.solid(6.3, 3.0, 7.3, 4.1)
  })
  b.item('works-hall', { room: 'hall', quiet: true }, () => {
    for (let i = 0; i < 3; i++) sack(b, 8.1, 5.95, i * 0.135, 1.5)
    sack(b, 5.0, 6.05, 0, 0.1)
    bucket(b, 5.5, 6.1)
    b.box('#26282a', [5.8, 0, 5.85], [6.35, 0.22, 6.2])
    cable(b, 4.1, 5.95)
  })
  b.item('works-bedroom', { room: 'bedroom', quiet: true }, () => {
    b.box('#eceae4', [0.8, 0.68, 4.5], [1.6, 0.71, 5.1])
    for (const x of [0.84, 1.52]) for (const z of [4.54, 5.02]) b.box('#4b86c4', [x, 0, z], [x + 0.04, 0.68, z + 0.04])
    sack(b, 1.0, 5.9, 0, 0.3)
    sack(b, 1.0, 5.9, 0.135, 0.2)
    bucket(b, 1.9, 2.6)
    cable(b, 1.4, 3.6)
    ladder(b, 2.5, 3.4, 0.9)
    b.solid(0.8, 4.5, 1.6, 5.1)
  })
  b.item('works-kitchen', { room: 'kitchen', quiet: true }, () => {
    for (let i = 0; i < 3; i++) sack(b, 9.5, 2.9, i * 0.135, 1.5)
    bucket(b, 9.4, 2.2, '#e0c32e')
    bucket(b, 9.7, 1.9)
    drape(b, '#26282b', 7.55, 0.6, 8.28, 1.3, (x, z) => 2.03 + 0.01 * wrinkle(x, z), 0.06)
  })
  b.item('works-living-late', { room: 'living', quiet: true }, () => {
    for (let i = 0; i < 3; i++) sack(b, 6.7, 3.6, i * 0.135, 0.2)
    sack(b, 6.1, 3.8, 0, 1.2)
    for (let i = 0; i < 6; i++) b.box(['#8a6a45', '#5b7f8c', '#c9b48a'][i % 3], [6.9 + (i % 2) * 0.1, 0.02 + i * 0.03, 1.5], [7.05 + (i % 2) * 0.1, 0.045 + i * 0.03, 3.1])
    bucket(b, 5.8, 3.9, '#2b2c2e')
  })
  b.item('works-balcony', { room: 'balcony', quiet: true }, () => {
    bucket(b, 1.1, 1.0, '#232426')
    b.box('#eceae4', [0.6, 0.5, 0.5], [1.1, 0.53, 0.9])
    for (const x of [0.62, 1.04]) for (const z of [0.52, 0.84]) b.box('#d9d7cf', [x, 0, z], [x + 0.03, 0.5, z + 0.03])
    games(b, 1.4, 1.7, 0.5, 0.65, 0, 0.12)
  })
}

export function buildHistory(b) {
  // Own random sequence: changes to today's furniture must not reshuffle the old flat and its baked light.
  b.seed = 1518446540
  oldFlat(b)
  buildingSite(b)
}

