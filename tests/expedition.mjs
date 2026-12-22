// Real UI route. Accelerate only the wall clock while outside the expedition.
// No localStorage injection, no hidden console actions or manufactured victory.
import { play } from './play.mjs'
import { carIds, gunIds } from '../src/fleetCatalog.js'
import { hour, countCrew, posts } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import assert from 'node:assert/strict'
const { browser, p, dir, errors, ui, wait, key, state, select, touch } = await play()
const root = 'http://127.0.0.1/?inspect'
const shot = async (label) => {
  await p.screenshot({ path: dir + '/expedition-' + label + '.jpg', quality: 92, animations: 'disabled' })
}
const cmd = (name, id, from = '') =>
  select(from + '[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const armed = async () => {
  const { profile, kit, storage, warning } = await state()
  assert(validFleet(profile))
  assert.equal(warning, '')
  assert.equal(storage, '')
  assert.equal(kit.turrets.length, 28)
  assert.equal(profile.cars.length, 7)
  assert.equal(new Set(kit.turrets.map((t) => t.gun)).size, 8)
  assert.equal(posts(profile).filter((t) => t.person !== null).length, 35)
}
const route = async () => {
  await ui('fleet')
  await wait('s.targets.length>0&&s.time>.4')
  await key('c')
  await shot('duty')
  await cmd('inspectCar', 'cargo')
  await wait('s.car==="cargo"&&s.tab==="garage"')
  await cmd('tab', 'fight')
  await cmd('tactics')
  await cmd('duty')
  await cmd('speed')
  await wait('s.profile.best===1', 60000)
  await shot('first')
  await wait('s.stage===5&&s.time>4.5', 190000)
  await shot('boss')
  await wait('s.result&&!s.result.win', 45000)
  const loss = await state()
  assert.equal(loss.profile.best, 4)
  assert.equal(loss.profile.auto, false)
  assert.equal(loss.profile.stage, 4)
  await shot('failed')
  await wait('s.stage===4&&!s.result')
  await cmd('tab', 'draw')
  await cmd('gearTab', 'car')
  await cmd('gearFocus', 'guard')
  await cmd('gearPull', 10)
  await cmd('close')
  await cmd('gearTab', 'gun')
  await cmd('gearPull', 1)
  await cmd('close')
  const drawn = (await state()).profile.gear.log[0].id
  await cmd('tab', 'garage')
  for (const car of ['engine', 'guard']) {
    await cmd('car', car)
    if (car === 'engine') await cmd('expand', 2)
    else await select('[data-f="gearRise"][data-n="2"]')
    await cmd('gun', 1)
    await cmd('install', car === 'engine' ? drawn : 'rocket')
  }
  await cmd('car', 'forge')
  await cmd('staff')
  await cmd('tab', 'fight')
  await cmd('routes')
  await cmd('pioneer')
  await wait('s.stage===5&&s.time>4.3')
  const targets = (await state()).targets.filter(
    (e) => e.visible && e.y > 150 && e.y < 480 && e.x > 32 && e.x < 1048,
  )
  if (targets.length) await p.mouse.click(targets.at(-1).x, targets.at(-1).y)
  await wait('s.targets.length>0')
  await key('q')
  await wait('s.cool.pulse>1', 3000)
  await shot('pulse')
  await wait('s.result', 42000)
  assert.equal((await state()).result.win, true)
  await wait('s.stage===6&&s.time>.7')
  await shot('next')
  await cmd('routes')
  await cmd('less')
  await cmd('travel', 5)
  await wait('s.stage===5&&!s.profile.auto')
  await wait('s.result', 53000)
  assert.equal((await state()).result.reward.stars, 0)
  console.log(
    'PASS automatic progression, loss, unattended farming, garage recovery, Q and repeated boss award',
  )
}
const maximum = async (start) => {
  await ui('fleet')
  await cmd('tactics')
  await cmd('push')
  await cmd('pilot', undefined, '.vWayTools ')
  await cmd('order', 'on')
  await cmd('close', undefined, '.fDialogTop ')
  for (let j = 1; j <= 38; j++) {
    await cmd('home')
    await p.clock.setFixedTime(new Date(start + 12 * hour * j))
    await ui('fleet')
    await cmd('collect')
  }
  assert((await state()).profile.wins >= 600)
  await cmd('pilot', undefined, '.vWayTools ')
  await cmd('order', 'on')
  await cmd('close', undefined, '.fDialogTop ')
  await cmd('pause')
  assert((await state()).paused)
  await cmd('tab', 'draw')
  for (let i = 0; i < 8; i++) {
    await cmd('recruit', 10)
    await cmd('close')
  }
  assert((await state()).profile.draws === 80)
  // In the unlikely event a test roster has fewer than 35 unique recruits,
  // spend earned invitation seals through the normal UI.
  if (countCrew((await state()).profile) < 35) {
    await cmd('inviteBook')
    for (const [id, n] of (await state()).profile.copies.entries()) {
      if (countCrew((await state()).profile) >= 35) break
      if (!n) {
        await cmd('person', id)
        await cmd('invite')
        await cmd('join')
        await cmd('close')
      }
    }
  }
  // The maximum is reached via normal UI pulls. Even bad luck can fund
  // 6 x 21 chassis pulls at the fifth-pull guarantee, plus five weapons.
  await cmd('gearTab', 'gun')
  for (const gun of gunIds) {
    if ((await state()).profile.lab[gun]) continue
    await cmd('gearFocus', gun)
    await cmd('gearPull', 5)
    await cmd('close')
  }
  await cmd('gearTab', 'car')
  for (const car of carIds.slice(1)) {
    await cmd('gearFocus', car)
    while ((await state()).profile.gear.car.parts[car] < 20) {
      await cmd('gearPull', 10)
      await cmd('close')
    }
  }
  await cmd('tab', 'garage')
  for (const [i, id] of carIds.entries()) {
    await cmd('car', id)
    if (i === 0) await cmd('upgrade', 10)
    else
      for (const n of [2, 3, 4]) {
        await select('[data-f="gearRise"][data-n="' + n + '"]')
        if (n < 4) await cmd('quickFit')
      }
    for (let j = 1; j < 4; j++) {
      const wanted = gunIds[(i + j) % 8]
      const c = (await state()).profile.cars.find((c) => c.id === id)
      if (c.mounts[j].gun !== wanted) {
        await cmd('gun', j)
        await cmd('install', wanted)
      }
    }
    await cmd('staff')
    await shot(id)
  }
  await cmd('car', 'engine')
  await cmd('look')
  await shot('form-20')
  await cmd('look')
  await armed()
  await cmd('tab', 'fight')
  await cmd('tactics')
  await cmd('duty')
  await shot('full-roster')
  await cmd('pause')
  await cmd('tactics')
  await cmd('duty')
  await shot('full')
  const wins = (await state()).profile.wins
  await wait('s.profile.wins>' + wins, 90000)
  await cmd('home')
  await p.reload()
  await ui('fleet')
  await armed()
  await shot('full-reload')
  const before = await state()
  await cmd('story')
  await wait('s.phase==="stop" && s.train.count===7')
  const train = (await state()).train
  assert.equal(train.staff, 35)
  assert.equal(train.mounts.length, 28)
  assert.equal(new Set(train.mounts.map((t) => t.gun)).size, 8)
  assert(train.dps < 54 && train.dps > 25)
  for (const pnt of (await state()).ends) {
    assert(pnt.x > 0 && pnt.x < p.viewportSize().width, 'whole train fits portrait')
  }
  await shot('full-story')
  await key('ArrowRight')
  await key('ArrowUp')
  await shot('full-story-rotated')
  await ui('recenter')
  const portrait = p.viewportSize()
  for (const [width, height] of [
    [1152, 648],
    [844, 390],
    [568, 320],
    [460, 320],
    [320, 460],
  ]) {
    await p.setViewportSize({ width, height })
    for (let i = 0; i < 8; i++) await key('ArrowRight')
    await wait('s.camera.yaw>1.18')
    const { top, bottom, reachable } = await p.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return {
        top: document.querySelector('.railRoute').getBoundingClientRect().bottom,
        bottom: document.getElementById('stationDock').getBoundingClientRect().top,
        reachable: [...document.querySelectorAll('.stationMark')].filter((el) => {
          const r = el.getBoundingClientRect()
          return !!r.width && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        }).length,
      }
    })
    assert.equal(reachable, 3, 'all three supplies are reachable at ' + width + '×' + height)
    for (const point of (await state()).ends) {
      assert(point.y > top && point.y < bottom, 'both ends clear station controls at ' + width + '×' + height)
    }
    await shot('station-orbit-' + width)
    await ui('recenter')
  }
  await p.setViewportSize(portrait)
  await ui('workshop')
  await armed()
  await cmd('returnBattle')
  await select('[data-act="gather"]')
  await select('[data-act="depart"]')
  await wait('s.train.shots>=28 && s.kills>0', 18000)
  await shot('full-story-fire')
  await ui('pause')
  await ui('menu')
  await ui('fleet')
  await armed()
  assert.deepEqual((await state()).profile.cars, before.profile.cars)
  console.log(
    'PASS seven carriages, 28 turrets, 35 staffed posts, all eight blueprints, level-20 preview, auto clear and reload',
  )
}
try {
  const stamp = Date.now()
  if (touch) await p.clock.setFixedTime(new Date(stamp))
  await p.goto(root)
  if (touch) await maximum(stamp)
  else await route()
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(error, errors)
  const s = await state()
  console.error({
    tab: s.tab,
    dialog: s.dialog,
    best: s.profile?.best,
    coins: s.profile?.coins,
    time: s.time,
    result: s.result,
  })
  await shot('failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
