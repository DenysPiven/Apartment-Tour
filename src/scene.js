import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Builder } from './builder.js'
import { blind } from './fronts.js'
import { HEIGHT, ROOMS, OPENINGS, DOORS, LIGHTS, POSTS } from './plan.js'
import { buildFurniture } from './furniture.js'
import { buildHistory } from './history.js'

export const rounded = (w, h, d, r = 0.04, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, r)

const WITH_SKIRTING = new Set(['bedroom', 'living', 'kitchen', 'hall'])

const EPS = 0.02

function holesOnEdge(a, b) {
  const alongX = Math.abs(a[1] - b[1]) < 1e-6
  const line = alongX ? a[1] : a[0]
  const lo = alongX ? Math.min(a[0], b[0]) : Math.min(a[1], b[1])
  const hi = alongX ? Math.max(a[0], b[0]) : Math.max(a[1], b[1])
  const holes = []
  for (const o of Object.values(OPENINGS)) {
    const [c0, c1, s0, s1] = alongX ? [o.z0, o.z1, o.x0, o.x1] : [o.x0, o.x1, o.z0, o.z1]
    const touches = Math.abs(line - c0) < EPS || Math.abs(line - c1) < EPS
    if (touches && s0 > lo - EPS && s1 < hi + EPS) holes.push({ s0, s1, y0: o.y0, y1: o.y1 })
  }
  return { alongX, line, lo, hi, holes }
}

// Hall floor in front of the kitchen, where the tiles run the other way.
const TURN = 'floor@hall@turn'

function buildRoom(b, id) {
  const { pts } = ROOMS[id]
  const finish = { wall: `wall@${id}`, floor: `floor@${id}`, skirting: WITH_SKIRTING.has(id) }
  pts.forEach((a, k) => {
    const c = pts[(k + 1) % pts.length]
    const { alongX, line, lo, hi, holes } = holesOnEdge(a, c)
    const forward = alongX ? c[0] > a[0] : c[1] > a[1]
    const sCuts = [...new Set([lo, hi, ...holes.flatMap((h) => [h.s0, h.s1])])].sort((x, y) => x - y)
    const yCuts = [...new Set([0, HEIGHT, ...holes.flatMap((h) => [h.y0, h.y1])])].sort((x, y) => x - y)
    for (let i = 0; i < sCuts.length - 1; i++) {
      for (let j = 0; j < yCuts.length - 1; j++) {
        const [s0, s1, y0, y1] = [sCuts[i], sCuts[i + 1], yCuts[j], yCuts[j + 1]]
        if (s1 - s0 < 1e-4) continue
        const ms = (s0 + s1) / 2
        const my = (y0 + y1) / 2
        if (holes.some((h) => ms > h.s0 && ms < h.s1 && my > h.y0 && my < h.y1)) continue
        const start = forward ? s0 : s1
        const len = forward ? s1 - s0 : s0 - s1
        const o = alongX ? [start, y0, line] : [line, y0, start]
        const u = alongX ? [len, 0, 0] : [0, 0, len]
        b.quad(finish.wall, o, u, [0, y1 - y0, 0], { step: 0.08, offset: [forward ? s0 : -s1, y0] })
      }
      // Walkable gaps start at the floor; everything else blocks.
      const [s0, s1] = [sCuts[i], sCuts[i + 1]]
      const ms = (s0 + s1) / 2
      const gap = holes.find((h) => ms > h.s0 && ms < h.s1 && h.y0 === 0)
      const out = (alongX ? forward : !forward) ? -0.05 : 0.05
      const rect = (t) => (alongX
        ? [s0, Math.min(line, line + t), s1, Math.max(line, line + t)]
        : [Math.min(line, line + t), s0, Math.max(line, line + t), s1])
      if (!gap) b.solid(...rect(out), { wall: true })
      if (finish.skirting && !gap) {
        const [x0, z0, x1, z1] = rect(-Math.sign(out) * 0.014)
        b.item(`skirting-${id}`, { room: id, name: 'Skirting' }, () => b.box('wenge', [x0, 0, z0], [x1, 0.07, z1]))
      }
      if (finish.skirting) {
        const [x0, z0, x1, z1] = rect(-Math.sign(out) * 0.04)
        b.item(`cornice-${id}`, { room: id, quiet: true }, () => b.box('#f3f1ea', [x0, HEIGHT - 0.05, z0], [x1, HEIGHT, z1], { skip: 't' }))
      }
    }
  })
  const floor = (mat, x0, z0, x1, z1) => b.quad(mat, [x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { step: 0.08, offset: [x0, -z1] })
  const rects = id === 'hall'
    ? [[3.2, 4.46, 8.4, 6.31], [7.55, 3.61, 8.4, 4.46]]
    : [[pts[0][0], pts[0][1], pts[2][0], pts[2][1]]]
  if (id === 'hall') {
    // The tiles turn towards the kitchen in steps of one tile, starting from the inner corner.
    floor(finish.floor, 3.2, 4.46, 7.75, 6.31)
    floor(TURN, 7.55, 3.61, 7.75, 4.46)
    for (let i = 1; i < 5; i++) {
      const [x0, x1, z] = [7.55 + i * 0.2, Math.min(8.4, 7.75 + i * 0.2), 4.46 + i * 0.2]
      floor(TURN, x0, 3.61, x1, z)
      floor(finish.floor, x0, z, x1, 6.31)
    }
  } else floor(finish.floor, ...rects[0])
  for (const [x0, z0, x1, z1] of rects) {
    b.quad('ceiling', [x0, HEIGHT, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], { step: 0.1 })
  }
}

// Inner faces of an opening through a wall.
function reveal(b, o, mat, floor = 'wenge') {
  const [w, h, d] = [o.x1 - o.x0, o.y1 - o.y0, o.z1 - o.z0]
  if (w > d || o === OPENINGS.kitchenHall) {
    b.quad(mat, [o.x0, o.y0, o.z1], [0, 0, -d], [0, h, 0])
    b.quad(mat, [o.x1, o.y0, o.z0], [0, 0, d], [0, h, 0])
  } else {
    b.quad(mat, [o.x0, o.y0, o.z0], [w, 0, 0], [0, h, 0])
    b.quad(mat, [o.x1, o.y0, o.z1], [-w, 0, 0], [0, h, 0])
  }
  b.quad(mat, [o.x0, o.y1, o.z0], [w, 0, 0], [0, 0, d])
  b.quad(floor, [o.x0, o.y0 + 0.001, o.z1], [w, 0, 0], [0, 0, -d], { offset: [o.x0, -o.z1] })
  if (o.y0 === 0) {
    if (w > d) {
      b.solid(o.x0 - 0.05, o.z0, o.x0, o.z1, { wall: true })
      b.solid(o.x1, o.z0, o.x1 + 0.05, o.z1, { wall: true })
    } else {
      b.solid(o.x0, o.z0 - 0.05, o.x1, o.z0, { wall: true })
      b.solid(o.x0, o.z1, o.x1, o.z1 + 0.05, { wall: true })
    }
  }
}

// Casing around an opening on one side of the wall. side: outward direction on the thin axis.
function casing(b, o, axis, face, side, width, depth = 0.015, start = true) {
  const t0 = Math.min(face, face + side * depth)
  const t1 = Math.max(face, face + side * depth)
  const bar = (s0, s1, y0, y1) => (axis === 'x'
    ? b.box('wenge', [s0, y0, t0], [s1, y1, t1])
    : b.box('wenge', [t0, y0, s0], [t1, y1, s1]))
  const [s0, s1] = axis === 'x' ? [o.x0, o.x1] : [o.z0, o.z1]
  if (start) bar(s0 - width, s0, 0, o.y1)
  bar(s1, s1 + width, 0, o.y1)
  bar(start ? s0 - width : s0, s1 + width, o.y1, o.y1 + width)
}

// Dark door leaf with black glass strips; local x runs along the leaf.
function leaf(b, w, h, { mirrorHandle = false, metal = '#0c0c0d', strips = [0.35, 0.62, 0.92, 1.22, 1.52], y = 1.0 } = {}) {
  b.box('wenge', [0, 0.003, -0.02], [w, h, 0.02])
  for (const s of [-1, 1]) {
    const z = s > 0 ? [0.02, 0.023] : [-0.023, -0.02]
    for (const at of strips) b.box('gloss', [0.11, at, z[0]], [w - 0.11, at + 0.045, z[1]])
    for (const x of [0.1, w - 0.11]) b.box('#1d100c', [x, 0.12, z[0]], [x + 0.008, h - 0.1, z[1]])
    const hx = mirrorHandle ? 0.06 : w - 0.06
    const dir = mirrorHandle ? 1 : -1
    b.box(metal, [hx - 0.025, y, s > 0 ? 0.02 : -0.03], [hx + 0.025, y + 0.05, s > 0 ? 0.03 : -0.02])
    b.box(metal, [Math.min(hx, hx + dir * 0.12), y + 0.015, s > 0 ? 0.05 : -0.062], [Math.max(hx, hx + dir * 0.12), y + 0.035, s > 0 ? 0.062 : -0.05])
    b.box(metal, [hx - 0.01, y + 0.015, s > 0 ? 0.03 : -0.05], [hx + 0.01, y + 0.035, s > 0 ? 0.05 : -0.03])
  }
}

// White plastic glazed door: solid bottom panel, glass above.
function glazedDoor(b, w, h, handleAtEnd = true) {
  const f = 0.09
  const bar = (x0, y0, x1, y1) => b.box('#f1f2f2', [x0, y0, -0.03], [x1, y1, 0.03])
  bar(0, 0.03, f, h)
  bar(w - f, 0.03, w, h)
  bar(f, 0.03, w - f, 0.12)
  bar(f, h - f, w - f, h)
  bar(f, 0.72, w - f, 0.8)
  b.box('#e9ebeb', [f, 0.12, -0.015], [w - f, 0.72, 0.015])
  b.box('glass', [f, 0.8, -0.004], [w - f, h - f, 0.004])
  const hx = handleAtEnd ? w - 0.045 : 0.045
  b.box('#ffffff', [hx - 0.014, 1.0, 0.03], [hx + 0.014, 1.13, 0.045])
  b.box('#ffffff', [hx - (handleAtEnd ? 0.12 : 0), 1.06, 0.06], [hx + (handleAtEnd ? 0 : 0.12), 1.08, 0.075])
}

// Window handle: hangs down while closed and lies across the glass, towards `side`, when the sash is open.
function latch(b, id, meta, x, y, z, side) {
  b.item(id, { ...meta, move: { pivot: new THREE.Vector3(x, y, z).applyMatrix4(b.matrix).toArray(), axis: 'z', turn: (side * Math.PI) / 2, latch: meta.door } }, () => {
    b.box('#c4c7c9', [x - 0.008, y - 0.01, z], [x + 0.008, y + 0.01, z + 0.02])
    b.box('#c4c7c9', [x - 0.01, y - 0.12, z + 0.02], [x + 0.01, y + 0.014, z + 0.032])
  })
}

// Window seen from inside at depth z. Each pane is [x0, x1, door]; one with a door opens inwards on hinges at its right side.
function windowUnit(b, o, room, panes, z) {
  const frame = (mat, x0, x1, y0, y1, f, z0, z1) => {
    b.box(mat, [x0, y0, z0], [x0 + f, y1, z1])
    b.box(mat, [x1 - f, y0, z0], [x1, y1, z1])
    b.box(mat, [x0 + f, y0, z0], [x1 - f, y0 + f, z1])
    b.box(mat, [x0 + f, y1 - f, z0], [x1 - f, y1, z1])
  }
  const [y0, y1, slim] = [o.y0, o.y1, 0.025]
  panes.forEach(([x0, x1, door], i) => {
    const id = `${room}-pane-${i + 1}`
    if (!door) {
      b.item(id, { room, quiet: true, shell: true, blind: `${room}-blind-${i + 1}` }, () => {
        frame('#f1f2f2', x0, x1, y0, y1, 0.065, z - 0.01, z + 0.05)
        b.box('glass', [x0 + 0.065, y0 + 0.065, z + 0.01], [x1 - 0.065, y1 - 0.065, z + 0.014], { skip: 'ewtb', grain: false })
      })
      return
    }
    frame('#f1f2f2', x0, x1, y0, y1, slim, z - 0.01, z + 0.05)
    // The upper part belongs to the blind, a tap below it opens the window.
    b.item(id, { room, quiet: true, shell: true, door, pane: [0, 0, 1], blind: `${room}-blind-${i + 1}`, blindFrom: y1 - 0.4 }, () => {
      const [a, c] = [x0 + slim, x1 - slim]
      frame('#f7f8f8', a, c, y0 + slim, y1 - slim, 0.05, z, z + 0.06)
      b.box('glass', [a + 0.05, y0 + slim + 0.05, z + 0.02], [c - 0.05, y1 - slim - 0.05, z + 0.024], { skip: 'ewtb', grain: false })
      const [h, m] = [a + 0.025, (y0 + y1) / 2]
      b.box('#dcdede', [h - 0.013, m - 0.04, z + 0.06], [h + 0.013, m + 0.04, z + 0.07])
    })
    latch(b, `${id}-handle`, { room, quiet: true, shell: true, door, pane: [0, 0, 1] }, x0 + slim + 0.025, (y0 + y1) / 2, z + 0.07, 1)
  })
  b.box('#f5f5f3', [o.x0 - 0.04, o.y0 - 0.03, z], [o.x1 + 0.04, o.y0, 0.56])
}

function buildShell(b) {
  for (const id of Object.keys(ROOMS)) b.item(`room-${id}`, { room: id, shell: true }, () => buildRoom(b, id))

  b.item('openings', { shell: true }, () => {
    const O = OPENINGS
    reveal(b, O.livingHall, 'wall@hall')
    reveal(b, O.kitchenHall, 'wall@hall', TURN)
    reveal(b, O.bedroomHall, 'wall@hall', 'floor@hall')
    for (const o of [O.toiletHall, O.bathHall]) reveal(b, o, 'wall@hall', 'floor@hall')
    reveal(b, O.balconyLiving, 'wall@living', '#2a2a2b')
    reveal(b, O.balconyBedroom, 'wall@bedroom', 'wenge')
    reveal(b, O.livingWindow, '#efeeea', '#f5f5f3')
    reveal(b, O.kitchenWindow, '#efeeea', '#f5f5f3')
    reveal(b, O.entry, 'wall@hall', 'floor@hall')
    windowUnit(b, O.livingWindow, 'living', [[4.39, 5.09], [5.09, 5.79, 'livingWindow'], [5.79, 6.49]], 0.3)
    windowUnit(b, O.kitchenWindow, 'kitchen', [[8.09, 9.0], [9.0, 9.49, 'kitchenWindow']], 0.3)
    b.solid(6.49, 6.57, 7.4, 6.62, { wall: true })
    b.solid(0.95, 1.55, 1.67, 1.7, { wall: true })
    b.solid(0.49, 0.25, 2.9, 0.3, { wall: true })
  })

  const O = OPENINGS
  // Wooden liner that covers the raw edges of a doorway.
  const liner = (o) => reveal(b, { ...o, x0: o.x0 - 0.004, x1: o.x1 + 0.004, z0: o.z0 + 0.004, z1: o.z1 - 0.004, y0: 0.002, y1: o.y1 - 0.004 }, 'wenge')
  // Rebate that the closed leaf rests against; it covers the gaps around the leaf.
  const stop = (o, x0, x1) => {
    for (const [z0, z1] of [[o.z0, o.z0 + 0.026], [o.z1 - 0.026, o.z1]]) b.box('wenge', [x0, 0, z0], [x1, o.y1, z1])
    b.box('wenge', [x0, o.y1 - 0.026, o.z0 + 0.026], [x1, o.y1, o.z1 - 0.026])
  }
  b.item('trim-living', { room: 'living', name: 'Open passage' }, () => {
    casing(b, O.livingHall, 'x', 4.35, -1, 0.025)
    casing(b, O.livingHall, 'x', 4.46, 1, 0.025)
  })
  // The skirting runs on from the hall into the kitchen along the left wall.
  b.item('skirting-hall', { room: 'hall', name: 'Skirting' }, () => b.box('wenge', [7.55, 0, 3.51], [7.564, 0.07, 3.61]))
  b.item('trim-kitchen', { room: 'kitchen', quiet: true }, () => casing(b, O.kitchenHall, 'x', 3.51, -1, 0.02, 0.015, false))
  b.item('trim-entry', { room: 'hall', quiet: true }, () => casing(b, O.entry, 'x', 6.31, -1, 0.025))
  b.item('trim-doors', { room: 'hall', quiet: true }, () => {
    liner(O.bedroomHall)
    stop(O.bedroomHall, 3.15, 3.177)
    casing(b, O.bedroomHall, 'z', 3.09, -1, 0.075)
    casing(b, O.bedroomHall, 'z', 3.2, 1, 0.075)
    for (const o of [O.toiletHall, O.bathHall]) {
      liner(o)
      stop(o, 8.443, 8.47)
      casing(b, o, 'z', 8.4, -1, 0.055)
    }
  })
  b.item('entry-door', { room: 'hall', name: 'Front door' }, () => b.at(7.4, 0, 6.6, Math.PI, () => {
    leaf(b, 0.91, 2.08, { mirrorHandle: true, metal: '#c3c6c8', strips: [0.32, 0.56, 0.8, 1.04, 1.28, 1.52], y: 1.06 })
    // Peephole and three lock plates by the handle.
    b.cyl('#d9dadb', 0.455, 1.45, 0.021, 0.012, 0.004, { rot: [Math.PI / 2, 0, 0], sides: 18 })
    for (const y of [0.98, 1.2, 1.32]) {
      b.box('#c3c6c8', [0.038, y, 0.02], [0.082, y + 0.05, 0.027])
      b.box('#4a4d50', [0.057, y + 0.015, 0.027], [0.063, y + 0.035, 0.028])
    }
  }))

  // Roller blinds on the inner side of the windows and the bedroom balcony door; the one of the living room door hangs on its balcony side.
  const [LW, KW] = [O.livingWindow, O.kitchenWindow]
  blind(b, 'living-blind-1', 'living', 4.43, 5.05, LW.y1 - 0.02, LW.y0 + 0.05, 0.351, { cord: 'left' })
  blind(b, 'living-blind-2', 'living', 5.145, 5.735, LW.y1 - 0.045, LW.y0 + 0.06, 0.361, { door: 'livingWindow', pane: [0, 0, 1] })
  blind(b, 'living-blind-3', 'living', 5.83, 6.45, LW.y1 - 0.02, LW.y0 + 0.05, 0.351, { start: 0.5 })
  blind(b, 'kitchen-blind-1', 'kitchen', 8.13, 8.96, KW.y1 - 0.02, KW.y0 + 0.05, 0.351, { cord: 'left' })
  blind(b, 'kitchen-blind-2', 'kitchen', 9.055, 9.435, KW.y1 - 0.045, KW.y0 + 0.06, 0.361, { door: 'kitchenWindow', pane: [0, 0, 1] })
  blind(b, 'bedroom-blind-1', 'bedroom', 1.0, 1.62, 2.17, 0.78, 1.651, { start: 0.5 })
  b.at(1.67, 0, 1.62, 0, () => blind(b, 'bedroom-blind-2', 'bedroom', 0.07, 0.64, 2.15, 0.78, 0.031, { start: 0.5, door: 'balconyBedroom', pane: [0, 0, 1] }))
  b.at(3.0, 0, 0.52, -Math.PI / 2, () => blind(b, 'living-blind-4', 'living', 0.07, 0.65, 2.07, 0.78, 0.031, { cord: 'left', door: 'balconyLiving', pane: [-1, 0, 0] }))

  // Fixed sash next to the bedroom balcony door, with a solid lower panel.
  b.item('balcony-sash', { room: 'bedroom', name: 'Balcony doors', blind: 'bedroom-blind-1' }, () => {
    b.box('#f1f2f2', [0.95, 0, 1.59], [1.67, 0.8, 1.65])
    b.box('#f1f2f2', [0.95, 0.8, 1.59], [1.03, 2.2, 1.65])
    b.box('#f1f2f2', [1.59, 0.8, 1.59], [1.67, 2.2, 1.65])
    b.box('#f1f2f2', [1.03, 2.12, 1.59], [1.59, 2.2, 1.65])
    b.box('glass', [1.03, 0.8, 1.616], [1.59, 2.12, 1.624])
  })
  b.item('balcony-glazing', { room: 'balcony', name: 'Full-height windows' }, () => {
    for (const x of POSTS) b.box('#f1f2f2', [x, 0, 0.3], [x + 0.05, 2.5, 0.36])
    for (const y of [0, 0.92, 2.22]) b.box('#f1f2f2', [0.49, y, 0.3], [2.9, y + 0.07, 0.355])
    b.box('#f1f2f2', [0.49, 2.4, 0.3], [2.9, 2.5, 0.355])
    for (const [y0, y1] of [[0.07, 0.92], [2.29, 2.4]]) b.box('glass', [0.49, y0, 0.32], [2.9, y1, 0.324], { skip: 'ewtbn' })
  })
  // Four sashes in two pairs; each pair opens inwards from the post between them.
  const sash = (handleAt) => {
    const [w, y0, y1, f] = [0.5, 0.985, 2.225, 0.055]
    for (const [a, c] of [[[0, y0], [f, y1]], [[w - f, y0], [w, y1]], [[f, y0], [w - f, y0 + f]], [[f, y1 - f], [w - f, y1]]]) b.box('#f7f8f8', [...a, -0.035], [...c, 0.015])
    b.box('glass', [f, y0 + f, -0.012], [w - f, y1 - f, -0.008])
    b.box('#ffffff', [handleAt - 0.013, 1.5, 0.015], [handleAt + 0.013, 1.58, 0.03])
  }
  const windows = { room: 'balcony', name: 'Full-height windows', quiet: true }
  for (const [i, x] of [0.555, 1.145, 1.735, 2.325].entries()) {
    const left = i % 2 === 0
    b.item(`balcony-window-${i + 1}`, { ...windows, door: `balconyWindow${i + 1}` }, () => b.at(x, 0, 0.37, 0, () => sash(left ? 0.472 : 0.028)))
    b.at(x, 0, 0.37, 0, () => latch(b, `balcony-window-${i + 1}@handle`, { ...windows, door: `balconyWindow${i + 1}` }, left ? 0.472 : 0.028, 1.545, 0.03, left ? -1 : 1))
  }

  // The view from the north windows at night; hidden in the top view like the lamps.
  b.item('night-city', { lamp: true, quiet: true, shell: true }, () => b.quad('glow:city', [-40, -44, -45], [90, 0, 0], [0, 90, 0], { unit: true, step: 100 }))

  const name = 'New doors'
  b.item('door-bedroom', { door: 'bedroom', room: 'bedroom', name }, () => b.at(3.2, 0, 4.87, -Math.PI / 2, () => leaf(b, 0.8, 2.03)))
  b.item('door-toilet', { door: 'toilet', room: 'toilet', name }, () => b.at(8.42, 0, 3.68, -Math.PI / 2, () => leaf(b, 0.64, 2.03)))
  b.item('door-bath', { door: 'bath', room: 'bath', name }, () => b.at(8.42, 0, 5.53, Math.PI / 2, () => leaf(b, 0.66, 2.03)))
  b.item('door-balconyLiving', { door: 'balconyLiving', room: 'living', pane: [1, 0, 0], blind: 'living-blind-4', blindFrom: 1.6 }, () => b.at(3.0, 0, 1.24, Math.PI / 2, () => glazedDoor(b, 0.72, 2.1, false)))
  b.item('door-balconyBedroom', { door: 'balconyBedroom', room: 'bedroom', quiet: true, pane: [0, 0, 1], blind: 'bedroom-blind-2', blindFrom: 1.6 }, () => b.at(1.67, 0, 1.62, 0, () => glazedDoor(b, 0.71, 2.18, false)))

  for (const [room, r] of [['living', 0.27], ['kitchen', 0.23], ['hall', 0.23], ['bedroom', 0.22], ['toilet', 0], ['bath', 0]]) {
    const [x, , z] = LIGHTS.find((l) => l.id === room).pos
    if (!r) {
      // Small wall light right above the doorway.
      b.item(`lamp-${room}`, { room, lamp: true, quiet: true }, () => {
        b.box('lampBody', [8.5, 2.2, z - 0.15], [8.52, 2.32, z + 0.15])
        b.geo('lamp', new THREE.CapsuleGeometry(0.04, 0.2, 6, 16), { pos: [8.56, 2.26, z], rot: [Math.PI / 2, 0, 0] })
      })
      continue
    }
    b.item(`lamp-${room}`, { room, lamp: true, quiet: true }, () => {
      b.cyl('lampBody', x, 2.425, z, r, 0.075, { sides: 40 })
      b.cyl('lamp', x, 2.415, z, r - 0.02, 0.012, { sides: 40 })
    })
    b.item(`bulb-${room}`, { room, lamp: true, quiet: true }, () => {
      b.bar('lampBody', [x, 2.5, z], [x, 2.22, z], 0.004, 6)
      b.geo('lamp', new THREE.SphereGeometry(0.035, 16, 12), { pos: [x, 2.19, z] })
    })
  }
  b.item('lamp-balcony', { room: 'balcony', lamp: true, name: 'Track light' }, () => {
    b.box('#111112', [0.8, 2.46, 0.888], [2.4, 2.5, 0.912])
    for (let i = 0; i < 5; i++) {
      const x = 0.96 + i * 0.32
      b.cyl('#111112', x, 2.34, 0.9, 0.028, 0.12, { sides: 14 })
      b.cyl('lamp', x, 2.335, 0.9, 0.023, 0.006, { sides: 14 })
    }
  })
}

export function buildScene() {
  const b = new Builder()
  buildShell(b)
  buildFurniture(b)
  buildHistory(b)
  const parts = [...b.parts.values()]
  const v = new THREE.Vector3()
  // Lights the vertices that `chosen` picks as if the part had been moved by `matrix` around the pivot.
  const relight = (part, pivot, matrix, chosen) => {
    part.facing ??= part.normal.slice()
    for (let i = 0; i < part.position.length; i += 3) {
      if (!chosen(i)) continue
      v.fromArray(part.sample, i).sub(pivot).applyMatrix4(matrix).add(pivot).toArray(part.sample, i)
      v.fromArray(part.normal, i).transformDirection(matrix).toArray(part.facing, i)
    }
  }
  for (const part of parts) {
    const { move, door, pane } = b.items.get(part.item) ?? {}
    const towards = (front, i) => v.fromArray(part.normal, i).dot(new THREE.Vector3(...front))
    // Edges of a glazed leaf show only while it stands open; the outer side of a window too.
    if (pane) {
      const { pivot: [x, z], angle } = DOORS[door]
      relight(part, new THREE.Vector3(x, 0, z), new THREE.Matrix4().makeRotationY(angle), (i) => towards(pane, i) < 0.5 && (door.endsWith('Window') || towards(pane, i) > -0.5))
    }
    if (!move) continue
    // Doors cast no baked shade.
    part.moves = true
    const turn = new THREE.Matrix4()
    if (move.shift) turn.makeTranslation(...move.shift)
    else if (Array.isArray(move.axis)) turn.makeRotationAxis(v.fromArray(move.axis), move.amount)
    else if (move.amount) turn.makeRotationY(move.amount)
    // The inner side of the fridge door, up to x = `opened`, and all but the front of other furniture.
    if (move.opened || move.front) relight(part, new THREE.Vector3(...move.pivot), turn, (i) => (move.opened ? part.position[i] <= move.opened : towards(move.front, i) < 0.5))
  }
  return { parts, items: b.items, solids: b.solids, doors: DOORS }
}

// Average albedo used for light bounces, and flags shared with the baker.
export const ALBEDO = {
  paint: '#ffffff', plaster: '#dfdac6', ceiling: '#eeedea', herringbone: '#b0713c', parquetBlock: '#a9653a', plank: '#43322a', plankTurned: '#43322a',
  tile: '#a9c4b6', tileFloor: '#2c7e70', brick: '#e9e8e4', wenge: '#2e1a14', gloss: '#0b0b0c', microwavePanel: '#232426', marks: '#777a7d', oak: '#c48f46', alder: '#c98d3f',
  maple: '#e0c591', mosaic: '#5c9aa5', marble: '#48392d', cloth: '#a9bfd6', duvet: '#17181b', laundry: '#16243f', sofa: '#8b7f72',
  armchair: '#85827e', steel: '#6f7275', frosted: '#cfd6cc', vine: '#c3d3ac', butterflies: '#cdd6c4', glass: '#ffffff', glassware: '#ffffff', paperOld: '#dcd6c6', paperBeige: '#dcc9ac', paperGreen: '#d3d2ab', paperFlower: '#dccfae', bare: '#bfae9a', bareGreen: '#c5c9a6', putty: '#e9e7e2',
  mahogany: '#4c1f13', stoneTop: '#46372c', quartz: '#e3e1dc', beigeTile: '#d3bc9b', oldTop: '#a4633c',
  herringboneOld: '#7d4426', parquetOld: '#6f452c', lino: '#a58a5f', linoTile: '#7f4d2c', stoneLino: '#b39c7c', screed: '#8b8985', boardsRed: '#6a231d', balconyOld: '#a9c2c4', redwood: '#6b2e1a', oldDoor: '#a85b2c', mirrorBack: '#8a8d8c', lamp: '#ffffff', lampBody: '#8d8d8c',
}
export const NO_OCCLUDE = new Set(['glass', 'glassware', 'lamp', 'lampBody', 'curtainPrint', 'glow:bulbs'])
