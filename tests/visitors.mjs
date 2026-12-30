import { journey } from './journey-ui.mjs'
import { firstCircuit } from './journey-fixture.mjs'
import { greetings } from '../src/fleetGreetings.js'
import { passengers } from '../src/fleetCast.js'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { company } from '../src/fleetActivities.js'
import { wardrobeFor, propFor } from '../src/figure/bank.js'
import { modelData } from '../src/figure/form.js'

// Count the authored joints independently of the renderer. Parts on one
// joint, such as a cap and hair, are drawn as a single mesh.
const parts = new Map()
function joints(key) {
  if (!parts.has(key)) {
    const data = gunzipSync(readFileSync(new URL('../assets/figures/' + key + '.gz', import.meta.url)))
    parts.set(key, modelData(data).filter((p) => p.near).map((p) => p.name))
  }
  return parts.get(key)
}
function actorMeshes(id, action) {
  const items = wardrobeFor(id)
  const prop = propFor(id, action)
  if (prop) items.push('prop-' + prop)
  return new Set(items.flatMap(joints)).size
}
// The diner, furnished dorm and workshop of this save have different
// fixtures. Bound their overhead separately from the three moving actors.
const rooms = [
  { action: ['eat', 'eat', 'serve'], fixtures: 10, passes: 17 },
  { action: ['read', 'nap', 'read'], fixtures: 22, passes: 38 },
  { action: ['fix', 'fix', 'walk'], fixtures: 15, passes: 26 },
]

// Stress the real render path. Every model is loaded via the public guest
// picker. A leaking scene would retain a sky texture and dozens of geometries
// on every invitation. Take the measurements *after* a rendered frame.
await journey(async ({ cmd, p, stamp, data, load, shot, state, wait }) => {
  const s = firstCircuit(stamp)
  await load(s)
  const rendered = async () => {
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
    return state()
  }
  const baseline = await rendered()
  // Record physical face and window textures. A reused Three.js material
  // counter alone would miss an atlas that survived the guest who owned it.
  const maps = await p.evaluateHandle(() => {
    const gl = document.querySelector('#stage canvas').getContext('webgl2')
    const live = new Map()
    for (const method of ['texImage2D', 'texSubImage2D']) {
      const upload = gl[method]
      gl[method] = function (...args) {
        const image = args.at(-1)
        if (image instanceof HTMLCanvasElement && args[0] === gl.TEXTURE_2D && args[1] === 0) {
          const texture = gl.getParameter(gl.TEXTURE_BINDING_2D)
          if (image.width === 1024 && image.height === 1024) live.set(texture, 'face')
          if (image.width === 2048 && image.height === 256) live.set(texture, 'sky')
        }
        return upload.apply(gl, args)
      }
    }
    const drop = gl.deleteTexture
    gl.deleteTexture = function (texture) {
      live.delete(texture)
      return drop.call(gl, texture)
    }
    return () => [...live.values()].sort()
  })
  await cmd('tab', 'cabin')
  let peak = 0
  for (const [id, person] of passengers.entries()) {
    if (id % 8 === 0) await cmd('room', Math.floor(id / 8) % 3)
    await cmd('inviteGuest')
    await cmd('favorite', id)
    const b = await rendered()
    assert.equal(b.guest, id)
    assert.equal(await p.locator('#vMeet p').textContent(), greetings[id])
    assert.equal(await p.locator('.vHelloTop>div b').textContent(), person.name)
    assert(b.graphics.tris > 12000)
    const room = rooms[b.room]
    const crew = company(b.profile, b.room)
    assert.equal(crew.length, 3)
    const actors = crew.reduce((n, guest, i) => n + actorMeshes(guest, room.action[i]), 0)
    const extra = b.resources.geometries - baseline.resources.geometries
    const label = [
      person.name,
      'room=' + b.room,
      'meshes=' + actors,
      'extra=' + extra,
      'draws=' + b.graphics.draws,
    ].join(' ')
    assert(b.graphics.draws <= actors + room.passes, label)
    assert(extra <= actors + room.fixtures, label)
    peak = Math.max(peak, b.resources.geometries)
    assert.deepEqual(await maps.evaluate((live) => live()), ['face', 'face', 'face', 'sky'], label)
    assert.equal(b.resources.textures, baseline.resources.textures + 4, label)
    if (process.env.CAPTURE_VISITORS || id % 10 === 9) {
      await shot('guest-' + id)
      console.log(id, person.name, b.resources, b.graphics.tris)
    }
  }
  assert(peak <= baseline.resources.geometries + 90)
  assert.deepEqual((await data()).cars, s.cars)
  await cmd('tab', 'fight')
  const after = await rendered()
  assert.deepEqual(await maps.evaluate((live) => live()), [])
  await maps.dispose()
  assert.deepEqual(after.resources, baseline.resources)
  console.log('PASS 80 invitations, 3 face atlases and a panorama, no retained cabin resources', after.resources)
  await cmd('pause')
  await wait('!s.paused && s.time>0')
  await cmd('tab', 'cabin')
  // The continuous journey freezes while the player visits the cabin.
  // Rendering guests must not burn a signal timer or advance a battle.
  const held = await state()
  assert.equal(held.tab, 'cabin')
  assert(held.paused && held.ride)
  const next = await rendered()
  assert.equal(next.time, held.time)
  assert.equal(next.hp, held.hp)
  assert.deepEqual(next.ride, held.ride)
  assert.equal(next.profile.best, 35)
  await cmd('tab', 'fight')
  await wait('!s.paused && s.time>' + held.time)
  await wait('s.profile.best>35', 150000)
  assert.equal((await state()).tab, 'fight')
  console.log(
    '80 models, geometry count before / peak / after',
    baseline.resources.geometries,
    peak,
    after.resources.geometries,
  )
})
