import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Box with rounded edges.
export const soft = (b, mat, a, c, r = 0.05, rot, tess = 0.16) => {
  const size = c.map((v, i) => v - a[i])
  b.geo(mat, new RoundedBoxGeometry(...size, 3, Math.min(r, ...size.map((s) => s / 2.05))), {
    pos: a.map((v, i) => (v + c[i]) / 2), rot, tess,
  })
}

// Parts of the flat that move when tapped. Their ids are `<furniture>@<part>`, so they come and go with the furniture.
const place = (b, p) => new THREE.Vector3(...p).applyMatrix4(b.matrix).toArray()
// Where the front of the furniture looks. The other sides are lit as if the part stood open.
export const facing = (b) => new THREE.Vector3(0, 0, 1).transformDirection(b.matrix).toArray()

// Turns around an upright axis; a positive amount is counterclockwise seen from above.
export const swing = (b, id, room, pivot, amount, fn) => b.item(id, { room, quiet: true, move: { pivot: place(b, pivot), axis: 'y', amount, front: facing(b) } }, fn)

// Moves by `shift`. Doors with the same `rail` would run into each other, so only one of them stays open.
export function slide(b, id, room, shift, fn, rail) {
  const pivot = place(b, [0, 0, 0])
  b.item(id, { room, quiet: true, move: { pivot, shift: place(b, shift).map((v, i) => v - pivot[i]), rail, front: rail ? undefined : facing(b) } }, fn)
}

// Open body of a cabinet that looks along local +z.
export function carcass(b, mat, [x0, y0, z0], [x1, y1, z1], { shelves = [], t = 0.016 } = {}) {
  b.box(mat, [x0, y0, z0], [x0 + t, y1, z1])
  b.box(mat, [x1 - t, y0, z0], [x1, y1, z1])
  b.box(mat, [x0 + t, y0, z0], [x1 - t, y0 + t, z1])
  b.box(mat, [x0 + t, y1 - t, z0], [x1 - t, y1, z1])
  b.box(mat, [x0 + t, y0 + t, z0], [x1 - t, y1 - t, z0 + 0.008])
  for (const y of shelves) b.box(mat, [x0 + t, y, z0 + 0.008], [x1 - t, y + 0.014, z1 - 0.02])
}

// Drawer with its front at local z = 0 and the tray behind it.
export function drawer(b, id, room, mat, [x0, x1], [y0, y1], depth, { handle, load, wood = '#d9cdb4', pull = depth * 0.8 } = {}) {
  slide(b, id, room, [0, 0, pull], () => {
    b.box(mat, [x0 + 0.002, y0 + 0.002, -0.018], [x1 - 0.002, y1 - 0.002, 0])
    const [a, c, y, top] = [x0 + 0.022, x1 - 0.022, y0 + 0.022, y0 + 0.022 + Math.min(0.13, (y1 - y0) * 0.65)]
    b.box(wood, [a, y, -depth], [c, y + 0.008, -0.018])
    b.box(wood, [a, y + 0.008, -depth], [a + 0.01, top, -0.018])
    b.box(wood, [c - 0.01, y + 0.008, -depth], [c, top, -0.018])
    b.box(wood, [a + 0.01, y + 0.008, -depth], [c - 0.01, top, -depth + 0.01])
    handle?.()
    load?.(a + 0.01, c - 0.01, y + 0.009)
  })
}

// Roller blind facing local +z: the cassette stays, the fabric unrolls and carries a weight bar along.
// `cord` is the side its cord hangs on. `start` is how far down it hangs at first; `door` makes it turn with a door leaf.
export function blind(b, id, room, x0, x1, top, bottom, z, { start = 0, cord = 'right', ...extra } = {}) {
  const meta = { room, quiet: true, blind: id, ...extra }
  const [edge, xm] = [top - 0.04, (x0 + x1) / 2]
  b.item(id, meta, () => {
    b.box('#f1f1ee', [x0, edge, z], [x1, top, z + 0.034], { grain: false })
    const x = cord === 'left' ? x0 + 0.012 : x1 - 0.012
    b.bar('#d9dad6', [x, edge, z + 0.026], [x, edge - 0.45, z + 0.026], 0.0018, 5)
  })
  b.item(`${id}@fabric`, { ...meta, move: { pivot: place(b, [xm, edge, z]), roll: true, start } }, () => b.box('#f4f3ee', [x0 + 0.006, bottom, z + 0.01], [x1 - 0.006, edge, z + 0.013], { grain: false }))
  b.item(`${id}@bar`, { ...meta, move: { pivot: place(b, [xm, edge, z]), shift: [0, bottom - edge, 0], even: true, start } }, () => b.box('#e2e2dd', [x0 + 0.006, edge - 0.02, z + 0.005], [x1 - 0.006, edge, z + 0.018], { grain: false }))
}
