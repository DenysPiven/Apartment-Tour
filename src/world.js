import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { OBB } from 'three/addons/math/OBB.js'
import { createReflections, alone } from './reflections.js'
import { buildScene } from './scene.js'
import { texture } from './textures.js'
import { hiddenBy, buildKitchen, inKitchen, DYES, dyed } from './kitchens.js'
import { LAST, FINISH_NAMES, isPresent, isSlot, finishAt } from './timeline.js'

const LIGHT_RANGE = 4
const EXPOSURE = 5.3
const FLAT_COLORS = { lampBody: '#8d8d8c', gloss: '#0b0b0c', night: '#0a0d13', mirrorBack: '#8a8d8c' }

export async function createWorld(renderer, scene) {
  const built = buildScene()
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const materials = new Map()
  const material = (name) => {
    if (materials.has(name)) return materials.get(name)
    const unlit = name === 'lamp' || name.startsWith('glow:')
    const m = new THREE.MeshBasicMaterial({ map: texture(name, anisotropy), vertexColors: !unlit })
    if (FLAT_COLORS[name]) m.color.set(FLAT_COLORS[name])
    if (name === 'lamp') m.color.setRGB(4, 3.8, 3.4)
    if (name === 'glass') Object.assign(m, { transparent: true, opacity: 0.13, depthWrite: false })
    if (name === 'curtainPrint') m.side = THREE.DoubleSide
    materials.set(name, m)
    return m
  }

  // Amber layers drawn over things that are new at the selected stage.
  const glow = (opacity) => new THREE.MeshBasicMaterial({
    color: '#ffa51f', transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false,
  })
  const glowItem = glow(0)
  const glowFinish = glow(0)

  const root = new THREE.Group()
  scene.add(root)
  const items = new Map()
  const parts = []
  // Turns built geometry into meshes; `list` receives the parts with their place in the baked light.
  const mount = (source, list, parent = root) => {
    let cursor = 0
    for (const part of source.parts) {
      const count = part.position.length / 3
      if (!items.has(part.item)) {
        const meta = source.items.get(part.item) ?? {}
        const group = new THREE.Group()
        group.name = part.item
        let holder = group
        if (meta.door) group.position.set(built.doors[meta.door].pivot[0], 0, built.doors[meta.door].pivot[1])
        if (meta.move) {
          holder = new THREE.Group()
          holder.position.set(...meta.move.pivot).sub(group.position)
          group.add(holder)
        }
        parent.add(group)
        items.set(part.item, { id: part.item, meta, group, holder, drop: null, center: new THREE.Vector3(), box: new THREE.Box3() })
      }
      const item = items.get(part.item)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(part.position, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(part.uv, 2))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(part.normal, 3))
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
      g.setIndex(part.index)
      g.computeBoundingBox()
      item.box.union(g.boundingBox)
      if (item.meta.move) g.translate(...item.meta.move.pivot.map((v) => -v))
      else g.translate(-item.group.position.x, 0, -item.group.position.z)
      const slot = isSlot(part.mat) ? part.mat : null
      const mesh = new THREE.Mesh(g, slot ? null : material(part.mat))
      mesh.userData = { item: part.item, mat: part.mat, dye: part.dye?.split('-')[0] }
      const halo = new THREE.Mesh(g, slot ? glowFinish : glowItem)
      halo.visible = false
      halo.renderOrder = 2
      halo.raycast = () => {}
      mesh.add(halo)
      item.holder.add(mesh)
      list.push({ ...part, mesh, halo, slot, start: cursor, count })
      cursor += count
    }
  }
  mount(built, parts)
  for (const item of items.values()) item.box.getCenter(item.center)

  // Base vertices that a kitchen file relights, in file order.
  const relit = []
  for (const { position, start, count } of parts) {
    for (let i = 0; i < count; i++) if (inKitchen(position[i * 3], position[i * 3 + 1], position[i * 3 + 2])) relit.push(start + i)
  }

  // The kitchen set on trial. It belongs to today's flat, so other stages never show it.
  let choice = 'empty'
  // Color name of every dyed part of the new kitchen.
  const colors = Object.fromEntries(Object.entries(DYES).map(([id, { start }]) => [id, start]))
  let set = null
  // Doors and drawers of the set and of the fridge: item → how far open it is and should be.
  const fronts = new Map()
  const latches = []
  const addFront = ({ id, meta, holder }) => {
    if (meta.move?.latch) latches.push({ ...meta.move, holder })
    else if (meta.move) fronts.set(id, { id, ...meta.move, blind: meta.blind, holder, home: holder.position.clone(), value: meta.move.start ?? 0, target: meta.move.start ?? 0 })
  }
  for (const item of items.values()) addFront(item)
  function mountKitchen(id, source) {
    if ((set?.id ?? 'empty') === id) return
    if (set) {
      root.remove(set.group)
      for (const { item, mesh } of set.parts) { mesh.geometry.dispose(); items.delete(item); fronts.delete(item) }
      set = null
    }
    if (id === 'empty') return
    set = { id, group: new THREE.Group(), parts: [], hidden: hiddenBy(id), solids: source.solids, pins: source.pins }
    mount(source, set.parts, set.group)
    root.add(set.group)
    const now = performance.now()
    for (const { item: name } of set.parts) {
      const item = items.get(name)
      item.drop = { at: now + 160 * (item.meta.wave ?? 0) }
      addFront(item)
    }
  }

  const mirrors = [
    { item: 'hall-wardrobe@door-2', w: 0.535, h: 2.16, pos: [4.103, 1.18, 5.808], ry: Math.PI },
    { item: 'hall-stand@mirror', w: 0.416, h: 1.104, pos: [5.95, 1.405, 6.097], ry: Math.PI },
    { item: 'bath-vanity@mirror', w: 0.37, h: 0.8, pos: [9.015, 1.58, 4.522], ry: 0 },
  ].map(({ item, w, h, pos, ry }) => {
    const mirror = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: 512, textureHeight: Math.round((512 * h) / w), color: 0xb9bdbb })
    mirror.position.set(...pos)
    mirror.rotation.y = ry
    mirror.visible = false
    mirror.userData.item = item
    mirror.userData.at = new THREE.Vector3(...pos)
    // A mirror on a sliding door moves along with it.
    const { holder, meta } = items.get(item)
    if (meta.move) holder.add(mirror)
    else root.add(mirror)
    if (meta.move) mirror.position.sub(new THREE.Vector3(...meta.move.pivot))
    return mirror
  })

  const reflections = createReflections(parts, items)
  for (const m of [...mirrors, ...reflections.meshes]) alone(m, () => [...mirrors, ...reflections.meshes].filter((o) => o !== m))

  const doors = new Map(Object.entries(built.doors).map(([id, config]) => [id, {
    id, ...config, present: true, target: config.open ? 1 : 0, value: config.open ? 1 : 0,
    groups: [...items.values()].filter((i) => i.meta.door === id).map((i) => i.group),
  }]))

  const lights = new Map()
  const loadLight = (stage) => {
    if (!lights.has(stage)) {
      lights.set(stage, fetch(`${import.meta.env.BASE_URL}light/${stage}.gz?v=${__BAKED__}`).then(async (r) => {
        if (!r.ok) throw new Error(`No light for ${stage}`)
        const bytes = new Uint8Array(await r.arrayBuffer())
        // Some servers already unpack .gz files on the way.
        if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes
        return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      }).catch((error) => { lights.delete(stage); throw error }))
    }
    return lights.get(stage)
  }

  const scale = Float32Array.from({ length: 256 }, (_, v) => (v / 255) ** 2 * LIGHT_RANGE * EXPOSURE)
  let stage = -1
  let request = 0
  let top = false
  let highlight = 0
  let ticked = 0

  const shows = (id) => isPresent(id, stage) && !set?.hidden.has(id)

  function refresh() {
    for (const { id, meta, group } of items.values()) group.visible = shows(id) && !(top && meta.lamp)
    for (const { mat, mesh } of parts) if (mat === 'ceiling') mesh.visible = !top
  }

  // Gives the dyed parts of the set their colors. The baked light stays as it is.
  function paintDyes() {
    for (const part of set?.parts ?? []) {
      if (!part.dye) continue
      const { mat, tint } = dyed(part.dye, colors[part.dye.split('-')[0]])
      part.mesh.material = material(mat)
      const color = part.mesh.geometry.attributes.color
      part.tint = part.tint.map((old, i) => {
        color.array[i] *= tint[i % 3] / old
        return tint[i % 3]
      })
      color.needsUpdate = true
    }
  }

  // Boxes around everything that moves, to find out what would run into what.
  const pose = (mover, v) => {
    if (mover.groups) return new THREE.Matrix4().makeRotationY(mover.angle * v).setPosition(mover.pivot[0], 0, mover.pivot[1])
    const m = new THREE.Matrix4()
    if (mover.shift) return m.setPosition(mover.home.clone().addScaledVector(new THREE.Vector3(...mover.shift), v))
    if (Array.isArray(mover.axis)) return m.makeRotationAxis(new THREE.Vector3(...mover.axis), mover.amount * v).setPosition(mover.home)
    return m[mover.axis === 'z' ? 'makeRotationZ' : 'makeRotationY'](mover.amount * v).setPosition(mover.home)
  }
  const reach = (mover, v) => {
    if (!mover.hull) {
      mover.hull = new THREE.Box3()
      const holders = mover.groups ?? [mover.holder]
      for (const h of holders) for (const { geometry, isReflector } of h.children) if (geometry?.boundingBox && !isReflector) mover.hull.union(geometry.boundingBox)
      mover.hull.expandByScalar(-0.008)
    }
    const matrix = pose(mover, v)
    const box = new OBB().fromBox3(mover.hull)
    box.center.applyMatrix4(matrix)
    box.rotation.setFromMatrix4(matrix)
    return box
  }
  // Fronts of one piece of furniture never disturb each other.
  const family = (mover) => (mover.id.startsWith('set-') ? 'set' : mover.id.startsWith('fridge') ? 'fridge' : mover.id.split('@')[0])
  // Closes whatever stands open in the way of a part that is about to open, and lets it go first.
  function clear(mover) {
    if (mover.stretch || mover.present === false) return
    mover.after = [...fronts.values(), ...doors.values()].filter((other) => {
      if (other === mover || !other.target || other.blind || other.stretch || other.present === false || family(other) === family(mover)) return false
      if (other.holder && !shows(other.id)) return false
      const still = reach(other, 1)
      return Array.from({ length: 13 }, (_, i) => reach(mover, i / 12)).some((box) => box.intersectsOBB(still))
    })
    for (const other of mover.after) other.target = 0
  }
  const tidy = (door) => {
    const inner = [...fronts.values()].filter((f) => !f.rail && f.value > 0 && family(f) === family(door))
    for (const f of inner) f.target = 0
    return inner
  }
  const waits = (mover) => {
    if (mover.after?.some((o) => !o.target && o.value > (mover.rail ? 0.02 : 0.3))) return true
    mover.after = null
    return false
  }

  const world = {
    root, items, doors, fronts,
    get solids() { return set ? [...built.solids, ...set.solids] : built.solids },
    get kitchen() { return choice },
    get colors() { return colors },
    get pins() { return set?.pins ?? [] },
    get stage() { return stage },
    isHidden: (id) => id !== 'shell' && !shows(id),

    // Returns what is new at this stage, or null when a later call replaced this one.
    async setStage(next, { mark = true } = {}) {
      const ticket = ++request
      const wanted = next === LAST ? choice : 'empty'
      const [base, local] = await Promise.all([loadLight(next), wanted === 'empty' ? null : loadLight(`kitchen-${wanted}`)])
      if (ticket !== request) return null
      const source = wanted === 'empty' ? null : buildKitchen(wanted)
      if (source && local.length !== 3 * source.parts.reduce((n, p) => n + p.position.length / 3, relit.length)) throw new Error(`Light of ${wanted} is out of date, bake it again`)
      stage = next
      mountKitchen(wanted, source)
      let light = base
      if (local) {
        light = base.slice()
        relit.forEach((v, i) => { for (let k = 0; k < 3; k++) light[v * 3 + k] = local[i * 3 + k] })
      }
      refresh()
      const fresh = []
      for (const item of items.values()) {
        if (set?.group === item.group.parent) continue
        const isNew = mark && stage > 0 && isPresent(item.id, stage) && !isPresent(item.id, stage - 1)
        item.drop = isNew && !item.meta.shell ? { at: performance.now() + fresh.length * 70 } : null
        item.group.position.y = 0
        item.isNew = isNew
        if (isNew && item.meta.name && !item.meta.quiet) fresh.push({ label: item.meta.name, room: item.meta.room, point: item.center, top: item.box.max.y })
      }
      const finishes = new Map()
      for (const part of parts) {
        let changed = false
        if (part.slot) {
          const name = finishAt(part.slot, stage)
          part.mesh.material = material(name)
          changed = mark && stage > 0 && finishAt(part.slot, stage - 1) !== name
          if (changed && part.item.startsWith('room-')) finishes.set(part.slot.split('@', 2).join('@'), { label: FINISH_NAMES[name] ?? name, room: part.slot.split('@')[1] })
        }
        part.halo.visible = part.slot ? changed : items.get(part.item).isNew && part.mat !== 'glass'
        if (!shows(part.item)) continue
        const { array } = part.mesh.geometry.attributes.color
        for (let i = 0, k = part.start * 3; i < part.count * 3; i++, k++) array[i] = scale[light[k]] * part.tint[i]
        part.mesh.geometry.attributes.color.needsUpdate = true
      }
      paintDyes()
      for (const part of set?.parts ?? []) {
        const { array } = part.mesh.geometry.attributes.color
        for (let i = 0, k = (relit.length + part.start) * 3; i < part.count * 3; i++, k++) array[i] = scale[local[k]] * part.tint[i]
        part.mesh.geometry.attributes.color.needsUpdate = true
      }
      for (const door of doors.values()) door.present = door.groups.some((g) => g.visible)
      highlight = mark ? performance.now() : 0
      if (next < LAST) loadLight(next + 1).catch(() => {})
      return { items: fresh, finishes: [...finishes.values()] }
    },

    // Tries a kitchen set on. When its light cannot be loaded, the previous one stays.
    async setKitchen(id) {
      const previous = choice
      choice = id
      try {
        return await world.setStage(stage, { mark: false })
      } catch (error) {
        // A later choice is already on its way.
        if (choice !== id) return null
        choice = previous
        throw error
      }
    },

    // Ceilings and lamps hide for the top view; walls facing away are culled, so the rooms open up by themselves.
    setTopView(on) { top = on; refresh() },

    updateMirrors(camera, active) {
      for (const m of mirrors) m.visible = active && isPresent(m.userData.item, stage) && m.userData.at.distanceTo(camera.position) < 4.2
      reflections.update(camera, active, shows)
    },

    // Repaints a part of the new kitchen in the named color, or in the next one.
    dye(id, name) {
      const names = Object.keys(DYES[id].colors)
      colors[id] = names.includes(name) ? name : names[(names.indexOf(colors[id]) + 1) % names.length]
      paintDyes()
    },

    // Which part of the new kitchen was tapped. Grates, glass and dials count as the part right behind them.
    dyeAt(hits) {
      const near = hits.filter((h) => h.distance < hits[0].distance + 0.12)
      return near.find((h) => h.object.userData.dye)?.object.userData.dye
        ?? set?.parts.find((p) => p.dye && p.item === hits[0].object.userData.item && p.item.startsWith('set-front-'))?.dye.split('-')[0]
    },

    toggleDoor(id) {
      const door = doors.get(id)
      if (!door.target) clear(door)
      door.target = door.target ? 0 : 1
    },

    // Opens or closes a cabinet front; false when the item is not one.
    toggleFront(id) {
      const front = fronts.get(items.get(id)?.meta.opens ?? id)
      if (!front) return false
      if (!front.target) clear(front)
      // Drawers go back in before a sliding door passes in front of them.
      if (front.rail) front.after = tidy(front)
      front.target = front.target ? 0 : 1
      // Doors on one rail give way to each other.
      if (front.target && front.rail) for (const other of fronts.values()) if (other !== front && other.rail === front.rail) Object.assign(other, { target: 0, after: front.after })
      return true
    },

    // Lowers a blind, or rolls it up when it is all the way down. A tap on the pane behind counts too.
    toggleBlind(id, y) {
      const { blind, blindFrom = 0 } = items.get(id)?.meta ?? {}
      if (!blind || y < blindFrom || !shows(blind)) return false
      for (const front of fronts.values()) if (front.blind === blind) front.target = front.target < 1 ? 1 : 0
      return true
    },

    tick(now) {
      const step = Math.min(0.05, Math.max(0, (now - ticked) / 1000)) * 2
      ticked = now
      for (const front of fronts.values()) {
        const d = waits(front) ? 0 : front.target - front.value
        const v = front.value += Math.sign(d) * Math.min(Math.abs(d), front.blind ? step * 0.4 : step)
        const k = v * v * (3 - 2 * v)
        if (front.roll) front.holder.scale.y = Math.max(0.01, v)
        else if (front.shift) front.shift.forEach((s, i) => front.holder.position.setComponent(i, front.home.getComponent(i) + s * (front.even ? v : k)))
        else if (Array.isArray(front.axis)) front.holder.quaternion.setFromAxisAngle(new THREE.Vector3(...front.axis), k * front.amount)
        else front.holder.rotation[front.axis] = k * front.amount
      }
      for (const door of doors.values()) {
        const d = waits(door) ? 0 : door.target - door.value
        const v = door.value += Math.sign(d) * Math.min(Math.abs(d), step * 0.95)
        const ease = (t) => t * t * (3 - 2 * t)
        const k = door.latch ? ease(Math.max(0, (v - 0.25) / 0.75)) : ease(v)
        for (const group of door.groups) {
          if (door.stretch) group.scale.z = 1 - (1 - 1 / door.stretch) * k
          else group.rotation.y = door.angle * k
        }
      }
      for (const { latch, holder, axis, turn } of latches) holder.rotation[axis] = turn * Math.min(1, doors.get(latch).value / 0.25)
      const age = (now - highlight) / 1000
      const flash = highlight ? Math.max(0, 1 - age / 1.6) : 0
      const pulse = highlight ? 0.5 + 0.5 * Math.sin(age * 2.6) : 0
      glowItem.opacity = 0.5 * flash + (highlight ? 0.16 + 0.16 * pulse : 0)
      glowFinish.opacity = 0.3 * flash + (highlight ? 0.03 + 0.03 * pulse : 0)
      for (const item of items.values()) {
        if (!item.drop) continue
        const t = Math.min(1, Math.max(0, (now - item.drop.at) / 620))
        const back = 1 - (1 - t) ** 3
        item.group.position.y = 1.1 * (1 - back)
        if (t === 1) item.drop = null
      }
    },
  }

  await world.setStage(LAST, { mark: false })
  return world
}
