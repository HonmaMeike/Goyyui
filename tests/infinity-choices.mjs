import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newFleet } from '../src/fleetState.js'
import { startedAt } from './infinity-fixture.mjs'
import { intermission, field } from './infinity-field.mjs'
import { recommend } from '../src/infinity/run.js'
import { bestSide, destinations, encounter } from '../src/infinity/signals.js'
import { validFleet } from '../src/fleetSave.js'
const h = await field()
const {
  p,
  shot,
  state,
  ix,
  step,
  browser,
  load,
  raw,
  errors,
  touch,
  until,
  advanceFrames,
  sizes,
  checkLayout,
} = h
async function manual() {
  const s = intermission(3)
  s.infinity.speed = 3
  const first = await load(s)
  assert.equal(first.phase, 'junction')
  await advanceFrames(10)
  await sizes('junction')
  const options = destinations(s.infinity.run)
  const cold = options.find((d) => d.id === 'ice')
  await p.locator('[data-ix-policy]').selectOption('frost')
  await step()
  assert.equal((await raw()).infinity.policy, 'frost')
  assert.equal(bestSide(s.infinity.run, 'frost'), cold.side)
  await ix('station')
  const resumed = await load()
  assert.equal(resumed.phase, 'junction')
  assert.deepEqual(resumed.junction.routes, first.junction.routes)
  await advanceFrames(10)
  if (touch) await ix(cold.side === -1 ? 'left' : 'right')
  else await p.keyboard.press(cold.side === -1 ? 'ArrowLeft' : 'ArrowRight')
  await until((g) => g.phase === 'switching')
  let g = await until((g) => g.junction?.time > 1.06)
  assert.equal(g.route, 'ice')
  assert.equal(g.time, 0)
  await shot('turn')
  await checkLayout()
  if (touch) await ix('skip')
  g = await until((g) => g.phase === 'draft')
  assert.equal(g.pending.fate.route, 'ice')
  assert(!g.living)
  assert(validFleet(await raw()))
  await sizes('hand')
  const offer = g.choices,
    before = await raw()
  await ix('report')
  await sizes('cars')
  for (const tag of ['guns', 'crew', 'tactics']) {
    await ix('log-' + tag)
    assert.equal((await state()).report, tag)
    await shot(tag)
    await checkLayout()
  }
  await ix('back')
  assert.deepEqual((await raw()).infinity, before.infinity)
  await ix('station')
  g = await load()
  assert.equal(g.phase, 'draft')
  assert.deepEqual(g.choices, offer)
  const value = recommend(g.pending, g.policy)
  await ix('pick' + value)
  await until((g) => g.phase === 'run' && g.damage.total > 0 && g.living)
  await ix('pause')
  await sizes('pause')
  await ix('manual')
  assert.equal((await state()).report, 'tactics')
  await ix('log-guns')
  const live = await state()
  assert(live.damage.total > 0)
  if (touch) await ix('back')
  else await p.keyboard.press('Escape')
  await step()
  assert.equal((await state()).phase, 'pause')
  await ix('resume')
  await until((g) => g.phase === 'draft')
  await ix('retreat')
  await until((g) => g.phase === 'result')
  const paid = await raw()
  assert(validFleet(paid))
  assert.equal(paid.infinity.last.fate.route, 'ice')
  assert.equal(paid.infinity.last.cleared, 4)
  assert(paid.infinity.last.fate.damage.total > before.infinity.run.fate.damage.total)
  await ix('report')
  await ix('log-crew')
  await checkLayout()
  await ix('back')
  assert.equal((await state()).phase, 'result')
  await ix('station')
  assert.deepEqual((await raw()).infinity, paid.infinity)
}
async function events() {
  for (const wave of [6, 11, 16]) {
    const s = intermission(wave)
    s.infinity.speed = 3
    const held = await load(s)
    assert.equal(held.phase, 'incident')
    const ev = encounter(held.pending)
    if (wave === 6) await sizes(ev.id)
    else await shot(ev.id)
    if (wave === 6) {
      await ix('auto')
      assert((await state()).countdown > 6)
      await ix('station')
      const back = await load()
      assert.equal(back.phase, 'incident')
      assert.equal(back.countdown, 0)
      assert.deepEqual(back.pending, held.pending)
      await ix('auto')
    }
    const before = await raw()
    await ix('answer1')
    const after = await raw()
    assert(validFleet(after))
    assert.equal(after.coins, before.coins)
    assert.equal(after.infinity.run.fate.visit, wave)
    assert.equal(after.infinity.run.fate.answer, 1)
    assert.equal((await state()).phase, 'draft')
    await ix('station')
    const back = await load()
    assert.deepEqual(back.pending, after.infinity.run)
    assert.equal(back.phase, 'draft')
    if (wave === 6) {
      const card = recommend(back.pending, back.policy)
      await ix('pick' + card)
      const crowd = await until((g) => g.time >= 6)
      assert(crowd.horde && crowd.tide.total >= 2000 && crowd.living <= 220)
      assert.match(await p.locator('#ixKind').textContent(), /^(巨潮|救援) 1\/[4-9]$/)
      await checkLayout()
      await shot('horde')
      await ix('pause')
      await ix('station')
    } else {
      await ix('retreat')
      assert.equal((await state()).phase, 'result')
      assert(validFleet(await raw()))
      await ix('station')
    }
  }
}
async function automatic() {
  const s = intermission(8)
  s.infinity.speed = 3
  const before = await load(s)
  await p.locator('[data-ix-policy]').selectOption('loot')
  await ix('auto')
  assert((await state()).countdown > 6)
  const expected = before.junction.routes[bestSide(before.pending, 'loot') < 0 ? 0 : 1]
  const switching = await until((g) => g.phase === 'switching')
  assert.equal(switching.route, expected)
  const draft = await until((g) => g.phase === 'draft')
  assert(draft.countdown > 4)
  assert.equal(draft.pending.cleared, 8)
  const started = await until((g) => g.phase === 'run')
  assert.equal(started.wave, 9)
  assert.equal(started.pending.fate.route, expected)
  await ix('pause')
  await step()
  const paused = await state()
  await step(5000)
  assert.equal((await state()).time, paused.time)
  assert(validFleet(await raw()))
}
async function fusion() {
  const start = intermission(2, newFleet(startedAt))
  const held = await load(start)
  assert.equal(held.phase, 'draft')
  assert.equal(recommend(held.pending, held.policy), 7)
  assert.match(await p.locator('.ixRare').innerText(), /灭世陨星/)
  await sizes('fusion')
  await ix('pick7')
  await step(100)
  assert.equal((await state()).fusions.star, 1)
  assert.match(await p.locator('.ixEvolve').innerText(), /灭世陨星/)
  await advanceFrames(9)
  await shot('bond')
  await checkLayout()
  await until((g) => g.time > 4.35)
  await shot('meteor')
  await ix('pause')
  await ix('manual')
  await sizes('formula')
  await ix('back')
  await ix('station')
  const back = await load()
  assert.equal(back.fusions.star, 1)
  assert.equal(back.wave, 3)
}
async function suspend() {
  const hidden = (value) =>
    p.evaluate((flag) => {
      if (flag) Object.defineProperty(document, 'hidden', { value: true, configurable: true })
      else delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    }, value)
  const start = intermission(3)
  const first = await load(start)
  await ix('auto')
  assert((await state()).countdown > 6)
  await hidden(true)
  await step(10000)
  assert((await state()).suspended)
  await hidden(false)
  await advanceFrames(65)
  const back = await state()
  assert(!back.suspended)
  assert.equal(back.countdown, 0)
  assert.deepEqual(back.pending, first.pending)
  await ix('right')
  const turn = await until((g) => g.phase === 'switching' && g.junction?.time > 0.38)
  await hidden(true)
  await step(5000)
  assert.deepEqual((await state()).junction, turn.junction)
  assert((await state()).suspended)
  await hidden(false)
  const draft = await until((g) => g.phase === 'draft')
  assert.equal(draft.countdown, 0)
  assert.equal(draft.pending.fate.route, first.junction.routes[1])
  const again = await load()
  assert.equal(again.phase, 'draft')
  assert.deepEqual(again.pending, draft.pending)
  assert.deepEqual(again.choices, draft.choices)
  await ix('station')
}
async function imported() {
  const original = readFileSync(new URL('./fixtures/rail-fleet-1.7.0.json', import.meta.url), 'utf8')
  const a = JSON.parse(original).run.data
  const g = await load(original)
  assert.equal(g.phase, 'draft')
  assert.equal(g.speed, a.infinity.speed)
  assert(g.auto)
  assert.equal(g.countdown, 0)
  assert.equal(g.pending.bank, 820)
  assert.equal(g.pending.loose, 368)
  assert.deepEqual(g.choices, [6, 11, 10])
  // A read without a change keeps the original file intact until the player acts.
  assert.deepEqual(await raw(), a)
  await shot('migration')
  await advanceFrames(49)
  assert.deepEqual((await state()).pending, g.pending)
  await ix('station')
  const restored = await load()
  assert.deepEqual(restored.pending, g.pending)
  await ix('retreat')
  const paid = await raw()
  assert.equal(paid.format, 18)
  assert.equal(paid.coins, a.coins + 1188)
  assert.equal(paid.infinity.runs, a.infinity.runs + 1)
  assert.equal(paid.infinity.run, null)
  assert(validFleet(paid))
  await ix('station')
  assert.equal((await raw()).coins, paid.coins)
}
try {
  if (process.argv.includes('--fusion')) await fusion()
  else if (process.argv.includes('--legacy')) await imported()
  else if (process.argv.includes('--suspend')) await suspend()
  else if (process.argv.includes('--events')) await events()
  else if (process.argv.includes('--auto')) await automatic()
  else await manual()
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    touch ? 'touch' : 'keyboard',
    process.argv.slice(2).join(' ') || 'junction, real turn, report, resume, settle',
  )
} catch (e) {
  await shot('failure').catch(() => {})
  console.error(errors.slice(-2))
  throw e
} finally {
  await browser.close()
}
