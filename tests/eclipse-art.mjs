import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, PerspectiveCamera, Group, Vector3 } from 'three'
import { EclipseArt } from '../src/infinity/eclipseArt.js'

function rig(eco = false, still = false) {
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
    -5 + d * Math.cos(yaw) * Math.cos(pitch),
  )
  camera.lookAt(0, 3.4, -5)
  camera.updateMatrixWorld()
  const view = { w, h, scene, camera, eco, detail: 'sharp' }
  const art = new EclipseArt({ view, rail, still })
  const g = { age: 0, phase: 1, stun: 0, dead: false, fall: 0, e: { x: 0, y: 5.6, z: -8 } }
  const b = { eclipse: g }
  function draw(dt = 1 / 30) {
    if (g.dead) g.fall += dt
    else g.age += dt
    art.sync(b, dt)
    const { fx, model } = art
    assert(fx.n <= fx.buf.array.length, 'effect buffer overflow')
    assert(fx.buf.array.subarray(0, fx.n).every(Number.isFinite))
    assert(model.nodes.every((n) => n.matrixWorld.elements.every(Number.isFinite)))
    assert(model.levels.every((n) => n.toArray().every(Number.isFinite)))
  }
  draw()
  return { art, g, b, draw, view, rail }
}

test('portrait framing after deployment keeps both wings and the reactor visible', () => {
  const { art, view, draw, g } = rig()
  const m = art.model
  const point = new Vector3()
  for (let i = 0; i < 36; i++) {
    if (i === 18) g.phase = 2
    draw(i === 0 ? 1.35 : 0.27)
    assert(Math.abs(point.copy(art.core).project(view.camera).x) < 0.1)
    for (const wing of m.wings) {
      let extent = 0
      for (const blade of wing.blades) {
        point
          .set(5.34 * wing.s, 0.55, 0.2)
          .applyMatrix4(blade.matrixWorld)
          .project(view.camera)
        extent = Math.max(extent, Math.abs(point.x))
      }
      assert(extent > 0.73 && extent < 1, `wing extent ${extent}`)
    }
  }
  art.destroy()
})

test('attack, interruption, pause, defeat and cleanup in standard, eco and reduced motion', (t) => {
  for (const [eco, still] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    const { art, g, b, draw, rail } = rig(eco, still)
    const m = art.model
    const tris = m.mesh.geometry.attributes.position.count / 3
    t.diagnostic(`eco=${eco}, still=${still}, joints=${m.nodes.length}, triangles=${tris}`)
    assert(tris <= (eco ? 7000 : 10000))
    assert(m.nodes.length < 32)
    let meshes = 0
    rail.traverse((n) => {
      if (n.isMesh) meshes++
    })
    assert.equal(meshes, 2)
    draw(1.4)
    for (const type of ['beam', 'mines', 'nova']) {
      for (let frame = 0; frame <= 30; frame++) {
        g.attack = { type, duration: 1, left: 1 - frame / 30 }
        draw()
      }
      g.attack = null
      art.event('eclipseFire', { type }, b)
      for (let frame = 0; frame < 40; frame++) {
        draw()
        if (frame !== 8) continue
        const pose = m.nodes.map((n) => n.matrixWorld.clone())
        const particles = art.fx.buf.array.slice(0, art.fx.n)
        draw(0)
        assert(m.nodes.every((n, i) => n.matrixWorld.equals(pose[i])))
        assert.deepEqual(art.fx.buf.array.slice(0, art.fx.n), particles)
      }
    }
    g.phase = 2
    g.stun = 1
    art.event('eclipseStop', { type: 'beam' }, b)
    draw()
    g.dead = true
    art.event('eclipseDeath', g.e, b)
    for (let i = 0; i < 57; i++) draw()
    assert(m.mines.every((n) => m.levels[m.nodes.indexOf(n)].z < 0))
    assert.equal(m.mesh.visible, false)
    const released = new Set()
    for (const item of [
      m.mesh.geometry,
      m.mesh.material,
      m.mesh.material.uniforms.dust.value,
      art.fx.mesh.geometry,
      art.fx.mesh.material,
    ])
      item.addEventListener('dispose', () => released.add(item))
    b.eclipse = null
    art.sync(b, 0)
    assert.equal(rail.children.length, 0)
    assert.equal(released.size, 5)
    art.destroy()
  }
})
