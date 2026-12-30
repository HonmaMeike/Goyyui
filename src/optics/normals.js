import { BufferAttribute, Vector3 } from 'three'

// Blender exports hard-separated corners for the painted panels. Preserve the
// physical seams, but roll the normal across shallow joins such as the boiler
// hoops. The 4th byte is a wear mask. No new vertices or material groups.
// Positions are immutable shared 16-bit fixed point values in units of 1/4096.
const baked = new WeakMap()
export function rolledNormals(geometry) {
  if (geometry.attributes.rolled) return
  const { position, normal } = geometry.attributes
  let bytes = baked.get(position)
  if (!bytes) {
    bytes = bevel(position, normal, geometry.index.array)
    baked.set(position, bytes)
  }
  geometry.setAttribute('rolled', new BufferAttribute(bytes, 4, true))
}

function bevel(p, n, index) {
  const bins = new Map(),
    next = new Int32Array(p.count),
    size = new Float32Array(p.count)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  for (let j = 0; j < index.length; j += 3) {
    const A = index[j],
      B = index[j + 1],
      C = index[j + 2]
    a.fromBufferAttribute(p, A)
    b.fromBufferAttribute(p, B)
    c.fromBufferAttribute(p, C)
    const area = b.sub(a).cross(c.sub(a)).length()
    size[A] += area
    size[B] += area
    size[C] += area
  }
  const weights = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const key = ((p.getX(i) * 65536 + p.getY(i)) * 65536 + p.getZ(i)) * 4096
    weights[i] = Math.pow(Math.max(0.000001, size[i]), 0.73)
    next[i] = bins.get(key) ?? -1
    bins.set(key, i)
  }
  const rolled = new Int8Array(p.count * 4)
  for (const start of bins.values()) {
    for (let i = start; i >= 0; i = next[i]) {
      a.fromBufferAttribute(n, i).normalize()
      c.set(0, 0, 0)
      let edge = 0
      for (let j = start; j >= 0; j = next[j]) {
        b.fromBufferAttribute(n, j).normalize()
        const cos = Math.min(1, a.dot(b))
        if (cos < 0.59) continue
        c.addScaledVector(b, weights[j])
        edge = Math.max(edge, (1 - cos) * Math.min(2, size[j] / Math.max(0.000001, size[i])) * 2)
      }
      c.normalize().lerp(a, 0.055).normalize()
      rolled[4 * i] = Math.round(127 * c.x)
      rolled[4 * i + 1] = Math.round(127 * c.y)
      rolled[4 * i + 2] = Math.round(127 * c.z)
      rolled[4 * i + 3] = Math.round(Math.min(1, edge * 1.8) * 127)
    }
  }
  return rolled
}
