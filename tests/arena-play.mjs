import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { bossPay, freeRolls } from '../src/arena/league.js'
import { Contest } from '../src/arena/match.js'
import { validFleet } from '../src/fleetSave.js'

const { browser, p, state, ui, wait, select, key, touch, errors, dir } = await play({ actionTimeout: 45000 })
const url = 'http://127.0.0.1/?inspect'
const name = touch ? 'phone' : 'pc'
const ar = (k) => select('[data-ar="' + k + '"]')
const seen = async (id) => {
  await p.screenshot({
    path: dir + '/arena-' + name + '-' + id + '.jpg',
    quality: 94,
    animations: 'disabled',
    timeout: 70000,
  })
  const s = await state()
  assert(!s.issue)
  console.log(id, s.mode, s.phase, s.contest?.time, s.contest?.us.damage)
}
const fight = (expr) => wait("s.phase==='run'&&(" + expr + ')', 100000)
const saved = async () =>
  p.evaluate(() => JSON.parse(localStorage.getItem('goyyui.rail.fleet.progress')).run.data)
const dashboard = () => wait("s.arena&&s.phase==='lobby'", 54000)
const pressWhenReady = async (id) => {
  await p.waitForFunction((sel) => document.querySelector('[data-ar="' + sel + '"]:enabled'), id, {
    timeout: 60000,
  })
  await ar(id)
}
try {
  await p.goto(url, { timeout: 70000 })
  await ui('arena')
  await dashboard()
  const before = await state()
  assert.equal(before.mode, 'fair')
  const startCoins = before.coins
  assert.equal(before.pulls, 0)
  await seen('lobby')
  // A car opens the shared garage, not a second equipment picker. Change
  // the real train and check both lobbies read the same assignments.
  assert.deepEqual(
    before.plan.cars.map((c) => c.id),
    ['engine', 'guard', 'cargo'],
  )
  assert.equal(await p.locator('.ar-consist .ar-car').count(), 3)
  await ar('garage:guard')
  await wait("s.tab==='garage'&&s.profile")
  await seen('garage')
  await select('[data-f="returnBattle"]')
  await dashboard()
  assert.deepEqual((await state()).plan, before.plan)
  await ar('mode:peak')
  assert.deepEqual((await state()).plan, before.plan)
  await ar('home')
  await ui('boss')
  await dashboard()
  assert.equal((await state()).mode, 'boss')
  assert.deepEqual((await state()).plan, before.plan)
  await seen('foundry')
  if (!touch) {
    await ar('home')
    await ui('arena')
    await dashboard()
  }
  await ar('start')
  await seen('brief')
  const locked = await state()
  assert.equal(locked.contest.bot === null, touch)
  assert.equal(locked.standing.pending.mode, touch ? 'boss' : 'fair')
  assert.deepEqual(locked.standing.pending.convoy, before.plan)
  // A fresh train has one combat car. Neither the engine's main gun nor
  // the unarmed cargo car may contribute a turret to PvP or a boss fight.
  assert.deepEqual(locked.plan.cars.map((c) => c.mounts.length), [0, 1, 0])
  assert.deepEqual(locked.contest.us.mounted, ['guard-0'])
  assert.equal(locked.standing.serial, 1)
  await ar('engage')
  await fight('s.contest.time>.2')
  if (!touch) {
    await key('a')
    await fight('!s.contest.auto')
    await key('1')
    await fight('s.contest.us.locked&&s.contest.us.focus===0')
    await ar('release')
    await fight('!s.contest.us.locked')
    assert(!(await state()).contest.auto)
    await fight('!s.contest.us.cd')
    const n = (await state()).contest.us.shots
    await key('Space')
    await fight('s.contest.us.shots>' + n)
    await key('a')
    await fight('s.contest.auto')
    await key('h')
    await fight('s.scene.high')
    await key('h')
  } else {
    await ar('view')
    await fight('s.scene.high')
    await ar('view')
    await fight('s.contest.boss.remaining>0')
    await seen('warning')
    await pressWhenReady('boost')
    await fight('s.contest.boss.boost>0||s.contest.boss.miss>0')
  }
  await seen('battle')
  if (touch) await ar('pause')
  else await key('Escape')
  await wait("s.phase==='pause'")
  const mid = await state()
  assert(mid.contest.time > 0 && mid.contest.time < 60)
  assert(mid.contest.us.damage > 0)
  await seen('pause')
  await p.setViewportSize(touch ? { width: 844, height: 390 } : { width: 990, height: 606 })
  for (const id of ['ultra', 'cinema', 'sharp', 'lite']) {
    await ar('quality:' + id)
    assert.equal(await p.locator('.rigGraphics [aria-pressed=true]').getAttribute('data-id'), id)
    assert.equal((await state()).graphics.detail, id)
  }
  assert.equal((await state()).contest.time, mid.contest.time)
  await seen('rotated')
  await ar('home')
  await wait('!!s.depot', 43000)
  const checkpoint = await saved()
  assert(validFleet(checkpoint))
  assert.equal(checkpoint.arena.pending.tick, Math.round(mid.contest.time * 30))
  await p.reload({ timeout: 70000 })
  await p.waitForFunction(() => window.inspectGame)
  const resumeAt = touch ? 'boss' : 'arena'
  assert.match(await p.locator('[data-ui="' + resumeAt + '"]').innerText(), /续战/)
  await ui(resumeAt)
  await dashboard()
  assert.equal((await state()).mode, locked.mode)
  assert.equal(await p.locator('[data-ar^="garage:"]:enabled').count(), 0)
  assert.equal(await p.locator('.ar-consist [data-ar^="garage:"]:disabled').count(), 3)
  await ar('start')
  const ready = await state()
  assert.deepEqual(ready.contest, mid.contest)
  assert.deepEqual(ready.standing.pending, mid.standing.pending)
  const reference = new Contest(structuredClone(ready.standing.pending), ready.plan)
  reference.update(61)
  await ar('engage')
  await fight('s.contest.time>' + mid.contest.time)
  await seen('resumed')
  if (touch) await p.setViewportSize({ width: 390, height: 844 })
  await wait("s.phase==='result'", 900000)
  const done = await state()
  const end = done.contest.end
  assert.deepEqual(end, reference.end)
  assert.equal(done.standing.played, 1)
  assert.equal(done.standing.logs.length, 1)
  assert.equal(done.standing.pending, null)
  assert.equal(done.pulls, 1)
  if (touch) {
    assert.equal(end.outcome, 'time')
    assert(done.contest.drive.ultimates > 0 && done.contest.drive.bonus > 0)
    assert.equal(end.elapsed, 60)
    assert.equal(done.standing.best, end.damage)
    assert.equal(done.coins - startCoins, bossPay(end.damage, locked.standing.pending.level))
  } else {
    assert(['loss', 'win', 'draw'].includes(end.outcome))
    assert.equal(done.standing.fair[end.outcome], 1)
    assert.equal(done.coins, startCoins)
  }
  await seen('finish')
  await ar('prize')
  await ar('focus:6')
  await ar('recruit')
  await wait('s.pulls===0')
  await seen('prize')
  const prize = await saved()
  assert(validFleet(prize))
  assert.equal(freeRolls(prize.arena), 0)
  assert.equal(
    prize.arena.engines.reduce((n, k) => n + k, 0),
    2,
  )
  const fitted = prize.arena.engines.findIndex((count, id) => id > 0 && count)
  if (fitted >= 0) {
    await ar('fit:' + fitted)
    assert.equal((await state()).standing.owned.head, fitted)
  } else await ar('close')
  await ar('history')
  await seen('log')
  await ar('close')
  await ar('home')
  await p.reload({ timeout: 70000 })
  await ui('arena')
  await dashboard()
  const final = await state()
  assert.equal(final.standing.owned.head, Math.max(0, fitted))
  assert.equal(final.pulls, 0)
  assert.deepEqual(final.standing.logs, done.standing.logs)
  assert.equal(final.coins, done.coins)
  if (!touch) {
    // Give the score floor deterministic coverage, regardless of the AI
    // opponent or eventual winner of the full ranked match above.
    await ar('mode:peak')
    await ar('start')
    await ar('engage')
    await fight('s.contest.time>0')
    await ar('pause')
    await ar('retire')
    await ar('forfeit')
    await wait("s.phase==='result'")
    assert.match(await p.locator('.ar-total p').innerText(), /^0 分/)
    await seen('retreat')
    const after = await state()
    assert.equal(after.standing.peak.score, 0)
    assert.equal(after.standing.logs[0].delta, 0)
    assert.equal(after.standing.logs[0].outcome, 'retreat')
    assert.equal(after.standing.played, 1)
    assert.equal(after.pulls, 0)
    assert.equal(after.coins, done.coins)
    assert.deepEqual((await saved()).arena.logs, after.standing.logs)
    await ar('dock')
    await ar('history')
    assert.equal(await p.locator('.ar-entry b').first().innerText(), '0 分')
    await seen('history')
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS complete contest, AI, real input, frozen pause, rotation, deterministic replay, single settlement and draw',
    end.outcome,
    end.damage,
  )
} finally {
  if (errors.length) console.log(errors.slice(0, 3))
  await browser.close()
}
