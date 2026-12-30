// Approximate an exterior contact sheet in 3D. Index sharing alone cannot
// tell if a crest is pinned to a cap: the two pieces use different materials.
// Sample each posed triangle into a fine grid, welding samples in one cell.
// This is a check for detached ornaments, not an intersection/physics solver.
import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { readFigures } from '../scripts/figure/archive.mjs'
import { installArchive } from '../src/figure/form.js'
import { passengerModel, animatePerson } from '../src/fleetDolls.js'
import { passengers } from '../src/fleetCast.js'

const cell = 0.014
const actors = process.argv.slice(2).map(Number)
if (!actors.length) actors.push(...passengers.map((p) => p.id))
assert(actors.every((i) => Number.isInteger(i) && passengers[i]))
installArchive(await readFigures(actors))

function islands(root) {
  root.updateMatrixWorld(true)
  const size = new Box3().setFromObject(root)
  const span = size.getSize(new Vector3()).divideScalar(cell).ceil().addScalar(1)
  const grid = new Int32Array(span.x * span.y * span.z)
  const meshes = []
  let vertices = 0
  root.traverseVisible((m) => {
    if (!m.isMesh) return
    meshes.push({ m, offset: vertices })
    vertices += m.geometry.attributes.position.count
  })
  const parent = Int32Array.from({ length: vertices }, (_, i) => i)
  const mass = new Int32Array(vertices)
  function find(i) {
    while (i !== parent[i]) i = parent[i] = parent[parent[i]]
    return i
  }
  function fuse(i, j) {
    i = find(i)
    j = find(j)
    if (i === j) return
    if (mass[i] < mass[j]) [i, j] = [j, i]
    parent[j] = i
    mass[i] += mass[j]
  }

  const p = new Vector3(),
    q = new Vector3(),
    r = new Vector3(),
    u = new Vector3(),
    v = new Vector3(),
    w = new Vector3()
  function sample(i) {
    // Scan across the full area, otherwise a small fastener against the
    // centre of a broad, flat triangle can slip between the edge samples.
    const steps = Math.max(1, Math.ceil(1.25 * Math.max(p.distanceTo(r), q.distanceTo(r))))
    for (let j = 0; j <= steps; j++) {
      u.lerpVectors(p, r, j / steps)
      v.lerpVectors(q, r, j / steps)
      const width = Math.ceil(1.25 * u.distanceTo(v))
      for (let k = 0; k <= width; k++) {
        w.lerpVectors(u, v, width ? k / width : 0)
        const idx = (Math.floor(w.z) * span.y + Math.floor(w.y)) * span.x + Math.floor(w.x)
        const other = grid[idx]
        if (other) fuse(i, other - 1)
        else grid[idx] = i + 1
      }
    }
  }
  for (const { m, offset } of meshes) {
    const pos = m.geometry.attributes.position
    const { start, count } = m.geometry.drawRange
    const index = m.geometry.index.array
    const point = (p, i) =>
      p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).sub(size.min).divideScalar(cell)
    for (let k = start; k < start + count; k += 3) {
      const i = index[k] + offset
      mass[find(i)]++
      fuse(i, index[k + 1] + offset)
      fuse(i, index[k + 2] + offset)
      point(p, index[k])
      point(q, index[k + 1])
      point(r, index[k + 2])
      sample(i)
    }
  }
  const shells = new Map()
  for (const { m, offset } of meshes) {
    const pos = m.geometry.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const key = find(offset + k)
      if (mass[key] < 24) continue
      let s = shells.get(key)
      if (!s) {
        s = { n: mass[key], box: new Box3(), joints: new Set() }
        shells.set(key, s)
      }
      s.joints.add(m.parent.name)
      s.box.expandByPoint(u.fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld))
    }
  }
  return [...shells.values()].sort((a, b) => b.n - a.n)
}
const failures = []
for (const i of actors) {
  const a = passengerModel(new Group(), i, 'hello')
  animatePerson(a, 0, 0, true)
  const shells = islands(a.root)
  assert(
    shells.length && shells[0].joints.has('head') && shells[0].joints.has('body'),
    'Missing assembled head or torso on ' + i,
  )
  for (const { n, box, joints } of shells.slice(1)) {
    // A separate lower-body shell fits within the coat. Ignore tiny
    // embroidered dots and intentional levitation (drone, balls, light, halo).
    if (joints.has('thighL') && joints.has('thighR')) continue
    if (box.getSize(new Vector3()).length() < 0.058) continue
    if (i === 45 && joints.has('flyer')) continue
    if (i === 60 && [...joints].every((j) => /^ball[123]$/.test(j))) continue
    if (i === 66 && (joints.has('projection') || (joints.has('prop') && n < 100))) continue
    if (i === 71 && joints.has('head') && box.min.y > 2.3 && box.getSize(new Vector3()).x > 0.65) continue
    const coords = box.getCenter(new Vector3()).multiplyScalar(300).round().toArray()
    failures.push([i, passengers[i].name, n, ...joints, coords])
  }
  a.dispose()
}
assert.deepEqual(
  failures,
  [],
  'Parts to inspect (id, passenger, triangles, joints, position): ' + JSON.stringify(failures),
)
console.log('PASS stationary fittings on', actors.length, 'passengers')
