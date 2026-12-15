// Precomputes soft lighting per vertex for every renovation stage: direct lamp light plus diffuse bounces.
// Usage: node tools/bake.js [stage ...]   (all stages when none are given)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import os from 'node:os'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { buildScene, ALBEDO, NO_OCCLUDE } from '../src/scene.js'
import { LIGHTS } from '../src/plan.js'
import { STAGES, isPresent, isSlot, finishAt } from '../src/timeline.js'

const GATHER = Number(process.env.RAYS || 160)
const DIRECT = 40
const BOUNCES = 4

const { parts } = buildScene()

function load(stage) {
  const total = parts.reduce((n, p) => n + p.position.length / 3, 0)
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const smp = new Float32Array(total * 3)
  const alb = new Float32Array(total * 3)
  const shown = new Uint8Array(total)
  const all = []
  const occ = []
  let base = 0
  for (const p of parts) {
    pos.set(p.position, base * 3)
    nor.set(p.normal, base * 3)
    smp.set(p.sample, base * 3)
    const c = new THREE.Color(ALBEDO[isSlot(p.mat) ? finishAt(p.mat, stage) : p.mat] ?? '#777777')
    for (let i = 0; i < p.position.length / 3; i++) {
      alb[(base + i) * 3] = p.tint[i * 3] * c.r
      alb[(base + i) * 3 + 1] = p.tint[i * 3 + 1] * c.g
      alb[(base + i) * 3 + 2] = p.tint[i * 3 + 2] * c.b
    }
    const visible = isPresent(p.item, stage)
    if (visible) shown.fill(1, base, base + p.position.length / 3)
    if (visible) for (const i of p.index) {
      all.push(base + i)
      if (!NO_OCCLUDE.has(p.mat)) occ.push(base + i)
    }
    base += p.position.length / 3
  }
  return { total, pos, nor, smp, alb, all, occ, shown }
}

if (!isMainThread) {
  let pos, nor, smp, alb, shown, bvh, index, lights
  const setup = (stage) => {
    let occ
    lights = LIGHTS.filter((l) => !l.item || isPresent(l.item, stage))
    ;({ pos, nor, smp, alb, occ, shown } = load(stage))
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
  parentPort.on('message', ({ stage, pass, from, to }) => {
    if (stage !== undefined) {
      setup(stage)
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
  const total = parts.reduce((n, p) => n + p.position.length / 3, 0)
  const share = (bytes) => new SharedArrayBuffer(bytes)
  const buffers = { light: share(total * 12), next: share(total * 12), valid: share(total) }
  const light = new Float32Array(buffers.light)
  const next = new Float32Array(buffers.next)
  const valid = new Uint8Array(buffers.valid)
  const workers = Array.from({ length: Math.max(1, os.cpus().length - 3) }, () => new Worker(new URL(import.meta.url), { workerData: buffers }))
  await Promise.all(workers.map((w) => new Promise((ok, fail) => { w.once('message', ok); w.once('error', fail) })))
  const CHUNK = 1500
  const broadcast = (message) => Promise.all(workers.map((w) => new Promise((ok) => { w.once('message', ok); w.postMessage(message) })))
  const run = (pass) => new Promise((ok, fail) => {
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
  const wanted = process.argv.slice(2).map(Number)
  mkdirSync(new URL('../public/light/', import.meta.url), { recursive: true })
  for (const stage of wanted.length ? wanted : STAGES.keys()) {
  const started = Date.now()
  const { all, shown } = load(stage)
  await broadcast({ stage })
  valid.fill(1)
  const sum = new Float32Array(total * 3)
  for (let pass = 0; pass <= BOUNCES; pass++) {
    await run(pass)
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
  let base = 0
  for (const p of parts) {
    const count = p.position.length / 3
    if (p.mat === 'ceiling') {
      for (let round = 0; round < 8; round++) {
        const acc = new Float32Array(count * 4)
        for (let f = 0; f < p.index.length; f += 3) {
          for (const [i, j] of [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]]) {
            const [a, c] = [p.index[f + i], p.index[f + j]]
            for (let k = 0; k < 3; k++) acc[a * 4 + k] += sum[(base + c) * 3 + k]
            acc[a * 4 + 3]++
          }
        }
        for (let i = 0; i < count; i++) if (acc[i * 4 + 3]) for (let k = 0; k < 3; k++) sum[(base + i) * 3 + k] = 0.4 * sum[(base + i) * 3 + k] + (0.6 * acc[i * 4 + k]) / acc[i * 4 + 3]
      }
    }
    base += count
  }
  const out = new Uint8Array(total * 3)
  for (let i = 0; i < out.length; i++) out[i] = shown[(i / 3) | 0] ? Math.min(255, Math.round(Math.sqrt(sum[i] / 4) * 255)) : 0
  const packed = gzipSync(out, { level: 9 })
  writeFileSync(new URL(`../public/light/${stage}.gz`, import.meta.url), packed)
  console.log(`stage ${stage}: ${((Date.now() - started) / 1000).toFixed(0)}s, ${(packed.length / 1024).toFixed(0)} KB`)
  }
  workers.forEach((w) => w.terminate())
}
