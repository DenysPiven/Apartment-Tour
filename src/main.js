import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './style.css'
import { ROOMS, HEIGHT, SEATS } from './plan.js'
import { createWorld } from './world.js'
import { Walker } from './walker.js'
import { createStory } from './story.js'
import { createPicker } from './picker.js'

const $ = (id) => document.getElementById(id)
const canvas = $('view')
const EYE = 1.5
const CENTER = new THREE.Vector3(5.2, 0, 3.3)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.toneMapping = THREE.NeutralToneMapping
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const scene = new THREE.Scene()
scene.background = new THREE.Color('#14110f')
const camera = new THREE.PerspectiveCamera(70, 1, 0.04, 140)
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

const jump = { y: 0, v: 0 }
const walkPose = () => ({
  position: new THREE.Vector3(walker.x, EYE + jump.y, walker.z),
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

function closeRoof() {
  world.setTopView(false)
  renderer.toneMappingExposure = 1
  cap.visible = false
}

export function setMode(next) {
  if (next === mode) return
  stopTour()
  picker.toggle(false)
  sticks.forEach(dropStick)
  walkTo = null
  seat = null
  document.body.classList.remove('sitting')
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
    fly(walkPose(), 1.1, closeRoof)
  }
}

function teleport(id) {
  const [x, z, yaw] = ROOMS[id].spawn
  picker.toggle(false)
  walkTo = null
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
}).join('')}<path class="me" d="M0-.28L.17.2 0 .1-.17.2Z"/></svg><a href="https://denyspiven.github.io/Side-Projects/">More projects</a>`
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
const MOVES = { KeyW: [1, 0], KeyS: [-1, 0], KeyA: [0, -1], KeyD: [0, 1] }
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey) return
  keys.add(e.code)
  if (e.code === 'Escape') { toggleRooms(false); stopTour(); picker.toggle(false) }
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
  if (e.code === 'Space' && !e.repeat) hop()
  fadeHint()
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => keys.clear())

// Touch: two sticks as on a gamepad, the left one walks and the right one turns the head. Each appears
// right under the thumb on its side of the lower screen; pushing the left one well past the ring runs.
// A swipe above them turns the head too.
const STICK = { radius: 50, dead: 7, run: 74, leash: 96 }
// Full speed of the right stick in rad/s, the travel that reaches it, and how softly the turn starts and stops.
const TURN = { yaw: 1.45, pitch: 0.8, reach: 72, start: 0.16, stop: 0.07 }
const turn = { yaw: 0, pitch: 0 }
function easeTurn(dt) {
  // A mostly sideways push does not rock the view up and down.
  const y = Math.sign(gaze.y) * Math.max(0, Math.abs(gaze.y) - Math.abs(gaze.x) * 0.3)
  const k = 1 - Math.exp(-dt / (gaze.id === null ? TURN.stop : TURN.start))
  turn.yaw += (-gaze.x * TURN.yaw - turn.yaw) * k
  turn.pitch += (-y * TURN.pitch - turn.pitch) * k
}
const makeStick = (id) => ({ id: null, x: 0, y: 0, ox: 0, oy: 0, run: false, base: $(id), knob: $(id).firstElementChild })
const stick = makeStick('stick')
const gaze = makeStick('gaze')
const sticks = [stick, gaze]
const stickFor = (e) => {
  if (e.pointerType !== 'touch' || picker.open || e.clientY < innerHeight * 0.35) return null
  const s = e.clientX < innerWidth * 0.5 ? stick : gaze
  return s.id === null && !(seat && s === stick) ? s : null
}
const pointers = new Map()
const raycaster = new THREE.Raycaster()

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') document.body.classList.add('touch')
  if (tour) return stopTour()
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, at: performance.now() })
  if (mode !== 'walk') return
  canvas.setPointerCapture(e.pointerId)
  const s = stickFor(e)
  if (!s) return
  s.id = e.pointerId
  s.ox = e.clientX
  s.oy = e.clientY
  s.base.classList.add('active')
  moveStick(s, e)
})
function moveStick(s, e) {
  const { radius, dead, run, leash } = STICK
  let dx = e.clientX - s.ox
  let dy = e.clientY - s.oy
  let d = Math.hypot(dx, dy)
  // The ring trails a thumb that wandered off, so turning back reacts at once.
  if (d > leash) {
    s.ox += dx * (1 - leash / d)
    s.oy += dy * (1 - leash / d)
    dx *= leash / d
    dy *= leash / d
    d = leash
  }
  // Looking gets a longer travel and a steeper curve, so small pushes turn slowly and precisely.
  const push = THREE.MathUtils.clamp((d - dead) / ((s === gaze ? TURN.reach : radius) - dead), 0, 1) ** (s === gaze ? 1.6 : 1.3)
  s.x = d ? (dx / d) * push : 0
  s.y = d ? (dy / d) * push : 0
  s.run = s === stick && d > run && -dy > Math.abs(dx)
  s.base.classList.toggle('run', s.run)
  s.base.style.left = `${s.ox}px`
  s.base.style.top = `${s.oy}px`
  const k = Math.min(1, radius / Math.max(1, d))
  s.knob.style.translate = `${dx * k}px ${dy * k}px`
}
function dropStick(s) {
  s.id = null
  s.x = s.y = 0
  s.run = false
  s.base.classList.remove('active', 'run')
  s.base.style.left = s.base.style.top = s.knob.style.translate = ''
}
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId)
  if (!p || mode !== 'walk') return
  const held = sticks.find((s) => s.id === e.pointerId)
  if (held) return moveStick(held, e)
  // A finger steers the head, as in mobile games; the mouse drags the picture.
  const k = e.pointerType === 'touch' ? -0.005 : 0.0036
  look.yaw += (e.clientX - p.x) * k
  look.pitch = THREE.MathUtils.clamp(look.pitch + (e.clientY - p.y) * k, -1.35, 1.35)
  p.x = e.clientX
  p.y = e.clientY
})
function release(e) {
  const p = pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  const held = sticks.find((s) => s.id === e.pointerId)
  if (held) dropStick(held)
  if (p && e.type === 'pointerup' && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 8 && performance.now() - p.at < 350) tap(e)
}
canvas.addEventListener('pointerup', release)
canvas.addEventListener('pointercancel', release)

function tap(e) {
  fadeHint()
  raycaster.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), camera)
  const hits = raycaster.intersectObject(world.root, true).filter((h) => {
    for (let o = h.object; o; o = o.parent) if (!o.visible) return false
    return true
  })
  const hit = hits[0]
  if (!hit) return
  if (mode === 'top') {
    if (!roomAt(hit.point.x, hit.point.z)) return
    walker.place(hit.point.x, hit.point.z)
    look.pitch = -0.08
    setMode('walk')
    return
  }
  if (seat) return standUp()
  const id = hit.object.userData.item
  if (SEATS[id] && hit.distance < 3.5) return sitDown(SEATS[id], hit.point)
  const doorId = world.items.get(id)?.meta.door
  // While colors are being chosen a tap repaints; otherwise doors open and only the rest changes color.
  const dye = hit.distance < 4.5 && world.dyeAt(hits)
  if (dye && picker.open) return picker.dye(dye)
  if (hit.distance < 3.6 && world.toggleFront(id)) return
  if (dye && hit.distance < 3.6 && !['lower', 'upper'].includes(dye)) return picker.dye(dye)
  if (!doorId && hit.distance < 3.6 && picker.owns(id, hit.point)) return picker.toggle(true)
  if (doorId && hit.distance < 3.5) {
    const door = world.doors.get(doorId)
    door.target = door.target ? 0 : 1
  } else if (e.pointerType === 'touch' && stick.id === null && hit.point.y < 0.06 && hit.distance < 8) {
    walkTo = { x: hit.point.x, z: hit.point.z, best: Infinity, stuck: 0 }
    target.position.set(walkTo.x, 0.015, walkTo.z)
  }
}

// Tap on the floor: walk there in a straight line, sliding along furniture, and give up when blocked.
let walkTo = null
const target = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.14, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb443', transparent: true, opacity: 0.85, depthWrite: false }))
target.visible = false
scene.add(target)
function walkToTarget(dt) {
  const [dx, dz] = [walkTo.x - walker.x, walkTo.z - walker.z]
  const left = Math.hypot(dx, dz)
  walkTo.stuck = left < walkTo.best - 0.004 ? 0 : walkTo.stuck + dt
  walkTo.best = Math.min(walkTo.best, left)
  if (left < 0.05 || walkTo.stuck > 0.7) walkTo = null
  else walker.step(Math.min(1, left * 4 + 0.15), 0, Math.atan2(-dx, -dz), dt, left > 2)
}

const hint = $('hint')
const coarse = matchMedia('(pointer: coarse)').matches
if (coarse) document.body.classList.add('touch')
hint.textContent = coarse ? 'Left stick walks, right stick looks. Tap the floor, doors and seats' : 'WASD to walk, arrows to look, click doors and seats'
function fadeHint() { hint.classList.add('gone') }
setTimeout(fadeHint, 7000)

// Sitting: the camera drops onto the nearest seat of a clicked item; moving or clicking again stands up.
let seat = null
const seatPose = () => ({
  position: new THREE.Vector3(seat[0], seat[3], seat[1]),
  quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ')),
})
function sitDown(seats, point) {
  seat = seats.reduce((a, s) => (Math.hypot(s[0] - point.x, s[1] - point.z) < Math.hypot(a[0] - point.x, a[1] - point.z) ? s : a))
  look.yaw = seat[2]
  look.pitch = -0.12
  jump.y = jump.v = 0
  document.body.classList.add('sitting')
  fly(seatPose(), 0.7)
}
function standUp() {
  if (!seat) return
  seat = null
  document.body.classList.remove('sitting')
  fly(walkPose(), 0.6)
}
$('stand').addEventListener('click', standUp)

function hop() {
  if (seat) return standUp()
  if (mode === 'walk' && !tour && jump.y === 0) jump.v = 3.1
}
$('jump').addEventListener('pointerdown', (e) => { e.preventDefault(); hop() })

// Guided flight through every room: position, yaw. Straight lines between neighbours stay inside the flat.
const TOUR = [
  [7.0, 5.6, 1.2], [5.05, 5.1, 0.2], [5.05, 4.1, 0], [5.3, 2.9, 0.25], [5.3, 2.9, -1.4], [5.1, 2.6, 1.3], [5.05, 4.1, 2.6],
  [4.6, 5.05, 1.57], [3.6, 5.1, 1.57], [2.4, 5.05, 1.1], [2.3, 3.2, 0.4], [2.0, 2.15, 0], [1.9, 1.0, 0.5], [1.9, 1.0, -0.7],
  [2.05, 2.2, 3.0], [2.4, 4.9, -1.9], [3.6, 5.1, -1.57], [6.9, 5.0, -0.9], [7.97, 4.1, 0], [8.4, 3.0, 0.2], [8.7, 2.7, -1.3],
  [7.97, 3.9, 3.14], [8.1, 5.2, -1.57], [8.9, 5.2, -1.2], [8.9, 5.25, -2.6], [8.1, 5.2, 1.57], [6.8, 5.5, 1.2],
]
const TOUR_DOORS = ['bedroom', 'bath', 'kitchen', 'balconyBedroom', 'livingLeft', 'livingRight']
let tour = null
function startTour() {
  sticks.forEach(dropStick)
  walkTo = null
  if (seat) { seat = null; document.body.classList.remove('sitting') }
  if (mode === 'top') { setMode('walk') }
  toggleRooms(false)
  picker.toggle(false)
  if (story.open) story.toggle()
  for (const id of TOUR_DOORS) { const d = world.doors.get(id); if (d) d.target = 1 }
  const points = TOUR.map(([x, z]) => new THREE.Vector3(x, EYE, z))
  const yaws = [TOUR[0][2]]
  for (let i = 1; i < TOUR.length; i++) {
    let y = TOUR[i][2]
    while (y - yaws[i - 1] > Math.PI) y -= Math.PI * 2
    while (y - yaws[i - 1] < -Math.PI) y += Math.PI * 2
    yaws.push(y)
  }
  const times = [0]
  for (let i = 1; i < points.length; i++) times.push(times[i - 1] + Math.max(1.4, points[i].distanceTo(points[i - 1]) / 0.75, Math.abs(yaws[i] - yaws[i - 1]) / 0.55))
  tour = { curve: new THREE.CatmullRomCurve3(points, false, 'centripetal'), yaws, times, t: -0.9 }
  fly({ position: points[0], quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, yaws[0], 0, 'YXZ')) }, 0.9)
  document.body.classList.add('touring')
  $('tour-toggle').setAttribute('aria-pressed', true)
  $('tour-toggle').textContent = 'Stop'
  fadeHint()
}
function stopTour() {
  if (!tour) return
  tour = null
  flight = null
  const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
  look.yaw = e.y
  look.pitch = -0.08
  walker.place(camera.position.x, camera.position.z)
  document.body.classList.remove('touring')
  $('tour-toggle').setAttribute('aria-pressed', false)
  $('tour-toggle').textContent = 'Tour'
}
const SPEEDS = [1, 2, 5, 10]
let speed = 1
$('tour-speed').addEventListener('click', () => {
  speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
  $('tour-speed').textContent = `×${speed}`
})
function tourFrame(dt) {
  const { curve, yaws, times } = tour
  tour.t += dt * speed
  const { t } = tour
  if (t < 0) return
  const end = times[times.length - 1]
  if (t >= end) return stopTour()
  let i = 0
  while (times[i + 1] <= t) i++
  const s = (t - times[i]) / (times[i + 1] - times[i])
  const p = curve.getPoint((i + s) / (times.length - 1))
  const k = s * s * (3 - 2 * s)
  camera.position.copy(p)
  camera.quaternion.setFromEuler(new THREE.Euler(-0.08, yaws[i] + (yaws[i + 1] - yaws[i]) * k, 0, 'YXZ'))
  walker.x = p.x
  walker.z = p.z
}
$('tour-toggle').addEventListener('click', () => (tour ? stopTour() : startTour()))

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

// Choosing colors: step back to the doorway, from where the whole wall is in view.
const picker = createPicker({
  world, camera,
  onOpen() {
    stopTour()
    sticks.forEach(dropStick)
    walkTo = null
    seat = null
    document.body.classList.remove('sitting')
    toggleRooms(false)
    fadeHint()
    // This flight may replace the one that leaves the top view.
    closeRoof()
    walker.place(8.05, 3.5)
    look.yaw = innerWidth > innerHeight ? -0.95 : -0.88
    look.pitch = -0.12
    fly(walkPose(), 0.8)
  },
  // The set may have landed where the visitor stands.
  onClose() { walker.place(walker.x, walker.z) },
})

let shift = 0
function resize() {
  const [w, h] = [innerWidth, innerHeight]
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.fov = w > h ? 66 : 86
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
  if (tour && flight) tour.t += dt
  if (flight) {
    flight.t = Math.min(1, (performance.now() - flight.start) / 1000 / flight.seconds)
    const k = flight.t * flight.t * (3 - 2 * flight.t)
    camera.position.lerpVectors(flight.from.position, flight.to.position, k)
    camera.quaternion.slerpQuaternions(flight.from.quaternion, flight.to.quaternion, k)
    if (flight.t === 1) { const { done } = flight; flight = null; done?.() }
  } else if (tour) {
    tourFrame(dt)
  } else if (mode === 'walk') {
    let forward = -stick.y
    let strafe = stick.x
    for (const code of keys) if (MOVES[code]) { forward += MOVES[code][0]; strafe += MOVES[code][1] }
    if (keys.has('ArrowLeft')) look.yaw += 1.9 * dt
    if (keys.has('ArrowRight')) look.yaw -= 1.9 * dt
    easeTurn(dt)
    look.yaw += turn.yaw * dt
    const tilt = (keys.has('ArrowUp') - keys.has('ArrowDown')) * 1.3 + turn.pitch
    if (tilt) look.pitch = THREE.MathUtils.clamp(look.pitch + tilt * dt, -1.35, 1.35)
    if (forward || strafe || seat) walkTo = null
    if (walkTo) walkToTarget(dt)
    if (seat && (forward || strafe)) standUp()
    else {
      if (!seat && (forward || strafe)) walker.step(forward, strafe, look.yaw, dt, keys.has('ShiftLeft') || stick.run)
      if (jump.v || jump.y) {
        jump.v -= 9.8 * dt
        jump.y += jump.v * dt
        if (jump.y <= 0) jump.y = jump.v = 0
      }
      const pose = seat ? seatPose() : walkPose()
      camera.position.copy(pose.position)
      camera.quaternion.copy(pose.quaternion)
    }
  } else orbit.update()
  target.visible = mode === 'walk' && walkTo !== null

  // Slides the picture up so that the timeline panel does not cover it.
  const goal = story.open ? (story.height - (mode === 'top' ? 60 : 0)) / 2 : picker.height / 2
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
    const k = v * v * (3 - 2 * v)
    for (const group of door.groups) {
      if (door.stretch) group.scale.z = 1 - (1 - 1 / door.stretch) * k
      else group.rotation.y = door.angle * k
    }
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
  picker.layout(innerWidth, innerHeight, mode === 'walk' && room === 'kitchen' && !tour && !flight && !story.open)
  if (story.open) story.layout(innerWidth, innerHeight, mode === 'walk' ? room : null)
}

// Start in front of the kitchen wall while the kitchen is being chosen; the usual start is teleport('hall').
teleport('kitchen')
walker.place(8.05, 3.5)
look.yaw = innerWidth > innerHeight ? -0.95 : -0.88
if (import.meta.env.DEV) window.tour = { startTour, stopTour, walker, look, setMode, teleport, world, camera, renderer, scene, cap, topPose, story, picker, resize }
renderer.setAnimationLoop(frame)
requestAnimationFrame(() => $('loading').classList.add('done'))
