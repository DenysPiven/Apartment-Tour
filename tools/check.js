import { buildScene } from '../src/scene.js'
const s = buildScene()
let v = 0, t = 0
for (const p of s.parts) { v += p.position.length / 3; t += p.index.length / 3 }
console.log('parts', s.parts.length, 'items', s.items.size, 'vertices', v, 'triangles', t, 'solids', s.solids.length)
console.log([...new Set(s.parts.map((p) => p.mat))].join(' '))
