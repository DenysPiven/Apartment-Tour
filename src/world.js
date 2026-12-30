import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { buildScene } from './scene.js'
import { texture } from './textures.js'
import { hiddenBy, buildKitchen, inKitchen, DYES, dyed } from './kitchens.js'
import { LAST, FINISH_NAMES, isPresent, isSlot, finishAt } from './timeline.js'

const LIGHT_RANGE = 4
const EXPOSURE = 5.3
// Reflectivity of glossy finishes against a captured room cubemap.
const GLOSS = { gloss: 0.1, night: 0.06, steel: 0.05, glass: 0.4 }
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
        if (meta.move) {
          holder = new THREE.Group()
          holder.position.set(...meta.move.pivot)
          group.add(holder)
        }
        if (meta.door) group.position.set(built.doors[meta.door].pivot[0], 0, built.doors[meta.door].pivot[1])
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
      if (item.meta.move) g.translate(...item.holder.position.toArray().map((v) => -v))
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
  const addFront = ({ id, meta, holder }) => { if (meta.move) fronts.set(id, { ...meta.move, holder, value: 0, target: 0 }) }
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
    { item: 'hall-wardrobe', w: 0.535, h: 2.16, pos: [4.103, 1.18, 5.808], ry: Math.PI },
    { item: 'hall-stand', w: 0.4, h: 1.09, pos: [5.95, 1.405, 6.095], ry: Math.PI },
    { item: 'bath-vanity', w: 0.37, h: 0.8, pos: [9.015, 1.58, 4.522], ry: 0 },
  ].map(({ item, w, h, pos, ry }) => {
    const mirror = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: 512, textureHeight: Math.round((512 * h) / w), color: 0xb9bdbb })
    mirror.position.set(...pos)
    mirror.rotation.y = ry
    mirror.visible = false
    mirror.userData.item = item
    root.add(mirror)
    return mirror
  })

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
          if (changed && part.item.startsWith('room-')) finishes.set(`${part.slot}`, { label: FINISH_NAMES[name] ?? name, room: part.slot.split('@')[1] })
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
      for (const m of mirrors) m.visible = active && isPresent(m.userData.item, stage) && m.position.distanceTo(camera.position) < 4.2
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

    // Opens or closes a cabinet front; false when the item is not one.
    toggleFront(id) {
      const front = fronts.get(id)
      if (front) front.target = front.target ? 0 : 1
      return Boolean(front)
    },

    tick(now) {
      const step = Math.min(0.05, Math.max(0, (now - ticked) / 1000)) * 2
      ticked = now
      for (const front of fronts.values()) {
        const d = front.target - front.value
        front.value += Math.sign(d) * Math.min(Math.abs(d), step)
        const k = front.value * front.value * (3 - 2 * front.value) * front.amount
        if (front.slide) front.holder.position.x = front.pivot[0] + k
        else front.holder.rotation[front.axis] = k
      }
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
  // One reflection probe in the living room is enough for small glossy surfaces.
  const target = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType })
  const probe = new THREE.CubeCamera(0.05, 20, target)
  probe.position.set(5.2, 1.4, 2.4)
  scene.add(probe)
  probe.update(renderer, scene)
  scene.remove(probe)
  for (const [name, reflectivity] of Object.entries(GLOSS)) {
    Object.assign(material(name), { envMap: target.texture, combine: THREE.MixOperation, reflectivity, needsUpdate: true })
  }
  return world
}
