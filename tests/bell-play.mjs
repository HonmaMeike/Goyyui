import assert from 'node:assert/strict'
import { harness } from './bell-client.mjs'
import { outfitForDeparture } from './gear-fixture.mjs'
import { lastLight, starter } from './bell-fixture.mjs'
import { rewardFor } from '../src/bell/catalog.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'

const touch = process.argv.includes('--touch')
const profile = touch ? outfitForDeparture(starter()) : lastLight
let original = touch ? profile : JSON.parse(lastLight).run.data
const h = await harness(profile)
const { step, shot, keyboard, command, station, state, data, until } = h
const press = (action, k) => (touch ? command(action) : keyboard(k))
// Verify the center of each choice is tappable where the two sides of
// the HUD footer leave a gap on short phones.
async function choose(action, k) {
  if (touch) await h.resize([847, 480])
  await press(action, k)
  if (touch) await h.resize(h.start)
}
const hit = (g, k) => g.bell.boss?.attack?.type === k
const toLeg = async (leg) => {
  const z = await until((g) => g.phase === 'run' && g.bell.leg === leg)
  assert.equal(z.issue, '')
  const s = await data()
  assert(validFleet(s))
  assert.equal(s.format, 19)
  assert.equal(s.bell.run.leg, leg)
  assert.equal(s.bell.saved, 0)
  assert.deepEqual(s.infinity, original.infinity)
  assert.equal(s.coins, original.coins)
  console.log('leg', leg, s.bell.run.hull, s.bell.run.log.kills)
}
await h.test(async () => {
  if (!touch) {
    // Upgrade just the mounts with the existing wallet, through the real
    // depot. Exercise the old-save migration before refitting for sea V.
    // A read alone leaves the v1.9 file byte-compatible until the first write.
    assert.deepEqual(await data(), original)
    const expected = new FleetSlot(null).parse(lastLight).value.run.data
    assert(commitUpgrade(expected, quoteUpgrade(expected, { scope: 'slots' })))
    assert(expected.coins < original.coins)
    await h.press('.st-controls [data-ui="st-work"]')
    await h.press('[data-ui="rapid"]')
    await h.press('[data-ui="rapid-slots"]')
    await h.press('[data-ui="rapid-apply"]')
    await station('close')
    original = await data()
    assert.equal(original.format, 19)
    assert(validFleet(original))
    assert.equal(original.coins, expected.coins)
    assert.deepEqual(original.cars, expected.cars)
    assert.deepEqual(original.infinity, expected.infinity)
  }
  await h.open()
  if (!touch) await keyboard('5')
  await station('bellConfig')
  await station('bellPlanall')
  await station('bellApply')
  await h.launch()
  await press('speed', 't')
  await toLeg(1)
  assert.equal((await state()).speed, 2)
  await until((g) => g.bell.active > 1)
  await shot('form')
  assert.equal((await state()).sound.track, 'harbor')
  await press('pause', 'p')
  assert.equal((await state()).phase, 'pause')
  await command('guide')
  const then = (await state()).time
  await step(1100)
  assert.equal((await state()).time, then)
  assert.equal((await state()).sound.playing, false)
  await command('back')
  await press('resume', 'p')
  assert.equal((await state()).phase, 'run')
  await until((g) => g.phase === 'passing')
  await command('hold')
  await step(3200)
  assert.equal((await state()).phase, 'pause')
  await command('next')
  await toLeg(2)
  let z = await until((g) => g.bell.choice)
  assert.equal(z.pace, 1)
  await shot('electricity')
  await choose('light', '2')
  const route = touch ? 'light' : 'gun'
  assert.equal((await data()).bell.run.route, route)
  assert.equal((await state()).pace, 2)
  await toLeg(3)
  z = await until((g) => g.bell.boarded >= 9)
  assert.equal(z.bell.anchor, 1)
  const berth = z.bell.meters
  await shot('quay')
  z = await until((g) => g.bell.horn)
  assert.equal(z.bell.boarded, 40)
  assert.equal(z.bell.meters, berth)
  await shot('last-call')
  await choose('horn', 'v')
  assert.equal((await state()).bell.goal, 60)
  z = await until((g) => g.bell.leaving)
  assert.equal(z.bell.boarded, 60)
  await until((g) => g.bell.anchor === 0)
  await toLeg(4)
  z = await until((g) => g.bell.calls > 0)
  assert.equal(z.bell.route, route)
  await shot('convoy')
  await toLeg(5)
  assert.equal((await data()).bell.run.boarded, 60)
  await press('assist', 'a')
  assert.equal((await state()).assist, false)
  await until((g) => hit(g, 'lance'))
  assert.equal((await state()).sound.track, 'leviathan')
  await until((g) => g.bell.boss.attack.left < 0.79)
  await press('drift', 'd')
  assert.equal((await state()).bell.boss.dodges, 1)
  await press('assist', 'a')
  await until((g) => hit(g, 'toll'))
  await shot('toll')
  await press('counter', 'q')
  assert.equal((await state()).bell.boss.attack, null)
  z = await until((g) => hit(g, 'echo'))
  await press('assist', 'a')
  await step(125)
  z = await state()
  const boss = z.bell.boss
  assert.equal(boss.shown, touch)
  assert.equal(z.bell.points.length, 3)
  const wrong = (boss.truth + 1) % 3
  await choose('echo' + wrong, String(wrong + 1))
  assert.equal((await state()).bell.boss.wrong, wrong)
  z = await until((g) => g.bell.boss.wrong === -1)
  await shot('echo')
  const truePoint = z.bell.points[boss.truth]
  assert(truePoint.visible)
  await h.tap(truePoint.x, truePoint.y)
  assert(!(await state()).bell.boss.mask, 'world-space core pick')
  await press('assist', 'a')
  await until((g) => hit(g, 'storm'))
  await shot('storm')
  await press('assist', 'a')
  await until((g) => g.bell.boss.attack.left <= 0.82)
  await press('drift', 'd')
  await press('assist', 'a')
  z = await until((g) => g.bell.boss.dead)
  assert.equal(z.phase, 'run')
  assert.equal((await data()).bell.saved, 0)
  z = await until((g) => g.phase === 'result')
  assert.equal(z.issue, '')
  const saved = await data()
  assert(validFleet(saved))
  const level = touch ? 1 : 5
  const prize = rewardFor(level, 60, true)
  for (const key of ['coins', 'stars']) assert.equal(saved[key], original[key] + prize[key])
  assert.equal(saved.freight.alloy, original.freight.alloy + prize.alloy)
  assert.deepEqual(saved.infinity, original.infinity)
  assert.deepEqual(saved.cars, original.cars)
  const last = saved.bell.last
  assert.equal(last.level, level)
  assert.equal(last.dodges, 2)
  assert.equal(last.errors, 1)
  assert.equal(last.route, route)
  assert.equal(last.boarded, 60)
  assert.equal(saved.bell.run, null)
  assert.equal(saved.bell.seals, touch ? 5 : 6)
  assert(last.log.kills > (touch ? 480 : 4200))
  for (let i = 0; i < 6; i++) await step()
  await shot('home')
  await command('report')
  await shot('ledger')
  for (const size of [
    [320, 568],
    [390, 844],
  ]) {
    await h.resize(size)
    assert(await h.p.locator('.brLayer').evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await h.resize(h.start)
  assert.equal((await state()).phase, 'details')
  await command('back')
  await command('station')
  await until((g) => g.depot?.view?.draws)
  await h.open()
  await station('bellBook')
  assert.equal(await h.p.locator('.brSeal.lit').count(), 2)
  await shot('log')
  await h.load()
  assert.deepEqual((await data()).bell, saved.bell)
  await h.open()
  await station('bellBook')
  await station('bellLedger')
  assert.equal(await h.p.locator('.brReview .brScores>div').count(), Object.keys(last.log.scores).length)
  await shot('review')
  console.log(
    'Returned to the platform',
    last.log.kills,
    'kills,',
    last.log.dealt,
    'dealt,',
    last.log.taken,
    'taken',
  )
})
