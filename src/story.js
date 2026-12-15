import * as THREE from 'three'
import { STAGES, LAST } from './timeline.js'
import { ROOMS } from './plan.js'

const STEP_MS = 3600
const $ = (id) => document.getElementById(id)

// Timeline panel plus floating labels over the things that are new at the selected stage.
export function createStory({ world, camera, walker, onToggle }) {
  const panel = $('story')
  const slider = $('story-range')
  const play = $('story-play')
  const pins = $('pins')
  let open = false
  let timer = null
  let labels = []

  slider.max = LAST
  slider.value = LAST
  $('story-ticks').innerHTML = STAGES.map(() => '<i></i>').join('')

  function describe(index, fresh) {
    const stage = STAGES[index]
    $('story-date').textContent = stage.date
    $('story-title').textContent = stage.title
    $('story-note').textContent = stage.note
    const link = $('story-reel')
    link.hidden = !stage.reel
    if (stage.reel) link.href = `https://www.instagram.com/reel/${stage.reel}/`
    slider.setAttribute('aria-valuetext', `${stage.date}, ${stage.title}`)
    ;[...$('story-ticks').children].forEach((el, i) => el.classList.toggle('past', i <= index))

    // One label per name and room, finishes sit in the middle of their room.
    const seen = new Set()
    labels = []
    const add = (label, room, point) => {
      const key = `${label}|${room}`
      if (seen.has(key)) return
      seen.add(key)
      const el = document.createElement('span')
      el.textContent = label
      labels.push({ el, point, room })
    }
    for (const item of fresh.items) add(item.label, item.room, new THREE.Vector3(item.point.x, Math.min(item.top + 0.12, 2.3), item.point.z))
    const perRoom = new Map()
    for (const { label, room } of fresh.finishes) {
      const n = perRoom.get(room) ?? 0
      perRoom.set(room, n + 1)
      const [a, , c] = ROOMS[room].pts
      const x = room === 'hall' ? 5.8 : (a[0] + c[0]) / 2
      const z = room === 'hall' ? 5.3 : (a[1] + c[1]) / 2
      add(label, room, new THREE.Vector3(x, 0.4 + n * 0.5, z + 0.3 - n * 0.5))
    }
    pins.replaceChildren(...labels.map((l) => l.el))
  }

  async function go(index) {
    slider.value = index
    const fresh = await world.setStage(index, { mark: open })
    if (!fresh) return
    walker.place(walker.x, walker.z)
    if (open) describe(index, fresh)
  }

  function stop() {
    clearTimeout(timer)
    timer = null
    play.textContent = 'Play'
    play.setAttribute('aria-pressed', false)
  }
  async function advance() {
    const index = Number(slider.value)
    if (index >= LAST) return stop()
    await go(index + 1)
    if (timer !== null) timer = setTimeout(advance, STEP_MS)
  }
  async function start() {
    play.textContent = 'Pause'
    play.setAttribute('aria-pressed', true)
    timer = 0
    if (Number(slider.value) >= LAST) await go(0)
    if (timer !== null) timer = setTimeout(advance, STEP_MS)
  }
  play.addEventListener('click', () => (timer === null ? start() : stop()))
  slider.addEventListener('input', () => { stop(); go(Number(slider.value)) })

  async function toggle(next = !open) {
    if (next === open) return
    open = next
    stop()
    panel.hidden = !open
    document.body.classList.toggle('story', open)
    pins.replaceChildren()
    labels = []
    onToggle(open)
    await go(open ? Number(slider.value) : LAST)
  }

  const v = new THREE.Vector3()
  return {
    toggle, go,
    get open() { return open },
    get height() { return open ? panel.offsetHeight : 0 },
    // Projects labels to the screen, drops the ones that would overlap or, when walking, belong to other rooms.
    layout(width, height, here) {
      const placed = []
      for (const { el, point, room } of labels) {
        v.copy(point).project(camera)
        const x = ((v.x + 1) / 2) * width
        const y = ((1 - v.y) / 2) * height
        const w = (el.w ||= el.offsetWidth)
        const left = Math.max(6, Math.min(width - w - 6, x - w / 2))
        const box = [left - 4, y - 32, left + w + 4, y]
        const hide = v.z > 1 || (here && here !== room) || y < 70 || y > height - this.height - 6 || x < 0 || x > width
          || placed.some((p) => box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1])
        el.style.opacity = hide ? 0 : 1
        if (hide) continue
        placed.push(box)
        el.style.transform = `translate(${left}px, ${y - 30}px)`
      }
    },
  }
}
