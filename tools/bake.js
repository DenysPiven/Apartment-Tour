// Precomputes soft lighting per vertex for every renovation stage: direct lamp light plus diffuse bounces.
// Usage: node tools/bake.js [stage | kitchen id | kitchens ...]   (everything when none are given)
// A kitchen file holds the light of the base vertices inside the kitchen, then of the set itself.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import os from 'node:os'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { buildScene, ALBEDO, NO_OCCLUDE } from '../src/scene.js'
import { LIGHTS } from '../src/plan.js'
import { STAGES, LAST, isPresent, isSlot, finishAt } from '../src/timeline.js'
import { KITCHENS, buildKitchen, hiddenBy, inKitchen, kitchenLights } from '../src/kitchens.js'

const GATHER = Number(process.env.RAYS || 160)
const DIRECT = 40
const BOUNCES = 4

const base = buildScene().parts
const sets = new Map(KITCHENS.filter((k) => k.id !== 'empty').map((k) => [k.id, buildKitchen(k.id).parts]))
const size = (list) => list.reduce((n, p) => n + p.position.length / 3, 0)
const partsOf = ({ kitchen }) => (kitchen ? [...base, ...sets.get(kitchen)] : base)
const present = ({ stage, kitchen }) => {
  const hidden = kitchen ? hiddenBy(kitchen) : new Set()
  return (id) => isPresent(id, stage) && !hidden.has(id)
}

// Light reaches the kitchen only from itself and from the hall behind its door; the rest need not be computed.
const seesKitchen = (x, y, z) => inKitchen(x, y, z) || (x > 5 && x < 8.45 && z > 3.55 && z < 6.4)

function load(job) {
  const { stage } = job
  const parts = partsOf(job)
  const isShown = present(job)
  const total = parts.reduce((n, p) => n + p.position.length / 3, 0)
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const smp = new Float32Array(total * 3)
  const alb = new Float32Array(total * 3)
  const shown = new Uint8Array(total)
  const all = []
  const occ = []
  let cursor = 0
  for (const p of parts) {
    pos.set(p.position, cursor * 3)
    nor.set(p.facing ?? p.normal, cursor * 3)
    smp.set(p.sample, cursor * 3)
    const c = new THREE.Color(ALBEDO[isSlot(p.mat) ? finishAt(p.mat, stage) : p.mat] ?? '#777777')
    for (let i = 0; i < p.position.length / 3; i++) {
      alb[(cursor + i) * 3] = p.tint[i * 3] * c.r
      alb[(cursor + i) * 3 + 1] = p.tint[i * 3 + 1] * c.g
      alb[(cursor + i) * 3 + 2] = p.tint[i * 3 + 2] * c.b
    }
    const visible = isShown(p.item)
    if (visible) {
      for (let i = 0; i < p.position.length / 3; i++) shown[cursor + i] = !job.kitchen || seesKitchen(p.position[i * 3], p.position[i * 3 + 1], p.position[i * 3 + 2]) ? 1 : 0
    }
    if (visible) for (const i of p.index) {
      all.push(cursor + i)
      if (!NO_OCCLUDE.has(p.mat) && !p.moves) occ.push(cursor + i)
    }
    cursor += p.position.length / 3
  }
  return { total, pos, nor, smp, alb, all, occ, shown }
}

if (!isMainThread) {
  let pos, nor, smp, alb, shown, bvh, index, lights
  const setup = (job) => {
    let occ
    lights = LIGHTS.filter((l) => !l.item || isPresent(l.item, job.stage)).concat(job.kitchen ? kitchenLights(job.kitchen) : [])
    ;({ pos, nor, smp, alb, occ, shown } = load(job))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(occ), 1))
    bvh = new MeshBVH(g)
    index = g.index.array
  }
  const light = new Float32Array(workerData.light)
  const next = new Float32Array(workerData.next)
  const valid = new Uint8Array(workerData.valid)
  const ray = new THREE.Ray()
  const o = new THREE.Vector3()
  const n = new THREE.Vector3()
  const d = new THREE.Vector3()
  const t = new THREE.Vector3()
  const s = new THREE.Vector3()
  const [A, B, C, bary] = [0, 0, 0, 0].map(() => new THREE.Vector3())
  // Rotation hashed from position so duplicated vertices on shared edges agree.
  const hash = (p) => {
    const h = Math.sin(Math.round(p.x * 200) * 12.9898 + Math.round(p.y * 200) * 78.233 + Math.round(p.z * 200) * 37.719) * 43758.5453
    return h - Math.floor(h)
  }
  const golden = 0.61803398875
  parentPort.on('message', ({ job, pass, from, to }) => {
    if (job) {
      setup(job)
      parentPort.postMessage('ready')
      return
    }
    for (let i = from; i < to; i++) {
      if (!shown[i]) {
        next.fill(0, i * 3, i * 3 + 3)
        continue
      }
      o.fromArray(smp, i * 3)
      n.fromArray(nor, i * 3)
      const spin = hash(o)
      let [r, gg, b] = [0, 0, 0]
      if (pass === 0) {
        for (const L of lights) {
          if ((L.pos[0] - o.x) ** 2 + (L.pos[2] - o.z) ** 2 > 60) continue
          let sum = 0
          for (let k = 0; k < DIRECT; k++) {
            const a = 2 * Math.PI * (k * golden + spin)
            const q = L.r * Math.sqrt((k + 0.5) / DIRECT)
            d.set(L.pos[0] + q * Math.cos(a) - o.x, L.pos[1] - o.y, L.pos[2] + q * Math.sin(a) - o.z)
            const dist = d.length()
            d.divideScalar(dist)
            const cos = n.dot(d)
            // Mostly downward emission with a little side glow from the diffuser.
            const emit = Math.max(0, d.y) * 0.85 + 0.15
            if (cos <= 0 || d.y < -0.2) continue
            ray.origin.copy(o)
            ray.direction.copy(d)
            if (bvh.raycastFirst(ray, THREE.DoubleSide, 0, dist - 0.02)) continue
            sum += (cos * emit) / (dist * dist + 0.02)
          }
          const w = (sum / DIRECT) * L.r * L.r * 2.2
          r += w * L.color[0]
          gg += w * L.color[1]
          b += w * L.color[2]
        }
      } else {
        s.set(Math.abs(n.x) > 0.9 ? 0 : 1, Math.abs(n.x) > 0.9 ? 1 : 0, 0)
        t.crossVectors(n, s).normalize()
        s.crossVectors(t, n)
        let back = 0
        for (let k = 0; k < GATHER; k++) {
          const u = (k + 0.5) / GATHER
          const a = 2 * Math.PI * (k * golden + spin)
          const q = Math.sqrt(u)
          d.copy(n).multiplyScalar(Math.sqrt(1 - u)).addScaledVector(s, q * Math.cos(a)).addScaledVector(t, q * Math.sin(a))
          ray.origin.copy(o)
          ray.direction.copy(d)
          const hit = bvh.raycastFirst(ray, THREE.DoubleSide)
          if (!hit) continue
          const f = hit.faceIndex * 3
          const [i0, i1, i2] = [index[f], index[f + 1], index[f + 2]]
          A.fromArray(pos, i0 * 3); B.fromArray(pos, i1 * 3); C.fromArray(pos, i2 * 3)
          const ng = hit.face.normal
          if (ng.dot(d) > 0) { back++; continue }
          THREE.Triangle.getBarycoord(hit.point, A, B, C, bary)
          const add = (j, w) => {
            r += light[j * 3] * alb[j * 3] * w
            gg += light[j * 3 + 1] * alb[j * 3 + 1] * w
            b += light[j * 3 + 2] * alb[j * 3 + 2] * w
          }
          add(i0, bary.x); add(i1, bary.y); add(i2, bary.z)
        }
        r /= GATHER; gg /= GATHER; b /= GATHER
        if (pass === 1) valid[i] = back / GATHER > 0.3 ? 0 : 1
      }
      next[i * 3] = r; next[i * 3 + 1] = gg; next[i * 3 + 2] = b
    }
    parentPort.postMessage('done')
  })
  parentPort.postMessage('ready')
} else {
  const most = size(base) + Math.max(...[...sets.values()].map(size))
  const share = (bytes) => new SharedArrayBuffer(bytes)
  const buffers = { light: share(most * 12), next: share(most * 12), valid: share(most) }
  const light = new Float32Array(buffers.light)
  const next = new Float32Array(buffers.next)
  const valid = new Uint8Array(buffers.valid)
  const workers = Array.from({ length: Math.max(1, os.cpus().length - 3) }, () => new Worker(new URL(import.meta.url), { workerData: buffers }))
  await Promise.all(workers.map((w) => new Promise((ok, fail) => { w.once('message', ok); w.once('error', fail) })))
  const CHUNK = 1500
  const broadcast = (message) => Promise.all(workers.map((w) => new Promise((ok) => { w.once('message', ok); w.postMessage(message) })))
  const run = (pass, total) => new Promise((ok, fail) => {
    let cursor = 0
    let active = 0
    const feed = (w) => {
      if (cursor >= total) { if (active === 0) ok(); return }
      const from = cursor
      cursor = Math.min(total, cursor + CHUNK)
      active++
      w.once('message', () => { active--; feed(w) })
      w.postMessage({ pass, from, to: cursor })
    }
    workers.forEach(feed)
  })
  const kitchenJobs = [...sets.keys()].map((kitchen) => ({ stage: LAST, kitchen }))
  const args = process.argv.slice(2)
  const jobs = args.length
    ? args.flatMap((a) => (a === 'kitchens' ? kitchenJobs : /^\d+$/.test(a) ? { stage: Number(a) } : kitchenJobs.filter((j) => j.kitchen === a)))
    : [...[...STAGES.keys()].map((stage) => ({ stage })), ...kitchenJobs]
  mkdirSync(new URL('../public/light/', import.meta.url), { recursive: true })
  for (const job of jobs) {
  const parts = partsOf(job)
  const total = size(parts)
  const name = job.kitchen ? `kitchen-${job.kitchen}` : job.stage
  const started = Date.now()
  const { all, shown } = load(job)
  await broadcast({ job })
  valid.fill(1)
  const sum = new Float32Array(total * 3)
  for (let pass = 0; pass <= BOUNCES; pass++) {
    await run(pass, total)
    light.set(next)
    for (let i = 0; i < sum.length; i++) sum[i] += next[i]
  }

  // Vertices buried inside other geometry take the light of their visible neighbours.
  for (let round = 0; round < 12; round++) {
    const acc = new Float32Array(total * 4)
    for (let f = 0; f < all.length; f += 3) {
      for (const [i, j] of [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]]) {
        const [a, c] = [all[f + i], all[f + j]]
        if (valid[a] || !valid[c]) continue
        for (let k = 0; k < 3; k++) acc[a * 4 + k] += sum[c * 3 + k]
        acc[a * 4 + 3]++
      }
    }
    for (let i = 0; i < total; i++) {
      if (valid[i] || !acc[i * 4 + 3]) continue
      for (let k = 0; k < 3; k++) sum[i * 3 + k] = acc[i * 4 + k] / acc[i * 4 + 3]
      valid[i] = 1
    }
  }
  // Sampling noise shows most on the plain ceilings, so relax it along the mesh edges.
  let first = 0
  for (const p of parts) {
    const count = p.position.length / 3
    if (p.mat === 'ceiling') {
      for (let round = 0; round < 8; round++) {
        const acc = new Float32Array(count * 4)
        for (let f = 0; f < p.index.length; f += 3) {
          for (const [i, j] of [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]]) {
            const [a, c] = [p.index[f + i], p.index[f + j]]
            for (let k = 0; k < 3; k++) acc[a * 4 + k] += sum[(first + c) * 3 + k]
            acc[a * 4 + 3]++
          }
        }
        for (let i = 0; i < count; i++) if (acc[i * 4 + 3]) for (let k = 0; k < 3; k++) sum[(first + i) * 3 + k] = 0.4 * sum[(first + i) * 3 + k] + (0.6 * acc[i * 4 + k]) / acc[i * 4 + 3]
      }
    }
    first += count
  }
  let keep = Array.from({ length: total }, (_, i) => i)
  if (job.kitchen) {
    const own = size(base)
    const { pos } = load(job)
    keep = keep.filter((i) => i >= own || inKitchen(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]))
  }
  const out = new Uint8Array(keep.length * 3)
  keep.forEach((v, i) => { for (let k = 0; k < 3; k++) out[i * 3 + k] = shown[v] ? Math.min(255, Math.round(Math.sqrt(sum[v * 3 + k] / 4) * 255)) : 0 })
  const packed = gzipSync(out, { level: 9 })
  writeFileSync(new URL(`../public/light/${name}.gz`, import.meta.url), packed)
  console.log(`${name}: ${((Date.now() - started) / 1000).toFixed(0)}s, ${(packed.length / 1024).toFixed(0)} KB`)
  }
  workers.forEach((w) => w.terminate())
}
