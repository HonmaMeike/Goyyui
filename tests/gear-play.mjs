import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import { gearOdds, gearTickets } from '../src/fleetGear.js'
import { gunCar } from '../src/loadout.js'

const { browser, p, dir, errors, touch, ui, wait, select, state } = await play({ actionTimeout: 45000 })
const root = 'http://127.0.0.1/?inspect'
const cmd = (name, id, from = '') =>
  select(from + '[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const shot = async (label) =>
  p.screenshot({
    path: dir + '/gear-' + (touch ? 'phone-' : 'pc-') + label + '.jpg',
    quality: 94,
    animations: 'disabled',
  })
const profile = async () => {
  const { profile, storage, warning } = await state()
  assert(validFleet(profile))
  assert.equal(storage, '')
  assert.equal(warning, '')
  return profile
}
const modal = (name) => wait('s.dialog==="' + name + '"')
try {
  await p.goto(root, { timeout: 90000 })
  await ui('fleet')
  await wait('s.fleet&&s.time>.15')
  await cmd('pause')
  const before = await profile()
  assert.equal(gearTickets(before), 10)
  await cmd('tab', 'draw')
  await shot('crew')
  await cmd('gearTab', 'gun')
  await shot('gun')
  await cmd('gearInfo', undefined, '.geLead ')
  await modal('gearInfo')
  await shot('rates')
  await cmd('close')
  await cmd('gearPull', 1)
  await modal('gearResults')
  const gun = (await profile()).gear.log[0].id
  assert.equal(before.lab[gun], 0)
  await cmd('gearUse', gun, '.geManifest ')
  await modal('gearEquip')
  await shot('choose')
  // None of the new guns in the initial pool fits the starter train.
  // The workshop must point at the matching body, never mount it on the guard.
  assert.equal(await p.locator('[data-f="gearInstall"]').count(), 0)
  assert.notEqual(gunCar(gun), 'guard')
  await cmd('gearChassis', gunCar(gun))
  await cmd('car', 'guard')
  await cmd('gun', 0)
  await modal('gun')
  assert.equal((await profile()).cars[1].mounts[0].gun, 'burst')
  await shot('before')
  await cmd('slotRaise', 0, '.fDialog ')
  await modal('traction')
  await shot('pull')
  await cmd('raiseEngine')
  await modal('gun')
  assert.deepEqual(
    (await profile()).cars.map((c) => c.lv),
    [2, 1, 1],
  )
  await cmd('slotUpgrade', 0, '.fDialog ')
  const after = await profile()
  assert.equal(after.gear.levels.guard[0], 2)
  assert.equal(after.coins, before.coins - 120 - 70)
  assert.equal(await p.locator('.fDialog [data-f="install"][data-id="rocket"]').count(), 0)
  await cmd('close', undefined, '.fDialog ')
  await modal('')
  assert.equal((await profile()).gear.levels.guard[0], 2)
  await shot('garage')
  await cmd('car', 'forge')
  await cmd('gearGo', 'forge')
  await shot('car')
  await cmd('gearPull', 1)
  await modal('gearResults')
  const withCar = await profile()
  const firstCar = withCar.cars[3]
  assert(gearOdds(after, 'car').ids.includes(firstCar.id))
  if (firstCar.id === 'forge') assert.deepEqual(firstCar.mounts, [])
  else {
    assert.equal(firstCar.id, 'sprayer')
    assert.equal(firstCar.mounts[0].gun, 'frost')
  }
  assert.deepEqual(withCar.lab, after.lab)
  await cmd('close')
  await cmd('gearFocus', 'guard')
  await cmd('gearPull', 5)
  await modal('gearResults')
  await shot('results')
  const ready = await profile()
  assert(ready.gear.car.parts.guard >= 1)
  assert.equal(ready.gear.car.draws, 6)
  assert.equal(ready.gear.gun.draws, 1)
  assert.equal(gearTickets(ready), 3)
  assert.equal(ready.tickets, before.tickets)
  assert.equal(ready.sinceSSR, before.sinceSSR)
  assert.equal(ready.draws, 0)
  await cmd('close')
  await cmd('gearRise', 'guard')
  await shot('promoted')
  const promoted = await profile()
  assert.equal(promoted.cars[1].lv, 2)
  assert.equal(promoted.gear.car.parts.guard, ready.gear.car.parts.guard - 1)
  assert.equal(promoted.coins, ready.coins)
  await cmd('gearLog')
  await modal('gearLog')
  assert.equal(await p.locator('.geHistory button').count(), 7)
  await cmd('close')
  await cmd('gearUse', 'guard')
  await shot('stars')
  await cmd('gun', 0)
  await shot('slot')
  await cmd('close')
  await cmd('tab', 'draw')
  await cmd('gearTab', 'crew')
  await cmd('recruit', 10)
  await modal('results')
  assert.deepEqual((await profile()).gear, promoted.gear)
  await p.reload()
  await ui('fleet')
  await wait('s.fleet')
  const saved = await profile()
  assert.deepEqual(saved.gear, promoted.gear)
  assert.deepEqual(saved.cars, promoted.cars)
  assert.equal(saved.draws, 10)
  assert.equal(saved.tickets, 0)
  assert.deepEqual(errors, [])
  console.log('PASS', touch ? 'touch' : 'mouse', 'real supply, hardpoint, stars, recruit, persistence', gun)
} catch (err) {
  console.error(errors)
  await shot('error')
  throw err
} finally {
  await browser.close()
}
