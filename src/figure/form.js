import { BufferAttribute, BufferGeometry, Group, Mesh, Texture, Vector4 } from 'three'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import { tailoring } from './fit.js'
import { faceMap } from './porcelain.js'
import { glaze } from './glaze.js'
import { wardrobeFor, propFor } from './bank.js'
import { wardrobeColors, dyeTable } from './palette.js'

// Keep one immutable set of CPU arrays per garment. Each renderer owns its
// WebGL bindings. A journal can close without invalidating a station actor.
export function modelData(raw) {
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  let at = 4 + view.getUint32(0, true)
  const header = JSON.parse(new TextDecoder().decode(raw.subarray(4, at)))
  if (header.version !== 2) throw Error('Unknown passenger model')
  function index(n) {
    const out = new Uint16Array(n)
    let prev = 0
    for (let j = 0; j < n; j++, at += 2) out[j] = prev = (prev + view.getUint16(at, true)) & 65535
    return out
  }
  const parts = header.nodes.map(([name, parent, matrix, n, count, far]) => {
    const part = { name, parent: header.nodes[parent]?.[0], matrix }
    if (!n) return part
    const positions = new Float32Array(n * 3),
      p = new Int16Array(3)
    for (let i = 0; i < positions.length; i++, at += 2) {
      p[i % 3] += view.getInt16(at, true)
      positions[i] = p[i % 3] / 8192
    }
    const normals = new Int8Array(raw.buffer, raw.byteOffset + at, n * 3).slice()
    at += normals.length
    const pigment = raw.slice(at, at + n * 3)
    at += pigment.length
    const surface = raw.slice(at, at + n)
    const shade = raw.slice(at + n, at + 2 * n)
    at += n * 2
    return { ...part, near: index(count), far: index(far), positions, normals, pigment, surface, shade }
  })
  if (at !== raw.length) throw Error('Incomplete passenger data')
  return parts
}

// Keep compressed parts available for the next visit. Actors own the joined
// buffers below, so evicting a decoded mould never invalidates a visible mesh.
// Count bytes instead of people: one braid and a full sculpt differ greatly.
let collection
const limit = 12 * 1024 * 1024
let resident = 0
const baked = new Map()
export function figureCacheInfo() {
  return { resident, limit, count: baked.size }
}
export function installArchive(data) {
  collection = JSON.parse(data)
  baked.clear()
  resident = 0
}
function readPart(key) {
  const hit = baked.get(key)
  if (hit) {
    baked.delete(key)
    baked.set(key, hit)
    return hit.part
  }
  if (!collection) {
    const tag = document.getElementById('rail-figure')
    installArchive(tag.textContent)
    tag.textContent = ''
  }
  if (!collection[key]) throw Error('Missing passenger component ' + key)
  let packed = collection[key]
  if (typeof packed === 'string') {
    if (Uint8Array.fromBase64) packed = Uint8Array.fromBase64(packed)
    else {
      const data = atob(packed)
      packed = new Uint8Array(data.length)
      for (let i = 0; i < data.length; i++) packed[i] = data.charCodeAt(i)
    }
    collection[key] = packed
  }
  const raw = gunzipSync(packed)
  const part = key.startsWith('contact/') ? raw : modelData(raw)
  const bytes =
    part === raw
      ? raw.byteLength
      : part.reduce((sum, p) => {
          for (const a of Object.values(p)) if (ArrayBuffer.isView(a)) sum += a.byteLength
          return sum
        }, 0)
  if (bytes <= limit) {
    while (resident + bytes > limit) {
      const first = baked.keys().next().value
      resident -= baked.get(first).bytes
      baked.delete(first)
    }
    resident += bytes
    baked.set(key, { part, bytes })
  }
  return part
}

function join(parts, palette) {
  let n = 0,
    near = 0,
    far = 0
  for (const part of parts) {
    n += part.surface.length
    near += part.near.length
    far += part.far.length || part.near.length
  }
  const vertices = new Float32Array(n * 3),
    normals = new Int8Array(n * 3)
  const paint = new Uint8Array(n * 3),
    finish = new Uint8Array(n * 2)
  const indices = n > 65535 ? new Uint32Array(near + far) : new Uint16Array(near + far)
  let offset = 0,
    iClose = 0,
    iFar = near
  for (const part of parts) {
    vertices.set(part.positions, offset * 3)
    normals.set(part.normals, offset * 3)
    for (let i = 0; i < part.surface.length; i++) {
      const k = i + offset,
        style = part.surface[i]
      finish[k * 2] = style & 15
      finish[k * 2 + 1] = part.shade[i]
      const lookup = palette[style >> 4]
      for (let j = 0; j < 3; j++) {
        const c = part.pigment[i * 3 + j]
        paint[k * 3 + j] = lookup ? lookup[j][c] : c
      }
    }
    for (let i = 0; i < part.near.length; i++) indices[iClose++] = offset + part.near[i]
    const second = part.far.length ? part.far : part.near
    for (let i = 0; i < second.length; i++) indices[iFar++] = offset + second[i]
    offset += part.surface.length
  }
  const g = new BufferGeometry()
  g.setIndex(new BufferAttribute(indices, 1))
  g.setAttribute('position', new BufferAttribute(vertices, 3))
  g.setAttribute('normal', new BufferAttribute(normals, 3, true))
  g.setAttribute('color', new BufferAttribute(paint, 3, true))
  g.setAttribute('finish', new BufferAttribute(finish, 2))
  g.setDrawRange(0, near)
  return { g, near, far }
}

// Joints that share a transform (notably: hair, cap, eyes and earrings)
// are batched together. Both detail levels share a single GPU index buffer.
export function sculpt(parent, id, action) {
  const root = new Group()
  const colors = wardrobeColors(id),
    palette = dyeTable(colors, id)
  const atlas = typeof document === 'undefined' ? new Texture() : faceMap(id, colors)
  const expression = new Vector4(0, 0, 0, 0)
  const surface = glaze(),
    skin = glaze(atlas, expression)
  const joints = Object.create(null)
  const groups = new Map(),
    meshes = []
  const parts = wardrobeFor(id),
    prop = propFor(id, action)
  if (prop) parts.push('prop-' + prop)
  for (const key of parts) {
    for (const part of readPart(key)) {
      let joint = joints[part.name]
      if (!joint) {
        joint = new Group()
        joint.name = part.name
        joint.matrix.fromArray(part.matrix)
        joint.matrix.decompose(joint.position, joint.quaternion, joint.scale)
        joints[part.name] = joint
        const up = part.parent ? joints[part.parent] : root
        up.add(joint)
      }
      if (!part.near) continue
      if (!groups.has(joint)) groups.set(joint, [])
      groups.get(joint).push(part)
    }
  }
  for (const [joint, parts] of groups) {
    const mesh = join(parts, palette)
    if (joint === joints.head && collection['contact/' + id]) {
      const extra = readPart('contact/' + id)
      const finish = mesh.g.attributes.finish.array
      if (extra.length * 2 !== finish.length) throw Error('Outdated headwear bake ' + id)
      for (let i = 0; i < extra.length; i++)
        finish[2 * i + 1] = Math.max(31, finish[2 * i + 1] - 4 * extra[i])
    }
    meshes.push(mesh)
    const m = new Mesh(mesh.g, joint === joints.head ? skin : surface)
    m.castShadow = true
    joint.add(m)
  }
  // The narrower collars leave more room for the swept festival hair.
  if ([74, 75, 78, 79].includes(id)) joints.head.scale.setScalar(1.093)
  if (prop === 'hammer' || prop === 'spoon') joints.handR.add(joints.prop)
  parent.add(root)
  return {
    root,
    id,
    action,
    prop,
    fit: tailoring(id, joints),
    body: joints.body,
    scene: joints.neck,
    atlas,
    joints,
    expression,
    home: 0,
    baseY: 0,
    turn: 0,
    hello: 0,
    detailed: true,
    detail(close) {
      if (this.detailed === close) return
      this.detailed = close
      for (const { g, near, far } of meshes) g.setDrawRange(close ? 0 : near, close ? near : far)
    },
    dispose() {
      root.removeFromParent()
      for (const { g } of meshes) g.dispose()
      atlas.dispose()
      surface.dispose()
      skin.dispose()
    },
  }
}
