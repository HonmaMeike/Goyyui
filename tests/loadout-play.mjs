import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import { huntTrain } from './hunt-fixture.mjs'
import { upload } from './network-fixture.mjs'
import { unlock } from './gear-fixture.mjs'
import { stats } from '../src/fleetState.js'
const h = await play({ actionTimeout: 40000 })
const { p, browser, ui, select, wait, state, dir, touch, errors } = h
const shot = (name) =>
  p.screenshot({
    path: dir + '/fit-' + name + (touch ? '-mobile' : '') + '.jpg',
    quality: 94,
    timeout: 60000,
  })
const cmd = (f, id) => select('[data-f="' + f + '"]' + (id ? '[data-id="' + id + '"]' : ''))
const current = async () => {
  const s = (await state()).profile
  assert.deepEqual(errors, [])
  assert(validFleet(s))
  return s
}
try {
  const preset = huntTrain(15, 1)
  for (const k of ['maglev', 'sprayer', 'arcCar', 'zenith']) assert(unlock(preset, 'car', k))
  await p.clock.setFixedTime(new Date(preset.lastAt))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 60000)
  await select('.st-controls [data-ui="st-work"]')
  await ui('st-bestFit')
  await ui('garage')
  await wait('s.tab==="garage"')
  assert.equal(await p.locator('[data-f="gun"]').count(), 0)
  await cmd('car', 'cargo')
  assert.equal(await p.locator('[data-f="gun"]').count(), 0)
  await cmd('car', 'guard')
  assert.equal(await p.locator('[data-f="gun"]').count(), 1)
  await cmd('gun', '0')
  assert(!(await p.locator('[data-f="install"][data-id="rocket"]').count()))
  await cmd('close')
  console.log('starter garage OK')
  await cmd('tab', 'market')
  await shot('market')
  await cmd('offer', 'equipment')
  await cmd('buy', 'equipment')
  assert.equal((await current()).vouchers, 1)
  await cmd('market', '2')
  await cmd('charge', '0')
  await cmd('simulate')
  await cmd('close')
  assert.equal((await current()).vouchers, 3)
  await cmd('tab', 'draw')
  await cmd('gearTab', 'car')
  await p.waitForTimeout(750)
  await shot('supply')
  await cmd('tab', 'garage')
  await upload(h, preset)
  await cmd('tab', 'garage')
  const parked = await current()
  await cmd('carIndex')
  const standby = p.locator('.rhBook section').filter({ hasText: '待命' })
  assert.equal(await standby.locator('[data-f="chooseCar"]').count(), parked.reserve.length)
  await cmd('chooseCar', 'maglev')
  await wait('!s.dialog && s.car==="maglev"')
  assert.deepEqual((await current()).reserve, parked.reserve)
  assert.deepEqual((await current()).cars, parked.cars)
  await shot('reserve')
  await select('[data-f="switchCar"][data-car="medic"]')
  const before = await current()
  assert.equal(before.cars.length, 8)
  assert(before.reserve.some((c) => c.id === 'medic'))
  assert(before.cars.some((c) => c.id === 'maglev'))
  await cmd('bestFit')
  const after = await current()
  assert(stats(after).dps > stats(before).dps)
  assert.equal(after.coins, before.coins)
  await shot('best')
  await cmd('undoFit')
  assert.deepEqual((await current()).cars, before.cars)
  await cmd('bestFit')
  await cmd('car', 'guard')
  await shot('guard')
  await p.reload({ timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 60000)
  assert.equal((await state()).depot.order.length, 8)
  await select('.st-controls [data-ui="st-work"]')
  await shot('station')
  await ui('garage')
  assert.deepEqual((await current()).cars, after.cars)
  // A compatible replacement from the supply counter should keep the
  // operator and upgrades on the socket. No support car can be selected.
  const socket = (s) => s.cars.find((c) => c.id === 'guard').mounts[0]
  const replace = socket(after).gun === 'burst' ? 'saw' : 'burst'
  await cmd('tab', 'draw')
  await cmd('gearTab', 'gun')
  await cmd('gearFocus', replace)
  await cmd('gearUse', replace)
  await wait('s.dialog==="gearEquip"')
  assert.equal(await p.locator('[data-f="gearInstall"]:not([data-car="guard"])').count(), 0)
  await select('[data-f="gearInstall"][data-car="guard"][data-id="0"]')
  await wait('s.dialog==="gun"')
  const fitted = await current()
  assert.equal(socket(fitted).gun, replace)
  assert.match(await p.locator('.fGunGrid .rigDelta').first().innerText(), /全列 .+ \/ 秒/)
  assert.equal(socket(fitted).op, socket(after).op)
  assert.deepEqual(fitted.gear.levels, after.gear.levels)
  console.log('PASS', touch ? 'touch' : 'mouse', stats(before).dps, stats(after).dps)
} catch (e) {
  console.error(errors.slice(0, 2))
  await shot('failure').catch(() => {})
  throw e
} finally {
  await browser.close()
}
