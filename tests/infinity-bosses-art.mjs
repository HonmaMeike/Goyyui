import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, PerspectiveCamera, Group, Vector3 } from 'three'
import { EclipseArt } from '../src/infinity/eclipseArt.js'
import { BossSound } from '../src/infinity/bossSound.js'
import { audio } from '../src/audio.js'

const moves = {
  furnace: ['lava', 'rupture'],
  leviathan: ['freeze', 'wall'],
  thunder: ['storm', 'emp'],
  decay: ['devour', 'blight'],
  whale: ['gravity', 'rift'],
  night: ['sabre', 'eclipseWing', 'midnight'],
}
function rig(eco, still) {
  const w = 390,
    h = 844,
    scene = new Scene(),
    rail = new Group()
  scene.add(rail)
  const camera = new PerspectiveCamera(40, w / h, 0.25, 900)
  const d = (16.7 * h) / (2 * Math.tan(Math.PI / 9) * w)
  const yaw = -0.07,
    pitch = 0.53
  camera.position.set(
    Math.sin(yaw) * Math.cos(pitch) * d,
    3.4 + d * Math.sin(pitch),
    -5 + Math.cos(yaw) * Math.cos(pitch) * d,
  )
  camera.lookAt(0, 3.4, -5)
  camera.updateMatrixWorld()
  const view = { w, h, scene, camera, eco, detail: 'sharp' }
  const art = new EclipseArt({ view, rail, still })
  const b = { enemies: [-5, -2, 2, 5].map((x, i) => ({ x, y: 2.8, z: -5, brood: true, hp: 1, id: i })) }
  const point = new Vector3()
  let peak = 0
  function draw(dt = 1 / 30) {
    const g = b.eclipse
    if (g.dead) g.fall += dt
    else g.age += dt
    art.sync(b, dt)
    const { fx, model } = art
    peak = Math.max(peak, fx.n / 36)
    assert(fx.n <= fx.buf.array.length, 'effect buffer overflow ' + fx.n / 36)
    assert(fx.buf.array.subarray(0, fx.n).every(Number.isFinite))
    assert(model.nodes.every((n) => n.matrixWorld.elements.every(Number.isFinite)))
    assert(model.levels.every((n) => n.toArray().every(Number.isFinite)))
    point.copy(art.core).project(camera)
    if (!g.dead && g.age >= 1.35) {
      assert(
        Math.abs(point.x) < 0.5 && Math.abs(point.y) < 0.43,
        'core in camera ' + [g.boss, g.age, point.x, point.y],
      )
    }
  }
  return { art, b, view, rail, draw, peak: () => peak }
}

test('six articulated bosses stay within the original two draws at full detail, mobile and reduced motion', (t) => {
  const triangles = new Set()
  for (const [eco, still] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    const { art, b, rail, draw, peak, view } = rig(eco, still)
    for (const [boss, types] of Object.entries(moves)) {
      const g = (b.eclipse = {
        boss,
        age: 0,
        phase: 1,
        stun: 0,
        dead: false,
        fall: 0,
        e: { x: 0, y: 5.6, z: -8 },
      })
      draw(0.77)
      draw(0.67)
      const m = art.model
      const tris = m.mesh.geometry.attributes.position.count / 3
      if (!eco) triangles.add(tris)
      assert(m.nodes.length < 32)
      assert(tris < (eco ? 6700 : 10000))
      assert(m.mesh.geometry.attributes.position.array.every(Number.isFinite))
      assert(m.mesh.geometry.attributes.normal.array.every(Number.isFinite))
      let meshes = 0
      rail.traverse((n) => {
        if (n.isMesh) meshes++
      })
      assert.equal(meshes, 2)
      for (const [index, type] of types.entries()) {
        g.phase = index + 1
        g.changed = g.age
        for (let j = 0; j < 14; j++) {
          g.attack = { type, duration: 1, left: 1 - j / 14 }
          if (type === 'devour' && j === 4) view.eco = !eco
          if (type === 'devour' && j === 5) view.eco = eco
          draw(0.08)
        }
        g.attack = null
        if (type === 'wall') Object.assign(g, { wall: 45, wallMax: 100, thaw: g.age + 4.5 })
        if (type === 'freeze') Object.assign(g, { frozen: 2, iceX: 0 })
        if (type === 'devour') g.feast = b.enemies
        if (type === 'storm') g.jam = 1
        if (type === 'gravity') g.gravity = 1
        if (type === 'lava') g.heat = 3
        art.event('eclipseFire', { type }, b)
        for (let j = 0; j < 17; j++) draw(0.071)
        const pose = art.model.nodes.map((n) => n.matrixWorld.clone())
        const particles = art.fx.buf.array.slice(0, art.fx.n)
        draw(0)
        assert(art.model.nodes.every((n, i) => n.matrixWorld.equals(pose[i])))
        assert.deepEqual(art.fx.buf.array.slice(0, art.fx.n), particles)
      }
      g.stun = 1.3
      art.event('eclipseStop', { type: types.at(-1) }, b)
      draw()
      g.dead = true
      art.event('eclipseDeath', g.e, b)
      for (let j = 0; j < 57; j++) draw()
      assert(!art.model.mesh.visible)
      const { mesh } = art.model
      const resources = [
        mesh.geometry,
        mesh.material,
        mesh.material.uniforms.dust.value,
        art.fx.mesh.geometry,
        art.fx.mesh.material,
      ]
      const released = new Set()
      for (const item of resources) item.addEventListener('dispose', () => released.add(item))
      b.eclipse = null
      art.sync(b, 0)
      assert.equal(rail.children.length, 0)
      assert.equal(released.size, 5)
    }
    art.destroy()
    t.diagnostic(`eco=${eco}, still=${still}, max quads=${peak()}`)
  }
  assert.equal(triangles.size, 6)
})

test('native boss effects are finite, cached and stopped with the parent stage', (t) => {
  const snd = new BossSound()
  const levels = []
  let heard = false,
    buffer
  t.mock.method(audio, 'audible', () => heard)
  t.mock.method(audio, 'sample', (pcm, rate) => {
    assert.equal(rate, 24000)
    assert(pcm.length <= rate * 1.3)
    assert(pcm.every(Number.isFinite))
    const peak = pcm.reduce((a, n) => Math.max(a, Math.abs(n)), 0)
    levels.push(peak)
    assert(peak <= 1 && peak >= 0.08, 'peak ' + peak)
    buffer = pcm
    const source = new EventTarget()
    source.stop = () => source.dispatchEvent(new Event('ended'))
    return source
  })
  snd.event('eclipseAim', {}, { boss: 'night' })
  assert(!buffer)
  heard = true
  for (const [boss, types] of Object.entries(moves)) {
    const g = { boss }
    snd.event('eclipseEnter', {}, g)
    const cached = buffer
    snd.event('eclipseEnter', {}, g)
    assert.equal(buffer, cached)
    snd.event('eclipseRage', {}, g)
    for (const type of types) {
      snd.event('eclipseAim', { type }, g)
      assert(snd.warning)
      snd.event('eclipseFire', { type }, g)
      assert(!snd.warning)
    }
    snd.event('eclipseCollapse', {}, g)
    snd.stop()
    assert.equal(snd.sources.size, 0)
  }
  assert.equal(levels.length, 50)
  t.diagnostic('Sample peaks ' + Math.min(...levels).toFixed(2) + ' to ' + Math.max(...levels).toFixed(2))
})
