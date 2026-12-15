import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './style.css'
import { ROOMS, HEIGHT } from './plan.js'
import { createWorld } from './world.js'
import { Walker } from './walker.js'
import { createStory } from './story.js'

const $ = (id) => document.getElementById(id)
const canvas = $('view')
const EYE = 1.62
const CENTER = new THREE.Vector3(5.2, 0, 3.3)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.toneMapping = THREE.NeutralToneMapping
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const scene = new THREE.Scene()
scene.background = new THREE.Color('#14110f')
const camera = new THREE.PerspectiveCamera(70, 1, 0.04, 60)
camera.rotation.order = 'YXZ'

await document.fonts.ready
const world = await createWorld(renderer, scene)
const walker = new Walker(world)

// Solid tops of the walls, only visible from above.
const capShape = new THREE.Shape([[-0.02, 0], [10.45, 0], [10.45, 6.8], [-0.02, 6.8]].map(([x, z]) => new THREE.Vector2(x, z)))
for (const { pts } of Object.values(ROOMS)) capShape.holes.push(new THREE.Path(pts.map(([x, z]) => new THREE.Vector2(x, z))))
const capGeometry = new THREE.ShapeGeometry(capShape).rotateX(Math.PI / 2)
const cap = new THREE.Mesh(capGeometry, new THREE.MeshBasicMaterial({ color: '#2c2621', side: THREE.DoubleSide }))
cap.position.y = HEIGHT
cap.visible = false
scene.add(cap)

const look = { yaw: 0, pitch: -0.08 }
let mode = 'walk'
let flight = null

const orbit = new OrbitControls(camera, canvas)
orbit.enabled = false
orbit.enableDamping = true
orbit.maxPolarAngle = 1.15
orbit.minDistance = 3
orbit.maxDistance = 22
orbit.target.copy(CENTER)

const inside = (pts, x, z) => {
  let hit = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [[xi, zi], [xj, zj]] = [pts[i], pts[j]]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit
  }
  return hit
}
const roomAt = (x, z) => Object.keys(ROOMS).find((id) => inside(ROOMS[id].pts, x, z))

const walkPose = () => ({
  position: new THREE.Vector3(walker.x, EYE, walker.z),
  quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ')),
})

function fly(to, seconds, done) {
  const from = { position: camera.position.clone(), quaternion: camera.quaternion.clone() }
  flight = { from, to, t: 0, start: performance.now(), seconds: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.01 : seconds, done }
}

function topPose() {
  // Fit the whole flat on screen; portrait screens look along the long side.
  const portrait = innerHeight > innerWidth
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const [w, h] = portrait ? [8.4, 12.8] : [12.8, 8.6]
  // Keep the flat clear of the timeline panel and the top bar.
  const free = Math.max(0.4, 1 - (story.height + 70) / innerHeight)
  const distance = Math.max(h / 2 / half / free, w / 2 / (half * camera.aspect)) + HEIGHT * 0.6
  const probe = new THREE.PerspectiveCamera()
  const tilt = 0.28
  const position = CENTER.clone().add(portrait
    ? new THREE.Vector3(Math.sin(tilt) * distance, Math.cos(tilt) * distance, 0)
    : new THREE.Vector3(0, Math.cos(tilt) * distance, Math.sin(tilt) * distance))
  probe.position.copy(position)
  probe.lookAt(CENTER)
  return { position, quaternion: probe.quaternion }
}

export function setMode(next) {
  if (next === mode) return
  mode = next
  const top = mode === 'top'
  document.body.classList.toggle('top', top)
  $('top-toggle').setAttribute('aria-pressed', top)
  $('top-toggle').textContent = top ? 'Walk' : 'Top view'
  orbit.enabled = false
  resize()
  if (top) {
    world.setTopView(true)
    renderer.toneMappingExposure = 1.3
    cap.visible = true
    fly(topPose(), 1.1, () => { orbit.target.copy(CENTER); orbit.enabled = true })
  } else {
    fly(walkPose(), 1.1, () => { world.setTopView(false); renderer.toneMappingExposure = 1; cap.visible = false })
  }
}

function teleport(id) {
  const [x, z, yaw] = ROOMS[id].spawn
  walker.place(x, z)
  look.yaw = yaw
  look.pitch = -0.1
  if (mode === 'top') setMode('walk')
  toggleRooms(false)
}

// Room plan
const rooms = $('rooms')
rooms.innerHTML = `<svg viewBox="0.1 -0.1 10.1 6.7">${Object.entries(ROOMS).map(([id, { pts, label }]) => {
  const cx = id === 'hall' ? 5.6 : (pts[0][0] + pts[2][0]) / 2
  const cz = id === 'hall' ? 5.4 : (pts[0][1] + pts[2][1]) / 2
  return `<polygon class="room" data-room="${id}" points="${pts.map((p) => p.join(',')).join(' ')}"/><text x="${cx}" y="${cz + 0.1}">${label}</text>`
}).join('')}<path class="me" d="M0-.28L.17.2 0 .1-.17.2Z"/></svg>`
const me = rooms.querySelector('.me')
rooms.addEventListener('click', (e) => e.target.dataset.room && teleport(e.target.dataset.room))
function toggleRooms(on) {
  rooms.hidden = !on
  $('plan-toggle').setAttribute('aria-pressed', on)
}
$('plan-toggle').addEventListener('click', () => toggleRooms(rooms.hidden))
$('top-toggle').addEventListener('click', () => setMode(mode === 'top' ? 'walk' : 'top'))

// Input
const keys = new Set()
const MOVES = { KeyW: [1, 0], ArrowUp: [1, 0], KeyS: [-1, 0], ArrowDown: [-1, 0], KeyA: [0, -1], KeyD: [0, 1] }
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey) return
  keys.add(e.code)
  if (e.code === 'Escape') toggleRooms(false)
  if (e.code.startsWith('Arrow')) e.preventDefault()
  fadeHint()
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => keys.clear())

const stick = { id: null, x: 0, y: 0 }
const knob = $('stick').firstElementChild
const pointers = new Map()
const raycaster = new THREE.Raycaster()

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') document.body.classList.add('touch')
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now() })
  if (mode !== 'walk') return
  canvas.setPointerCapture(e.pointerId)
  const r = $('stick').getBoundingClientRect()
  if (e.pointerType === 'touch' && stick.id === null && Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < 92) {
    stick.id = e.pointerId
    moveStick(e)
  }
})
function moveStick(e) {
  const r = $('stick').getBoundingClientRect()
  const dx = e.clientX - r.x - r.width / 2
  const dy = e.clientY - r.y - r.height / 2
  const k = Math.min(1, 50 / Math.max(1, Math.hypot(dx, dy)))
  stick.x = (dx * k) / 50
  stick.y = (dy * k) / 50
  knob.style.translate = `${dx * k}px ${dy * k}px`
}
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId)
  if (!p || mode !== 'walk') return
  if (stick.id === e.pointerId) return moveStick(e)
  const k = (e.pointerType === 'touch' ? 0.0052 : 0.0036)
  look.yaw += (e.clientX - p.x) * k
  look.pitch = THREE.MathUtils.clamp(look.pitch + (e.clientY - p.y) * k, -1.35, 1.35)
  p.x = e.clientX
  p.y = e.clientY
})
function release(e) {
  const p = pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if (stick.id === e.pointerId) {
    stick.id = null
    stick.x = stick.y = 0
    knob.style.translate = '0 0'
    return
  }
  if (p && e.type === 'pointerup' && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 8 && performance.now() - p.at < 350) tap(e)
}
canvas.addEventListener('pointerup', release)
canvas.addEventListener('pointercancel', release)

function tap(e) {
  fadeHint()
  raycaster.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera)
  const hit = raycaster.intersectObject(world.root, true).find((h) => {
    for (let o = h.object; o; o = o.parent) if (!o.visible) return false
    return true
  })
  if (!hit) return
  if (mode === 'top') {
    if (!roomAt(hit.point.x, hit.point.z)) return
    walker.place(hit.point.x, hit.point.z)
    look.pitch = -0.08
    setMode('walk')
    return
  }
  const id = hit.object.userData.item
  const doorId = world.items.get(id)?.meta.door
  if (doorId && hit.distance < 3.5) {
    const door = world.doors.get(doorId)
    door.target = door.target ? 0 : 1
  }
}

const hint = $('hint')
const coarse = matchMedia('(pointer: coarse)').matches
if (coarse) document.body.classList.add('touch')
hint.textContent = coarse ? 'Stick to walk, drag to look, tap doors' : 'WASD to walk, drag to look, click doors'
function fadeHint() { hint.classList.add('gone') }
setTimeout(fadeHint, 7000)

const story = createStory({
  world, camera, walker,
  onToggle(open) {
    $('story-toggle').setAttribute('aria-pressed', open)
    toggleRooms(false)
    fadeHint()
    if (open && mode !== 'top') setMode('top')
    else if (mode === 'top') fly(topPose(), 0.6, () => { orbit.target.copy(CENTER); orbit.enabled = true })
    resize()
  },
})
$('story-toggle').addEventListener('click', () => story.toggle())

let shift = 0
function resize() {
  const [w, h] = [innerWidth, innerHeight]
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.fov = w > h ? 66 : 78
  camera.setViewOffset(w, h, 0, shift, w, h)
}
addEventListener('resize', resize)
resize()

const label = $('room')
let shown = ''
const clock = new THREE.Timer()
function frame(now) {
  clock.update(now)
  const dt = Math.min(0.05, clock.getDelta())
  if (flight) {
    flight.t = Math.min(1, (performance.now() - flight.start) / 1000 / flight.seconds)
    const k = flight.t * flight.t * (3 - 2 * flight.t)
    camera.position.lerpVectors(flight.from.position, flight.to.position, k)
    camera.quaternion.slerpQuaternions(flight.from.quaternion, flight.to.quaternion, k)
    if (flight.t === 1) { const { done } = flight; flight = null; done?.() }
  } else if (mode === 'walk') {
    let forward = -stick.y
    let strafe = stick.x
    for (const code of keys) if (MOVES[code]) { forward += MOVES[code][0]; strafe += MOVES[code][1] }
    if (keys.has('ArrowLeft')) look.yaw += 1.9 * dt
    if (keys.has('ArrowRight')) look.yaw -= 1.9 * dt
    if (forward || strafe) walker.step(forward, strafe, look.yaw, dt, keys.has('ShiftLeft'))
    const pose = walkPose()
    camera.position.copy(pose.position)
    camera.quaternion.copy(pose.quaternion)
  } else orbit.update()

  // Slides the picture up so that the timeline panel does not cover it.
  const goal = story.open ? (story.height - (mode === 'top' ? 60 : 0)) / 2 : 0
  if (shift !== goal) {
    shift = Math.abs(goal - shift) < 0.5 ? goal : shift + (goal - shift) * Math.min(1, dt * 5)
    camera.setViewOffset(innerWidth, innerHeight, 0, shift, innerWidth, innerHeight)
  }

  for (const door of world.doors.values()) {
    if (door.value !== door.target) {
      const d = door.target - door.value
      door.value += Math.sign(d) * Math.min(Math.abs(d), dt * 1.9)
    }
    const v = door.value
    for (const group of door.groups) group.rotation.y = door.angle * v * v * (3 - 2 * v)
  }

  const room = roomAt(walker.x, walker.z)
  const text = mode === 'walk' && room ? ROOMS[room].label : ''
  if (text !== shown) {
    shown = text
    label.textContent = text
    for (const el of rooms.querySelectorAll('.room')) el.classList.toggle('here', el.dataset.room === room)
  }
  if (!rooms.hidden) me.setAttribute('transform', `translate(${walker.x} ${walker.z}) rotate(${-THREE.MathUtils.radToDeg(look.yaw)})`)
  world.updateMirrors(camera, mode === 'walk' && !flight)
  world.tick(performance.now())
  renderer.render(scene, camera)
  if (story.open) story.layout(innerWidth, innerHeight, mode === 'walk' ? room : null)
}

teleport('hall')
if (import.meta.env.DEV) window.tour = { walker, look, setMode, teleport, world, camera, renderer, scene, cap, topPose, story, resize }
renderer.setAnimationLoop(frame)
requestAnimationFrame(() => $('loading').classList.add('done'))
