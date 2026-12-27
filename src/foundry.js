// Native Blender vertex data baked by scripts/foundry. The game needs all
// target pivots synchronously, even during a single simulation/replay tick.
// Inflate each detail tier on first use, then share the immutable geometry.
import * as T from 'three'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'

// Default enamel only. The normal finish shader keeps baked shadows, lamps
// and any level-specific body paint independent of these accent colours.
export const liveries = {
  'car-cargo': [0xfff6e2, 0xf0b05e],
  'car-carrier': [0xb1a6e6],
  'car-medic': [0xffc194],
  'head-6': [0xe8efea, 0xd19658],
}
const cache = new Map()
const linear = new Uint16Array(256)
for (let i = 0; i < 256; i++) {
  const x = i / 255
  linear[i] = Math.round(65535 * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
}
let archive
function bytes(src) {
  const data = atob(src)
  const packed = new Uint8Array(data.length)
  for (let i = 0; i < data.length; i++) packed[i] = data.charCodeAt(i)
  return gunzipSync(packed)
}
function stock(key, close) {
  const id = key + (close ? '.near' : '.far')
  if (cache.has(id)) return cache.get(id)
  if (!archive) {
    const tag = document.getElementById('foundry')
    archive = JSON.parse(tag.textContent)
    tag.textContent = ''
  }
  if (!archive[id]) throw Error('Missing rolling stock ' + id)
  const data = bytes(archive[id])
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let at = view.getUint32(0, true) + 4
  const manifest = JSON.parse(new TextDecoder().decode(data.subarray(4, at)))
  if (manifest.v !== 1) throw Error('Bad rolling stock format')
  // These two packages baked the central crate and Dawn enamel as fixed
  // colours, unlike the other paintable panels. Tag those faces once per
  // tier, using their original swatches as the shader's reference colours.
  const cargo = key === 'car-cargo'
  const dawn = key === 'head-6'
  if (cargo) manifest.paint[1] = '14866b'
  if (dawn) manifest.paint = ['21b594', '086474']
  const parts = manifest.nodes.map(([name, parent, x, y, z, n, count, act]) => {
    const part = { name, parent: manifest.nodes[parent]?.[0], x, y, z, act }
    if (!n) return part
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < pos.length; i++, at += 2) pos[i] = view.getInt16(at, true) / 4096
    const norm = new Int8Array(data.buffer, data.byteOffset + at, n * 3).slice()
    at += n * 3
    const color = new Uint16Array(n * 3)
    const codes = new Uint8Array(n)
    for (let i = 0, j = 0; i < n; i++) {
      color[j++] = linear[data[at++]]
      color[j++] = linear[data[at++]]
      color[j++] = linear[data[at++]]
      codes[i] = data[at++]
      if ((cargo || dawn) && !codes[i]) {
        const r = data[at - 4],
          g = data[at - 3],
          b = data[at - 2]
        // Occlusion scales each swatch. Compare channel ratios to keep
        // the mint fittings (43ffb5) and the dark running gear untouched.
        if (g > 5 * r && b > 0.75 * g && b < 0.85 * g) codes[i] = cargo ? 3 : 2
        else if (dawn && g > 5 * r && b > g && b < 1.25 * g) codes[i] = 3
      }
    }
    const indices = new Uint16Array(count)
    for (let i = 0; i < count; i++, at += 2) indices[i] = view.getUint16(at, true)
    const g = new T.BufferGeometry()
    g.name = id + '/' + name
    g.userData.rollingStock = true
    g.setIndex(new T.BufferAttribute(indices, 1))
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.BufferAttribute(norm, 3, true))
    g.setAttribute('color', new T.BufferAttribute(color, 3, true))
    g.setAttribute('finish', new T.BufferAttribute(codes, 1))
    g.computeBoundingSphere()
    part.geo = g
    return part
  })
  if (at !== data.byteLength) throw Error('Truncated rolling stock ' + id)
  const item = { parts, paint: manifest.paint }
  cache.set(id, item)
  delete archive[id]
  return item
}

function lacquer(swatches, colors, energy) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0x485370,
    shininess: 36,
  })
  const multipliers = [0, 1, 2].map((i) => {
    if (colors[i] === undefined || !swatches[i]) return new T.Vector3(1, 1, 1)
    const basis = new T.Color('#' + swatches[i])
    const shade = new T.Color(colors[i])
    return new T.Vector3(shade.r / basis.r, shade.g / basis.g, shade.b / basis.b)
  })
  // Preserve Three's scene lights, fog and shadows. Window and coil faces
  // are unlit in the very same vertex stream as the reflective metal.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.railTint = { value: multipliers }
    shader.uniforms.railPower = energy
    shader.vertexShader =
      'attribute float finish; uniform vec3 railTint[3]; varying float trainLight;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
        trainLight = float(finish == 1.0 || finish == 4.0);
        if (finish == 4.0) vColor.rgb *= railTint[2];
        if (finish == 2.0) vColor.rgb *= railTint[0];
        if (finish == 3.0) vColor.rgb *= railTint[1];`,
      )
    shader.fragmentShader =
      'varying float trainLight; uniform float railPower;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * (1.02 + railPower), trainLight);
        #include <opaque_fragment>`,
      )
  }
  mat.customProgramCacheKey = () => 'rail-enamel-v1'
  return mat
}

// Three attaches renderer-specific disposal listeners to BufferGeometry.
// Share immutable attributes globally and geometry only inside one scene.
// A station, battle and inspection can be open in different GL contexts.
const bindings = new WeakMap()
function sceneBuffers(node) {
  while (node.parent) node = node.parent
  if (!bindings.has(node)) bindings.set(node, new Map())
  return bindings.get(node)
}
function bindGeometry(buffers, source) {
  if (buffers.has(source)) return buffers.get(source)
  const geometry = new T.BufferGeometry()
  geometry.userData.rollingStock = true
  geometry.name = source.name
  geometry.setIndex(source.index)
  for (const [key, data] of Object.entries(source.attributes)) geometry.setAttribute(key, data)
  geometry.boundingSphere = source.boundingSphere.clone()
  buffers.set(source, geometry)
  return geometry
}
export function releaseStock(scene) {
  const pool = bindings.get(scene)
  if (!pool) return
  for (const geometry of pool.values()) geometry.dispose()
  pool.clear()
  bindings.delete(scene)
}

const point = new T.Vector3()
const scalar = new T.Vector3()
function tier(rig, close) {
  if (rig.close === close) return
  const item = stock(rig.key, close)
  if (rig.levels[rig.close]) for (const m of rig.levels[rig.close]) m.visible = false
  if (!rig.levels[close]) {
    const items = (rig.levels[close] = [])
    for (const part of item.parts) {
      let joint = rig.joints[part.name]
      if (!joint) {
        joint = new T.Group()
        joint.name = part.name
        joint.position.set(part.x, part.y, part.z)
        const parent = part.parent ? rig.joints[part.parent] : rig.frame
        parent.add(joint)
        rig.joints[part.name] = joint
        if (part.act) rig.motion.push({ joint, act: part.act })
      }
      if (!part.geo) continue
      const mesh = new T.Mesh(bindGeometry(rig.buffers, part.geo), rig.mat)
      mesh.name = part.geo.name
      mesh.castShadow = mesh.receiveShadow = true
      joint.add(mesh)
      items.push(mesh)
    }
  }
  for (const m of rig.levels[close]) m.visible = true
  rig.close = close
}

export function fitStock(parent, key, span, colors = []) {
  const frame = new T.Group()
  frame.name = key
  parent.add(frame)
  const energy = { value: 0 }
  const rig = {
    frame,
    key,
    span,
    energy,
    buffers: sceneBuffers(parent),
    mat: lacquer(
      stock(key, false).paint,
      liveries[key] ? liveries[key].map((v, i) => colors[i] ?? v) : colors,
      energy,
    ),
    joints: Object.create(null),
    levels: {},
    motion: [],
    pressure: 0,
    accents: [],
  }
  frame.stockRig = rig
  tier(rig, false)
  return rig
}

function move(rig, t, distance) {
  const charge = rig.pressure
  const impulse = Math.min(1, Math.abs(rig.joints.Slide?.position.x || 0) * 3.8)
  rig.energy.value = Math.min(2.15, charge * 1.68 + impulse * 1.32)
  for (const { joint, act } of rig.motion) {
    const [kind, a, b, c] = act
    if (kind === 'roll') {
      joint.rotation.z = -distance / a
    } else if (kind === 'turn') {
      joint.rotation[a] = t * b + (Math.sign(b) || 1) * (charge * 2.6 + impulse * 0.52)
    } else if (kind === 'open') {
      joint.rotation.set(a * charge, b * charge, c * charge)
    } else if (kind === 'rod' || kind === 'link') {
      const theta = -distance / 0.528
      const y = a * 0.237 * Math.cos(theta)
      joint.position.x = -0.14 - a * 0.237 * Math.sin(theta)
      joint.position.y = 0.642 + y
      if (kind === 'rod') joint.rotation.z = -Math.asin(y / 1.82)
    } else if (kind === 'rock') {
      joint.rotation[a] = b * Math.sin(c * t)
    }
  }
}

// Choose detail by projected size, not by game mode. Hysteresis prevents
// flicker on orbit. This is done before rendering, never during hit tests.
export function updateStock(scene, camera, height, t, distance = 0, detail = 'auto', saving = false) {
  camera.updateMatrixWorld()
  const focal = height * camera.projectionMatrix.elements[5] * 0.5
  const cutoff = saving ? 480 : detail === 'lite' ? 286 : detail === 'sharp' ? 77 : 126
  scene.traverseVisible((o) => {
    const rig = o.stockRig
    if (!rig) return
    o.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse)
    const size = (focal * rig.span * o.getWorldScale(scalar).x) / Math.max(1, -point.z)
    const visible =
      point.z < 2 && Math.abs(point.x * camera.projectionMatrix.elements[0]) < 1.24 * (5 - point.z)
    const near = visible && size > cutoff * (rig.close ? 0.87 : 1)
    tier(rig, near)
    for (const item of rig.accents) item.visible = near
    if (near) move(rig, t, distance)
    else rig.energy.value = rig.pressure
  })
}

export function detachStock(root) {
  root.traverse((o) => {
    if (o.stockRig) o.stockRig.mat.dispose()
    if (o.isSprite) o.material.dispose()
    else if (o.geometry && !o.geometry.userData.rollingStock) o.geometry.dispose()
  })
}
