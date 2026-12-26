// Manual input, automatic dispatch and a retained crew across all three
// combat views. Pause must block G. A second press cannot fire the skill.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { newFleet } from '../src/fleetState.js'
import { assignLead, offerGift, remember } from '../src/companions.js'
import { upload } from './network-fixture.mjs'
const h = await play({ actionTimeout: 45000 })
const { p, state, browser, dir, wait, key, ui, act, touch, select, errors } = h
const cmd = (name) => select('[data-f="' + name + '"]')
const snap = async (label) => p.screenshot({ path: dir + '/support-' + label + '.jpg', quality: 94 })
const tick = Date.UTC(2026, 11, 23, 9)
const train = newFleet(tick)
assert(offerGift(train, 0, 0))
assert(remember(train, 0, 1))
assert(assignLead(train, 0))
train.home.auto = process.argv.includes('--auto')
async function checkFit(where) {
  const before = p.viewportSize()
  for (const [width, height] of [
    [320, 568],
    [380, 460],
    [460, 320],
    [568, 320],
    [667, 375],
    [844, 390],
    [390, 844],
    [768, 1024],
    [1080, 660],
  ]) {
    await p.setViewportSize({ width, height })
    const faults = await p.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const btn = document.querySelector('#hud .cmAssist')
      const a = btn.getBoundingClientRect()
      const faults = []
      if (
        a.width < 30 ||
        a.height < 28 ||
        a.left < -1 ||
        a.top < -1 ||
        a.right > innerWidth + 1 ||
        a.bottom > innerHeight + 1
      )
        faults.push(['placement', a.toJSON()])
      const hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
      if (!btn.contains(hit) && !btn.disabled) faults.push(['covered', hit?.outerHTML.slice(0, 160)])
      for (const b of document.querySelectorAll('#hud button')) {
        if (
          b === btn ||
          !b.getClientRects().length ||
          (b.disabled && getComputedStyle(b).visibility === 'hidden')
        )
          continue
        const rect = b.getBoundingClientRect()
        if (
          Math.min(a.right, rect.right) - Math.max(a.left, rect.left) > 1 &&
          Math.min(a.bottom, rect.bottom) - Math.max(a.top, rect.top) > 1
        )
          faults.push(['overlap', b.className, b.dataset.f || b.dataset.act])
      }
      return faults
    })
    if (faults.length) {
      await snap(where + '-' + width)
      console.log(width, height, faults)
      issues.push([where, width, height, faults])
    }
  }
  await p.setViewportSize(before)
}
const issues = []
async function activate(mode) {
  await wait('s.' + mode + ' && !!document.querySelector("#hud .cmAssist:not([hidden])")', 35000)
  const ready = '.cmAssist:enabled'
  if (!train.home.auto) {
    await wait('!!document.querySelector("' + ready + '")', 55000)
    if (mode === 'hunt') {
      await cmd('htPause')
      await wait('s.paused && s.dialog==="htPause"')
      const time = (await state()).hunt.time
      await key('g')
      assert.equal((await state()).hunt.time, time)
      assert(!(await state()).hunt.assistCast)
      await key('p')
      await wait('!s.paused')
    }
    // The last target can die between a visible prompt and a real key
    // event. Wait for the next wave if that happened. An enabled but
    // unresponsive button must still fail the test on the first try.
    for (let i = 0; i < 4; i++) {
      await wait('!!document.querySelector("' + ready + '")', 55000)
      await (touch ? select(ready) : key('g'))
      if ((await state())[mode].assistCast) break
      assert.equal(await p.locator('#hud .cmAssist strong').textContent(), '待敌')
    }
  }
  await wait('s.' + mode + '.assistCast?.id===0', 60000)
  const first = (await state())[mode].assistCast
  assert(first.at >= 7)
  assert(first.damage >= 0)
  await p.waitForTimeout(240)
  await snap(mode)
  await key('g')
  assert.deepEqual((await state())[mode].assistCast, first)
  await wait('!!document.querySelector(".cmAssist:disabled.used")')
  await checkFit(mode)
  console.log(mode, first.id, first.at, first.damage)
}
try {
  await p.clock.setFixedTime(new Date(tick))
  await p.goto('http://127.0.0.1/?inspect')
  await wait('s.depot?.view?.draws > 0 || s.depot?.failed', 90000)
  await ui('homeCar')
  await upload(h, train)
  await p.reload()
  await ui('hunt')
  await cmd('htStart')
  await activate('hunt')
  await p.reload()
  await ui('start-rail')
  await wait('s.phase==="stop"&&!s.panel')
  for (let i = 0; i < 3; i++) await (touch ? select('[data-act^="loot"]') : key('f'))
  await act('depart')
  await wait('s.phase==="run"')
  await activate('train')
  await p.reload()
  await ui('homeCar')
  const s = await state()
  assert.equal(s.profile.home.lead, 0)
  assert.equal(s.profile.home.auto, train.home.auto)
  assert.deepEqual(issues, [])
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    train.home.auto ? 'automatic' : 'manual',
    'support in pursuit and campaign, retained after reload',
  )
} catch (error) {
  console.log(errors)
  await snap('fail').catch(() => {})
  throw error
} finally {
  await browser.close()
}
