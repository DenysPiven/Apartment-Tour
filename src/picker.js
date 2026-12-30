import * as THREE from 'three'
import { KITCHENS, DYES } from './kitchens.js'
import { LAST } from './timeline.js'

const KEY = 'kitchen-set'
const COLORS_KEY = 'kitchen-colors'
const ASK = 'Tap any part of the kitchen, or its name here, to change the color.'
const read = (key) => { try { return localStorage.getItem(key) } catch { return null /* private mode */ } }
const write = (key, value) => { try { localStorage.setItem(key, value) } catch { /* private mode */ } }
const $ = (id) => document.getElementById(id)
// On the free wall to the right of the kitchen, between the door and the tiles.
const MARK = new THREE.Vector3(8.95, 1.5, 3.5)

// Kitchen colors: a marker on the wall, a panel with every part and its color, and labels on the built-in appliances.
export function createPicker({ world, camera, onOpen, onClose }) {
  const panel = $('kitchen')
  const marker = $('kitchen-open')
  const list = $('kitchen-list')
  const swatches = $('kitchen-colors')
  const pins = $('kitchen-pins')
  let open = false
  let labels = []

  list.innerHTML = KITCHENS.map(({ id, name }) => `<button type="button" data-id="${id}" aria-pressed="false">${name}</button>`).join('')
  swatches.innerHTML = Object.entries(DYES).map(([id, { name }]) => `<button type="button" data-id="${id}"><i></i>${name}</button>`).join('')

  function showColors() {
    for (const el of swatches.children) {
      const { name, colors } = DYES[el.dataset.id]
      const color = world.colors[el.dataset.id]
      el.firstElementChild.style.backgroundColor = colors[color].color
      el.setAttribute('aria-label', `${name}: ${color}`)
    }
  }

  function describe(id, note) {
    const kitchen = KITCHENS.find((k) => k.id === id)
    $('kitchen-note').textContent = note ?? kitchen.note ?? ASK
    swatches.hidden = id !== 'new'
    for (const el of list.children) el.setAttribute('aria-pressed', el.dataset.id === id)
    labels = world.pins.map(({ label, point }) => {
      const el = document.createElement('span')
      el.textContent = label
      return { el, point: new THREE.Vector3(...point) }
    })
    pins.replaceChildren(...labels.map((l) => l.el))
  }

  function dye(id) {
    world.dye(id)
    write(COLORS_KEY, JSON.stringify(world.colors))
    showColors()
    $('kitchen-note').textContent = `${DYES[id].name}: ${world.colors[id].toLowerCase()}`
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
      describe(world.kitchen, 'The kitchen did not load. Check the connection and tap it again.')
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
      onOpen()
    } else onClose()
  }

  list.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    choose(button.dataset.id)
  })
  marker.addEventListener('click', () => toggle(true))
  $('kitchen-close').addEventListener('click', () => toggle(false))

  swatches.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (button) dye(button.dataset.id)
  })

  let mine = {}
  try { mine = JSON.parse(read(COLORS_KEY)) ?? {} } catch { /* damaged entry */ }
  for (const id of Object.keys(DYES)) if (mine[id] in DYES[id].colors) world.dye(id, mine[id])
  showColors()
  const saved = read(KEY)
  if (saved === 'empty') describe('empty')
  else choose(KITCHENS.some((k) => k.id === saved) ? saved : 'new')

  const v = new THREE.Vector3()
  return {
    toggle, choose, dye,
    get open() { return open },
    get height() { return open ? panel.offsetHeight : 0 },
    // Parts of the wall that open the panel when tapped. Cabinets open their own doors instead.
    owns: (item, point) => world.stage === LAST && !['set-base', 'set-uppers', 'set-cornice'].includes(item)
      && (item.startsWith('set-') || (point.x > 9.3 && point.z > 0.5 && point.z < 3.52)),
    layout(width, height, visible) {
      const show = visible && !open && world.stage === LAST
      marker.hidden = !show
      if (show) {
        // The marker is fixed to its place on the wall and leaves the screen together with it.
        v.copy(MARK).applyMatrix4(camera.matrixWorldInverse)
        const ahead = v.z < -0.05
        v.copy(MARK).project(camera)
        marker.style.visibility = ahead && Math.abs(v.x) < 1.5 && Math.abs(v.y) < 1.2 ? 'visible' : 'hidden'
        marker.style.transform = `translate(${((v.x + 1) / 2) * width}px, ${((1 - v.y) / 2) * height}px) translate(-50%, -50%)`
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
