import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// Faint reflections on door glass, windows, the TV and the fridge, each rendered from its own mirrored viewpoint.
// `side` is the outward normal of the closed part; items of one entry lie in one plane.
const [E, W, S, N] = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
const PLANES = [
  ...['door-bedroom', 'door-toilet', 'door-bath'].flatMap((id) => [E, W].map((side) => ({ items: [id], mat: 'gloss', side, strength: 0.22 }))),
  { items: ['entry-door'], mat: 'gloss', side: N, strength: 0.22 },
  ...['fridge-door', 'fridge-freezer'].map((id) => ({ items: [id], mat: 'steel', side: E, strength: 0.16, blur: 0.006 })),
  { items: ['fridge'], mat: 'steel', side: S, strength: 0.1, blur: 0.012 },
  { items: ['tv'], mat: 'gloss', side: W, strength: 0.16, unless: 'tv-fireplace' },
  { items: ['living-pane-1', 'living-pane-3'], mat: 'glass', side: S, strength: 0.12 },
  { items: ['living-pane-2'], mat: 'glass', side: S, strength: 0.12 },
  { items: ['kitchen-pane-1'], mat: 'glass', side: S, strength: 0.12 },
  { items: ['kitchen-pane-2'], mat: 'glass', side: S, strength: 0.12 },
  { items: ['door-balconyLiving'], mat: 'glass', side: E, strength: 0.12 },
  { items: ['door-balconyBedroom'], mat: 'glass', side: S, strength: 0.12 },
  { items: ['balcony-sash'], mat: 'glass', side: S, strength: 0.12 },
]
// Every reflection draws the flat once more, so only the nearest ones are live.
const LIVE = 2
const RANGE = 5

const shader = {
  name: 'SheenShader',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: 0 }, blur: { value: 0 } },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float strength;
    uniform float blur;
    varying vec4 vUv;
    void main() {
      vec2 at = vUv.xy / vUv.w;
      vec3 sum = texture2D(tDiffuse, at).rgb;
      if (blur > 0.0) {
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 2.4;
          sum += texture2D(tDiffuse, at + blur * sqrt((float(i) + 0.5) / 3.0) * vec2(cos(a), sin(a))).rgb;
        }
        sum /= 13.0;
      }
      gl_FragColor = vec4(min(sum, vec3(3.0)) * color * strength, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

// Faces of the given parts that look along `side`, in the frame of a plane through their middle.
function facesOf(parts, side) {
  const n = new THREE.Vector3(...side)
  const v = new THREE.Vector3()
  const points = []
  for (const { position, normal, index } of parts) {
    for (let i = 0; i < index.length; i += 3) {
      if (![0, 1, 2].every((k) => v.fromArray(normal, index[i + k] * 3).dot(n) > 0.99)) continue
      for (let k = 0; k < 3; k++) points.push(new THREE.Vector3().fromArray(position, index[i + k] * 3))
    }
  }
  // A box can have two such faces one behind the other; the outer one is seen.
  const front = Math.max(...points.map((p) => p.dot(n)))
  const outer = []
  for (let i = 0; i < points.length; i += 3) if (points.slice(i, i + 3).every((p) => front - p.dot(n) < 0.002)) outer.push(...points.slice(i, i + 3))
  const center = new THREE.Box3().setFromPoints(outer).getCenter(new THREE.Vector3())
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
  const back = turn.clone().invert()
  const geometry = new THREE.BufferGeometry().setFromPoints(outer.map((p) => p.sub(center).applyQuaternion(back)))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return { geometry, center, turn }
}

// Reflectors never see each other, otherwise every one of them would draw all the rest again.
let busy = false
export function alone(mirror, others) {
  const draw = mirror.onBeforeRender
  mirror.onBeforeRender = function (...args) {
    if (busy) return
    busy = true
    const hidden = others().filter((o) => o.visible)
    for (const o of hidden) o.visible = false
    draw.apply(this, args)
    for (const o of hidden) o.visible = true
    busy = false
  }
}

export function createReflections(parts, items) {
  const sheens = PLANES.map(({ items: ids, mat, side, strength, blur = 0, unless }) => {
    const { geometry, center, turn } = facesOf(parts.filter((p) => ids.includes(p.item) && p.mat === mat), side)
    const mesh = new Reflector(geometry, { textureWidth: 640, textureHeight: 640, color: 0xffffff, shader, multisample: blur ? 0 : 4 })
    Object.assign(mesh.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    mesh.material.uniforms.blur.value = blur
    mesh.raycast = () => {}
    mesh.visible = false
    const { holder, group, meta } = items.get(ids[0])
    mesh.position.copy(center).sub(meta.move ? new THREE.Vector3(...meta.move.pivot) : group.position)
    mesh.quaternion.copy(turn)
    holder.add(mesh)
    return { mesh, ids, unless, strength, value: 0 }
  })

  const frustum = new THREE.Frustum()
  const matrix = new THREE.Matrix4()
  const eye = new THREE.Vector3()
  return {
    meshes: sheens.map((s) => s.mesh),
    update(camera, active, shows) {
      camera.updateMatrixWorld()
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      const near = []
      for (const sheen of sheens) {
        sheen.goal = 0
        const { mesh, ids, unless } = sheen
        if (!active || !shows(ids[0]) || (unless && shows(unless))) { sheen.value = 0; continue }
        mesh.updateWorldMatrix(true, false)
        eye.copy(camera.position).applyMatrix4(matrix.copy(mesh.matrixWorld).invert())
        const distance = mesh.geometry.boundingBox.distanceToPoint(eye)
        if (eye.z > 0.01 && distance < RANGE && frustum.intersectsObject(mesh)) near.push({ sheen, distance })
      }
      near.sort((a, b) => a.distance - b.distance)
      for (const { sheen, distance } of near.slice(0, LIVE)) sheen.goal = Math.min(1, (RANGE - distance) / 1.5)
      for (const sheen of sheens) {
        sheen.value += (sheen.goal - sheen.value) * 0.18
        sheen.mesh.visible = sheen.value > 0.01
        sheen.mesh.material.uniforms.strength.value = sheen.strength * sheen.value
      }
    },
  }
}
