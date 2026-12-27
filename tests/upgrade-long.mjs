// Exercise a scrolled, mixed order on a mature train. Also cover the station
// fallback on phones where a WebGL context is unavailable after resuming.
import { allowedGuns } from '../src/loadout.js'
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import { buildStars, earnCopies } from './gear-fixture.mjs'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { dutyExperience } from '../src/companions.js'
import { pools, gearStars, partCost } from '../src/fleetGear.js'
import { install, autoStaff } from '../src/fleetState.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'

const train = huntTrain(15, 1)
train.wins = 15000
train.coins = 60_000_000
for (const car of train.cars) {
  if (car.lv < 10) assert(buildStars(train, 'car', car.id, 10 - car.lv))
  for (const [index, m] of car.mounts.entries())
    if (!m.gun) assert(install(train, car.id, index, allowedGuns(car.id)[0]))
}
autoStaff(train)
dutyExperience(train, 60000)
for (const kind of ['car', 'gun'])
  for (const id of pools[kind].ids) {
    const star = gearStars(train, kind, id)
    if (star) earnCopies(train, kind, id, partCost(star, 2))
  }
assert(validFleet(train))
const backup = new FleetSlot(null)
assert(backup.persist(train))
const expect = quoteUpgrade(train, { reserve: '50%' })
for (const [kind, count] of Object.entries({ engine: 1, slot: 16, car: 7, gun: 16 })) {
  assert.equal(expect.items.filter((x) => x.kind === kind).length, count)
}
assert(expect.items.some((x) => x.kind === 'member'))
assert(expect.balance >= 30_000_000 && expect.cards > 0)
const { browser, p, errors, dir, wait, state, select, ui } = await play({ actionTimeout: 35000 })
const progress = 'goyyui.rail.fleet.progress'
async function snapshot() {
  const json = await p.evaluate((k) => localStorage.getItem(k), progress)
  return new FleetSlot(null).parse(json).value.run.data
}
async function verifyButton() {
  const problem = await p.locator('.quBuy button').evaluate((button) => {
    const b = button.getBoundingClientRect()
    const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
    return (
      !button.contains(hit) ||
      b.right > innerWidth + 1 ||
      b.bottom > innerHeight + 1 ||
      [...button.parentElement.querySelectorAll('b,small,button')].some(
        (n) => n.scrollWidth > n.clientWidth + 1,
      )
    )
  })
  assert(!problem, 'inaccessible or truncated confirmation')
}
try {
  await p.clock.setFixedTime(new Date(train.lastAt))
  await p.addInitScript(
    ({ progress, save }) => {
      if (!localStorage.getItem(progress)) localStorage.setItem(progress, save)
      const native = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind === 'webgl2' || kind === 'webgl' ? null : native.call(this, kind, ...args)
      }
    },
    { progress, save: backup.serialize() },
  )
  await p.goto('http://127.0.0.1/?inspect', { timeout: 85000 })
  await wait('s.depot?.failed', 65000)
  assert.equal((await state()).depot.order.length, 8)
  await select('.st-controls [data-ui="st-work"]')
  await ui('rapid')
  await select('.quReserve button:text-is("50%")')
  assert.equal(await p.locator('.quList li').count(), expect.items.length)
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
    [412, 915],
  ]) {
    await p.setViewportSize({ width, height })
    for (const edge of ['first', 'last']) {
      await p
        .locator('.quList li')
        [edge]()
        .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await verifyButton()
    }
    assert(
      await p
        .locator('.quList li')
        .last()
        .evaluate((el) => {
          const a = el.getBoundingClientRect()
          const b = document.querySelector('.quBuy').getBoundingClientRect()
          return a.y >= 0 && a.bottom <= b.top + 1 && el.scrollWidth <= el.clientWidth + 1
        }),
      'last item masked at ' + width + '×' + height,
    )
    if (width === 320 || width === 844)
      await p.screenshot({ path: dir + '/order-' + width + '.jpg', quality: 91 })
  }
  assert.equal((await snapshot()).coins, train.coins)
  const quote = await p.locator('.quBuy').innerText()
  assert(quote.replaceAll(',', '').includes(String(expect.coins)))
  await ui('rapid-apply')
  assert(commitUpgrade(train, expect))
  await wait('s.depot?.coins===' + train.coins)
  await p.reload({ timeout: 85000 })
  await wait('s.depot?.failed', 65000)
  const saved = await snapshot()
  assert(validFleet(saved))
  for (const k of ['cars', 'gear', 'coins', 'lab', 'home', 'engineering', 'pilot', 'freight', 'arena'])
    assert.deepEqual(saved[k], train[k], k)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    expect.items.length,
    'items, 8 cars, 16 mounts, 80 passengers, rotation, last entry, purchase and reload',
  )
} finally {
  await browser.close()
}
