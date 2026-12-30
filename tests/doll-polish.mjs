import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { postcard } from '../src/station/framing.js'
import { portraitMark } from '../src/station/portrait.js'
import { Box3, Group, Vector3, Ray, PerspectiveCamera, Matrix4 } from 'three'
import { looks } from '../src/fleetLooks.js'
import { readFigures } from '../scripts/figure/archive.mjs'
import { installArchive, modelData, figureCacheInfo } from '../src/figure/form.js'
import { handles, wardrobeFor, wardrobeKeys } from '../src/figure/bank.js'
import { passengerModel, animatePerson } from '../src/fleetDolls.js'
import { portraitHalfWidth } from '../src/liveCompanion.js'

const archive = await readFigures()
installArchive(archive)

// Test against the authored palm centre, independently of the inverse
// kinematics. A miniature may be tilted, enlarged, or raised in greeting.
function assertGrip(actor) {
  const { id, joints: j } = actor
  const grip = handles[id]
  if (!grip || id === 1) return
  assert.ok(j.prop, 'missing prop for ' + id)
  for (const [side, at, offset] of [
    ['L', 0, 0.014],
    ['R', 3, -0.014],
  ]) {
    if (grip[at] === null) continue
    const local =
      side === 'R' && !j.gripR ? new Vector3(-0.06, -0.053, 0.062) : new Vector3(offset, -0.088, 0.075)
    const target = j.prop.localToWorld(new Vector3().fromArray(grip, at))
    const palm = j['hand' + side].localToWorld(local)
    const drift = palm.distanceTo(target)
    assert.ok(
      drift < 0.0001,
      'lost ' + side + ' grip on ' + id + ' in ' + (actor.emotion || 'idle') + ' by ' + drift,
    )
  }
}

function count(actor) {
  let triangles = 0,
    calls = 0
  actor.root.traverseVisible((m) => {
    if (!m.isMesh) return
    const { start, count } = m.geometry.drawRange
    assert.ok(start + count <= m.geometry.index.count && !(count % 3))
    triangles += count / 3
    calls++
  })
  return { triangles, calls }
}

test('all 80 passenger kits, expression maps and two indexed detail levels', () => {
  assert.equal(looks.length, 80)
  assert.equal(wardrobeKeys.length + looks.length - 1, Object.keys(JSON.parse(archive)).length)
  const combinations = new Set(),
    stage = new Group()
  let peak = 0,
    total = 0,
    maxFar = 0,
    farTotal = 0,
    maxCalls = 0
  for (const id of looks.keys()) {
    combinations.add(wardrobeFor(id).join('/'))
    const a = passengerModel(stage, id, 'hello')
    animatePerson(a, 0, 0, true)
    const near = count(a)
    assert(figureCacheInfo().resident <= 12 * 1024 * 1024, 'decoded array budget exceeded on ' + id)
    assert.ok(near.calls > 0 && near.calls < 32)
    maxCalls = Math.max(maxCalls, near.calls)
    peak = Math.max(peak, near.triangles)
    total += near.triangles
    const resources = new Set([a.atlas])
    a.root.traverse((m) => {
      if (!m.isMesh) return
      const { position, normal, color, finish } = m.geometry.attributes
      assert.equal(position.count, normal.count)
      assert.equal(position.count, color.count)
      assert.equal(position.count, finish.count)
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(
        m.geometry.index.array.every((index) => index < position.count),
        'invalid index on ' + id,
      )
      resources.add(m.geometry)
      resources.add(m.material)
    })
    assert.equal(a.joints.head.children.find((m) => m.isMesh).material.uniforms.printMap.value, a.atlas)
    a.detail(false)
    const far = count(a)
    assert.ok(
      far.triangles > 1000 && far.triangles < near.triangles * 0.66,
      id + ' inefficient simplification',
    )
    assert.equal(far.calls, near.calls)
    maxFar = Math.max(maxFar, far.triangles)
    farTotal += far.triangles
    a.detail(true)
    assert.deepEqual(count(a), near)
    for (const emotion of ['', 'wave', 'joy', 'surprise']) {
      a.turn = -0.4
      a.hello = emotion ? 1 : 0
      a.emotion = emotion
      animatePerson(a, 0.8, 0, false)
      assertGrip(a)
      a.scene.rotation.x -= 0.097
      const bounds = new Box3().setFromObject(a.root, true)
      assert.ok(Math.max(-bounds.min.x, bounds.max.x) < portraitHalfWidth(id), 'cropped headwear on ' + id)
      assert.ok(
        bounds.max.y < 2.86 && bounds.min.y > -0.091,
        'cropped crown or boots on ' + id + ' ' + bounds.min.y,
      )
      assert.equal(count(a).calls, near.calls)
    }
    const released = new Set()
    for (const obj of resources) obj.addEventListener('dispose', () => released.add(obj))
    a.dispose()
    assert.equal(released.size, resources.size, 'actor resource leak on ' + id)
    assert.equal(stage.children.length, 0)
  }
  console.log({
    combinations: combinations.size,
    maxCalls,
    peak,
    mean: total / 80,
    maxFar,
    meanFar: farTotal / 80,
  })
  // Reserve extra triangles for individual embroidery and headwear in
  // portraits. Use the cheaper indices for the whole seated roster.
  assert.ok(peak < 230000 && total / 80 < 140000)
  assert.ok(maxFar < 50000 && farTotal / 80 < 27000)
  assert.equal(combinations.size, 80)
})

test('evicting and revisiting a passenger preserves the old instance and every vertex', () => {
  installArchive(archive)
  assert.equal(figureCacheInfo().resident, 0)
  const stage = new Group()
  const actor = passengerModel(stage, 12, 'hello')
  const geometry = (a) => a.joints.head.children.find((m) => m.isMesh).geometry
  const expected = geometry(actor).attributes.position.array.slice()
  const limit = figureCacheInfo().limit
  for (let id = 13; id < 38; id++) passengerModel(stage, id, 'hello').dispose()
  assert.ok(figureCacheInfo().resident <= limit)
  assert.equal(stage.children.length, 1)
  const second = passengerModel(stage, 12, 'hello')
  assert.notEqual(geometry(second), geometry(actor))
  for (const a of [actor, second]) {
    assert.deepEqual(geometry(a).attributes.position.array, expected)
    a.dispose()
  }
  assert.equal(stage.children.length, 0)
})

test('palms stay on each souvenir while greeting at different heights', () => {
  let grips = 0
  for (let id = 0; id < 80; id++) {
    const a = passengerModel(new Group(), id, 'hello')
    if (a.prop) grips++
    for (const emotion of ['', 'wave', 'joy', 'surprise']) {
      for (const time of [1.5, 1.1, 0.4, 0.08]) {
        a.hello = emotion ? time : 0
        a.emotion = emotion
        animatePerson(a, 0.8, 0, false)
        assertGrip(a)
      }
    }
    a.dispose()
  }
  assert.equal(grips, 77)
})

test('a blink, wink, laugh and surprise use the same atlas and return to idle', () => {
  const a = passengerModel(new Group(), 16, 'hello')
  const original = a.atlas
  const blinkAt = 1.9 + 6 * (3.41 + 0.171) - 16 * 1.345
  animatePerson(a, blinkAt, 0, false)
  assert.deepEqual(a.expression.toArray(), [1, 1, 0, 1])
  animatePerson(a, 1.9, 0, true)
  assert.deepEqual(a.expression.toArray(), [0, 0, 0, 1])
  for (const [emotion, channels] of [
    ['wave', [2, 0, 4]],
    ['joy', [2, 2, 1]],
    ['surprise', [0, 0, 2]],
  ]) {
    a.hello = 1.59
    a.emotion = emotion
    animatePerson(a, 1, 0.6, false)
    assert.deepEqual(a.expression.toArray().slice(0, 3), channels)
    const palm = a.joints.handL.getWorldPosition(new Vector3())
    assert.ok(palm.y > 1.77)
    animatePerson(a, 1, 1.6, false)
    assert.deepEqual(a.expression.toArray(), [0, 0, 0, 1])
    assert.equal(original, a.atlas)
  }
  a.dispose()
})

test('seated, sleeping, walking and working passengers can greet without accumulating limb twists', () => {
  const actions = {
    hello: 'drone',
    walk: null,
    eat: 'spoon',
    serve: 'tray',
    read: 'book',
    nap: null,
    fix: 'hammer',
  }
  for (const id of [0, 2, 5, 12, 22, 27, 38, 77]) {
    for (const [action, tool] of Object.entries(actions)) {
      const a = passengerModel(new Group(), id, action)
      const j = a.joints
      if (action !== 'hello' || id === 0) assert.equal(a.prop ?? null, tool)
      if (action === 'hello' && id === 2) assert.equal(a.prop, 'rocket')
      if (action === 'fix' || action === 'eat') assert.equal(j.prop.parent, j.handR)
      a.baseY = action === 'nap' ? 0.528 : 0.335
      a.home = 0.231
      a.turn = -0.18
      animatePerson(a, 0, 0.016, true)
      if (action === 'nap') assert.equal(a.expression.x, 1)
      if (action === 'eat' || action === 'read') assert.ok(j.thighL.rotation.x < -1)
      const capture = () => {
        a.root.updateMatrixWorld(true)
        return Object.values(j).flatMap((node) => node.matrixWorld.elements)
      }
      const before = capture()
      a.hello = 1.59
      a.emotion = 'joy'
      for (let k = 0; k < 50; k++) {
        animatePerson(a, 0.04 * k, 0.04, false, 0.31)
        assert.ok(capture().every(Number.isFinite))
      }
      animatePerson(a, 0, 0, true)
      assert.ok(
        capture().every((n, i) => Math.abs(n - before[i]) < 1e-5),
        'joint drift on ' + id + ' ' + action,
      )
      a.dispose()
    }
  }
})

test('individual sculpt passes are substantial, unique and have no unused vertices', () => {
  const files = JSON.parse(archive)
  const custom = new Set()
  for (const key of wardrobeKeys) {
    const parts = modelData(gunzipSync(Buffer.from(files[key], 'base64')))
    let triangles = 0
    for (const part of parts) {
      if (!part.surface) continue
      const seen = new Uint8Array(part.surface.length)
      for (const index of part.near) seen[index] = 1
      for (const index of part.far) seen[index] = 1
      assert.ok(seen.every(Boolean), 'unreferenced vertices in ' + key + '/' + part.name)
      triangles += part.near.length / 3
    }
    if (key === 'sailor' || key.startsWith('sig-')) {
      assert.ok(triangles > 5000, 'missing individual detail for ' + key)
      custom.add(files[key])
    }
  }
  assert.equal(custom.size, 80)
})

test('animated souvenirs move independently, then return to the same pose without drifting', () => {
  const rig = {
    12: 'bell',
    21: 'anemometer',
    42: 'signalL',
    43: 'wheel',
    45: 'flyer',
    57: 'malletL',
    60: 'ball1',
    61: 'rabbit',
    62: 'prop',
    64: 'petHead',
    66: 'projection',
    67: 'lift',
    68: 'planet',
    70: 'bladeL',
    71: 'prism',
    76: 'trainTail',
  }
  for (const [id, joint] of Object.entries(rig)) {
    const actor = passengerModel(new Group(), Number(id), 'hello')
    const part = actor.joints[joint]
    assert.ok(part, joint + ' is missing')
    function sample(t, still = false) {
      actor.hello = 0
      animatePerson(actor, t, 0, still)
      part.updateMatrix()
      const m = part.matrix.toArray()
      assert.ok(m.every(Number.isFinite))
      return m
    }
    const idle = sample(0, true)
    assert.notDeepEqual(sample(1.2), sample(1.67), joint + ' is rigid')
    actor.hello = 1.53
    actor.emotion = 'joy'
    for (let i = 0; i < 40; i++) animatePerson(actor, 1.67 + i * 0.04, 0.04, false)
    assert.deepEqual(sample(2.1, true), idle, joint + ' has accumulated pose drift')
    actor.dispose()
  }
})

test('flute and saxophone touch the lips in both viewers and clear the face when smiling', () => {
  for (const [id, point] of [
    [59, [-20, 82.8, -25]],
    [73, [-12.72, -2.68, -8.3]],
  ]) {
    const a = passengerModel(new Group(), id, 'hello')
    for (const tilt of [0, -0.097])
      for (const time of [0.24, 1.63, 2.12, 5.48]) {
        for (const greeting of [false, true]) {
          a.hello = greeting ? 1.25 : 0
          a.emotion = greeting ? 'joy' : ''
          animatePerson(a, time, 0, false, 0.27, tilt)
          const { head, prop } = a.joints
          const gap = head
            .localToWorld(new Vector3(0, -44, 79.5).divideScalar(300))
            .distanceTo(prop.localToWorld(new Vector3(...point).divideScalar(300)))
          assert.ok(greeting ? gap > 0.1 : gap < 0.0001, 'mouthpiece distance ' + id + ' ' + gap)
          assertGrip(a)
        }
      }
    a.dispose()
  }
})

test('every full pose fits the turntable through 360 degrees at normal zoom', () => {
  // For each vertex the worst horizontal projection over *all* azimuths is
  // its radius. Project the two extremes onto the tilted view's up vector.
  const vertex = new Vector3()
  const d = Math.hypot(1.3, 8)
  for (let id = 0; id < 80; id++) {
    const actor = passengerModel(new Group(), id, 'hello')
    const half = portraitHalfWidth(id, true)
    let reach = 0,
      high = 0,
      low = 0
    for (const emotion of ['', 'wave', 'joy', 'surprise']) {
      const t = emotion === 'wave' ? 0.25 : emotion === 'joy' ? 1.37 : 0.828
      actor.hello = emotion ? t : 0
      actor.emotion = emotion
      animatePerson(actor, t, 0, false, 0, -0.097)
      actor.root.updateMatrixWorld(true)
      actor.root.traverseVisible((o) => {
        if (!o.isMesh) return
        const p = o.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          vertex.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
          const { x, y, z } = vertex
          const r = Math.sqrt(x * x + z * z)
          reach = Math.max(reach, r)
          const h = ((y - 1.22) * 8) / d
          high = Math.max(high, h + (r * 1.3) / d)
          low = Math.min(low, h - (r * 1.3) / d)
        }
      })
    }
    assert.ok(reach < half, 'prop passes the vertical edge ' + id + ' ' + reach)
    assert.ok(high < 1.7 && low > -1.7, 'clipped hat or boots ' + id + ' ' + high + ' ' + low)
    actor.dispose()
  }
})
test('uncropped station guest rotation on narrow phones and landscape, including hats and props', () => {
  const origin = new Group(),
    vertex = new Vector3(),
    vp = new Matrix4(),
    projection = new Matrix4()
  const { scale, target, floor } = portraitMark
  let worst = 0,
    vert = 0
  for (const id of looks.keys()) {
    const actor = passengerModel(origin, id, 'hello')
    actor.root.scale.setScalar(scale)
    actor.root.position.set(target[0], floor, target[2])
    actor.baseY = floor
    // Independently project the actual animated vertices. Include poses and
    // times between the angles sampled when preparing the clearance table.
    for (const [aspect, angles] of [
      [320 / 760, [0, 1.09, 2.53, -1.76, Math.PI]],
      [16 / 9, [0, 0.97, -1.98, Math.PI]],
    ]) {
      const camera = new PerspectiveCamera(52, aspect, 0.12, 160)
      postcard(camera, 5, 0, 0, 1, 0, id)
      camera.updateMatrixWorld()
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const yaw = Math.atan2(camera.position.x - target[0], camera.position.z - target[2])
      for (const [index, angle] of angles.entries()) {
        actor.root.rotation.y = yaw + angle
        actor.hello = [0, 0.658, 1.14, 0, 0.376][index]
        actor.emotion = index % 2 ? 'wave' : 'joy'
        animatePerson(actor, index * 0.758, 0, index === 0)
        actor.root.updateMatrixWorld(true)
        actor.root.traverseVisible((mesh) => {
          if (!mesh.isMesh) return
          const { position } = mesh.geometry.attributes
          projection.multiplyMatrices(vp, mesh.matrixWorld)
          for (let i = 0; i < position.count; i++) {
            vertex.fromBufferAttribute(position, i).applyMatrix4(projection)
            worst = Math.max(worst, Math.abs(vertex.x))
            vert = Math.max(vert, Math.abs(vertex.y))
          }
        })
        assert(worst < 0.992 && vert < 0.992, 'station clipped ' + id + ' at ' + angle + ' on ' + aspect)
      }
      postcard(camera, 5, 0, 0, 2.08, 0, id)
      const face = camera.fov
      postcard(camera, 5, 0, 0, 2.08, 0, 12)
      assert.equal(camera.fov, face, 'close-up lens should stay constant')
    }
    actor.dispose()
  }
  console.log('Maximum horizontal / vertical occupancy in station', worst, vert)
})

test("Moxian's hair stays inside the angled beret above its band", () => {
  assert(wardrobeFor(11).includes('trim-beret') && wardrobeFor(11).includes('cut-wild'))
  const files = JSON.parse(archive)
  // Work in the hat's coordinate system. The fringe below the band is intentional.
  const frame = new Matrix4().makeRotationZ(-0.296).multiply(new Matrix4().makeRotationX(0.273))
  const band = new Vector3(0, 62, -13)
  function crown(key) {
    const part = modelData(gunzipSync(Buffer.from(files[key], 'base64'))).find((m) => m.name === 'head')
    const points = Array.from({ length: part.positions.length / 3 }, (_, i) =>
      new Vector3()
        .fromArray(part.positions, i * 3)
        .multiplyScalar(300)
        .sub(band)
        .applyMatrix4(frame),
    )
    return { points, near: part.near, far: part.far }
  }
  const hair = crown('cut-wild'),
    hat = crown('trim-beret')
  const ray = new Ray(new Vector3(), new Vector3(0, 1, 0)),
    impact = new Vector3()
  for (const level of ['near', 'far']) {
    const top = Array.from(new Set(hair[level]), (i) => hair.points[i]).filter((p) => p.y > 2)
    assert(top.length > 100)
    const ix = hat[level],
      v = hat.points
    const covered = (p) => {
      ray.origin.copy(p)
      for (let i = 0; i < ix.length; i += 3) {
        if (ray.intersectTriangle(v[ix[i]], v[ix[i + 1]], v[ix[i + 2]], false, impact)) return true
      }
      return false
    }
    assert.equal(top.filter((p) => !covered(p)).length, 0, level + ' strands break through the crown')
  }
})
