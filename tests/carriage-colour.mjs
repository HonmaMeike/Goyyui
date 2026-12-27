// Run with --touch to exercise the compact range and its touch targets as well.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { clearStage, newFleet } from '../src/fleetState.js'
import { catchUp } from '../src/fleetPilot.js'
import { firstCircuit } from './journey-fixture.mjs'
import { upload } from './network-fixture.mjs'

const game = await play({ actionTimeout: 45000 })
const { p, ui, wait, select, state, touch, dir, errors, browser } = game
const stamp = Date.parse('2026-12-23T09:00:00Z')
const command = (key, id, from = '') =>
  select(from + '[data-f="' + key + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const dialog = (key, id) => command(key, id, '#fModal[open] ')
const close = () => select('#fModal .fDialogTop [data-f="close"]')
const shot = async (name) => {
  await p.screenshot({
    path: dir + '/carriage-' + (touch ? 'touch-' : 'desk-') + name + '.jpg',
    quality: 93,
    animations: 'disabled',
    timeout: 60000,
  })
  console.log(name)
}

async function ink(selector) {
  const { count, light } = await p.locator(selector).evaluateAll((nodes) => {
    const luma = (rgb) => rgb.reduce((sum, x, i) => {
      const v = x / 255
      return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    }, 0)
    const visible = nodes.filter((el) => el.getClientRects().length && el.textContent.trim())
    const light = visible.filter((el) => {
      const rgb = getComputedStyle(el).color.match(/\d+/g).slice(0, 3).map(Number)
      return (luma([255, 230, 182]) + 0.05) / (luma(rgb) + 0.05) < 4.5
    })
    return { count: visible.length, light: light.map((el) => el.textContent.trim().slice(0, 30)) }
  })
  assert.ok(count, selector)
  assert.deepEqual(light, [], selector)
}

try {
  await p.clock.setFixedTime(new Date(stamp))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await ui('fleet')
  await command('pause')
  await command('pilot')
  await dialog('order', 'on')
  await dialog('pilotTab', 'supply')
  await shot('supply')
  await close()
  await command('home')
  await p.clock.setFixedTime(new Date(stamp + 50 * 60000))
  await ui('fleet')
  await wait('s.dialog==="idle"', 40000)
  await shot('idle')
  await ink('.rrLog strong, .rrLog small, .rrLog .pPay b')
  await dialog('pilot', 'report')
  await shot('analysis')
  await ink('.rrLog > strong, .pLoss p, .pTotals > small')
  await close()
  await command('tab', 'garage')
  await command('car', 'zenith')
  await ink('.fNewCar > small')
  await command('car', 'guard')
  await command('combos')
  await ink('#fModal .ct-pairs :is(summary, b, small)')
  await shot('couplers')
  await close()
  await command('formations')
  await dialog('inspectPlan', 1)
  await dialog('recordPlan')
  await ink('#fModal .fSpec span')
  await shot('save')
  await close()
  await command('range')
  if (touch) await p.setViewportSize({ width: 320, height: 568 })
  await command('range', 'gauss')
  await command('trialMod', 2)
  await wait('s.range?.mod===2 && s.range.hits>0', 45000)
  await shot('range')
  assert.ok(await p.locator('.fRange .fFocus').evaluate((el) => el.clientHeight > 82))
  const blocked = await p.locator('.fRange button').evaluateAll((buttons) => buttons.filter((b) => {
    const r = b.getBoundingClientRect()
    return !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  }).map((b) => b.textContent))
  assert.deepEqual(blocked, [])
  if (touch) await p.setViewportSize({ width: 390, height: 844 })
  await command('returnBattle')
  await upload(game, firstCircuit(stamp + 50 * 60000))
  await command('tab', 'cabin')
  await command('dmOpen')
  await dialog('dmPeople')
  await shot('dorm')
  await dialog('dmCancel')
  await command('cabinet')
  await shot('cabinet')
  await close()
  for (const [id, kind] of ['signal', 'cable', 'pipe'].entries()) {
    await command('episodes')
    if (!id) {
      await shot('album')
      await ink('.vChapter :is(b, small, em)')
    }
    await dialog('episodeDetail', id)
    await dialog('readChapter')
    for (let i = 0; i < 6 && !(await state()).activity; i++) await dialog('pageStory', 'next')
    const task = (await state()).activity
    assert.equal(task.type, kind)
    await shot(kind)
    if (!id) {
      await ink('.vNotes span, .vLamps b, .vLamps kbd')
      for (const n of task.sequence) await dialog('taskTap', n)
      assert.ok((await state()).activity.won)
      await dialog('pageStory', 'solved')
      await dialog('choice', 1)
      await dialog('pageStory', 'next')
      await dialog('pageStory', 'finish')
      await shot('souvenir')
    }
    await close()
  }
  // Exercise the other illustrated report in the station host.
  if (!touch) {
    const weak = newFleet(stamp + 45 * 60000)
    for (let i = 0; i < 4; i++) clearStage(weak)
    weak.pilot.on = true
    assert.equal(catchUp(weak, stamp + 50 * 60000).report.losses, 1)
    await upload(game, weak)
    await command('home')
    await wait('s.depot?.view?.draws>0', 90000)
    await ui('settings')
    await command('pilot', 'report', '#sheet ')
    await shot('station-loss')
    await ink('#sheet .rrRain > strong, #sheet .rrRain small')
  }
  assert.deepEqual(errors, [])
  console.log('PASS carriage colours, pointer targets and all three story games')
} finally {
  await browser.close()
}
