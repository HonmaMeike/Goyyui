import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { TideCrowd } from '../src/tide/crowd.js'
import { breeds, swarms } from '../src/tide/catalog.js'
import { startTide, stepTide, moveSwarm } from '../src/tide/raid.js'
import { spaceCrowd } from '../src/tide/spacing.js'

function fixture(still = false) {
  const view = { w: 1600, h: 800, scene: new Scene(), camera: new PerspectiveCamera(40, 2, 0.25, 400) }
  view.camera.position.set(0, 19, 21)
  view.camera.lookAt(0, 0, 0)
  view.camera.updateMatrixWorld()
  const crowd = new TideCrowd(view, view.scene, still)
  const enemies = Array.from({ length: 240 }, (_, i) => ({
    tide: true,
    id: i + 1,
    x: (i % 20) - 9.5,
    y: 0.76,
    z: Math.floor(i / 20) - 5.5,
    goal: 0,
    side: i < 120 ? -1 : 1,
    hp: 2,
    max: 3,
    size: 1,
    age: i * 0.17,
    kind: breeds[i % breeds.length],
    traits: i % 19 ? [] : ['rage'],
  }))
  return { view, crowd, enemies }
}

function measure(crowd) {
  let models = 0,
    faces = 0,
    draws = 0
  for (const mesh of crowd.root.children) {
    assert(mesh.isInstancedMesh)
    assert.equal(mesh.visible, mesh.count > 0)
    if (!mesh.count) continue
    draws++
    assert(mesh.instanceMatrix.array.subarray(0, mesh.count * 16).every(Number.isFinite))
    if (mesh === crowd.fx.mesh) continue
    models += mesh.count
    faces += (mesh.count * mesh.geometry.index.count) / 3
    for (const a of Object.values(mesh.geometry.attributes)) assert(a.array.every(Number.isFinite))
  }
  return { models, faces, draws }
}

test('the same 240 targets remain pickable across detail changes without modifying combat', () => {
  const { view, crowd, enemies } = fixture()
  const roster = structuredClone(enemies)
  const screen = new Map()
  const b = { enemies, focus: 1 }
  crowd.sync(b, 1 / 60, screen)
  const full = measure(crowd)
  assert.equal(full.models, enemies.length)
  assert.equal(screen.size, enemies.length)
  assert(full.draws <= 2 * breeds.length + 1)
  const p = new Vector3().copy(enemies[0]).project(view.camera)
  assert(Math.abs(screen.get(1).x - ((1 + p.x) * view.w) / 2) < 1e-5)
  assert(Math.abs(screen.get(1).y - ((1 - p.y) * view.h) / 2) < 1e-5)
  view.eco = true
  screen.clear()
  crowd.sync(b, 0, screen)
  const lite = measure(crowd)
  assert.equal(screen.size, enemies.length)
  assert.equal(lite.models, enemies.length)
  assert(lite.faces < full.faces * 0.67)
  assert(lite.draws <= breeds.length + 1)
  const count = crowd.fx.mesh.count
  view.tideQuiet = true
  crowd.sync(b, 0, screen)
  assert(crowd.fx.mesh.count < count)
  assert.deepEqual(enemies, roster)
  const hidden = [
    { ...enemies[0], x: 1000 },
    { ...enemies[1], hp: 0 },
    { ...enemies[2], tide: false },
  ]
  screen.clear()
  crowd.sync({ enemies: hidden }, 0, screen)
  assert.equal(screen.size, 0)
  assert.equal(measure(crowd).models, 0)
  crowd.destroy()
  assert.equal(view.scene.children.length, 0)
})

test('a full salvo reuses one effect batch, pauses exactly and drains after contact', () => {
  const { crowd, enemies } = fixture()
  crowd.sync({ enemies }, 0)
  const initial = crowd.root.children.length
  const struck = enemies.map((e) => ({ e, x: e.x, y: e.y, z: e.z }))
  for (const e of enemies) crowd.event('kill', e)
  crowd.event('salvoHit', { struck })
  const clear = { enemies: [] }
  crowd.sync(clear, 0.05)
  assert.equal(measure(crowd).draws, 1)
  assert(crowd.fx.mesh.count >= enemies.length)
  const snapshot = crowd.fx.mesh.instanceMatrix.array.slice()
  crowd.sync(clear, 0)
  assert.deepEqual(crowd.fx.mesh.instanceMatrix.array, snapshot)
  crowd.sync(clear, 1)
  assert.equal(measure(crowd).draws, 0)
  assert.equal(crowd.root.children.length, initial)
  assert.equal(crowd.fx.events.length, 0)
  crowd.destroy()
})

test('reduced motion keeps focus and status cues, suppresses transient attack effects', () => {
  const { crowd, enemies } = fixture(true)
  const e = enemies.find((e) => e.kind === 'wingbeast')
  const b = { enemies: [e], focus: e.id }
  crowd.sync(b, 0)
  const mesh = crowd.near.get(e.kind)
  const matrix = mesh.instanceMatrix.array.slice()
  assert(crowd.fx.mesh.count >= 2)
  e.age += 1
  crowd.event('impact', { e })
  crowd.event('kill', e)
  crowd.sync(b, 1)
  assert.equal(crowd.fx.events.length, 0)
  assert.deepEqual(mesh.instanceMatrix.array, matrix)
  crowd.destroy()
})

// No defensive fire: saturate both sides of a real level V wave, including
// the runner rush, rather than measuring an artificially regular grid.
for (const n of [3, 8])
  test('crowds spread out and still attack a ' + n + '-car train', () => {
    const hit = new Set()
    const b = {
      s: { cars: Array(n), tide: { level: 5, limit: 3 }, network: { seed: 149163 }, line: { auto: true } },
      index: 0,
      enemies: [],
      leg: { serial: 5 },
      voyage: { arrival: 48 },
      ride: {},
      drive: { freeze: 0 },
      time: 0,
      hp: 1000,
      force: () => 1,
      suffer: (e) => hit.add(e.id),
      notify() {},
    }
    b.tide = startTide(b, 1)
    const dt = 1 / 60
    for (let i = 0; i < 900; i++) {
      b.time += dt
      stepTide(b, dt)
      for (const e of b.enemies) {
        e.age += dt
        moveSwarm(b, e, dt)
      }
      spaceCrowd(b, dt)
      b.enemies = b.enemies.filter((e) => e.hp > 0)
    }
    assert(b.enemies.length >= 100)
    let overlaps = 0
    for (const e of b.enemies) {
      const reach = swarms[e.kind].reach
      assert(hit.has(e.id))
      assert(e.z * e.side >= reach && e.z * e.side <= reach + 2.16)
      assert(Math.abs(e.goal) <= 2.325 * n)
      if (e.clung) assert.equal(e.attackLine, reach)
      if (
        b.enemies.some(
          (o) => o !== e && Math.hypot(o.x - e.x, o.y - e.y, o.z - e.z) < 0.255 * (e.size + o.size),
        )
      )
        overlaps++
    }
    assert(overlaps < b.enemies.length * 0.25)
    const before = structuredClone(b.enemies)
    b.drive.freeze = 1
    spaceCrowd(b, dt)
    assert.deepEqual(b.enemies, before)
  })
