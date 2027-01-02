import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Harbor, harborCamera } from '../src/bell/harbor.js'
import { sceneryLite } from '../src/bell/harborLight.js'

function rig(n = 4, eco = false, still = false) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x53779a)
  scene.fog = new T.FogExp2(0x496e8f, 0.019)
  const rail = new T.Group()
  scene.add(rail)
  const camera = new T.PerspectiveCamera(40, 1, 0.25, 900)
  const view = {
    scene,
    camera,
    eco,
    key: new T.DirectionalLight(0xffead3, 2.2),
    ambient: new T.HemisphereLight(0xdfefff, 0x753148, 1.3),
    preferences: {},
    aim(x, y, z, dx, dy, dz) {
      camera.position.set(x + dx, y + dy, z + dz)
      camera.lookAt(x, y, z)
      camera.updateMatrixWorld()
    },
  }
  const cars = Array.from({ length: n }, (_, i) => {
    const root = new T.Group()
    root.position.x = ((n - 1) / 2 - i) * 4.65 + (i ? -0.16 : 0.46)
    rail.add(root)
    return { root }
  })
  const orbit = { pose: { yaw: 0, tilt: 0, zoom: 1 } }
  const bell = {
    leg: 1,
    age: 0,
    meters: 0,
    anchor: 0,
    speed: 10,
    progress: 0,
    boarded: 0,
    goal: 40,
    gunFlash: 0,
    departAge: 0,
  }
  const battle = { bell, time: 0, enemies: [] }
  const world = { rail, view, cars, orbit, battle, still }
  function frame(w = 1280, h = 720) {
    const r = { left: 0.02 * w, top: 0.12 * h, width: 0.96 * w, height: 0.7 * h }
    camera.setViewOffset(w, h, (w - r.width) / 2 - r.left, (h - r.height) / 2 - r.top, w, h)
    battle.time = bell.age
    harborCamera(world, battle, r, h / (2 * Math.tan(Math.PI / 9)))
    return r
  }
  return { world, view, camera, scene, orbit, frame, rail, bell, battle }
}

test('automatic framing keeps the cabin and last car inside the playable area', () => {
  const v = new T.Vector3()
  for (const n of [1, 4, 8]) {
    const { camera, bell, frame, orbit } = rig(n)
    for (const [w, h] of [
      [390, 844],
      [844, 390],
      [728, 1024],
      [1440, 900],
      [360, 562],
    ]) {
      for (const leg of [1, 2, 3, 4, 5]) {
        Object.assign(bell, { leg, age: leg === 1 ? 0.62 : 9, anchor: leg === 3 ? 1 : 0 })
        const r = frame(w, h)
        for (const s of [-1, 1])
          for (const z of [-1.5, 1.5])
            for (const y of [0, 3.64]) {
              v.set(s * (2.325 * (n - 1) + 2.86), y, z).project(camera)
              const x = ((v.x + 1) * w) / 2,
                top = ((1 - v.y) * h) / 2
              assert(
                x >= r.left && x <= r.left + r.width && top >= r.top && top <= r.top + r.height,
                `leg ${leg}, ${w}x${h}, cars ${n}, pixel ${x} ${top}`,
              )
            }
      }
    }
    for (const state of [{ free: true }, { free: false, lens: 1 }]) {
      Object.assign(orbit, state)
      camera.position.set(3, 6, -2)
      frame()
      assert.deepEqual(camera.position.toArray(), [3, 6, -2])
    }
  }
})

function stats(root) {
  let draws = 0,
    triangles = 0
  root.traverseVisible((m) => {
    if (!m.isMesh) return
    const g = m.geometry
    const n = Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count)
    const count = m.count ?? g.instanceCount ?? 1
    if (count) draws++
    triangles += (n * count) / 3
    assert(m.matrixWorld.elements.every(Number.isFinite))
  })
  return { draws, triangles }
}

test('the scene follows both power circuits, the odometer, and all sixty boardings', (t) => {
  const { world, frame, bell, battle, rail } = rig(8, true)
  const h = new Harbor(world)
  let peak = 0,
    calls = 0
  battle.enemies = Array.from({ length: 160 }, (_, id) => ({
    id,
    goal: 0,
    tide: true,
    hp: 4,
    size: 0.7,
    x: (id % 20) - 10,
    y: -0.46,
    z: 6 + id / 20,
    kind: 'runner',
  }))
  function tick(props, dt = 1 / 30) {
    Object.assign(bell, props)
    frame()
    h.sync(battle, dt)
    rail.updateMatrixWorld()
    const { draws, triangles } = stats(h.root)
    peak = Math.max(peak, triangles)
    calls = Math.max(calls, draws)
  }
  tick({ leg: 1, age: 0.78, meters: 7.8 })
  assert(h.u.flash.value > 0)
  assert(h.rain.visible)
  assert(h.wash.mesh.geometry.instanceCount >= 160)
  tick({ leg: 2, age: 11, route: 'light' })
  assert(h.signals.beam.visible)
  assert(!h.signals.gun.signal.visible)
  tick({ route: 'gun' })
  assert(!h.signals.beam.visible)
  assert(h.signals.gun.signal.visible)
  tick({ leg: 3, age: 2.52, anchor: 1, speed: 0, meters: 9.46 })
  const { people } = h.dock
  assert.equal(people.count, 60)
  for (let j = 0; j < 60; j++) {
    tick({ age: 2.6 + j / 2, progress: j + 0.42, boarded: j, goal: j < 40 ? 40 : 60 })
    assert.equal(people.count, 60 - j)
    assert.equal(h.dock.root.position.x, 0)
    assert(people.instanceMatrix.array.every(Number.isFinite))
    const frozen = people.instanceMatrix.array.slice()
    tick({}, 0)
    assert.deepEqual(people.instanceMatrix.array, frozen)
  }
  tick({ progress: 60, boarded: 60, leaving: true, departAge: 1.34, anchor: 0, meters: 12.46 })
  assert.equal(people.count, 0)
  assert(Math.abs(h.dock.root.position.x + 3) < 1e-6)
  tick({ leg: 4, age: 11, route: 'gun', gunFlash: 1, gunX: 4, gunY: -0.37, gunZ: 6 })
  assert.equal(h.dock.root.visible, false)
  assert(h.signals.fire.visible)
  const end = new T.Vector3(0, 0, 1).applyMatrix4(h.signals.fire.matrixWorld)
  assert(end.distanceTo(new T.Vector3(4, -0.37, 6)) < 1e-5)
  tick({ leg: 5, boss: { phase: 2 }, route: 'light' })
  assert(h.signals.beam.visible && !h.signals.fire.visible)
  assert(Math.abs(h.signals.light.root.position.x) > 18)
  t.diagnostic(`lite peak ${calls} draws and ${peak} submitted triangles with 160 wakes`)
  assert(calls <= 16)
  assert(peak < 70000)
  h.destroy()
})

test('reduced motion, interrupted departure, quality switch and resource ownership', () => {
  const { view, scene, rail, frame, world, bell, battle } = rig(4, false, true)
  const snapshot = () => [
    scene.background.getHex(),
    scene.fog.color.getHex(),
    scene.fog.density,
    ...view.key.position.toArray(),
    view.key.color.getHex(),
    view.key.intensity,
    view.ambient.color.getHex(),
    view.ambient.groundColor.getHex(),
    view.ambient.intensity,
  ]
  const before = snapshot()
  const h = new Harbor(world)
  const tracked = new Set()
  function track() {
    tracked.add(h.u.weather.value)
    h.root.traverse((m) => {
      if (m.geometry) tracked.add(m.geometry)
      if (m.material) tracked.add(m.material)
      if (m.isInstancedMesh) tracked.add(m)
    })
    for (const r of tracked) r.addEventListener('dispose', () => tracked.delete(r))
  }
  Object.assign(bell, { age: 0.77 })
  frame()
  h.sync(battle, 0)
  assert.equal(h.u.flash.value, 0)
  assert.equal(h.u.time.value, 0)
  assert(!h.rain.visible)
  Object.assign(bell, { leg: 3, age: 17, boarded: 27, progress: 27, anchor: 1, meters: 9.4 })
  frame()
  h.sync(battle, 0.02)
  assert.equal(h.dock.people.count, 33)
  track()
  view.eco = true
  Object.assign(bell, { leaving: true, departAge: 1.86, anchor: 0, meters: 14 })
  h.sync(battle, 0.02)
  assert.equal(tracked.size, 0)
  assert(h.lite)
  assert.equal(h.dock.people.count, 33)
  assert(Math.abs(h.dock.root.position.x + 4.6) < 1e-6)
  track()
  h.destroy()
  assert.equal(tracked.size, 0)
  assert.equal(rail.children.length, 4)
  assert.deepEqual(snapshot(), before)
})

test('the final twenty wait for the whistle and the reverse camera reveals the gangways', () => {
  const { world, camera, frame, bell, battle } = rig(4, true)
  const h = new Harbor(world)
  Object.assign(bell, { leg: 3, age: 23, progress: 40, boarded: 40, anchor: 1 })
  frame(390, 844)
  h.sync(battle, 1 / 60)
  const { people, facade } = h.dock
  assert.equal(people.count, 20)
  assert(facade.visible)
  const waiting = people.instanceMatrix.array[14]
  assert(waiting < -8)
  camera.position.set(0, 7, -25)
  h.sync(battle, 0)
  assert(!facade.visible)
  assert.equal(people.instanceMatrix.array[14], waiting)
  Object.assign(bell, { alarm: true, delay: 0.11, goal: 60 })
  frame()
  h.sync(battle, 1 / 60)
  assert(facade.visible)
  assert(people.instanceMatrix.array[14] > -4)
  h.destroy()
})

test('phone-sized canvases keep the harbour on the lite scenery path', () => {
  assert.equal(sceneryLite({ eco: false, w: 1280, h: 720 }), false)
  assert.equal(sceneryLite({ eco: false, w: 390, h: 844 }), true)
  assert.equal(sceneryLite({ eco: false, detail: 'lite', w: 1280, h: 720 }), true)
  const { world, view, frame, bell, battle } = rig(4, false)
  view.w = 390
  view.h = 844
  const h = new Harbor(world)
  Object.assign(bell, { age: 0.77 })
  frame(390, 844)
  h.sync(battle, 0)
  assert.equal(h.lite, true)
  h.destroy()
})
