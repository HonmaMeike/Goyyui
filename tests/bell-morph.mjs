import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile, readdir } from 'node:fs/promises'
import * as T from 'three'
import { heads, combat, support } from '../src/arena/catalog.js'
import { updateStock, detachStock, releaseStock } from '../src/foundry.js'
import { MorphRig } from '../src/bell/morph.js'

// Use the same Blender joints and convoy builder as the running game.
// Only the 2D sprite gradient and inline archive tag require a DOM.
const dir = new URL('../assets/foundry/', import.meta.url)
const archive = {}
for (const file of await readdir(dir)) {
  if (/^(car-|head-|gun-).*\.gz$/.test(file)) {
    archive[file.slice(0, -3)] = await readFile(new URL(file, dir), 'base64')
  }
}
const doc = globalThis.document
let fleetModel
try {
  const tag = { textContent: JSON.stringify(archive) }
  globalThis.document = {
    getElementById: (key) => key === 'foundry' && tag,
    createElement: () => ({
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {},
      }),
    }),
  }
  ;({ fleetModel } = await import('../src/arena/convoy.js'))
  const world = fixture([0])
  world.close()
  assert.equal(tag.textContent, '')
} finally {
  if (doc) globalThis.document = doc
  else delete globalThis.document
}

function fixture(roster, eco = false) {
  const rail = new T.Group()
  const scene = new T.Scene()
  scene.add(rail)
  const state = {
    arena: { owned: { head: typeof roster[0] === 'number' ? roster[0] : 0 }, engines: Array(8).fill(1) },
    hunt: { rigs: {} },
    engineering: { refits: {} },
    charm: null,
    lab: {},
  }
  const cars = roster.map((key, i) => {
    const id = typeof key === 'number' ? 'engine' : key
    const gun = combat.find((item) => item.id === key)?.allowed[0]
    return fleetModel(
      rail,
      state,
      { id, lv: 1, mounts: gun ? [{ gun, op: 1 }] : [] },
      roster.length === 1 ? 0 : ((roster.length - 1) * 0.5 - i) * 4.65 + (i ? -0.16 : 0.46),
    )
  })
  const world = { rail, cars, state, view: { scene, eco } }
  world.close = () => {
    for (const car of cars) detachStock(car.root)
    releaseStock(scene)
  }
  return world
}

function live(rig) {
  return [rig.awake, rig.docked, rig.bus].flatMap((section) => section.meshes).filter((mesh) => mesh.visible)
}

function pose(world, rig, args) {
  rig.sync(args)
  world.rail.updateMatrixWorld(true)
  return live(rig)
}
function matrices(meshes) {
  return meshes.flatMap((mesh) => mesh.material.uniforms.bones.value.flatMap((m) => m.elements))
}
function measure(meshes) {
  const box = new T.Box3(),
    point = new T.Vector3()
  let triangles = 0,
    feet = 0,
    ramp = false
  for (const mesh of meshes) {
    const { position, joint, paint, normal } = mesh.geometry.attributes
    const bones = mesh.material.uniforms.bones.value
    assert.equal(bones.length, 48)
    assert.equal(position.count, joint.count)
    assert.equal(position.count, paint.count)
    assert(normal.array.every(Number.isFinite))
    assert(mesh.geometry.index.array.every((i) => i < position.count))
    triangles += mesh.geometry.index.count / 3
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(bones[joint.getX(i)])
      box.expandByPoint(point)
      if (Math.abs(point.y - 0.015) < 0.001 && Math.abs(point.z) > 1.7 && Math.abs(point.z) < 2.6) feet++
      if (Math.abs(point.z + 3.8) < 0.001 && Math.abs(point.y - 0.15) < 0.001) ramp = true
    }
  }
  assert([...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite))
  return { box, triangles, feet, ramp }
}

test('all eight real cabs unfold and rewind without moving any muzzle or damaging stock resources', () => {
  const sizes = new Set()
  for (const k of heads.keys()) {
    const world = fixture([k])
    const { main } = world.cars[0]
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 300)
    camera.position.z = 19
    updateStock(world.view.scene, camera, 760, 0.3)
    main.yaw.rotation.y = -0.16
    main.pivot.rotation.z = 0.12
    main.slide.position.x = -0.23
    const ports = main.ports.map((p) => p.getWorldPosition(new T.Vector3()))
    const count = () => world.rail.getObjectsByProperty('isObject3D', true).length
    const start = count()
    let freed = 0
    world.rail.traverse((node) => {
      for (const item of [node.geometry, node.material]) item?.addEventListener('dispose', () => freed++)
    })
    const rig = new MorphRig(world)
    assert.equal(pose(world, rig, { age: -1 }).length, 0)
    assert.equal(pose(world, rig, { age: 0 }).length, 0)
    const early = matrices(pose(world, rig, { age: 0.46, time: 4 }))
    const active = pose(world, rig, { age: 1.2, time: 4 })
    const plateau = matrices(active)
    assert.notDeepEqual(early, plateau)
    assert.deepEqual(matrices(pose(world, rig, { age: 9.3, time: 4 })), plateau)
    const { box, triangles } = measure(active)
    assert(box.max.z > 3 && box.min.z < -3 && box.max.y > 4, k)
    assert(active.length <= 5 && triangles < 15000, k)
    sizes.add(triangles)
    assert.deepEqual(
      main.ports.map((p) => p.getWorldPosition(new T.Vector3())),
      ports,
    )
    main.yaw.rotation.y = -1.56
    main.pivot.rotation.z = -0.55
    assert.notDeepEqual(matrices(pose(world, rig, { age: 5, time: 4 })), plateau)
    assert(matrices(pose(world, rig, { age: 9.67, time: 7 })).every(Number.isFinite))
    assert.equal(pose(world, rig, { age: 10 }).length, 0)
    const resources = [...rig.awake.meshes, ...rig.bus.meshes].flatMap((m) => [m.material, m.geometry])
    let disposed = 0
    for (const item of resources) item.addEventListener('dispose', () => disposed++)
    rig.destroy()
    rig.destroy()
    assert.equal(disposed, resources.length)
    assert.equal(freed, 0)
    assert.equal(count(), start)
    world.close()
  }
  assert.equal(sizes.size, heads.length)
})

test('every carriage and a solo engine can start docked with feet on the quay and a matching boarding ramp', () => {
  for (const id of [0, ...combat.map((x) => x.id), ...support.map((x) => x.id)]) {
    const world = fixture([id])
    const { towers } = world.cars[0]
    const arms = [...towers.values()]
    const rig = new MorphRig(world)
    const sealed = pose(world, rig, { anchor: 1, time: 7 })
    const { feet, ramp, triangles } = measure(sealed)
    assert(feet >= 16 && ramp, id)
    assert(sealed.length <= 2 && triangles < 4500, id)
    const open = matrices(sealed)
    assert.notDeepEqual(matrices(pose(world, rig, { anchor: 0.47, time: 7 })), open)
    assert.deepEqual(matrices(pose(world, rig, { anchor: 1, time: 7 })), open)
    assert.deepEqual([...towers.values()], arms)
    if (support.some((row) => row.id === id)) assert.equal(arms.length, 0)
    assert.equal(pose(world, rig, { anchor: 0 }).length, 0)
    rig.destroy()
    world.close()
  }
})

test('a sea approach and immediate siege entry produce identical poses, with bounded palette and quiet mode', () => {
  const roster = [4, 'silo', 'carrier', 'medic', 'hauler', 'aegis', 'reactor', 'radar']
  for (const eco of [false, true]) {
    const world = fixture(roster, eco)
    const frame = { anchor: 1, age: 3, time: 7 }
    const direct = new MorphRig(world)
    const loaded = pose(world, direct, frame)
    const size = measure(loaded)
    const original = matrices(loaded)
    assert(loaded.length <= (eco ? 7 : 11))
    assert(size.triangles < (eco ? 31000 : 38000))
    direct.destroy()
    world.battle = { bell: {} }
    const warm = new MorphRig(world)
    for (let i = 0; i < roster.length; i++) assert.equal(pose(world, warm, { time: i }).length, 0)
    assert.deepEqual(matrices(pose(world, warm, frame)), original)
    const quiet = pose(world, warm, { ...frame, quiet: true })
    assert(quiet.every((mesh) => !mesh.material.transparent))
    const held = matrices(quiet)
    assert.deepEqual(matrices(pose(world, warm, { ...frame, quiet: true, time: 8 })), held)
    assert.equal(pose(world, warm, { anchor: 0, age: -1 }).length, 0)
    warm.destroy()
    world.close()
  }
})

test('late close-up vanes, changing power preference and a depressed main gun keep the ramp open', () => {
  for (const k of heads.keys()) {
    const world = fixture([k])
    const { main } = world.cars[0]
    const rig = new MorphRig(world)
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 300)
    const frame = { age: 4, time: 1, anchor: 1 }
    const first = pose(world, rig, frame)
    assert.equal(main.rig.close, false)
    const full = measure(first)
    camera.position.z = 19
    main.rig.pressure = 1
    updateStock(world.view.scene, camera, 780, 2)
    assert.equal(main.rig.close, true)
    const point = new T.Vector3()
    main.yaw.rotation.y = 1.57
    main.pivot.rotation.z = -0.56
    for (const age of [0.5, 0.84, 1.2, 4.9]) {
      pose(world, rig, { ...frame, age })
      for (const mesh of rig.awake.meshes) {
        if (mesh.material.transparent) continue
        const { position, joint } = mesh.geometry.attributes
        const bones = mesh.material.uniforms.bones.value
        for (let i = 0; i < position.count; i++) {
          point.fromBufferAttribute(position, i).applyMatrix4(bones[joint.getX(i)])
          const { x, y, z } = point
          if (Math.abs(x) < 0.62 && z < -1.9 && z > -3.8) {
            const floor = 1 + (0.85 * (z + 1.43)) / 2.37
            assert(y > floor + 1.32, 'head ' + k + ' intrudes into the gangway')
          }
        }
      }
    }
    world.view.eco = true
    const lite = pose(world, rig, frame)
    assert(lite.every((mesh) => !mesh.material.transparent))
    assert(measure(lite).triangles < full.triangles)
    assert(first.every((mesh) => mesh.parent === null))
    world.view.eco = false
    assert.equal(measure(pose(world, rig, frame)).triangles, full.triangles)
    rig.destroy()
    world.close()
  }
})
