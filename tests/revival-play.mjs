// Play the shipped, single-file app. Seed only normal portable profiles earned
// from the game domain. No debug commands or connections to live services.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { beforeBridge, goldAlbum } from './revival-fixture.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'
import { summary, shiftLength } from '../src/railWorks.js'
import { setItinerary } from '../src/railNetwork.js'
const { p, browser, state, touch, dir, errors, key } = await play()
const time = Date.UTC(2026, 11, 21, 12)
const main = touch ? [390, 844] : [1366, 768]
const sizes = touch
  ? [main, [320, 568], [360, 640], [414, 896], [380, 460], [460, 320], [568, 320], [844, 390], [768, 1024]]
  : [main, [1080, 660], [860, 530], [1920, 1080], [760, 560]]
const storage = 'goyyui.rail.fleet.progress'
const mode = touch ? 'touch' : 'desk'
const url = 'http://127.0.0.1/?inspect'
const missing = []
const tick = async (ms = 155) => {
  await p.clock.fastForward(ms)
  assert.deepEqual(errors, [])
}
const shot = async (id) => {
  await p.screenshot({
    path: dir + '/works-' + mode + '-' + id + '.jpg',
    quality: 96,
    animations: 'disabled',
    timeout: 75000,
  })
  console.log(id)
}
const resize = async ([width, height]) => {
  await p.setViewportSize({ width, height })
  await tick()
}
const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).run.data, storage)
const profile = async () => (await state()).profile
const modal = async (name) => {
  const s = await state()
  assert.equal(s.dialog, name)
  assert(s.paused)
  assert(validFleet(s.profile))
}
const button = (n, id) => '#fModal [data-f="' + n + '"]' + (id == null ? '' : '[data-id="' + id + '"]')
async function reach(selector) {
  const el = p.locator(selector + ':visible').first()
  const [x, y] = await el.evaluate(
    (e) => {
      e.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      const r = e.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      if (e.disabled || !e.contains(document.elementFromPoint(x, y)))
        throw Error('blocked ' + e.outerHTML.slice(0, 170))
      return [x, y]
    },
    null,
    { timeout: 9000 },
  )
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
  await tick()
}
const press = (cmd, id) => reach(button(cmd, id))
async function check(label, selector = '#fModal button') {
  const misses = await p.evaluate((sel) => {
    const list = []
    for (const e of document.querySelectorAll(sel)) {
      const r = e.getBoundingClientRect()
      if (!r.width || !r.height) continue
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (
        r.y < -0.5 ||
        r.x < -0.5 ||
        r.bottom > innerHeight + 0.5 ||
        r.right > innerWidth + 0.5 ||
        !e.contains(hit)
      )
        list.push([e.dataset.f || e.dataset.ui, e.dataset.id, r.x, r.y, r.width, hit?.className])
    }
    const box = document.getElementById('fModal')
    if (box?.open && box.clientWidth + 1 < box.scrollWidth)
      list.push(['overflow', box.scrollWidth, box.clientWidth])
    return list
  }, selector)
  if (misses.length) {
    missing.push([label, ...misses])
    console.log('clipped', label, JSON.stringify(misses).slice(0, 330))
  }
}
async function start(paint = 'sunset', save = null) {
  if (save) {
    await p.goto('about:blank')
    const tag = 'trial-' + paint
    await p.addInitScript(
      ([theme, raw, k, tag]) => {
        if (location.protocol !== 'http:' || sessionStorage.getItem(tag)) return
        localStorage.setItem('Goyyui-rail.theme', theme)
        localStorage.setItem(k, raw)
        sessionStorage.setItem(tag, 'yes')
      },
      [paint, archiveFleet(save), storage, tag],
    )
  }
  await p.goto(url, { timeout: 95000 })
  await p.evaluate(() => document.fonts.ready)
  for (let i = 0; i < 80 && !(await state()).depot?.view?.draws; i++) await tick()
  assert((await state()).depot?.view?.draws)
  assert.equal(await p.locator('html').getAttribute('data-livery'), paint)
  await check('depot', '[data-ui=works]')
}
async function turnByHand(limit) {
  let moves = 0
  while (!(await p.locator(button('rrLight')).count())) {
    assert(++moves <= limit)
    if (!(await p.locator('.tieMark').count())) await press('tieHint')
    await reach('.tieMark')
  }
  return moves
}
try {
  await p.clock.install({ time: new Date(time - 10000) })
  await p.clock.pauseAt(new Date(time))
  await resize(main)
  await start()
  await shot('depot')
  if (touch) await reach('[data-ui=works]')
  else {
    await key('b')
    await tick()
  }
  await modal('rrTown')
  const fresh = await profile()
  for (const size of sizes) {
    await resize(size)
    await shot('central-' + size[0])
    await check('fresh-' + size[0])
  }
  await resize(main)
  await press('rrHelp')
  await modal('rrHelp')
  await shot('guide')
  await press('back')
  await press('rrStart')
  await modal('rrTable')
  await shot('intro')
  if (touch) await reach('.tieMark')
  else {
    await key('ArrowUp')
    assert(await p.locator('.tieMark:focus').count())
    await key('Enter')
    await tick()
  }
  if (touch) await press('tieUndo')
  else {
    await key('z')
    await tick()
  }
  assert.equal(await p.locator('.tieRead strong').last().innerText(), '0')
  assert.equal(await turnByHand(2), 2)
  await shot('power')
  await press('rrLight')
  await modal('rrTown')
  assert.equal((await profile()).coins, fresh.coins)
  assert.deepEqual((await saved()).works.yards[0].level, [1, 0, 0])
  await tick(2800)
  await shot('morning')
  await press('rrSelect', 0)
  await press('rrStart')
  await press('tieAuto')
  await press('rrLight')
  await modal('rrTown')
  assert.equal((await profile()).coins, fresh.coins)
  await press('rrView')
  await modal('rrPhoto')
  await press('rrPast', 0)
  assert.equal(await p.locator('.rvScene').getAttribute('data-lit'), '0000')
  await press('rrPast', 1)
  assert.equal(await p.locator('.rvScene').getAttribute('data-lit'), '1000')
  await shot('detail')
  await press('back')
  await press('rrLand', 2)
  await press('rrPlot')
  await modal('netMap')
  assert.equal((await profile()).network.plan, null)
  await shot('proposal')
  await press('back')
  await modal('rrTown')
  await press('rrReport')
  await modal('rrReport')
  await tick(shiftLength + 500)
  await tick(600)
  await shot('full')
  assert.equal(summary(await profile()).coins, 1080)
  await press('rrCollect')
  assert.equal((await saved()).coins, fresh.coins + 1080)
  assert(await p.locator(button('rrCollect')).isDisabled())
  await press('close')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.ui), 'works')
  await start('orchid', beforeBridge(await p.evaluate(() => Date.now())))
  await reach('[data-ui="network"]')
  await press('rrOpen')
  await modal('rrTown')
  await press('rrStart')
  await press('tieAuto')
  await press('rrLight')
  await press('rrOrder', 3)
  await modal('rrOrder')
  const before = await profile()
  await shot('quote')
  await press('back')
  assert.equal((await profile()).coins, before.coins)
  await press('rrOrder', 3)
  await press('rrBuild')
  await modal('rrTown')
  assert.equal((await saved()).coins, before.coins - 800)
  assert.deepEqual((await profile()).works.yards[0].level, [2, 1, 1])
  await tick(2800)
  await shot('restored')
  await press('rrTable')
  await modal('rrTable')
  await shot('switch')
  assert.equal(await turnByHand(5), 5)
  await shot('connected')
  await press('rrLight')
  await tick(2800)
  assert.equal((await saved()).network.bridges, 1)
  for (const size of sizes) {
    await resize(size)
    await shot('viaduct-' + size[0])
    await check('bridge-' + size[0])
  }
  await resize(main)
  await press('rrLetter')
  await modal('rrLetter')
  await shot('postcard')
  await press('rrBook')
  await modal('rrBook')
  assert.equal(await p.locator('.rvTicket').count(), 5)
  assert.equal(await p.locator('.rvStamp[data-on=true]').count(), 1)
  await shot('album')
  await check('album')
  await press('rrArt')
  await shot('illustration')
  await press('back')
  const preBonus = await profile()
  await press('rrClaim')
  const paid = await saved()
  assert.equal(paid.coins, preBonus.coins + 320)
  assert.equal(paid.tickets, preBonus.tickets + 1)
  assert.equal(await p.locator(button('rrClaim')).count(), 0)
  await press('rrPass', 0)
  await modal('rrTown')
  await press('rrRoute')
  await modal('netMap')
  assert.equal((await profile()).network.plan, null)
  await shot('express')
  await press('close')
  const all = beforeBridge(await p.evaluate(() => Date.now()), 4)
  assert(setItinerary(all, [32, 33], false, true))
  await start('carbon', all)
  await reach('[data-ui="works"]')
  await press('rrHub')
  for (const k of [1, 2]) {
    await press('rrSelect', k)
    await press('rrOrder', k)
    await press('rrBuild')
  }
  await press('rrSelect', 3)
  await press('rrTable')
  await modal('rrTable')
  await shot('canopy-table')
  await press('tieHint')
  await reach('.tieMark')
  await resize(touch ? [844, 390] : [860, 530])
  assert.equal(await p.locator('.tieRead strong').last().innerText(), '1')
  await shot('rotated')
  await press('tieReset')
  await resize(main)
  await press('tieAuto')
  await press('rrLight')
  await tick(2700)
  assert.equal((await saved()).network.bridges, 31)
  await press('rrLetter')
  assert.match(await p.locator('#fModal').innerText(), /五座桥都通了/)
  await shot('final-letter')
  await press('back')
  await press('rrBook')
  assert.equal(await p.locator('.rvStamp[data-on=true]').count(), 5)
  await shot('album-five')
  await press('rrClaim')
  assert((await saved()).claimed.includes('fiveBridges'))
  await press('back')
  await press('rrLive')
  await modal('netMap')
  assert.deepEqual((await profile()).network.plan, all.network.plan)
  await press('back')
  for (let i = 0; i < 5; i++) {
    await press('rrLand', i)
    await press('rrSelect', 3)
    await shot('region-' + i)
    await check('region-' + i)
  }
  await press('rrReport')
  assert.equal((await profile()).works.priority, 0)
  await press('rrShift', 4)
  assert.equal((await saved()).works.priority, 4)
  await tick(shiftLength + 500)
  await tick(600)
  const inventory = await profile()
  const stock = summary(inventory)
  // The canopy depot and forge were still closed during the first seconds
  // of their 12 h shift, and its crew did not transfer until after opening.
  // The ledger must not retroactively apply the new rates to that time.
  assert.deepEqual(stock, { coins: 15839, alloy: 10, perHour: 1320, perSix: 5.5 })
  await shot('ledger')
  await check('ledger')
  await press('rrCollect')
  const after = await saved()
  assert.equal(after.coins, inventory.coins + stock.coins)
  assert.equal(after.freight.alloy, inventory.freight.alloy + stock.alloy)
  assert.deepEqual(after.network.plan, all.network.plan)
  assert(validFleet(after))
  await press('rrReturn', 1)
  assert.equal(await p.locator('.rvTabs [aria-pressed=true]').getAttribute('data-id'), '1')
  await press('close')
  await p.reload({ timeout: 90000 })
  for (let i = 0; i < 90 && !(await state()).depot?.view?.draws; i++) await tick()
  await reach('[data-ui=works]')
  assert.equal((await profile()).network.bridges, 31)
  assert.equal((await profile()).works.priority, 4)
  assert(summary(await profile()).coins < 2)
  // A reload cannot erase the almost-complete third unit from the last forge.
  await tick(30000)
  await tick(1000)
  assert.equal(summary(await profile()).alloy, 1)

  // Every gold stamp comes from a battle. Check both the batch receipt and
  // a fresh page so reopening the pass cannot pay from stale UI state.
  await start('sunset', goldAlbum(await p.evaluate(() => Date.now())))
  await reach('[data-ui=works]')
  await press('rrBook')
  await modal('rrBook')
  assert.equal(await p.locator('.rvStamp[data-on=true]').count(), 15)
  assert.equal(await p.locator(button('rrClaim')).innerText(), '一键领取')
  for (const size of sizes) {
    await resize(size)
    assert(await p.locator('.rvAlbum').evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
    await shot('seals-' + size[0])
  }
  await resize(main)
  const purse = await profile()
  await press('rrClaim')
  const credited = await saved()
  const bonus = { coins: 320, tickets: 13, stars: 680, medals: 10 }
  for (const [field, amount] of Object.entries(bonus)) assert.equal(credited[field], purse[field] + amount)
  assert(validFleet(credited))
  await tick(3200)
  await shot('completed')
  await p.reload({ timeout: 90000 })
  for (let i = 0; i < 90 && !(await state()).depot?.view?.draws; i++) await tick()
  await reach('[data-ui=works]')
  await press('rrBook')
  assert.equal(await p.locator(button('rrClaim')).count(), 0)
  assert.equal(await p.locator('.rvStamp[data-on=true]').count(), 15)
  assert.match(await p.locator('.rvCoupon').innerText(), /十五枚印章已集齐/)
  const current = await profile()
  for (const field of Object.keys(bonus)) assert.equal(current[field], credited[field])
  await press('rrPass', 4)
  assert.equal(await p.locator('.rvTabs [aria-pressed=true]').getAttribute('data-id'), '4')
  assert.equal(await p.locator('.rvMark[aria-pressed=true]').getAttribute('data-id'), '3')
  assert.deepEqual(errors, [])
  assert.deepEqual(missing, [])
  console.log(mode, 'passed three finishes, five districts, ledger, itinerary, reload and bridge puzzles')
} catch (e) {
  await shot('error')
  console.error(errors, (await state()).dialog)
  throw e
} finally {
  await browser.close()
}
