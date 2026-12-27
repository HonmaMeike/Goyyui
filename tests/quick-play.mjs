import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { newFleet } from '../src/fleetState.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'
import { validFleet } from '../src/fleetSave.js'
const { p, dir, browser, errors, select, ui, key, wait, state, touch } = await play({ actionTimeout: 36000 })
const label = touch ? 'phone' : 'pc'
const screen = async (name) => {
  await p.screenshot({
    path: dir + '/upgrade-' + label + '-' + name + '.jpg',
    quality: 92,
    animations: 'disabled',
    timeout: 55000,
  })
  console.log(label, name)
}
const cmd = (f, id) => select('[data-f="' + f + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const start = (scope) => select('[data-f="rapid"][data-scope="' + scope + '"]')
const station = () => wait('s.depot?.view?.draws>0', 80000)
const cash = async () => (await state()).depot?.coins
async function inspect() {
  const issues = await p.locator('.quBody').evaluate((el) => {
    const bad = []
    if (el.parentElement.scrollWidth > el.parentElement.clientWidth + 1)
      bad.push('horizontal scroll on panel')
    for (const e of [...el.querySelectorAll('button,.quBuy,.quList,.quForecast,.quReserve,.quScope')]) {
      const box = e.getBoundingClientRect()
      if (
        box.left < 0 ||
        box.right > innerWidth + 1 ||
        e.clientWidth < e.scrollWidth - 2 ||
        e.clientHeight < e.scrollHeight - 2
      )
        bad.push(
          [
            e.tagName,
            e.className,
            e.innerText.slice(0, 22),
            e.clientWidth,
            e.scrollWidth,
            e.clientHeight,
            e.scrollHeight,
            Math.round(box.left),
            Math.round(box.right),
          ].join(' '),
        )
    }
    return bad
  })
  assert.deepEqual(issues, [])
}
try {
  const date = new Date('2026-12-23T08:00:00Z')
  const s = newFleet(+date)
  await p.clock.setFixedTime(date)
  await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
  await station()
  await select('.st-controls [data-ui="st-work"]')
  await screen('manage')
  await ui('rapid')
  await inspect()
  await screen('order')
  assert.equal(await cash(), s.coins)
  assert.equal(await p.locator('.quList li').count(), quoteUpgrade(s).items.length)
  await ui('rapid-cancel')
  assert.equal(await cash(), s.coins)
  await ui('rapid')
  for (const section of ['engine', 'guns', 'cars', 'crew', 'slots', 'all']) await ui('rapid-' + section)
  await ui('rapid-bank2')
  const plan = quoteUpgrade(s, { reserve: '25%' })
  assert.equal(await p.locator('.quList li').count(), plan.items.length)
  await screen('reserve')
  const size = p.viewportSize()
  if (touch) {
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [568, 320],
      [960, 512],
      [412, 915],
    ]) {
      await p.setViewportSize({ width, height })
      await inspect()
      await screen('check' + width)
    }
    await p.setViewportSize(size)
  }
  await ui('rapid-apply')
  assert(commitUpgrade(s, plan))
  await wait('s.depot.coins===' + s.coins)
  assert.equal((await state()).depot.level, s.cars[0].lv)
  await p.reload({ timeout: 85000 })
  await station()
  assert.equal(await cash(), s.coins)
  await select('.st-controls [data-ui="st-work"]')
  await ui('garage')
  await wait('s.tab==="garage"', 48000)
  await screen('garage')
  let profile = (await state()).profile
  assert.deepEqual(profile.gear.levels, s.gear.levels)
  await start('all')
  await inspect()
  await screen('fleet')
  await cmd('rapid', 'crew')
  await key('Escape')
  await wait('!s.dialog')
  assert.equal((await state()).profile.coins, s.coins)
  await start('engine')
  await cmd('rapid', 'apply')
  const next = quoteUpgrade(s, { scope: 'engine' })
  assert(commitUpgrade(s, next))
  await wait('!s.dialog')
  profile = (await state()).profile
  assert.equal(profile.coins, s.coins)
  assert.deepEqual(profile.gear.levels, s.gear.levels)
  assert.equal(profile.cars[0].lv, s.cars[0].lv)
  assert(validFleet(profile))
  await cmd('car', 'guard')
  await cmd('gun', 0)
  await screen('weapon')
  await start('gun')
  await inspect()
  await screen('stars')
  await cmd('back')
  await wait('s.dialog==="gun"')
  await cmd('close')
  await cmd('tab', 'crew')
  await screen('crew')
  await start('crew')
  await inspect()
  await screen('team')
  await cmd('close')
  await cmd('tab', 'draw')
  await cmd('gearTab', 'gun')
  await screen('draw')
  await start('guns')
  await inspect()
  await cmd('close')
  await cmd('gearTab', 'car')
  await start('cars')
  await inspect()
  assert.equal((await state()).profile.coins, s.coins)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    label,
    'workshop, categories, reserve, exact charge, reload, garage, weapon, crew and both pools',
  )
} catch (e) {
  console.log(errors.slice(0, 3))
  await screen('issue').catch(() => {})
  throw e
} finally {
  await browser.close()
}
