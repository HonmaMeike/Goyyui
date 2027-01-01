// Use the actual installed offline build, a real three-car watch and
// real pointer actions. Only the cancellation race needs one synchronous turn.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { trialTrain } from './relic-fixture.mjs'
import { archiveFleet } from './journey-fixture.mjs'

const s = trialTrain()
const { p, dir, ui, wait, state, browser, errors, touch } = await play({ actionTimeout: 50000 })
const kind = touch ? 'phone' : 'desk'
const btn = (name) => p.locator('[data-ui="st-' + name + '"]:visible').first()
const saved = () => p.evaluate(() => localStorage.getItem('goyyui.rail.fleet.progress'))
const shot = (label) =>
  p.screenshot({ path: dir + '/trial-' + kind + '-' + label + '.jpg', quality: 95, timeout: 60000 })
const ready = async (mode) => {
  await p
    .locator('.ct-trial[aria-busy="false"] [data-ui="st-try' + mode + '"][aria-pressed=true]')
    .waitFor({ timeout: 90000 })
  const {
    overflow,
    scroll,
    errors: bad,
    score,
    choice,
  } = await p.locator('.ct-body').evaluate((body) => {
    const checks = [
      ...body.querySelectorAll(
        '.ct-trial, .ct-title, .ct-actions, .ct-collection, .ct-collection button, .ct-actions button, .ct-score, .ct-corner',
      ),
    ]
    return {
      overflow: body.scrollWidth - body.clientWidth,
      scroll: body.scrollHeight - body.clientHeight,
      errors: checks
        .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0)
        .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
      score: body.querySelector('.ct-score').innerText,
      choice: body.querySelector('.ct-choice')?.dataset.ui,
    }
  })
  assert(overflow <= 1, 'overflow ' + overflow)
  assert(scroll <= 1, 'decision controls need a scroll of ' + scroll + 'px')
  assert.deepEqual(bad, [])
  assert.equal(await p.locator('.ct-remainder').count(), 6)
  console.log(mode, score, choice || 'none', 'scroll', scroll)
  return choice
}
try {
  await p.clock.setFixedTime(new Date(s.lastAt))
  await p.addInitScript((raw) => {
    const key = 'goyyui.rail.fleet.progress'
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
  }, archiveFleet(s))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 90000)
  console.log('station drawn')
  await ui('st-storm')
  await ui('st-vault')
  assert.equal((await state()).depot.tempest.socket, 0)
  assert.match(await btn('smart').innerText(), /本程试配/)
  const start = await saved()
  const trace = await p.evaluate(() => {
    const tap = (name) => document.querySelector('.ct-sheet [data-ui="st-' + name + '"]').click()
    const busy = () => document.querySelector('.ct-trial')?.getAttribute('aria-busy')
    tap('smart')
    const first = busy()
    tap('tryabyss')
    const next = busy() && !!document.querySelector('.ct-sheet [data-ui="st-tryabyss"][aria-pressed="true"]')
    tap('smart')
    const cancel = busy()
    tap('smart')
    tap('links')
    return [first, next, cancel, !!document.querySelector('.ct-trial')]
  })
  assert.deepEqual(trace, ['true', true, undefined, false])
  await ui('st-vault')
  assert.equal(await p.locator('.ct-trial').count(), 0)
  console.log('cancellation confirmed')
  await ui('st-smart')
  assert.equal(await ready('normal'), 'st-item3')
  await shot('normal')
  await ui('st-trybeacon')
  assert.equal(await ready('beacon'), 'st-item2')
  await ui('st-tryabyss')
  assert.equal(await ready('abyss'), 'st-item4')
  await shot('abyss')
  if (touch) {
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [640, 360],
      [844, 390],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height])
      await btn('equip').scrollIntoViewIfNeeded()
      assert.equal(await ready('abyss'), 'st-item4')
      await shot(width)
    }
  }
  assert.equal(await saved(), start)
  assert.deepEqual((await state()).depot.tempest.socket, 0)
  await ui('st-item0')
  assert(await btn('equip').isDisabled())
  await ui('st-item4')
  assert.match(await btn('equip').innerText(), /装上推荐/)
  await ui('st-equip')
  assert.equal((await state()).depot.tempest.socket, 4)
  assert.equal(await p.locator('.ct-trial').count(), 0)
  await ui('st-protect')
  assert(await btn('smart').isDisabled())
  await p.reload({ timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 90000)
  const held = (await state()).depot.tempest
  assert.equal(held.socket, 4)
  assert.equal(held.lock, true)
  assert.equal(held.quarry, 2)
  assert.deepEqual(held.depth, s.tempest.depth)
  assert.deepEqual(errors, [])
  console.log('PASS', kind, 'actual mode changes, cancel, preview, confirm, reload and lock')
} finally {
  await browser.close()
}
