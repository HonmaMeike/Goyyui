import test from 'node:test'
import { departureTime } from '../src/station/framing.js'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import * as T from 'three'
import { gradeFor, screenScale, setupShadows } from '../src/optics/grades.js'
import { rolledNormals } from '../src/optics/normals.js'
import { fitStock, updateStock, detachStock, releaseStock } from '../src/foundry.js'

const names = ['lite', 'sharp', 'ultra', 'cinema']
test('legacy settings use HD; power saving borrows the light path without changing the preference', () => {
  for (const old of [undefined, 'auto', 'toString', '__proto__', null, false, ''])
    assert.equal(gradeFor(old).id, 'sharp')
  for (const [level, id] of names.entries()) {
    const g = gradeFor(id)
    assert.equal(g.level, level)
    assert.equal(gradeFor(id, true), gradeFor('lite'))
    assert.equal(gradeFor(id), g)
    for (const [w, h] of [
      [3840, 2160],
      [375, 812],
      [1792, 828],
      [320, 568],
      [1, 1],
    ]) {
      for (const software of [false, true]) {
        for (const surface of ['yard', 'stand', 'world']) {
          const scale = screenScale(g, surface, w, h, software, 4)
          assert(scale > 0 && scale <= g.dpr)
          assert(scale ** 2 * w * h <= g.pixels + 0.01)
          assert.equal(scale, screenScale(g, surface, h, w, software, 4))
          if (!software && g[surface]) assert(Math.max(w, h) * scale <= g[surface] + 0.001)
          assert(screenScale(g, surface, w, h, software, 1) <= 1)
        }
      }
    }
  }
})

test('shadow-map transitions only free an unused texture and request a new projection', () => {
  const renderer = { shadowMap: { enabled: false } },
    sun = new T.DirectionalLight()
  let freed = 0
  const map = {
    dispose() {
      freed++
    },
  }
  setupShadows(renderer, sun, gradeFor('ultra'), false)
  sun.shadow.map = map
  setupShadows(renderer, sun, gradeFor('ultra'), false)
  assert.equal(freed, 0)
  assert.equal(sun.shadow.map, map)
  setupShadows(renderer, sun, gradeFor('cinema'), false)
  assert.equal(freed, 1)
  assert.equal(sun.shadow.map, null)
  assert.equal(sun.shadow.mapSize.x, 2048)
  assert(renderer.shadowMap.needsUpdate)
  sun.shadow.map = map
  setupShadows(renderer, sun, gradeFor('lite'), false)
  assert.equal(freed, 2)
  assert(!renderer.shadowMap.enabled)
  setupShadows(renderer, sun, gradeFor('cinema'), true)
  assert(!renderer.shadowMap.enabled)
  setupShadows(renderer, sun, gradeFor('cinema'), true, true)
  assert(renderer.shadowMap.enabled)
  assert.equal(sun.shadow.mapSize.x, 1024)
})

test('fixed-point smoothing follows shallow bends but leaves hard and adjacent seams distinct', () => {
  const g = new T.BufferGeometry()
  const pos = [],
    norm = []
  const swatches = [
    [0, 0, 1],
    [0.6, 0, 0.8],
    [0, 1, 0],
    [-0.6, 0, 0.8],
  ]
  for (const [j, n] of swatches.entries()) {
    const shift = j === 3 ? 1 / 4096 : 0
    pos.push(shift, 0, 0, 1 + shift, 0, 0, shift, 1, 0)
    norm.push(...n, ...n, ...n)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  g.setIndex(Array.from({ length: 12 }, (_, i) => i))
  rolledNormals(g)
  const v = g.attributes.rolled
  assert(v.getX(0) > 0.2 && v.getX(0) < 0.5 && v.getW(0) > 0.2)
  assert(v.getX(3) < 0.5 && v.getX(3) > 0.2)
  assert.equal(v.getY(6), 1)
  assert.equal(v.getW(6), 0)
  assert(v.getX(9) < -0.56 && v.getW(9) === 0)
  assert.deepEqual([...g.attributes.position.array], pos)
  rolledNormals(g)
  assert.equal(v, g.attributes.rolled)
  const h = new T.BufferGeometry()
  h.setAttribute('position', g.attributes.position)
  h.setAttribute('normal', g.attributes.normal)
  h.setIndex(g.index)
  rolledNormals(h)
  assert.notEqual(h.attributes.rolled, v)
  assert.equal(h.attributes.rolled.array, v.array)
})

test('both meshes of all 65 vehicles preserve tint, light, source vertex data and socket poses on a tier switch', () => {
  const dir = new URL('../assets/foundry/', import.meta.url)
  const archive = Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith('.gz'))
      .map((f) => [f.slice(0, -3), readFileSync(new URL(f, dir)).toString('base64')]),
  )
  const keys = Object.keys(archive)
    .filter((x) => x.endsWith('.near'))
    .map((s) => s.slice(0, -5))
  assert.equal(keys.length, 65)
  const node = { textContent: JSON.stringify(archive) }
  globalThis.document = {
    getElementById: (id) => {
      assert.equal(id, 'foundry')
      return node
    },
  }
  const fleet = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.1, 240)
  const sharp = { uniforms: {} },
    cinema = { uniforms: {}, grain: new T.Texture(), env: new T.Texture(), ambient: 0.5 }
  try {
    const rigs = keys.map((key) => fitStock(fleet, key, 2, [0x943919, 0x31cfcd, 0xfaa413]))
    const attributes = new Map()
    let changed = 0,
      meshes = 0
    for (const rig of rigs) {
      rig.pressure = 0.65
      rig.mat.addEventListener('dispose', () => changed++)
      for (const m of rig.levels.false) attributes.set(m.geometry, { ...m.geometry.attributes })
    }
    camera.position.z = 180
    updateStock(fleet, camera, 440, 2, 22, 'sharp', false, sharp)
    assert.equal(changed, 65)
    for (const rig of rigs) {
      assert(!rig.close)
      assert.equal(rig.energy.value, 0.65)
      assert(rig.mat.isMeshPhongMaterial)
    }
    camera.position.z = 5
    updateStock(fleet, camera, 900, 2, 22, 'cinema', false, cinema)
    const stable = rigs.map((r) => r.mat)
    for (const rig of rigs) {
      assert(rig.close && rig.mat.isMeshStandardMaterial)
      assert(rig.energy.value >= 0.65)
      assert.equal(rig.energy, rig.uniforms.railPower)
      for (const tint of rig.uniforms.railTint.value) assert(tint.toArray().every(Number.isFinite))
      for (const [near, parts] of Object.entries(rig.levels))
        for (const m of parts) {
          assert.equal(m.material, rig.mat)
          assert.equal(m.visible, near === 'true')
          const { rolled, position } = m.geometry.attributes
          assert.equal(rolled.count, position.count)
          assert.equal(rolled.array.byteLength, 4 * position.count)
          for (const [k, attr] of Object.entries(attributes.get(m.geometry) || {}))
            assert.equal(attr, m.geometry.attributes[k])
          for (let i = 0; i < rolled.count; i += 73) {
            const length = Math.hypot(rolled.getX(i), rolled.getY(i), rolled.getZ(i))
            assert(Math.abs(length - 1) < 0.026, 'unit normal ' + m.name + '/' + i)
            assert(rolled.getW(i) >= 0 && rolled.getW(i) <= 1)
          }
          meshes++
        }
    }
    updateStock(fleet, camera, 900, 2, 22, 'cinema', false, cinema)
    assert(rigs.every((r, i) => r.mat === stable[i]))
    const mounts = rigs.map((r) => Object.values(r.joints).map((m) => [m, ...m.position, ...m.quaternion]))
    updateStock(fleet, camera, 900, 2, 22, 'lite', true, null)
    for (const [i, r] of rigs.entries()) {
      assert.equal(r.coat, null)
      assert(r.mat.isMeshPhongMaterial)
      for (const [j, m] of Object.values(r.joints).entries())
        assert.deepEqual([m, ...m.position, ...m.quaternion], mounts[i][j])
    }
    assert(meshes > 130)
  } finally {
    detachStock(fleet)
    releaseStock(fleet)
    delete globalThis.document
  }
})
test('the train visibly pulls away even if one frame spans the entire departure', () => {
  for (const hz of [24, 30, 60, 90, 120]) {
    let rendered = 0
    for (let tick = 1; tick <= hz * 2; ++tick) {
      rendered = departureTime(rendered, tick / hz)
      assert.equal(rendered, tick / hz)
    }
  }
  for (const delay of [1.38, 2.62, 8.57]) {
    const stride = departureTime(0.016, delay)
    assert(stride > 0.52 && stride < 1.49)
    assert.equal(departureTime(stride, delay + 0.016), delay + 0.016)
  }
})
