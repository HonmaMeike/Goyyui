// The densest late-game frame should not lose its entire playfield or
// prevent real touch scrolling and targeting when rotating a phone.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { recommendedThreat } from '../src/huntBattle.js'
import { stats } from '../src/fleetState.js'
import { assignLead, remember, offerGift } from '../src/companions.js'
const { browser, p, errors, state, ui, select, dir, wait } = await play()
const slot = new FleetSlot(null)
const s = huntTrain(15, 5)
const withLead = process.argv.includes('--lead')
if (withLead) {
  assert(offerGift(s, 0, 2))
  assert(remember(s, 0, 0))
  assert(assignLead(s, 0))
} else assert.equal(s.home.lead, null)
const level = recommendedThreat(s, 5)
assert(slot.persist(s))
const go = (c, i) => select('[data-f="ht' + c + '"]' + (i === undefined ? '' : '[data-id="' + i + '"]'))
const snap = async (n) =>
  p.screenshot({ path: dir + '/ark-' + n + '.jpg', quality: 94, animations: 'disabled' })
const cdp = await p.context().newCDPSession(p)
const viewport = (width, height) => p.setViewportSize({ width, height })
async function swipe(selector) {
  const bar = p.locator(selector)
  const range = await bar.evaluate((el) => el.scrollWidth - el.clientWidth)
  assert(range > 30, selector + ' must overflow at 320 px to exercise a real swipe')
  const b = await bar.boundingBox()
  for (let i = 0; i < 6; i++)
    await cdp.send('Input.dispatchTouchEvent', {
      type: i ? 'touchMove' : 'touchStart',
      touchPoints: [{ x: b.x + b.width * (0.94 - i * 0.17), y: b.y + b.height * 0.5, id: 1 }],
    })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.waitForFunction((sel) => document.querySelector(sel).scrollLeft > 30, selector, { timeout: 5000 })
}
try {
  await p.addInitScript(
    ({ key, raw }) => {
      localStorage.setItem(key, raw)
      window.RailDevice = {}
    },
    { key: slot.key, raw: slot.serialize() },
  )
  await p.goto('http://127.0.0.1/?inspect')
  await ui('hunt')
  await wait('s.dialog==="htBoard"')
  await p.locator('#htThreatPick').selectOption('1')
  assert.equal(await p.locator('#htThreatPick').inputValue(), '1')
  await go('Level', 'rec')
  assert.equal(await p.locator('#htThreatPick').inputValue(), String(level))
  // At the recommended tier, locking onto the rear battery after swiping
  // can cost a crew without a lead the fight. Use the board's suppression
  // tactic to prioritise command and repair once manual targeting ends.
  // The support case still runs with the default dismantling tactic.
  if (!withLead) await go('Tactic', 2)
  await snap('mission')
  await go('Start')
  await wait('s.hunt?.time>.2', 25000)
  await p.evaluate(() => window.railSuspend(Date.now()))
  const initial = (await state()).hunt
  assert.equal(initial.parts.length, 12)
  assert.equal(initial.hull.length, 8)
  assert.equal(initial.index, 5)
  assert.equal(initial.level, level)
  assert.equal(initial.tactic, withLead ? 0 : 2)
  assert(initial.shield > 0)
  for (const [w, h] of [
    [320, 568],
    [360, 740],
    [414, 896],
    [568, 320],
    [667, 375],
    [844, 390],
    [916, 412],
    [1024, 768],
    [768, 1024],
    [390, 844],
  ]) {
    await viewport(w, h)
    const result = await p.evaluate((assigned) => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect()
      const failures = []
      const support = document.querySelector('.htSkills [data-f="callCrew"]')
      if (!support || support.hidden === assigned || !!support.getClientRects().length !== assigned)
        failures.push(['support visibility', assigned, support?.hidden])
      const speed = document.querySelector('[data-f="htSpeed"] span')
      if (speed.textContent !== '1×' || speed.getBoundingClientRect().width < 10)
        failures.push(['speed', speed.textContent, speed.getBoundingClientRect().width])
      const key = ['.htTop', '.htBottom', '.htTargetBar', '.htStatus', '.htStage']
      for (const sel of key) {
        const el = document.querySelector(sel)
        if (el.scrollWidth > el.clientWidth + 1) failures.push([sel, el.scrollWidth - el.clientWidth])
      }
      if (box('.htSpace').height < 100) failures.push(['space', box('.htSpace').height])
      for (const btn of document.querySelectorAll(
        '.htTop button,.htStatus>button,.htSkills button,.htViews button:not([hidden])',
      )) {
        // With no lead there must be no hit area. Test the actual hit
        // target in the same 10 layouts with --lead.
        if (btn === support && !assigned) continue
        const b = btn.getBoundingClientRect()
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
        if (!btn.contains(hit) || b.width < 29 || b.height < 29)
          failures.push([btn.dataset.f || btn.dataset.ui, b.width, b.height, hit?.className])
      }
      return failures
    }, withLead)
    assert.deepEqual(result, [], w + 'x' + h)
  }
  // Eight cars can fit without scrolling at 390 px. The 320 px phone
  // still has to expose both the last passenger car and the Ark's tail.
  await viewport(320, 568)
  await p.evaluate(() => window.railResume())
  await wait('s.dialog==="htPause"')
  assert.equal((await state()).hunt.time, initial.time)
  await select('.htPlayRow [data-f=close]')
  await swipe('.htTargets')
  await swipe('.htVitals')
  await go('Target', 12)
  await wait('s.hunt.focus===12')
  await snap('target')
  await go('Unlock')
  await wait('s.hunt.focus===-1')
  await viewport(844, 390)
  await snap('battle')
  await go('Speed')
  assert.equal(await p.locator('[data-f="htSpeed"] span:visible').innerText(), '2×')
  await wait('s.dialog==="htEnd"', 180000)
  const final = await state()
  assert(validFleet(final.profile))
  assert.equal(final.hunt.phase, 3)
  assert(final.hunt.result.win)
  assert.equal(final.hunt.assistCast?.id, withLead ? 0 : undefined)
  console.log('PASS 10 Ark viewports and victory', withLead ? 'with automatic support' : 'without a lead')
  assert.equal(final.profile.hunt.records[5].wins, 1)
  const mounts = stats(final.profile).turrets
  assert.equal(mounts.length, 14)
  assert.deepEqual(
    mounts.map((t) => [t.car, t.slot, t.gun]),
    stats(s).turrets.map((t) => [t.car, t.slot, t.gun]),
  )
  assert.deepEqual(mounts.filter((t) => t.slot === -2).map((t) => t.car).sort(), ['carrier', 'silo'])
  await snap('win')
  await go('Return')
  await go('Garage')
  await wait('s.tab==="garage"&&!s.dialog')
  assert.deepEqual((await state()).profile.cars, s.cars)
  await select('[data-f=goals]')
  await select('[data-f=goal][data-id=ark]')
  assert((await state()).profile.claimed.includes('ark'))
  assert.equal(await p.locator('[data-f=goal][data-id=ark]').count(), 0)
  await select('.fDialogTop [data-f=close]')
  await select('[data-f=tab][data-id=fight]')
  await select('[data-f=tactics]')
  await select('[data-f=report]')
  for (const car of ['silo', 'carrier']) {
    await select(`[data-f=seeGun][data-car=${car}][data-id="-2"]`)
    await wait('s.dialog==="pick"')
    assert((await p.locator('#fModal').innerText()).includes(car === 'carrier' ? '无人机技师' : '弹道手'))
    await select('.fDialogTop [data-f=back]')
  }
  await select('.fDialogTop [data-f=close]')
  assert.deepEqual(errors, [])
  console.log(
    'PASS 8 vs 12 cars, 10 viewports, real swipes, three phases, chassis restored ·',
    final.hunt.result.time,
    's',
  )
} catch (error) {
  console.error(errors)
  await snap('failure').catch(() => {})
  throw error
} finally {
  await browser.close()
}
