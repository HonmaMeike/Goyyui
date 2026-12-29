import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { resizeGame } from './storm-sizes.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { newFleet } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import { trained, readyAt, startedAt, firstEclipse } from './infinity-fixture.mjs'
const { p, state, touch, browser, dir, errors } = await play({ actionTimeout: 40000 })
const big = process.argv.includes('--ten')
const duel = process.argv.includes('--boss')
const s = big ? readyAt(17, trained()) : duel ? firstEclipse() : newFleet(startedAt)
const home = touch ? { width: 390, height: 844 } : { width: 1280, height: 760 }
const url = 'http://127.0.0.1/?inspect'
s.infinity.speed = 3
const key = 'goyyui.rail.fleet.progress'
const local = async () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)).run.data, key)
const step = async (ms = 124) => {
  await p.clock.fastForward(ms)
  assert.deepEqual(errors, [])
}
const snap = async (name) => {
  const { width, height } = p.viewportSize()
  await p.screenshot({
    path: dir + '/endless-' + name + '-' + width + 'x' + height + '.jpg',
    quality: 96,
    timeout: 60000,
  })
}
async function until(f, n = 180) {
  let g
  for (let i = 0; i < n; i++) {
    await step()
    g = await state()
    if (f(g)) return g
  }
  throw Error([f, g.phase, g.time, g.wave, g.issue, g.living].join(' '))
}
async function at(x, y) {
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
  await step(32)
}
async function press(selector) {
  const pt = await p
    .locator(selector + ':visible')
    .first()
    .evaluate((el) => {
      el.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      const b = el.getBoundingClientRect(),
        x = b.x + b.width / 2,
        y = b.y + b.height / 2
      return !el.disabled && el.contains(document.elementFromPoint(x, y)) ? [x, y] : null
    })
  assert(pt, 'unreachable ' + selector)
  await at(...pt)
}
const st = (id) => press('[data-ui="st-' + id + '"]')
const ix = (id) => press('[data-ix="' + id + '"]')
async function layout() {
  const bad = await p.evaluate(() => {
    const failed = []
    for (const b of document.querySelectorAll('.ixRoot button,.tdTabs button,.ixBrief button')) {
      const r = b.getBoundingClientRect()
      if (!r.width || !r.height || getComputedStyle(b).visibility === 'hidden' || b.closest('[inert]'))
        continue
      if (r.x < -1 || r.right > innerWidth + 1 || r.height < 30 || b.scrollWidth > b.clientWidth + 3)
        failed.push([b.dataset.ix || b.dataset.ui, r.x, r.width, r.height, b.scrollWidth - b.clientWidth])
    }
    return failed
  })
  assert.deepEqual(bad, [], JSON.stringify(p.viewportSize()))
}
async function sizes(name) {
  if (!touch || big) return layout()
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
    [412, 915],
    [768, 1024],
    [390, 844],
  ]) {
    await resizeGame(p, { width, height }, 28)
    await layout()
    if (width === 320 || width === 844) await snap(name)
  }
}
async function load() {
  await p.goto(url, { timeout: 90000 })
  await p.evaluate(() => document.fonts.ready)
  await until((g) => g.depot?.view?.draws)
}
async function launch(first = false) {
  if (touch) await st('tide')
  else await p.keyboard.press('v')
  await step()
  assert.equal((await state()).depot.sheet, 'tide')
  if (touch) await st('tideTab4')
  else await p.keyboard.press('i')
  await step()
  if (first) {
    await snap('dispatch')
    await sizes('dispatch')
  }
  await st('tideEndless')
  await until((g) => g.infinity)
  await layout()
}
async function testRun() {
  const before = await local()
  assert.equal(before.infinity.run.cleared, 0)
  await ix('speed')
  assert.equal((await state()).speed, 1)
  await ix('speed')
  await ix('speed')
  if (touch) await ix('horn')
  else {
    await p.keyboard.press('v')
    await step(36)
  }
  assert.equal((await state()).tide.horns, 1)
  await ix('assist')
  const g = await until((g) => g.living > 12 && g.targets.length)
  const pick = g.targets.find(
    (t) => t.x > 50 && t.x < home.width - 110 && t.y > 145 && t.y < home.height - 172,
  )
  if (pick) {
    await at(pick.x, pick.y)
    assert((await state()).focus > 0)
  }
  await snap('horn')
  await ix('pulse')
  await until((g) => g.cooldown.pulse > 0)
  await ix('assist')
  if (touch) await ix('pause')
  else {
    await p.keyboard.press('Escape')
    await step()
  }
  const paused = await state()
  await sizes('paused')
  await step(1800)
  assert.equal((await state()).time, paused.time)
  assert.equal(paused.phase, 'pause')
  await snap('paused')
  await ix('station')
  assert((await state()).depot)
  assert.deepEqual((await local()).infinity.run, before.infinity.run)
  await load()
  await launch()
  assert.equal((await state()).tide.horns, 0)
  await ix('horn')
  await until((g) => g.phase === 'draft')
  await snap('cards')
  await sizes('cards')
  const held = await local()
  assert(held.infinity.run.draft)
  assert(held.infinity.run.kills >= 100)
  assert.equal(held.coins, s.coins)
  const offers = (await state()).choices
  await ix('station')
  await load()
  await launch()
  assert.deepEqual((await state()).choices, offers)
  if (touch) await ix('pick' + offers[0])
  else {
    await p.keyboard.press('1')
    await step()
  }
  const next = await state()
  assert.equal(next.wave, 2)
  assert.equal(next.pending.picks[offers[0]], 1)
  await ix('auto')
  await until((g) => g.phase === 'draft')
  assert((await state()).auto)
  await step(3000)
  await ix('auto')
  await step(4200)
  assert.equal((await state()).phase, 'draft')
  await ix('retreat')
  const end = await local()
  assert(validFleet(end))
  assert.equal(end.infinity.runs, 1)
  assert.equal(end.infinity.run, null)
  assert.equal(end.infinity.last.cleared, 2)
  assert.equal(end.infinity.last.stars, 10)
  assert.equal(end.kills, s.kills + end.infinity.last.kills)
  assert.equal(end.coins, s.coins + end.infinity.last.coins)
  for (const k of ['tide', 'network', 'cars', 'line', 'pilot', 'stage', 'best', 'speed'])
    assert.deepEqual(end[k], s[k], k)
  await snap('receipt')
  await sizes('receipt')
  await ix('again')
  assert.equal((await state()).wave, 1)
  await ix('pause')
  await ix('station')
  const atStation = await local()
  assert.equal(atStation.coins, end.coins)
  assert.equal(atStation.infinity.runs, 1)
}
async function boss() {
  await until((g) => g.eclipse?.age >= 1.55)
  await ix('speed')
  await ix('assist')
  await snap('eclipse')
  await ix('aim')
  let g = await until((g) => g.eclipse?.attack)
  assert.equal(g.focus, g.eclipse.id)
  await sizes('telegraph')
  await until((g) => g.eclipse?.attack?.left < 1.67)
  await snap('telegraph')
  await ix('pulse')
  g = await state()
  assert(g.eclipse.stun > 0)
  assert.equal(g.eclipse.attack, null)
  await step()
  await snap('counter')
  await ix('assist')
  await ix('speed')
  await ix('speed')
  await until((g) => g.eclipse.dead)
  await step(100)
  await snap('collapse')
  await until((g) => g.phase === 'draft')
  const r = (await local()).infinity.run
  assert.equal(r.cleared, 5)
  assert.equal(r.loose, 0)
  assert(r.bank > s.infinity.run.loose)
  await ix('retreat')
  assert.equal((await local()).infinity.last.coins, r.bank)
}
async function ten() {
  assert(s.infinity.run.kills < 10000)
  await ix('horn')
  await until((g) => g.living >= 30)
  await snap('swarm')
  const g = await until((g) => g.pending.kills + g.tide.kills >= 10000)
  assert.equal(g.wave, 17)
  assert(await p.locator('.ixCelebrate').isVisible())
  for (let i = 0; i < 5; i++) await step(100)
  await snap('ten')
  await until((g) => g.phase === 'draft')
  await ix('retreat')
  const after = await local()
  assert(after.infinity.bestKills >= 10000)
  assert.equal(after.infinity.last.first, 6)
  assert(validFleet(after))
  await snap('record')
}
try {
  await p.setViewportSize(home)
  await p.clock.install({ time: new Date(startedAt - 3000) })
  await p.clock.pauseAt(new Date(startedAt))
  await p.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
    },
    { key, raw: archiveFleet(s) },
  )
  await load()
  await launch(!duel && !big)
  if (duel) await boss()
  else if (big) await ten()
  else await testRun()
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline endless',
    touch ? 'touch' : 'keyboard',
    duel ? 'boss' : big ? '10k' : 'run, resume, payout',
  )
} catch (error) {
  await snap('failure-' + (duel ? 'boss' : big ? 'ten' : 'run')).catch(() => {})
  console.error(errors.slice(-2))
  throw error
} finally {
  await browser.close()
}
