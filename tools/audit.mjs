// Dev check: lists what arrives and leaves at every stage and flags unknown ids in the presence table.
import { buildScene } from '../src/scene.js'
import { STAGES, isPresent } from '../src/timeline.js'
import { readFileSync } from 'node:fs'
const { parts } = buildScene()
const ids = [...new Set(parts.map((p) => p.item))]
const known = [...readFileSync(new URL('../src/timeline.js', import.meta.url), 'utf8').split('PRESENCE = {')[1].split('\n}')[0].matchAll(/'?([\w-]+)'?: '/g)].map((m) => m[1])
console.log('unknown ids:', known.filter((k) => !ids.includes(k)).join(', ') || 'none')
console.log('always present:', ids.filter((i) => !known.includes(i.split('@')[0])).join(', '))
STAGES.forEach((s, i) => {
  if (!i) return
  console.log(`${i} ${s.date} + ${ids.filter((d) => isPresent(d, i) && !isPresent(d, i - 1)).join(', ')} | - ${ids.filter((d) => !isPresent(d, i) && isPresent(d, i - 1)).join(', ')}`)
})
