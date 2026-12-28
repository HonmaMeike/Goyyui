// Exercise physical taps and the P shortcut in a fresh offline browser.
// Use a deterministic first line. The manual train runs out of armour,
// while its automatic retry can finish the same assignment.
import assert from 'node:assert/strict'
import { newFleet } from '../src/fleetState.js'
import { archiveFleet } from './journey-fixture.mjs'
import { play } from './play.mjs'
import { resizeGame } from './storm-sizes.mjs'

if (!process.argv.includes('--touch')) process.argv.push('--touch')
const { p, dir, browser, state, errors } = await play({ actionTimeout: 45000 })
const profile = newFleet(1008800224)
profile.speed = 2
const key = 'goyyui.rail.fleet.progress'
const issues = []
const shot = (id) =>
  p.screenshot({
    path: dir + '/receipt-' + id + '.jpg',
    quality: 95,
    animations: 'disabled',
    timeout: 65000,
  })
async function step(ms = 120) {
  await p.clock.fastForward(ms)
  assert.deepEqual(errors, [])
}
async function until(test) {
  let s
  for (let i = 0; i < 630; i++) {
    await step()
    s = await state()
    if (test(s)) return s
  }
  assert.fail(
    JSON.stringify({ test: String(test), time: s.time, result: s.result, dialog: s.dialog, page: s.tab }),
  )
}
async function tap(selector, hold = false) {
  const el = p.locator(selector + ':visible').first()
  const point = await el.evaluate((e) => {
    e.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    const r = e.getBoundingClientRect()
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2
    return !e.disabled && e.contains(document.elementFromPoint(x, y)) ? [x, y] : null
  })
  assert(point, 'No touch target for ' + selector)
  if (hold) {
    // Release after the next ordinary HUD refresh. The action button
    // must survive while the readout changes beneath the same finger.
    const cdp = await p.context().newCDPSession(p)
    try {
      const [x, y] = point
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
      await step()
      await step()
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally {
      await cdp.detach()
    }
  } else await p.touchscreen.tap(...point)
  await step(46)
}
const command = (name) => tap('[data-f="' + name + '"]')
const station = (name) => tap('[data-ui="st-' + name + '"]')
const ready = async () => until((s) => s.depot?.view?.draws > 0)
const saved = async () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).run.data, key)
const alive = async () => until((s) => s.tide && !s.result && s.time > 0.5)
async function launch() {
  await station('tide')
  await station('tideGo')
  if ((await alive()).profile.line.auto) await tap('[data-f=ride][data-id=auto]')
}
async function finish(win) {
  const s = await until((s) => s.result?.tide)
  assert.equal(s.result.win, win)
  await step(160)
  assert(await p.locator('.tdReceipt').isVisible())
  // The overlay covers the pause button. P must leave the countdown
  // and the choices live, including when a result just replaced a fight.
  assert(await p.locator('[data-f=pause]').isDisabled())
  await p.keyboard.press('p')
  await step(46)
  assert.equal((await state()).paused, false, 'P suspended a receipt behind the overlay')
  assert.deepEqual(s.result.tide, (await saved()).tide.last)
  assert.equal(s.result.tide.stars, win ? 30 : 0)
  console.log(
    'settled',
    win ? 'win' : 'loss',
    s.result.tide.kills,
    'kills',
    s.result.tide.coins,
    'bonus coins',
  )
  return s.result.tide
}
async function sizes(label) {
  const button = await p.locator('[data-f=tideReplay]').elementHandle()
  const before = Number(await p.locator('.tdResume time').innerText())
  for (const [width, height] of [
    [320, 568],
    [380, 460],
    [460, 320],
    [568, 320],
    [844, 390],
    [1280, 720],
    [390, 844],
  ]) {
    await resizeGame(p, { width, height }, 55)
    const problem = await p.evaluate(() => {
      const notes = []
      const panel = document.querySelector('#fResult')
      const outer = panel.getBoundingClientRect()
      if (panel.scrollWidth > panel.clientWidth + 1 || panel.scrollHeight > panel.clientHeight + 2)
        notes.push(['scroll', panel.scrollWidth - panel.clientWidth, panel.scrollHeight - panel.clientHeight])
      const buttons = [...panel.querySelectorAll('button')]
      if (panel.querySelectorAll('.tdDecision button').length !== 3) notes.push(['missing decisions'])
      for (const el of buttons) {
        const r = el.getBoundingClientRect()
        const id = el.dataset.f
        if (r.x < 0 || r.y < outer.top - 1 || r.right > innerWidth + 1 || r.bottom > outer.bottom + 1)
          notes.push([id, 'edge', r.x, r.y, r.width, r.height, outer.bottom])
        if (el.disabled || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          notes.push([id, 'covered'])
        if (r.width < 32 || r.height < 32) notes.push([id, 'small', r.width, r.height])
        if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)
          notes.push([id, 'overflow'])
      }
      return notes
    })
    if (problem.length) {
      const entry = [label, width, height, problem]
      issues.push(entry)
      console.log('layout issue', JSON.stringify(entry))
    }
    await shot(label + '-' + width + 'x' + height)
  }
  for (let n = 0; n < 12; n++) await step()
  const after = Number(await p.locator('.tdResume time').innerText())
  assert(after < before)
  assert(await button.evaluate((b) => b.isConnected), 'Countdown replaced a live touch target')
}
async function ordinary(name, last) {
  const s = await until((s) => s.fleet && s.time > 0.25 && !s.result && !s.tide)
  await step(140)
  assert.equal(s.profile.tide.level, 0)
  assert.deepEqual(s.profile.tide.last, last)
  const leaked = await p
    .locator(
      '.tdReceipt:visible,.tdHorn:visible,.tdBoss:visible,.tdScore:visible,.tdAlert:visible,.tdMore:visible,.tdRestore:visible,.tdFight,.tdBattle,.tdQuiet,.tdOpen,.tdClean',
    )
    .count()
  assert.equal(leaked, 0)
  assert(await p.locator('.fTop').isVisible())
  assert(await p.locator('.fDock').isVisible())
  assert(await p.locator('[data-f=pause]').isEnabled())
  await p.keyboard.press('p')
  assert.equal((await state()).paused, true, 'P did not resume normal operation')
  await command('pause')
  assert.equal((await state()).paused, false)
  await tap('.tdEye')
  await tap('.tdRestore')
  await shot(name)
}
async function reloadLog(last) {
  const before = await saved()
  await p.reload({ timeout: 95000 })
  const home = await ready()
  assert.deepEqual(home.depot.tide.last, last)
  assert.deepEqual(home.depot.tide, before.tide)
  await station('tide')
  await station('tideTab3')
  const text = await p.locator('.tdLog').innerText()
  assert(text.includes(last.win ? '突破' : '撤退'))
  assert(text.includes('击破 ' + last.kills + ' 只'))
  await shot(last.win ? 'won-log' : 'lost-log')
  await station('close')
}
try {
  await p.clock.install({ time: new Date(profile.lastAt - 12000) })
  await p.clock.pauseAt(new Date(profile.lastAt))
  await p.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
    },
    { key, raw: archiveFleet(profile) },
  )
  await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
  await p.evaluate(() => document.fonts.ready)
  await ready()
  await launch()
  await finish(false)
  await sizes('defeat')
  await tap('.tdJourney [data-f=pilot]')
  await shot('report')
  await tap('.fDialogTop [data-f=close]')
  await resizeGame(p, { width: 568, height: 320 }, 32)
  await tap('[data-f=tideReplay]', true)
  assert.equal((await state()).result, null, 'The retry tap did not dismiss the receipt')
  await resizeGame(p, { width: 390, height: 844 }, 32)
  const retry = await alive()
  if (!retry.profile.line.auto) await tap('[data-f=ride][data-id=auto]')
  const win = await finish(true)
  await sizes('win')
  await resizeGame(p, { width: 844, height: 390 }, 32)
  await command('tideHome')
  await resizeGame(p, { width: 390, height: 844 }, 32)
  await ready()
  await reloadLog(win)
  await launch()
  const loss = await finish(false)
  await command('tideCruise')
  await ordinary('cruise', loss)
  await reloadLog(loss)
  await launch()
  const timeout = await finish(false)
  assert.match(await p.locator('.tdResume').innerText(), /普通行程/)
  await ordinary('automatic', timeout)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log(
    'PASS touch receipts, P guard, 7 sizes, report, replay, station, saved logs, normal and automatic departures',
  )
} catch (error) {
  await shot('failed').catch(() => {})
  throw error
} finally {
  await browser.close()
}
