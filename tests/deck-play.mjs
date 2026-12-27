import assert from 'node:assert/strict'
import { newFleet, upgrade } from '../src/fleetState.js'
import { upload } from './network-fixture.mjs'
import { earnCopies } from './gear-fixture.mjs'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import { dragControls } from './drag-controls.mjs'
const { browser, p, dir, errors, touch, ui, wait, select, state } = await play({ actionTimeout: 40000 })
const { box, drag } = dragControls(p, touch)
const cmd = (name, id) =>
  select('[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const cell = (id, index) => '[data-f=deckDrop][data-car=' + id + '][data-id="' + index + '"]'
const snap = async (label) => {
  await p.screenshot({
    path: dir + '/deck-' + (touch ? 'phone-' : 'pc-') + label + '.jpg',
    quality: 94,
    animations: 'disabled',
  })
}
const profile = async () => {
  const { profile: s } = await state()
  assert(validFleet(s))
  return s
}
try {
  await p.goto('http://127.0.0.1/?inspect')
  await ui('fleet')
  await cmd('pause')
  await cmd('tab', 'garage')
  const train = newFleet()
  assert(upgrade(train, 'engine', 2))
  earnCopies(train, 'car', 'guard', 2)
  await upload({ p, select, wait, state }, train)
  await cmd('tab', 'garage')
  await cmd('car', 'guard')
  await select('[data-f=gearRise][data-id=guard][data-n="2"]')
  await cmd('rigOrder')
  await cmd('deckMode', 'guns')
  const before = await profile()
  await snap('guns')
  const blank = cell('guard', 1)
  await drag(await box('[data-f=deckGun][data-id=burst]'), await box(blank))
  await wait('s.profile.cars[1].mounts[1].gun==="burst"')
  await cmd('deckUndo')
  await wait('!s.profile.cars[1].mounts[1].gun')
  assert.deepEqual((await profile()).cars, before.cars)
  await cmd('deckGun', 'frost')
  assert(await p.locator(blank).isDisabled())
  assert.deepEqual((await profile()).cars, before.cars)
  await cmd('deckGun', 'burst')
  await select(blank)
  await wait('s.profile.cars[1].mounts[1].gun==="burst"')
  const equipped = await profile()
  assert.equal(equipped.cars[1].mounts[1].gun, 'burst')
  assert.deepEqual(equipped.gear, before.gear)
  assert.equal(equipped.coins, before.coins)
  await cmd('deckMode', 'crew')
  const worker = cell('engine', -1),
    gunner = cell('guard', 0)
  await snap('crew')
  await drag(await box(worker + ' [data-lift]'), await box(gunner))
  await wait('s.profile.cars[1].mounts[0].op===' + before.cars[0].work)
  const swapped = await profile()
  assert.equal(swapped.cars[1].mounts[0].op, before.cars[0].work)
  assert.equal(swapped.cars[0].work, before.cars[1].mounts[0].op)
  await cmd('deckUndo')
  await wait('s.profile.cars[0].work===' + before.cars[0].work)
  assert.deepEqual((await profile()).cars, equipped.cars)
  await select(worker)
  await select(blank)
  await wait('s.profile.cars[0].work===null')
  const moved = await profile()
  assert.equal(moved.cars[1].mounts[1].op, before.cars[0].work)
  assert.equal(moved.cars[0].work, null)
  if (touch) {
    await p.setViewportSize({ width: 568, height: 320 })
    await snap('compact')
  }
  await cmd('close')
  await p.reload()
  await ui('fleet')
  await wait('s.fleet')
  assert.deepEqual((await profile()).cars, moved.cars)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    touch ? 'touch' : 'mouse',
    'direct mount, tap to fit, crew swap, vacant seat, undo, reload',
  )
} catch (e) {
  await snap('failure')
  console.error(errors)
  throw e
} finally {
  await browser.close()
}
