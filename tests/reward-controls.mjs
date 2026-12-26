// UI contract checks only. The offline failure endpoint has no ad, view,
// earning or receipt capabilities. Real callbacks need android-rewarded.mjs.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'

const { p, state, wait, ui, key, browser, select, dir, errors, touch } = await play()
const cmd = (name, id) => select('[data-f="' + name + '"]' + (id ? '[data-id="' + id + '"]' : ''))
const back = () => p.evaluate(() => window.railBack())
const snap = (name) => p.screenshot({ path: dir + '/controls-' + name + '.png' })
const count = () => p.evaluate(() => window.privacyChecks.length)
const modal = p.locator('#fModal')
const at = Date.parse('2026-12-22T11:40:00Z')
const advance = (n) => p.clock.setFixedTime(new Date(at + n))
const assertOffer = async (label) => {
  await wait('s.dialog === "supply"')
  assert((await modal.innerText()).includes(label + ' · 测试广告'))
  assert((await modal.innerText()).includes('广告已关闭'))
  assert.equal(await modal.locator('[data-f=adAction]').count(), 0)
  assert((await state()).paused)
  assert(validFleet((await state()).profile))
}
try {
  await p.addInitScript(() => {
    window.RailDevice = {}
    window.privacyChecks = []
    window.preparationChecks = []
    const placements = ['daily', 'offline', 'workshop', 'cabin', 'defeat']
    const info = {
      v: 1,
      test: true,
      placements,
      readyFor: [],
      state: 'off',
      reply: 0,
      allowed: false,
      book: { day: 0, total: 0, last: 0, counts: {}, times: {}, seen: {} },
    }
    // Exercise only unavailable UI states. This endpoint cannot create a
    // playable ad, trigger a display or generate a successful transaction.
    window.limitPlacements = (spots) => {
      info.placements = spots || placements
      window.railRewardChanged()
    }
    window.setFailureLabel = (state) => {
      if (!['off', 'empty', 'timeout', 'error', 'denied'].includes(state)) throw Error('Not a failure')
      Object.assign(info, { state, allowed: !['off', 'denied'].includes(state) })
      window.railRewardChanged()
    }
    window.RailRewards = {
      status: () => JSON.stringify(info),
      confirm() {
        throw Error('A failed request has no receipt')
      },
      perform() {
        const input = window.railRewardIntent()
        if (!input || window.railRewardIntent()) throw Error('Missing or reusable action')
        if (input.kind === 'prepare') {
          window.preparationChecks.push(input)
          Object.assign(info, { reply: input.seq, state: 'empty', hold: false })
          queueMicrotask(() => window.railRewardChanged())
          return
        }
        if (input.kind !== 'authorize') throw Error('Unexpected privacy action')
        window.privacyChecks.push(input)
        if (window.dropRequest) return
        Object.assign(info, { reply: input.seq, state: 'privacy', hold: true })
        window.railRewardChanged()
        window.unavailable = () => {
          Object.assign(info, { state: 'offline', hold: false })
          window.railRewardChanged()
        }
      },
    }
  })
  await advance(0)
  await p.goto('http://127.0.0.1/?inspect')
  await ui('fleet')
  await wait('s.fleet&&s.time>.1', 18000)
  await cmd('settings')
  await cmd('supply', 'daily')
  await assertOffer('每日补给箱')
  const unchanged = (await state()).profile
  for (const [status, text] of [
    ['empty', '暂时没有合适的视频'],
    ['timeout', '连接超时'],
    ['error', '视频暂不可用'],
    ['denied', '未获授权，广告已关闭'],
    ['off', '广告已关闭'],
  ]) {
    await p.evaluate((value) => window.setFailureLabel(value), status)
    assert((await modal.innerText()).includes(text))
    assert.equal(await modal.locator('[data-f=adAction][data-id=watch]').count(), 0)
    assert.equal(
      await modal.locator('[data-f=adAction][data-id=prepare]').count(),
      ['denied', 'off'].includes(status) ? 0 : 1,
    )
    assert(await modal.locator('[data-f=morning]').isEnabled())
    assert.deepEqual((await state()).profile, unchanged)
    assert.equal(await count(), 0)
  }
  // A real gesture passes only a placement name and a one-shot action.
  await p.evaluate(() => window.setFailureLabel('empty'))
  await p.evaluate(() => window.limitPlacements(['cabin']))
  assert.equal(await modal.locator('[data-f=adAction]').count(), 0)
  assert(await modal.locator('[data-f=morning]').isEnabled())
  await p.evaluate(() => window.limitPlacements())
  await modal.locator('[data-id=prepare]').evaluate((b) => b.click())
  assert.equal(await p.evaluate(() => window.preparationChecks.length), 0)
  await cmd('adAction', 'prepare')
  await wait('!s.adHold && !s.soundHeld')
  const attempts = await p.evaluate(() => window.preparationChecks)
  assert.equal(attempts.length, 1)
  assert.deepEqual(attempts[0], { seq: attempts[0].seq, kind: 'prepare', spot: 'daily' })
  assert.deepEqual((await state()).profile, unchanged)
  await p.evaluate(() => window.setFailureLabel('off'))
  await cmd('privacy')
  await modal.locator('[data-id=authorize]').evaluate((b) => b.click())
  assert.equal(await count(), 0, 'ignore scripted taps')
  await cmd('adAction', 'authorize')
  await wait('s.adHold && s.soundHeld')
  const before = await state()
  assert.equal(await count(), 1)
  const auth = await p.evaluate(() => window.privacyChecks[0])
  assert.deepEqual(auth, { seq: auth.seq, kind: 'authorize', spot: 'daily' })
  assert(auth.seq > attempts[0].seq)
  await key('Escape')
  await key('Enter')
  assert.equal(await back(), true)
  await advance(120000)
  await p.evaluate(() => {
    window.railSuspend(Date.now())
    window.railSave()
    window.railResume()
    window.railRewardChanged()
  })
  const held = await state()
  assert(held.adHold && held.soundHeld)
  assert.equal(held.dialog, 'privacy')
  assert.deepEqual(held.profile, before.profile)
  assert.equal(held.time, before.time)
  assert.equal(held.hp, before.hp)
  await p.evaluate(() => window.unavailable())
  await wait('!s.adHold && !s.soundHeld')
  const after = await state()
  assert.equal(after.profile.lastAt, at + 120000)
  for (const k of ['bank', 'ticketMs', 'coins', 'pilot', 'freight'])
    assert.deepEqual(after.profile[k], before.profile[k])
  assert.equal(after.time, before.time)
  assert.match(await modal.innerText(), /网络暂不可用/)
  await p.evaluate(() => (window.dropRequest = true))
  await cmd('adAction', 'authorize')
  await wait('s.adHold && s.soundHeld')
  await wait('!s.adHold && !s.soundHeld')
  assert.equal(await count(), 2)
  await cmd('close')
  await p.reload()
  await ui('fleet')
  await wait('s.fleet && s.time>.1')
  await cmd('tab', 'cabin')
  await cmd('supply', 'cabin')
  await assertOffer('车内福利')
  await snap('cabin')
  await cmd('toGarage')
  await cmd('car', 'engine')
  await cmd('gun', 0)
  await cmd('supply', 'workshop')
  await assertOffer('工坊急件')
  await snap('workshop')
  await cmd('close')
  await cmd('settings')
  await select('#fModal [data-f=home]')
  await advance(720000)
  await ui('fleet')
  await wait('s.fleet&&s.dialog==="idle"')
  const free = (await state()).profile
  assert(free.freight.away.coins > 0)
  await cmd('supply', 'offline')
  await assertOffer('巡航加餐')
  await snap('offline')
  await p.evaluate(() => window.setFailureLabel('empty'))
  assert((await modal.innerText()).includes('暂时没有合适的视频'))
  await back()
  await cmd('collect')
  assert.equal((await state()).profile.coins, free.coins + Math.floor(free.bank))
  assert.equal((await state()).profile.freight.lastTx, '')
  await p.evaluate(() => window.setFailureLabel('off'))
  await cmd('idle')
  await cmd('supply', 'offline')
  await assertOffer('巡航加餐')
  await cmd('close')
  await cmd('settings')
  await select('#fModal [data-f=home]')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  await key('f')
  const station = await state()
  await key('Enter')
  if ((await state()).auto) await key('a')
  await wait('s.phase==="run"')
  assert.equal(await p.locator('[data-f=adAction]').count(), 0)
  await wait('s.panel==="over"', 100000)
  assert.equal((await state()).hp, 0)
  assert(await p.locator('[data-ui=retry]').isVisible())
  await snap('defeat')
  await ui('relief')
  await assertOffer('战后补给')
  assert((await state()).profile.freight.story)
  await snap('station')
  await cmd('retryStory')
  await wait('s.phase === "stop" && s.hp===125')
  const retry = await state()
  for (const k of ['stage', 'loot', 'scrap', 'seed', 'team']) assert.deepEqual(retry[k], station[k])
  assert.equal(await count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    touch ? 'touch' : 'keyboard and mouse',
    'five voluntary entries, gesture gate, offline privacy failure, hold, timeout and no-inventory UI, free collect and exact story retry',
  )
} catch (error) {
  await snap('error')
  console.error(
    errors.slice(-2),
    (await state()).dialog,
    (await modal.count()) ? (await modal.innerText()).slice(0, 320) : '',
  )
  throw error
} finally {
  await browser.close()
}
