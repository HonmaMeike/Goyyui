import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { BreakerArt, breakerCamera } from '../src/tide/breakerArt.js'
import { aimPart, breakThrough, hitBreaker } from '../src/tide/breakerBattle.js'

function rig(w = 1280, h = 720, top = 160, bottom = 104, count = 3, still = false) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(40, w / h, 0.25, 900)
  const r = { width: w - 12, height: h - top - bottom, left: 6, top }
  const f = h / (2 * Math.tan(Math.PI / 9))
  camera.setViewOffset(w, h, 0, (h - r.height) / 2 - top, w, h)
  const view = {
    camera,
    scene,
    w,
    h,
    project(x, y, z) {
      const v = new T.Vector3(x, y, z).project(camera)
      return { x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2 }
    },
  }
  const art = new BreakerArt(view, scene, still)
  const cars = Array(count).fill({})
  const world = {
    cars,
    view,
    still,
    tideStage: { breaker: art },
    orbit: { pose: { yaw: 0, tilt: 0, zoom: 1 } },
  }
  const b = {
    time: 1,
    tide: { level: 1, scale: 1, spawned: 0, parts: 0 },
    s: { cars },
    index: 0,
    enemies: [],
    limit: 10,
    notify: (k, data) => art.event(k, data),
  }
  breakThrough(b)
  const g = b.tide.boss
  g.age = 3
  const draw = (dt = 1 / 60) => {
    camera.position.set(5, 16, 23)
    camera.lookAt(0, 1, 0)
    camera.updateMatrixWorld()
    breakerCamera(world, b, r, f)
    art.sync(b, dt)
    assert(art.fx.n <= art.fx.buf.array.length, 'effect buffer overflow')
    assert(art.fx.buf.array.subarray(0, art.fx.n).every(Number.isFinite))
    assert(art.model.nodes.every((n) => n.matrixWorld.elements.every(Number.isFinite)))
    assert(art.points.every((p) => p.toArray().every(Number.isFinite)))
  }
  draw()
  return { view, world, art, draw, b, g, r }
}

test('five independent live hit sockets, disabled hardware and exposed reactor', () => {
  const { art, g, draw, b } = rig()
  const m = art.model
  assert.equal(m.legs.length, 6)
  assert.equal(m.parts.length, 5)
  for (let i = 0; i < 5; i++) {
    g.phase = 3
    draw(0)
    const original = art.points.map((p) => p.clone())
    assert(aimPart(b, i))
    draw(0)
    assert(art.point(i).equals(original[i + 1]), 'selecting a weapon must not teleport the chassis')
    assert(art.point(-1).equals(original[0]))
    assert(hitBreaker(b, g.parts[i].hp, 'burst') > 0)
    draw()
    for (const [j, part] of m.parts.entries())
      for (const n of part) {
        assert.equal(m.levels[m.nodes.indexOf(n)].z < 0, j <= i)
      }
    g.stun = 0
  }
  assert.equal(b.tide.parts, 31)
  assert.equal(art.bursts.length, 5)
  assert(m.fins.every((n) => n.scale.x > 1))
  assert(m.debris.every((n) => m.levels[m.nodes.indexOf(n)].z >= 0))
  draw(1.21)
  assert(m.debris.every((n) => m.levels[m.nodes.indexOf(n)].z < 0))
  art.destroy()
})

test('clear framing on phone, landscape, split window and a 15-car reach', () => {
  for (const viewport of [
    [390, 844, 167, 96],
    [740, 360, 123, 56],
    [320, 460, 147, 96],
    [1280, 720, 160, 104],
  ]) {
    for (const count of [3, 15]) {
      const { art, world, g, view, r, draw } = rig(...viewport, count)
      const inside = ({ x, y, z }) => {
        const p = view.project(x, y, z)
        assert(
          p.x >= r.left && p.x <= r.left + r.width && p.y >= r.top && p.y <= r.top + r.height,
          JSON.stringify({ viewport, count, p, r }),
        )
      }
      g.age = 1
      draw()
      inside(art.model.eye.getWorldPosition(new T.Vector3()))
      g.age = 4.8
      draw()
      art.points.forEach(inside)
      g.grab = 3
      draw()
      inside(art.point(2))
      assert(Math.abs(art.point(2).x + (count - 1) * 2.325) < 0.01)
      g.attack = { type: 'fist', duration: 2, left: 0.01, x: (count - 1) * 2.325 }
      draw()
      const fist = art.model.arms[1].tip.getWorldPosition(new T.Vector3())
      inside(fist)
      inside(art.point(2))
      assert(
        Math.abs(fist.x - g.attack.x) < 0.2,
        'the free fist reaches the engine while the clamp holds the tail',
      )
      g.grab = 0
      g.age += 1
      draw()
      assert(Math.abs(art.point(2).x) < 6)
      world.orbit.free = true
      draw()
      assert.deepEqual(view.camera.position.toArray(), [5, 16, 23])
      art.destroy()
    }
  }
})

test('mobile and standard draw budgets, all strikes, pause, defeat and disposal', (t) => {
  for (const lite of [false, true]) {
    const { art, view, b, g, draw } = rig()
    view.eco = lite
    draw()
    const { mesh, nodes } = art.model
    const triangles = mesh.geometry.attributes.position.count / 3
    assert(triangles <= (lite ? 11000 : 19000))
    assert(nodes.length <= 40)
    let visible = 0
    view.scene.traverse((o) => {
      if (o.isMesh) visible++
    })
    assert.equal(visible, 2)
    assert.equal(art.fx.mesh.material.forceSinglePass, true)
    let peak = 0
    for (const [i, type] of ['fist', 'rock', 'missiles', 'rail', 'grab', 'core'].entries()) {
      g.phase = Math.floor(i / 2) + 1
      art.event('breakerPhase', { phase: g.phase })
      g.attack = { type, duration: 2, left: 2, x: type === 'grab' ? -4.65 : 4.65 }
      for (let j = 0; j <= 16; j++) {
        g.age += 0.125
        g.attack.left = 2 - j * 0.125
        if (type === 'core') g.final = g.attack.left * 6
        draw(0.125)
        assert.equal(art.model.levels[nodes.indexOf(art.model.ruin)].z >= 0, type === 'rock')
        peak = Math.max(peak, art.fx.n / 36)
      }
      art.event('breakerHit', g.attack)
      g.attack = null
      draw()
      const before = art.fx.buf.array.slice(0, art.fx.n)
      draw(0)
      const delta = before.reduce((n, x, j) => Math.max(n, Math.abs(x - art.fx.buf.array[j])), 0)
      assert(delta < 1e-6, JSON.stringify({ type, delta }))
    }
    g.dead = true
    art.event('kill', g.e)
    for (let i = 0; i <= 48; i++) {
      g.fall = i / 20
      draw(0.05)
      peak = Math.max(peak, art.fx.n / 36)
    }
    assert.equal(mesh.visible, false)
    let disposed = 0
    for (const resource of [
      mesh.geometry,
      mesh.material,
      mesh.material.uniforms.dust.value,
      art.fx.mesh.geometry,
      art.fx.mesh.material,
    ])
      resource.addEventListener('dispose', () => disposed++)
    b.tide = null
    art.sync(b, 0)
    art.destroy()
    assert.equal(disposed, 5)
    assert.equal(view.scene.children.length, 0)
    t.diagnostic(JSON.stringify({ lite, triangles, peak }))
  }
})

test('reduced motion holds the idle rig, preserving the grab and impacts', () => {
  const { art, g, draw } = rig(390, 844, 167, 96, 3, true)
  const pose = art.points.map((p) => p.clone())
  g.age += 3.15
  draw()
  assert.deepEqual(art.points, pose)
  g.grab = 3
  draw()
  assert(!art.point(2).equals(pose[3]))
  art.destroy()
})
