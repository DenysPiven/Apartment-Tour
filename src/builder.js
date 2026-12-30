import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'

// Collects geometry per item and material. The same deterministic build runs in
// the browser and in the light baker, so vertex order must never depend on the host.
export class Builder {
  constructor() {
    this.parts = new Map()
    this.solids = []
    this.items = new Map()
    this.matrix = new THREE.Matrix4()
    this.current = 'shell'
    this.seed = 7
  }

  random() {
    this.seed = (this.seed * 16807) % 2147483647
    return this.seed / 2147483647
  }

  // Everything built inside `fn` belongs to one item; items are what the renovation timeline toggles.
  item(id, meta, fn) {
    const previous = this.current
    this.current = id
    this.items.set(id, meta)
    fn()
    this.current = previous
  }

  at(x, y, z, rotation, fn) {
    const saved = this.matrix.clone()
    this.matrix.multiply(new THREE.Matrix4().makeRotationY(rotation).setPosition(x, y, z))
    fn()
    this.matrix.copy(saved)
  }

  part(mat) {
    const name = mat[0] === '#' ? 'paint' : mat
    const key = `${this.current}|${name}`
    if (!this.parts.has(key)) {
      this.parts.set(key, { item: this.current, mat: name, position: [], normal: [], uv: [], sample: [], tint: [], index: [] })
    }
    return this.parts.get(key)
  }

  tint(mat) {
    const color = new THREE.Color(mat[0] === '#' ? mat : '#ffffff')
    return [color.r, color.g, color.b]
  }

  // Grid-tessellated parallelogram with normal u x v.
  quad(mat, o, u, v, { unit = false, step = 0.11, swap = false, offset = [0, 0], region = null, turn = false } = {}) {
    const part = this.part(mat)
    const tint = this.tint(mat)
    const O = new THREE.Vector3(...o)
    const U = new THREE.Vector3(...u)
    const V = new THREE.Vector3(...v)
    const lu = U.length()
    const lv = V.length()
    const nu = Math.max(1, Math.ceil(lu / step))
    const nv = Math.max(1, Math.ceil(lv / step))
    const N = new THREE.Vector3().crossVectors(U, V).normalize()
    const worldN = N.clone().transformDirection(this.matrix)
    const base = part.position.length / 3
    const inset = 0.012
    const inU = Math.min(0.4, inset / lu)
    const inV = Math.min(0.4, inset / lv)
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const s = i / nu
        const t = j / nv
        const p = O.clone().addScaledVector(U, s).addScaledVector(V, t).applyMatrix4(this.matrix)
        const q = O.clone()
          .addScaledVector(U, Math.min(1 - inU, Math.max(inU, s)))
          .addScaledVector(V, Math.min(1 - inV, Math.max(inV, t)))
          .addScaledVector(N, 0.006).applyMatrix4(this.matrix)
        part.position.push(p.x, p.y, p.z)
        part.sample.push(q.x, q.y, q.z)
        part.normal.push(worldN.x, worldN.y, worldN.z)
        part.tint.push(...tint)
        const a = unit ? s : s * lu + offset[0]
        const b = unit ? t : t * lv + offset[1]
        if (region) {
          // Part of an atlas: [left, bottom, right, top]. `turn` runs the picture from top to bottom, as on a standing book.
          const [p0, q0] = turn ? [1 - t, s] : [s, t]
          part.uv.push(region[0] + p0 * (region[2] - region[0]), region[1] + q0 * (region[3] - region[1]))
        } else part.uv.push(...(swap ? [b, a] : [a, b]))
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i
        const c = a + nu + 1
        part.index.push(a, a + 1, c + 1, a, c + 1, c)
      }
    }
  }

  // Axis-aligned box in local space. Texture grain follows the longer edge of each face, or runs upwards with grain 'up'.
  box(mat, a, b, { skip = '', step = 0.14, grain = true } = {}) {
    const [x0, y0, z0] = a
    const [x1, y1, z1] = b
    const w = x1 - x0
    const h = y1 - y0
    const d = z1 - z0
    const offset = [this.random() * 3, this.random() * 3]
    const face = (id, o, u, v, lu, lv) => {
      if (!skip.includes(id)) this.quad(mat, o, u, v, { step, swap: grain === 'up' ? !'tb'.includes(id) || lv > lu : grain && lv > lu, offset })
    }
    face('s', [x0, y0, z1], [w, 0, 0], [0, h, 0], w, h)
    face('n', [x1, y0, z0], [-w, 0, 0], [0, h, 0], w, h)
    face('e', [x1, y0, z1], [0, 0, -d], [0, h, 0], d, h)
    face('w', [x0, y0, z0], [0, 0, d], [0, h, 0], d, h)
    face('t', [x0, y1, z1], [w, 0, 0], [0, 0, -d], w, d)
    if (y0 > 0.001) face('b', [x0, y0, z0], [w, 0, 0], [0, 0, d], w, d)
  }

  geo(mat, geometry, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], tess = 0 } = {}) {
    let g = geometry
    if (tess) g = new TessellateModifier(tess, 5).modify(g)
    if (!g.index) g = mergeVertices(g, 1e-4)
    const matrix = new THREE.Matrix4()
      .compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale))
      .premultiply(this.matrix)
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix)
    const part = this.part(mat)
    const tint = this.tint(mat)
    const base = part.position.length / 3
    const p = new THREE.Vector3()
    const n = new THREE.Vector3()
    const { position, normal, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(matrix)
      n.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize()
      part.position.push(p.x, p.y, p.z)
      part.normal.push(n.x, n.y, n.z)
      part.sample.push(p.x + n.x * 0.008, p.y + n.y * 0.008, p.z + n.z * 0.008)
      part.tint.push(...tint)
      part.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
    }
    for (let i = 0; i < g.index.count; i++) part.index.push(base + g.index.getX(i))
  }

  cyl(mat, x, y0, z, r, h, { top = r, sides = 20, rot } = {}) {
    this.geo(mat, new THREE.CylinderGeometry(top, r, h, sides, Math.max(1, Math.round(h / 0.15))), { pos: [x, y0 + h / 2, z], rot })
  }

  // Round bar between two points.
  bar(mat, a, b, r = 0.01, sides = 8) {
    const A = new THREE.Vector3(...a)
    const B = new THREE.Vector3(...b)
    const dir = B.clone().sub(A)
    const g = new THREE.CylinderGeometry(r, r, dir.length(), sides, Math.max(1, Math.round(dir.length() / 0.12)))
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()))
    const mid = A.add(B).multiplyScalar(0.5)
    this.geo(mat, g, { pos: mid.toArray() })
  }

  solid(x0, z0, x1, z1, extra = {}) {
    const a = new THREE.Vector3(x0, 0, z0).applyMatrix4(this.matrix)
    const b = new THREE.Vector3(x1, 0, z1).applyMatrix4(this.matrix)
    this.solids.push({
      x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z), item: this.current, ...extra,
    })
  }
}
