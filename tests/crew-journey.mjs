import { expanded } from './catalog-fixture.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { journey } from './journey-ui.mjs'
import { firstCircuit } from './journey-fixture.mjs'
import { unlock } from './gear-fixture.mjs'
import { greetings, replies } from '../src/fleetGreetings.js'
import { dutyOf } from '../src/fleetState.js'
import { layout, reorder } from '../src/fleetFormations.js'

await journey(
  async ({
    p,
    cmd,
    key,
    touch,
    load,
    start,
    backup,
    send,
    stamp,
    advance,
    data,
    modal,
    state,
    wait,
    shot,
  }) => {
    const begin = await data()
    const cabin = () => (touch ? cmd('tab', 'cabin') : key('6'))
    const manage = async () => {
      if (!touch) return key('b')
      await cmd('tactics')
      await cmd('formations')
    }
    const text = () => p.locator('#vMeet p').textContent()
    const savePlan = async (id) => {
      await cmd('inspectPlan', id)
      await cmd('recordPlan', id)
      await cmd('confirmPlan')
      await modal('formations')
      assert.deepEqual((await data()).plans[id], layout(await data()))
    }
    await manage()
    await savePlan(0)
    await cmd('drill')
    const trial = await data()
    assert.equal(trial.wins, 0)
    assert.equal(trial.kills, begin.kills)
    assert.equal(trial.coins, begin.coins)
    assert.deepEqual(trial.cars, begin.cars)
    await cmd('applyPlan', 1)
    await savePlan(1)
    assert.notDeepEqual((await data()).cars, begin.cars)
    await cmd('applyPlan', -1)
    assert.deepEqual((await data()).cars, begin.cars)
    await cmd('close')
    await cabin()
    await wait('s.tab==="cabin"')
    await p.waitForTimeout(330)
    const seat = await p.locator('[data-f=visit][data-id="3"]').boundingBox()
    const floor = await p.locator('.vFloor').boundingBox()
    const x = seat.x + seat.width / 2,
      y = floor.y + floor.height * 0.49
    if (touch) await p.touchscreen.tap(x, y)
    else await p.mouse.click(x, y)
    assert.equal((await state()).guest, 3, 'tap on the actual character')
    await cmd('visit', 0)
    for (const i of [0, 1, 2]) {
      await cmd('room', i)
      await cmd('inviteGuest')
      await cmd('favorite', 0)
      await modal('')
      const s = await data()
      assert.equal(s.guests[i], 0)
      assert.equal((await state()).guest, 0)
      assert.equal(await text(), greetings[0])
      await cmd('rotateCab', -1)
      await p.waitForTimeout(380)
      await shot('room-' + i)
      await cmd('zoomCab')
      await p.waitForTimeout(420)
      await shot('close-' + i)
      await cmd('hangout')
      assert.equal(await text(), replies[0][i])
      const paid = await data()
      await cmd('chat')
      assert.equal(await text(), greetings[0])
      await cmd('chat')
      assert.equal(await text(), replies[0][i])
      assert.deepEqual(await data(), paid)
      await cmd('zoomCab')
    }
    const rewarded = await data()
    assert.equal(rewarded.visits[0], 7)
    assert.equal(rewarded.coins, begin.coins + 150)
    assert.equal(rewarded.medals, begin.medals + 1)
    assert.equal(rewarded.stars, begin.stars + 5)
    assert.deepEqual(rewarded.cars, begin.cars)
    await cmd('seekLetter', 0)
    await modal('seekLetter')
    await cmd('sendScout')
    assert.equal((await data()).trips[0].id, 0)
    assert(!dutyOf(await data(), 0))
    assert.equal(await p.locator('[data-f=visit][data-id="0"]').count(), 0)
    await cmd('inviteGuest')
    assert(await p.locator('[data-f=favorite][data-id="0"]').isDisabled())
    await cmd('close')
    await cmd('tab', 'fight')
    await manage()
    await cmd('applyPlan', 1)
    await modal('inspectPlan')
    assert.equal((await data()).trips.length, 1)
    await shot('reserved')
    await cmd('skipAway', 1)
    await modal('formations')
    assert(!dutyOf(await data(), 0))
    assert.equal((await data()).trips.length, 1)
    await cmd('close')
    await cabin()
    await cmd('episodes')
    await cmd('episodeDetail', 1)
    const counter = p.locator('.vWant [data-f=trips][data-id="0"]')
    assert.equal(await counter.textContent(), '00∶01∶00')
    await advance(30000)
    await wait('s.profile.lastAt===' + String(stamp + 30000))
    // An autosave can advance lastAt before the next cabin HUD refresh.
    // Wait for the displayed value and verify the exact elapsed time.
    await counter.filter({ hasText: /^00∶00∶30$/ }).waitFor({ state: 'visible', timeout: 10000 })
    await advance(60001)
    await cmd('meetScout', 0)
    await modal('letter')
    await cmd('back')
    await modal('episodeDetail')
    await cmd('letter', 0)
    await cmd('episodeDetail', 1)
    await cmd('back')
    await modal('episodes')
    await cmd('close')
    assert((await data()).mail.includes(0))
    await cmd('room', 2)
    assert.equal((await state()).guest, 0)
    await cmd('tab', 'fight')
    await manage()
    await cmd('applyPlan', 1)
    assert(dutyOf(await data(), 0))
    await cmd('applyPlan', 0)
    assert.deepEqual((await data()).cars, begin.cars)
    await cmd('inspectPlan', 1)
    await cmd('clearPlan', 1)
    await cmd('confirmPlan')
    assert.equal((await data()).plans[1], null)
    await cmd('close')
    const portable = await backup()
    const before = await data()
    function restored(profile) {
      // On opening a run, automatic fire resumes before the Pause click.
      // At most the vanguard can have gone down. Compare all stored loadout,
      // currencies, letter and visit fields exactly.
      assert(profile.kills >= before.kills && profile.kills - before.kills <= 4)
      assert.deepEqual({ ...profile, kills: before.kills }, before)
    }
    await p.reload()
    await start()
    const live = await data()
    restored(live)
    await cmd('settings')
    const forged = JSON.parse(portable)
    forged.run.data.charm = 15
    await send(JSON.stringify(forged))
    await p.locator('dialog .fToast').waitFor({ state: 'visible' })
    await modal('settings')
    assert.deepEqual(await data(), live)
    await cmd('close')
    const old = await readFile(new URL('./fixtures/rail-fleet-0.4.json', import.meta.url), 'utf8')
    const s = await load(old)
    assert.equal(s.format, 16)
    assert.deepEqual(s.mail, [2, 1, 0])
    assert.equal(s.trips[0].id, 4)
    assert.deepEqual(s.cars, expanded(JSON.parse(old).run.data).cars)
    await cabin()
    await cmd('episodes')
    await cmd('episodeDetail', 1)
    assert(await p.locator('[data-f=readChapter]').isEnabled())
    await cmd('close')
    restored(await load(portable))
    console.log('real 0.4 save imported, 3 cabins, stories, off-duty and rollback')
    const full = firstCircuit(stamp + 60001)
    // A staffed sky car can link both neighbours. The engine has no ordinary mounts.
    assert(unlock(full, 'car', 'arcCar'))
    assert(reorder(full, 'guard', 'volt'))
    assert.deepEqual(
      full.cars.slice(-3).map((c) => c.id),
      ['guard', 'sky', 'arcCar'],
    )
    await load(full)
    await cmd('tab', 'garage')
    await cmd('car', 'engine')
    assert.equal(await p.locator('[data-f="combos"]').count(), 0)
    await cmd('car', 'sky')
    await cmd('combos')
    await modal('combos')
    await shot('pairs')
    assert.equal(await p.locator('.fComboCards article[data-ready=true]').count(), 1)
    await cmd('fitPair', 2)
    await modal('')
    const linked = await data()
    assert.equal(linked.coins, full.coins)
    assert.deepEqual(linked.cars.slice(0, -1), full.cars.slice(0, -1))
    assert.notEqual(linked.cars.at(-1).mounts[0].op, null)
    const turrets = (await state()).kit.turrets
    assert.deepEqual(
      turrets
        .filter((t) => t.car === 'sky' && t.link)
        .map((t) => t.link)
        .sort(),
      ['arc', 'arc', 'burst', 'burst'],
    )
    assert(turrets.some((t) => t.car === 'arcCar' && t.link === 'arc'))
    await cmd('combos')
    assert.equal(await p.locator('.fComboCards article[data-ready=true]').count(), 2)
    await shot('two-pairs')
    await cmd('close')
    await cmd('undoFit')
    assert.deepEqual((await data()).cars, full.cars)
    await cabin()
    await cmd('room', 0)
    await cmd('inviteGuest')
    assert.equal(await p.locator('.vGuests button').count(), 80)
    await cmd('newGuests')
    await p.locator('#vFindGuest').fill('掌灯人')
    assert.equal(await p.locator('.vGuests button:visible').count(), 1)
    await cmd('favorite', 79)
    await cmd('zoomCab')
    await p.waitForTimeout(410)
    await shot('last-guest')
    assert.equal(await text(), greetings[79])
    await cmd('hangout')
    assert.equal(await text(), replies[79][0])
    assert.deepEqual((await data()).mail, full.mail)
    await cmd('inviteGuest')
    await p.locator('#vFindGuest').fill('朝歌')
    await cmd('newGuests')
    assert.equal(await p.locator('.vGuests button:visible').count(), 0)
    await cmd('close')
  },
)
