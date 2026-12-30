import * as THREE from 'three'
import { KITCHENS } from './kitchens.js'
import { LAST } from './timeline.js'

const KEY = 'kitchen'
const MICROWAVE_KEY = 'microwave'
const read = (key) => { try { return localStorage.getItem(key) } catch { return null /* private mode */ } }
const write = (key, value) => { try { localStorage.setItem(key, value) } catch { /* private mode */ } }
const $ = (id) => document.getElementById(id)
const MARK = new THREE.Vector3(9.55, 1.3, 2.1)

// Kitchen chooser: a marker on the wall, a strip of sets at the bottom and labels on the built-in appliances.
export function createPicker({ world, camera, onOpen, onClose }) {
  const panel = $('kitchen')
  const marker = $('kitchen-open')
  const list = $('kitchen-list')
  const pins = $('kitchen-pins')
  let open = false
  let labels = []

  list.innerHTML = KITCHENS.map(({ id, name }) => `<button type="button" data-id="${id}" aria-pressed="false"><img src="${import.meta.env.BASE_URL}kitchens/${id}.jpg?v=${__BAKED__}" alt="" width="264" height="198" loading="lazy" decoding="async" /><span>${name}</span></button>`).join('')

  function describe(id, note) {
    const kitchen = KITCHENS.find((k) => k.id === id)
    $('kitchen-name').textContent = kitchen.name
    $('kitchen-note').textContent = note ?? kitchen.note
    for (const el of list.children) el.setAttribute('aria-pressed', el.dataset.id === id)
    marker.lastElementChild.textContent = world.kitchen === 'empty' ? 'Choose a kitchen' : 'Change the kitchen'
    $('kitchen-microwave').hidden = !world.hasMicrowave
    $('kitchen-microwave').lastElementChild.textContent = world.microwave
    labels = world.pins.map(({ label, point }) => {
      const el = document.createElement('span')
      el.textContent = label
      return { el, point: new THREE.Vector3(...point) }
    })
    pins.replaceChildren(...labels.map((l) => l.el))
  }

  function nextMicrowave() {
    world.setMicrowave()
    write(MICROWAVE_KEY, world.microwave)
    $('kitchen-microwave').lastElementChild.textContent = world.microwave
  }

  async function choose(id) {
    describe(id)
    list.setAttribute('aria-busy', true)
    try {
      // A later choice makes this one resolve to null.
      if (!(await world.setKitchen(id))) return
      describe(id)
      write(KEY, id)
    } catch {
      describe(world.kitchen, 'That set did not load. Check the connection and tap it again.')
    }
    list.removeAttribute('aria-busy')
  }

  function toggle(next = !open) {
    if (next === open) return
    open = next
    panel.hidden = !open
    document.body.classList.toggle('choosing', open)
    if (open) {
      describe(world.kitchen)
      list.querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center' })
      onOpen()
    } else onClose()
  }

  list.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    button.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
    choose(button.dataset.id)
  })
  marker.addEventListener('click', () => toggle(true))
  $('kitchen-close').addEventListener('click', () => toggle(false))

  $('kitchen-microwave').addEventListener('click', () => nextMicrowave())

  const color = read(MICROWAVE_KEY)
  if (color) world.setMicrowave(color)
  const saved = read(KEY)
  if (saved !== 'empty' && KITCHENS.some((k) => k.id === saved)) choose(saved)
  else describe('empty')

  const v = new THREE.Vector3()
  return {
    toggle, choose, nextMicrowave,
    get open() { return open },
    get height() { return open ? panel.offsetHeight : 0 },
    // Parts of the wall that open the chooser when tapped. Cabinets open their own doors instead.
    owns: (item, point) => world.stage === LAST && !['set-base', 'set-uppers', 'set-tall', 'set-bar', 'set-cornice'].includes(item)
      && (item.startsWith('set-') || (point.x > 9.3 && point.z > 0.5 && point.z < 3.52)),
    layout(width, height, visible) {
      const show = visible && !open && world.stage === LAST
      marker.hidden = !show
      if (show) {
        // The marker sticks to the wall and slides along the screen edge when the wall is out of view.
        v.copy(MARK).applyMatrix4(camera.matrixWorldInverse)
        const behind = v.z > -0.05
        const side = Math.sign(v.x) || 1
        v.copy(MARK).project(camera)
        const half = marker.offsetWidth / 2 + 12
        const x = behind ? (side > 0 ? width : 0) : ((v.x + 1) / 2) * width
        const y = behind ? height * 0.45 : ((1 - v.y) / 2) * height
        marker.style.transform = `translate(${Math.max(half, Math.min(width - half, x))}px, ${Math.max(130, Math.min(height * 0.6, y))}px) translate(-50%, -50%)`
      }
      if (!open) return
      const placed = []
      for (const { el, point } of labels) {
        v.copy(point).project(camera)
        const x = ((v.x + 1) / 2) * width
        const y = ((1 - v.y) / 2) * height
        const w = (el.w ||= el.offsetWidth)
        const left = Math.max(6, Math.min(width - w - 6, x - w / 2))
        const box = [left - 4, y - 14, left + w + 4, y + 14]
        const hide = v.z > 1 || x < 0 || x > width || y < 110 || y > height - panel.offsetHeight - 18
          || placed.some((p) => box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1])
        el.style.opacity = hide ? 0 : 1
        if (hide) continue
        placed.push(box)
        el.style.transform = `translate(${left}px, ${y - 13}px)`
      }
    },
  }
}
