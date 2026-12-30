import { MeshoptSimplifier as simplify } from 'three/addons/libs/meshopt_simplifier.module.js'
import { gzipSync } from 'node:zlib'

// Wrap at 16 bits. Runs of consecutive indices and the small steps along a
// row of a curved surface compress well even with the offline gzip reader.
function differences(values, step = 1) {
  const delta = new Uint16Array(values.length)
  for (let j = 0; j < values.length; j++) delta[j] = values[j] - (values[j - step] || 0)
  return Buffer.from(delta.buffer)
}

async function indices(i, p, normal, style, name, keep) {
  if (!i.length) return [i, i]
  const positions = Float32Array.from(p, (v) => v / 8192)
  const attributes = new Float32Array((positions.length / 3) * 4)
  for (let j = 0; j < style.length; j++) {
    attributes[j * 4] = normal[j * 3] / 127
    attributes[j * 4 + 1] = normal[j * 3 + 1] / 127
    attributes[j * 4 + 2] = normal[j * 3 + 2] / 127
    attributes[j * 4 + 3] = style[j]
  }
  const refine = (ratio, precision) => {
    const count = Math.max(36, Math.floor((i.length * ratio) / 3) * 3)
    if (i.length <= count) return i
    // Preserve component seams and changes of material across tiny fittings.
    const weights = [0.013, 0.013, 0.013, 0.22]
    const [simplified] = simplify.simplifyWithAttributes(
      i,
      positions,
      3,
      attributes,
      4,
      weights,
      null,
      count,
      precision,
      ['RegularizeLight'],
    )
    return simplified.length ? simplified : i
  }
  // Reserve the tightest error for the silhouette around the eyes and
  // hairline. A single close-up can occupy the screen; a carriage may
  // show many distant passengers at once.
  const portrait = name === 'head' || name.startsWith('braid')
  const full = keep ? i : portrait ? refine(0.904, 0.00168) : refine(0.743, 0.00248)
  const far = refine(portrait ? 0.167 : 0.137, 0.028)
  return [full, far.length >= full.length ? new Uint16Array() : far]
}

// Simplification can discard vertices on both meshes. Remap the union in
// source order to preserve triangle order, seams, baked shading and colours.
// Both draw ranges still index the same buffer at runtime.
export function referencedVertices(count, near, far, attributes) {
  const remap = new Uint16Array(count)
  for (const list of [near, far])
    for (const i of list) {
      if (i >= count) throw Error('Out-of-bounds index while packing a figure')
      remap[i] = 1
    }
  let kept = 0
  for (let i = 0; i < count; i++) {
    if (!remap[i]) continue
    if (kept !== i)
      for (const [array, stride] of attributes) {
        const offset = i * stride
        array.copyWithin(kept * stride, offset, offset + stride)
      }
    remap[i] = kept++
  }
  for (const list of [near, far]) {
    for (let j = 0; j < list.length; j++) list[j] = remap[list[j]]
  }
  return kept
}

export async function encode(data, keep) {
  await simplify.ready
  const headerLength = data.readUInt32LE()
  const h = JSON.parse(data.toString('utf8', 4, 4 + headerLength))
  let cursor = 4 + headerLength
  const blocks = []
  const segment = (n, bits = 1) => {
    const at = cursor
    cursor += n * bits
    return data.subarray(at, cursor)
  }
  let close = 0,
    distant = 0
  for (const node of h.nodes) {
    const [name, , , n, m] = node
    const positions = new Int16Array(Uint8Array.from(segment(n * 3, 2)).buffer)
    const normal = new Int8Array(Uint8Array.from(segment(n * 3)).buffer)
    const color = segment(n * 3)
    const style = segment(n)
    const shadow = segment(n)
    const index = new Uint16Array(Uint8Array.from(segment(m, 2)).buffer)
    const [full, far] = await indices(index, positions, normal, style, name, keep)
    const retained = referencedVertices(n, full, far, [
      [positions, 3],
      [normal, 3],
      [color, 3],
      [style, 1],
      [shadow, 1],
    ])
    node[3] = retained
    node[4] = full.length
    node[5] = far.length
    close += full.length / 3
    distant += (far.length || full.length) / 3
    blocks.push(
      differences(positions.subarray(0, 3 * retained), 3),
      Buffer.from(normal.buffer, 0, 3 * retained),
      color.subarray(0, 3 * retained),
      style.subarray(0, retained),
      shadow.subarray(0, retained),
      differences(full),
      differences(far),
    )
  }
  if (cursor !== data.length) throw Error('Unexpected data after the rig')
  h.version = 2
  const content = Buffer.from(JSON.stringify(h))
  const length = Buffer.alloc(4)
  length.writeUInt32LE(content.length)
  return { close, distant, data: gzipSync(Buffer.concat([length, content, ...blocks]), { level: 9 }) }
}
