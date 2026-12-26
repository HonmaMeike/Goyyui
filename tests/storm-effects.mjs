// Exercise the actual instanced renderer without GL. NaN transforms can
// produce nothing on a phone even though the controller kept ticking.
import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { WeaponFx } from '../src/weaponFx.js'
import { strikeCount, strikeInterval, giants, awakenings } from '../src/cataclysm/catalog.js'
import { bossArt } from '../src/cataclysm/strikes.js'
import { celestial } from '../src/cataclysm/fireworks.js'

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
