// Dev check: walks every renovation stage on a grid and reports rooms that cannot be reached from the hall.
import { buildScene } from '../src/scene.js'
import { ROOMS, OPENINGS } from '../src/plan.js'
import { STAGES, isPresent } from '../src/timeline.js'
import { Walker } from '../src/walker.js'
const { solids, doors } = buildScene()
STAGES.forEach((_, stage) => {
  const world = { solids, isHidden: (id) => id !== 'shell' && !isPresent(id, stage), doors: new Map(Object.entries(doors).map(([id, d]) => [id, { ...d, present: true, value: 1 }])) }
  const walker = new Walker(world)
  const start = ROOMS.hall.spawn
  walker.place(start[0], start[1])
  const key = (x, z) => `${Math.round(x * 12)},${Math.round(z * 12)}`
  const seen = new Map([[key(walker.x, walker.z), [walker.x, walker.z]]])
  const queue = [[walker.x, walker.z]]
  while (queue.length) {
    const [x, z] = queue.pop()
    for (let a = 0; a < 8; a++) {
      walker.x = x; walker.z = z
      walker.step(1, 0, (a * Math.PI) / 4, 0.07, false)
      const k = key(walker.x, walker.z)
      if (!seen.has(k)) { seen.set(k, 1); queue.push([walker.x, walker.z]) }
    }
  }
  const out = []
  for (const [id, { spawn }] of Object.entries(ROOMS)) {
    walker.place(spawn[0], spawn[1])
    const near = [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => seen.has(key(walker.x + i / 12, walker.z + j / 12))))
    const moved = Math.hypot(walker.x - spawn[0], walker.z - spawn[1])
    if (!near) out.push(`${id} unreachable`)
    if (moved > 0.35) out.push(`${id} spawn pushed ${moved.toFixed(2)}`)
  }
  console.log(stage, seen.size, out.join('; ') || 'ok')
})
