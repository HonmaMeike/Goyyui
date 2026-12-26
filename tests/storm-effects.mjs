// Exercise the actual instanced renderer without GL. NaN transforms can
// produce nothing on a phone even though the controller kept ticking.
import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { WeaponFx } from '../src/weaponFx.js'
import { strikeCount, strikeInterval, giants, awakenings } from '../src/cataclysm/catalog.js'
import { bossArt } from '../src/cataclysm/strikes.js'
import { frameSight, sightWindow } from '../src/cataclysm/framing.js'
import { celestial } from '../src/cataclysm/fireworks.js'
import { targetPercent } from '../src/cataclysm/hud.js'

test('rematch hull and core show 80%, with zero and full reserved for real endpoints', () => {
  // Include nearby maxima with every possible rounding remainder, plus a deep rematch.
  for (const max of [2951, 2952, 2953, 2954, 2955, 603443]) {
    const read = (hp) => targetPercent({ hp, max })
    assert.equal(read(Math.round(max * 0.8)), 80)
    assert.equal(read(max), 100)
    assert.equal(read(max - 0.1), 99)
    assert.equal(read(0.1), 1)
    assert.equal(read(0), 0)
    assert.equal(read(-1), 0)
  }
})

const from = new T.Vector3(-1.7, 4.8, -7.44)
const to = new T.Vector3(1.29, 1.91, 0)
const home = new T.Vector3(3, 1.81, 0)
const stats = (fx) => [...fx.info().instances, fx.info().lightField.visible]
function harness() {
  const camera = new T.PerspectiveCamera()
  const s = new T.Scene()
  const g = new WeaponFx(s)
  let peak = []
  const frame = (cb) => {
    g.advance(1 / 20)
    g.extraFx = cb
    g.draw(camera)
    assert.equal(g.info().lightField.overflow, 0)
    for (const mesh of g.batches) {
      assert(mesh.count < mesh.instanceMatrix.count)
      assert(mesh.instanceMatrix.array.subarray(0, mesh.count * 16).every(Number.isFinite))
    }
    const d = g.field.data
    assert(d.array.subarray(0, g.info().lightField.visible * d.stride).every(Number.isFinite))
    const n = stats(g)
    peak = n.map((v, i) => Math.max(v, peak[i] || 0))
    return n
  }
  return {
    frame,
    finish: (t) => {
      t.diagnostic('peak instance counts ' + peak.join('/'))
      g.destroy()
      assert.equal(s.children.length, 0)
    },
  }
}
test('18 distinct giant strikes, 8 awakenings and reduced effects stay inside the instanced batches', (t) => {
  const { frame, finish } = harness()
  const full = new Set()
  for (const [id, def] of giants.entries())
    for (const i of def.skills.keys()) {
      const stats = []
      for (const p of [0.03, 0.25, 0.48, 0.72]) {
        const event = { id, i, from, to, n: 0, ink: def.color }
        stats.push(frame((g) => bossArt(g, event, p, false)))
        const lite = frame((g) => bossArt(g, event, p, true))
        assert(lite.some(Boolean))
        assert(lite.reduce((x, y) => x + y, 0) <= 2)
      }
      full.add(JSON.stringify(stats))
    }
  assert.equal(full.size, 18)
  const casts = new Set()
  for (const k of awakenings.keys()) {
    const sig = []
    for (const p of [0.11, 0.57, 0.77, 0.83, 1.18, 1.62, 1.88, 2.07, 2.78]) {
      sig.push(frame((g) => celestial(g, k, p, to, from, home, false)))
      frame((g) => celestial(g, k, p, to, from, home, true))
    }
    casts.add(JSON.stringify(sig))
  }
  assert.equal(casts.size, 8)
  finish(t)
})
test('all pairings of simultaneous awakening and multi-hit volleys have finite matrices and light headroom', (t) => {
  const { frame, finish } = harness()
  for (const [id, def] of giants.entries()) {
    for (const i of def.skills.keys())
      for (const k of awakenings.keys()) {
        for (const age of [0.046, 0.368, 0.741, 1.09, 1.37]) {
          frame((g) => {
            celestial(g, k, age + 0.35, to, from, home, false)
            for (let n = 0; n < strikeCount(id, i); n++) {
              const d = age - n * strikeInterval
              if (d >= 0 && d < 0.88) bossArt(g, { id, i, from, to, n, ink: def.color }, d, false)
            }
          })
        }
      }
  }
  finish(t)
})

test('a tilted, off-center lens keeps moving 3D targets between HUD rows without moving the rig', () => {
  const width = 380,
    height = 460
  const rect = { left: 10, top: 130, width: 360, height: 218 }
  const aim = { width: 315, right: 325, bottom: 198 }
  const drift = { width: 236, right: 308, top: 304 }
  assert.equal(sightWindow(rect, null, drift, width, height), null)
  const safe = sightWindow(rect, aim, drift, width, height)
  assert(safe.top > aim.bottom && safe.bottom < drift.top)
  const camera = new T.PerspectiveCamera(40, width / height, 0.25, 900)
  camera.setViewOffset(width, height, width / 2 - safe.cx, height / 2 - safe.cy, width, height)
  camera.position.set(3.5, 12, 14)
  camera.lookAt(0, 2.84, -3.8)
  camera.updateMatrixWorld()
  const at = (x, y, depth) => new T.Vector3(x, y, -depth).applyMatrix4(camera.matrixWorld)
  const project = (p) => {
    const { x, y } = p.clone().project(camera)
    return { x: ((1 + x) * width) / 2, y: ((1 - y) * height) / 2 }
  }
  const inside = [at(-1, 0.5, 21), at(2, -0.31, 23)]
  const home = camera.matrixWorld.clone()
  assert.equal(frameSight(camera, safe, inside, inside.map(project)), false)
  assert(camera.matrixWorld.equals(home))
  for (const points of [
    [at(-3, -2.2, 20), at(1, -2.61, 17), at(2, -3.17, 23)],
    [at(-8, 5, 21), at(7, -4, 15), at(3, 6, 28)],
  ]) {
    const before = points.map((p) => p.clone())
    const dir = camera.getWorldDirection(new T.Vector3())
    assert(frameSight(camera, safe, points, points.map(project)))
    assert.deepEqual(points, before)
    assert(dir.distanceTo(camera.getWorldDirection(new T.Vector3())) < 1e-9)
    for (const { x, y } of points.map(project)) {
      assert(x >= safe.left - 1e-7 && x <= safe.right + 1e-7)
      assert(y >= safe.top - 1e-7 && y <= safe.bottom + 1e-7)
    }
  }
})

test('landscape allows a docked drift control to share the sight column', () => {
  const focus = { left: 8, top: 97, width: 552, height: 131 }
  const aim = { width: 218, right: 226, bottom: 171 }
  const drift = { width: 150, right: 158, top: 186 }
  const measure = (d) => sightWindow(focus, aim, d, 568, 320)
  const safe = measure(drift)
  assert(safe.left > aim.right && safe.bottom > drift.top)
  assert.deepEqual(safe, measure(null))
  assert(measure({ ...drift, right: 390 }).bottom < drift.top)
})
