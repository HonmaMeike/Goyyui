import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Leviathan, leviathanCamera } from '../src/bell/leviathan.js'

function battle(w = 1280, h = 720, top = 137, bottom = 97, lite = false) {
  const camera = new T.PerspectiveCamera(40, w / h, 0.25, 900)
  const view = {
    camera,
    w,
    h,
    eco: lite,
    scene: new T.Scene(),
    preferences: {},
    project(x, y, z) {
      const p = new T.Vector3(x, y, z).project(camera)
      return { x: (p.x + 1) * w * 0.5, y: (1 - p.y) * h * 0.5 }
    },
  }
  const world = { view, rail: new T.Group(), orbit: { pose: { yaw: 0, tilt: 0, zoom: 1 } } }
  view.scene.add(world.rail)
  const art = new Leviathan(world)
  const g = {
    age: 3.2,
    phase: 1,
    phaseAge: 3.2,
    hp: 88,
    max: 100,
    hurt: 0,
    attack: null,
    strike: null,
    mask: false,
    truth: 0,
    wrong: -1,
    revealed: false,
    dead: false,
    fall: 0,
  }
  const b = { bell: { boss: g } }
  const r = { width: w - 12, height: h - top - bottom, top, left: 6 }
  const f = h / (2 * Math.tan(Math.PI / 9))
  camera.setViewOffset(w, h, 0, (h - r.height) / 2 - top, w, h)
  const draw = () => {
    camera.position.set(6, 15, 25)
    camera.lookAt(0, 1, 0)
    camera.updateMatrixWorld()
    leviathanCamera(world, b, r, f)
    art.sync(b, 1 / 60)
    const { model: m, fx } = art
    assert(fx.n <= fx.buf.array.length, 'light batch overflow')
    assert(fx.buf.array.subarray(0, fx.n).every(Number.isFinite))
    assert(art.points.every((p) => p.toArray().every(Number.isFinite)))
    assert(m.nodes.every((n) => n.matrixWorld.elements.every(Number.isFinite)))
    assert(m.links.instanceMatrix.array.every(Number.isFinite))
    return {
      triangles: m.mesh.geometry.drawRange.count / 3 + (m.links.geometry.index.count / 3) * m.links.count,
      lights: fx.n / 36,
    }
  }
  const inside = (p) => {
    const { x, y } = view.project(p.x, p.y, p.z)
    assert(
      x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height,
      JSON.stringify({ p, x, y, r }),
    )
    return x
  }
  return { art, b, g, view, world, draw, inside }
}

test('06:04 tower, clapper and six free castings share their real aiming pivots', () => {
  const { art, b, g, draw } = battle()
  assert(art.point(-1).distanceTo(new T.Vector3(0, 6.2, -8)) < 1.1)
  draw()
  const m = art.model
  assert.equal(m.arms.length, 10)
  assert.equal(m.shell.length, 6)
  assert.equal(m.minute.rotation.z, (-Math.PI * 4) / 30)
  assert.equal(m.hour.rotation.z, -Math.PI - (Math.PI * 4) / 360)
  assert(art.point(-1).equals(m.mark.getWorldPosition(new T.Vector3())))
  assert(m.knell.getWorldPosition(new T.Vector3()).y < art.point(-1).y)
  assert(m.shell.every((n) => n.position.length() === 0))
  g.phase = 4
  for (let i = 0; i <= 15; i++) {
    g.phaseAge = i / 10
    draw()
  }
  assert(m.shell.every((n) => n.position.length() > 2.8))
  assert(art.point(-1).distanceTo(m.pupil.getWorldPosition(new T.Vector3())) < 1e-6)
  assert.equal(m.halo.scale.x, 1)
  const p = art.point(-1).clone()
  const before = m.links.instanceMatrix.array.slice()
  const lights = art.fx.buf.array.slice(0, art.fx.n)
  art.sync(b, 0)
  assert(p.equals(art.point(-1)))
  assert.deepEqual(before, m.links.instanceMatrix.array)
  assert.deepEqual(lights, art.fx.buf.array.slice(0, art.fx.n))
  art.destroy()
})

test('echo sockets stay ordered, even on an end-on or rear manual view', () => {
  for (const size of [
    [390, 844, 182, 118],
    [720, 360, 118, 64],
    [320, 460, 142, 106],
    [1280, 720, 156, 104],
  ]) {
    const { art, world, view, g, draw, inside } = battle(...size, true)
    g.phase = 3
    g.mask = true
    g.attack = { type: 'echo', x: 33.01, duration: 6.5, left: 0.12 }
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      world.orbit.pose.yaw = yaw
      world.orbit.changed = yaw !== 0
      for (let i = 0; i < 3; i++) {
        g.truth = i
        g.wrong = (i + 1) % 3
        g.revealed = false
        draw()
        const m = art.model
        assert.equal(m.mesh.material.uniforms.beacon.value, -1)
        const xyz = art.points.slice(1).map(inside)
        assert(xyz[0] + 24 < xyz[1] && xyz[1] + 24 < xyz[2], JSON.stringify({ size, yaw, xyz }))
        const p = art.point(i).clone()
        g.revealed = true
        draw()
        assert.equal(m.mesh.material.uniforms.beacon.value, m.nodes.indexOf(m.echoes[i]))
        assert(art.point(i).equals(p))
      }
    }
    world.orbit.free = true
    draw()
    assert.deepEqual(view.camera.position.toArray(), [6, 15, 25])
    world.orbit.free = false
    world.orbit.lens = 2
    draw()
    assert.deepEqual(view.camera.position.toArray(), [6, 15, 25])
    art.destroy()
  }
})

test('strike physically reaches both ends of a fifteen-car train and releases cleanly', () => {
  for (const size of [
    [390, 844, 162, 136],
    [780, 360, 120, 67],
    [1280, 720, 137, 100],
  ]) {
    const { art, g, draw, inside } = battle(...size, true)
    for (const x of [-32.71, 33.01]) {
      const a = (g.attack = { type: 'lance', duration: 3.1, left: 0, x })
      draw()
      const arm = art.model.arms[x < 0 ? 0 : 1]
      assert.equal(arm.tip.x, x)
      assert(Math.abs(arm.tip.z) < 1e-6)
      inside(arm.tip)
      inside(art.point(-1))
      g.strike = { ...a, age: 0.01, dodged: false }
      g.attack = null
      draw()
      inside(arm.tip)
      assert(art.model.debris.every((p) => p.scale.x > 0))
      g.strike.age = 1.01
      draw()
      assert(Math.abs(arm.tip.x) < 10)
      assert(art.model.debris.every((p) => p.scale.x === 0))
      g.strike = null
    }
    art.destroy()
  }
})

test('rig and light pass stay within mobile limits from surfacing through the last splash', (t) => {
  for (const lite of [true, false]) {
    const { art, b, g, draw, world } = battle(1280, 720, 137, 100, lite)
    let triangles = 0,
      lights = 0
    function sample() {
      const result = draw()
      triangles = Math.max(triangles, result.triangles)
      lights = Math.max(lights, result.lights)
    }
    for (let i = 0; i <= 26; i++) {
      g.age = g.phaseAge = i / 10
      sample()
    }
    const { model: m } = art
    let calls = 0
    world.rail.traverse((n) => {
      if (n.isMesh) calls++
    })
    assert.equal(calls, 3)
    assert.equal(art.fx.mesh.material.forceSinglePass, true)
    assert(m.nodes.length * 4 + 20 <= 256, 'WebGL 2 vertex uniform vectors')
    for (const mesh of [m.mesh, m.links]) {
      const { index, attributes } = mesh.geometry
      assert(index.array instanceof Uint16Array)
      assert(index.array.every((i) => i < attributes.position.count))
      assert(attributes.position.array.every(Number.isFinite))
      assert(attributes.normal.array.every(Number.isFinite))
    }
    for (const [i, type] of ['lance', 'toll', 'echo', 'storm'].entries()) {
      g.phase = i + 1
      for (let j = 0; j <= 16; j++) {
        g.phaseAge = j * 0.1
        g.age += 0.1
        sample()
      }
      for (const dodged of [true, false]) {
        g.attack = { type, left: 3, duration: 3, x: -7.13, dodge: dodged ? 2 : 0 }
        g.mask = type === 'echo'
        g.revealed = dodged
        g.wrong = g.mask ? 2 : -1
        for (let j = 0; j <= 30; j++) {
          g.age += 0.1
          g.phaseAge += 0.1
          g.attack.left = 3 - j / 10
          g.hurt = j % 2
          sample()
        }
        g.strike = { type, x: g.attack.x, age: 0, dodged }
        g.attack = null
        g.mask = false
        for (let j = 0; j <= 11; j++) {
          g.age += 0.1
          g.strike.age = j / 10
          sample()
        }
        g.strike = null
      }
    }
    g.dead = true
    for (let j = 0; j <= 50; j++) {
      g.age += 0.05
      g.fall = j / 20
      sample()
    }
    assert(!m.mesh.visible && !m.links.visible)
    assert(triangles <= (lite ? 16000 : 29000), String(triangles))
    assert(lights <= (lite ? 640 : 1280))
    t.diagnostic(
      JSON.stringify({ lite, triangles, lights, joints: m.nodes.length, instances: m.links.count }),
    )
    const resources = [
      m.mesh.geometry,
      m.mesh.material,
      m.links,
      m.links.geometry,
      m.links.material,
      art.fx.mesh.geometry,
      art.fx.mesh.material,
    ]
    if (!lite) resources.push(m.uniforms.grain.value)
    let disposed = 0
    for (const r of resources) r.addEventListener('dispose', () => disposed++)
    b.bell.boss = { ...g, age: 4, dead: false, fall: 0 }
    draw()
    assert.equal(disposed, resources.length)
    assert.notEqual(art.model, m)
    assert.equal(m.root.parent, null)
    b.bell = null
    art.sync(b, 0)
    art.destroy()
    assert.equal(world.rail.children.length, 0)
  }
})

test('still and power saving keep aim, warnings and the golden clue', () => {
  const { art, g, world, view, draw } = battle()
  world.still = true
  view.powerSave = true
  g.phase = 3
  g.mask = true
  g.attack = { type: 'echo', duration: 6.5, left: 3, x: 2 }
  draw()
  assert(art.lite)
  const before = art.points.map((p) => p.clone())
  const light = art.fx.buf.array.slice(0, art.fx.n)
  g.age += 4
  draw()
  assert.deepEqual(before, art.points)
  assert.deepEqual(light, art.fx.buf.array.slice(0, art.fx.n))
  g.truth = 1
  draw()
  assert.notDeepEqual(light, art.fx.buf.array.slice(0, art.fx.n))
  const old = art.model
  view.powerSave = false
  view.preferences.cinema = false
  g.age = 0.1
  g.mask = false
  g.phase = 1
  g.attack = { type: 'lance', duration: 3.1, left: 0.1, x: 5 }
  draw()
  assert(!art.lite)
  assert.equal(old.root.parent, null)
  assert(art.model.mesh.visible)
  assert(art.point(-1).y > 4)
  assert(art.fx.n > 0)
  art.destroy()
})
