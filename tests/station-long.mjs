// Tap, swipe and drag use separate parts of an overflowing mobile train strip.
// Exercise a real old save and ensure earlier income cannot use a newly bought rate.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { play } from './play.mjs'
import { newFleet, stats } from '../src/fleetState.js'
import { supply, gearOdds } from '../src/fleetGear.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
const { browser, p, state, errors, dir, wait, ui } = await play({ actionTimeout: 35000 })
const cd = await p.context().newCDPSession(p)
const slot = 'goyyui.rail.fleet.progress'
const stage = () => wait('s.depot?.view?.draws>0', 65000)
const load = async (raw) => {
  await p.evaluate(([k, x]) => localStorage.setItem(k, x), [slot, raw])
  await p.reload({ timeout: 93000 })
  await stage()
}
const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).run.data, slot)
const touch = (type, x, y) =>
  cd.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 42 }],
  })
const strip = () => p.locator('.st-order')
const pos = async (sel) => {
  const r = await p.locator(sel).boundingBox()
  return [r.x + r.width / 2, r.y + r.height / 2]
}
try {
  await p.setViewportSize({ width: 360, height: 740 })
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await load(readFileSync(new URL('./fixtures/rail-fleet-0.7.1.json', import.meta.url), 'utf8'))
  const before = (await state()).depot.order
  assert.equal(before.length, 7)
  await ui('st-work')
  await ui('st-choose1')
  const [x, y] = await pos('[data-car="1"] .st-grip')
  const r = await strip().boundingBox()
  await touch('touchStart', x, y)
  await touch('touchMove', x + 18, y)
  await touch('touchMove', r.x + r.width - 12, y)
  await p.waitForFunction(
    () => {
      const a = document.querySelector('.st-order')
      return a.scrollLeft + a.clientWidth >= a.scrollWidth - 1
    },
    null,
    { timeout: 42000 },
  )
  await touch('touchMove', ...(await pos('[data-car="6"] .st-grip')))
  await touch('touchEnd')
  const after = [before[0], ...before.slice(2), before[1]]
  await wait('s.depot?.focus===6', 40000)
  assert.deepEqual(
    (await saved()).cars.map((c) => c.id),
    after,
  )
  // A single tap following a drag must move exactly one place, even if
  // Android also dispatches a compatibility click. Check middle positions
  // where a second move in either direction would still be valid.
  for (const [cmd, focus] of [
    ['earlier', 5],
    ['earlier', 4],
    ['later', 5],
    ['later', 6],
  ]) {
    await ui('st-' + cmd)
    const snapshot = await state()
    assert.equal(snapshot.depot.focus, focus)
    assert.equal(snapshot.depot.order[focus], before[1])
  }
  assert.deepEqual((await state()).depot.order, after)
  // A cancelled tap and a swipe that ends back on its starting button
  // must leave both the selected car and the persisted order alone.
  const [stepX, stepY] = await pos('[data-ui="st-earlier"]')
  await touch('touchStart', stepX, stepY)
  await touch('touchCancel')
  await touch('touchStart', stepX, stepY)
  await touch('touchMove', stepX - 32, stepY)
  await touch('touchMove', stepX, stepY)
  await touch('touchEnd')
  const stayed = (await state()).depot
  assert.equal(stayed.focus, 6)
  assert.deepEqual(stayed.order, after)
  assert.deepEqual(
    (await saved()).cars.map((c) => c.id),
    after,
  )
  await p.setViewportSize({ width: 740, height: 360 })
  await wait(
    'document.querySelector(".st-order").getBoundingClientRect().right>=document.querySelector("[data-car=\\"6\\"]").getBoundingClientRect().right-1',
    15000,
  )
  await p.setViewportSize({ width: 360, height: 740 })
  await p.screenshot({ path: dir + '/station-tail.jpg', quality: 94, timeout: 59000 })
  const scroll = () => strip().evaluate((el) => el.scrollLeft)
  const left = await scroll()
  assert(left > 0)
  const [sx, sy] = await pos('[data-car="5"] small')
  await touch('touchStart', sx, sy)
  for (const step of [10, 36, 69, 94]) await touch('touchMove', sx + step, sy)
  await touch('touchEnd')
  assert((await scroll()) < left, 'names should scroll, without moving cars')
  await p.reload({ timeout: 90000 })
  await stage()
  assert.deepEqual((await state()).depot.order, after)
  assert(validFleet(await saved()))
  console.log('PASS seven-car 0.7.1 save, drag to off-screen tail, rotate, swipe titles and reload')
  const s = newFleet(Date.now() - 600000)
  supply(s, 'car', 1, () => 0)
  const pool = gearOdds(s, 'car').ids
  assert.equal(supply(s, 'car', 1, () => (pool.indexOf('cargo') + 0.5) / pool.length)[0].id, 'cargo')
  const v = new FleetSlot(null)
  assert(v.persist(s))
  await load(v.serialize())
  await ui('st-work')
  await ui('st-choose2')
  await ui('st-motor')
  await wait('s.depot.focus===0')
  await ui('st-upgrade')
  await wait('s.depot.level===2')
  await ui('st-choose2')
  await ui('st-upgrade')
  const upgraded = await saved()
  assert(validFleet(upgraded))
  assert.equal(upgraded.cars[2].lv, 2)
  assert.equal(upgraded.gear.car.parts.cargo, 0)
  assert(stats(upgraded).perMin > stats(s).perMin)
  assert(
    Math.abs(upgraded.bank - ((upgraded.lastAt - s.lastAt) * stats(s).perMin) / 60000) < 1e-4,
    'accrued at old speed',
  )
  await p.reload({ timeout: 90000 })
  await stage()
  assert.equal((await saved()).bank, upgraded.bank)
  assert.deepEqual(errors, [])
  console.log('PASS traction shortcut, old income rate through promotion and single credit across reload')
} finally {
  await browser.close()
}
