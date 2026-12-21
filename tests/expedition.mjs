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
  await cmd('tab', 'garage')
  for (const car of ['engine', 'guard']) {
    await cmd('car', car)
    for (let i = 0; i < 2; i++) await cmd('upgrade', 1)
    await cmd('gun', 1)
    await cmd('install', 'arc')
  }
  await cmd('car', 'forge')
  await cmd('build')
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
  for (let j = 1; j <= 6; j++) {
    await cmd('home')
    await p.clock.setFixedTime(new Date(start + 12 * hour * j))
    await ui('fleet')
    await cmd('collect')
  }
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
  await cmd('tab', 'garage')
  for (const [i, id] of carIds.entries()) {
    await cmd('car', id)
    if (i >= 3) await cmd('build')
    await cmd('upgrade', 10)
    for (let j = 1; j < 4; j++) {
      await cmd('gun', j)
      await cmd('install', gunIds[(i + j) % 8])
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
  await cmd('duty')
  await shot('full-roster')
  await cmd('pause')
  await cmd('duty')
  await shot('full')
  await wait('s.profile.best>0', 90000)
  await cmd('home')
  await p.reload()
  await ui('fleet')
  await armed()
  await shot('full-reload')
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
