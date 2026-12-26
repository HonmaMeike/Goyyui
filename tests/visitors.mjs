import { journey } from './journey-ui.mjs'
import { firstCircuit } from './journey-fixture.mjs'
import { greetings } from '../src/fleetGreetings.js'
import { passengers } from '../src/fleetCast.js'
import assert from 'node:assert/strict'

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
    assert(b.graphics.draws < 105)
    peak = Math.max(peak, b.resources.geometries)
    assert(b.resources.textures <= baseline.resources.textures + 2)
    if (process.env.CAPTURE_VISITORS || id % 10 === 9) {
      await shot('guest-' + id)
      console.log(id, person.name, b.resources, b.graphics.tris)
    }
  }
  assert(peak < baseline.resources.geometries + 65)
  assert.deepEqual((await data()).cars, s.cars)
  await cmd('tab', 'fight')
  const after = await rendered()
  assert(after.resources.geometries <= baseline.resources.geometries + 3)
  assert(after.resources.textures <= baseline.resources.textures + 1)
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
