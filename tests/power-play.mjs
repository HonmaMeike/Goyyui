// Real inputs in an isolated offline session. The response is the only substituted service.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { play } from './play.mjs'
import { latestAPI, repo } from '../src/releaseInfo.js'

const { browser, p, dir, errors, touch, state, wait, ui, key, select } = await play()
const root = 'http://127.0.0.1/?inspect'
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
const next = version
  .split('.')
  .map((v, i) => Number(v) + Number(i === 2))
  .join('.')
const cmd = (name, id) => select(`[data-f="${name}"]` + (id === undefined ? '' : `[data-id="${id}"]`))
const shot = async (label) =>
  p.screenshot({
    path: dir + '/power-' + (touch ? 'phone-' : 'pc-') + label + '.jpg',
    quality: 94,
    animations: 'disabled',
  })
const panel = () => p.locator('#updatesBody')
const view = p.viewportSize()
let hits = 0,
  response = 'invalid'
function release(v) {
  const name = `Last-Train-${v}-Play.zip`
  return {
    draft: false,
    prerelease: false,
    tag_name: 'v' + v,
    body: '## 版本更新\n- **车头动力** 先升车头，再升车厢。\n- **版本检查** 可在主菜单开启。',
    assets: [
      {
        state: 'uploaded',
        name,
        browser_download_url: `https://github.com/${repo}/releases/download/v${v}/${name}`,
        size: 19000000,
      },
    ],
  }
}
await p.route(latestAPI, (route) => {
  hits++
  assert.equal(route.request().method(), 'GET')
  assert.equal(route.request().headers().cookie, undefined)
  return route.fulfill({
    status: 200,
    body: JSON.stringify(response),
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
  })
})
async function ready(state) {
  await p.locator(`.upStatus[data-state="${state}"]`).waitFor({ state: 'visible', timeout: 4500 })
  assert.match(await panel().innerText(), new RegExp('本机 v' + version))
}
async function sizeSweep(root, label) {
  if (!touch) return
  for (const [width, height] of [
    [320, 460],
    [360, 640],
    [390, 844],
    [460, 320],
    [568, 320],
    [844, 390],
    [1024, 600],
    [1280, 720],
    [2560, 1080],
    [1080, 2340],
  ]) {
    await p.setViewportSize({ width, height })
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    const over = await p.evaluate(
      (sel) =>
        [...document.querySelectorAll(sel)]
          .filter((n) => n.getClientRects().length && n.scrollWidth > n.clientWidth + 1)
          .map((n) => [n.className || n.id, n.scrollWidth, n.clientWidth]),
      root,
    )
    if ([320, 460, 844].includes(width) || over.length) await shot(label + '-' + width)
    assert.deepEqual(over, [], label + ' ' + width + 'x' + height + ' ' + JSON.stringify(over))
  }
  await p.setViewportSize(view)
}

try {
  const stamp = Date.parse('2026-12-22T00:00:00Z')
  await p.clock.setFixedTime(new Date(stamp))
  await p.goto(root)
  await shot('home')
  assert.equal(hits, 0)
  await ui('updates')
  await ready('error')
  assert.equal(hits, 1)
  response = release(version)
  await ui('update-check')
  await ready('current')
  assert.equal(await panel().locator('[data-ui="update-download"]').count(), 0)
  await shot('current')
  await sizeSweep('#sheet,#updatesBody,.upStatus,.upActions,.upNews', 'current')
  response = release(next)
  await ui('update-check')
  await ready('available')
  assert.equal(
    await panel()
      .getByRole('button', { name: /下载离线包/ })
      .count(),
    1,
  )
  await ui('update-toggle')
  assert.equal(await panel().getByRole('switch').getAttribute('aria-checked'), 'true')
  await sizeSweep('#sheet,#updatesBody,.upStatus,.upActions,.upNews', 'available')
  await shot('available')
  await key('Escape')
  assert.equal((await state()).panel, '')
  assert.equal(await p.locator('.mast.hasUpdate').count(), 1)
  assert.equal(hits, 3)
  await p.reload()
  assert.equal(hits, 3)
  assert.equal(await p.locator('.mast.hasUpdate').count(), 1)
  await p.clock.setFixedTime(new Date(stamp + 86400001))
  await p.reload()
  await p.waitForTimeout(140)
  assert.equal(hits, 4)
  assert.equal((await state()).panel, '')
  await ui('fleet')
  await wait('s.fleet&&s.time>.1')
  await cmd('pause')
  await cmd('settings')
  await cmd('updates')
  await ready('available')
  await ui('update-toggle')
  await ui('resume')
  assert.equal((await state()).dialog, 'settings')
  await cmd('close')
  await cmd('tab', 'garage')
  await cmd('car', 'guard')
  await shot('guard')
  await sizeSweep('.fGrow,.fCarBody,.fPowerLine,.fTrainBtns,.fNeeded', 'guard')
  const before = (await state()).profile
  assert.equal(await p.locator('[data-f="upgrade"],[data-f="expand"]').count(), 0)
  await cmd('traction', 2)
  await wait('s.dialog==="traction"')
  await cmd('close')
  assert.deepEqual((await state()).profile.cars, before.cars)
  assert.equal((await state()).profile.coins, before.coins)
  await cmd('traction', 3)
  await wait('s.dialog==="traction"')
  assert.match(await p.locator('.fPowerQuote').innerText(), /Lv.1 → Lv.3/)
  await shot('quote')
  await sizeSweep('.fPowerQuote,.fActions,#fModal', 'quote')
  await cmd('raiseEngine')
  const lifted = await state()
  assert.equal(lifted.car, 'guard')
  assert.equal(lifted.dialog, '')
  assert.equal(lifted.profile.coins, before.coins - 274)
  assert.deepEqual(
    lifted.profile.cars.map((c) => c.lv),
    [3, 1, 1],
  )
  await shot('raised')
  await cmd('gearGo', 'guard')
  await cmd('gearPull', 10)
  const drawn = (await state()).profile
  const rolls = [...drawn.gear.log].reverse()
  assert.equal(rolls.length, 10)
  assert.equal(rolls[0].first, true)
  const received = lifted.profile.cars.map((c) => c.id)
  const parts = { ...lifted.profile.gear.car.parts }
  for (const { kind, id, first } of rolls) {
    assert.equal(kind, 'car')
    assert(['guard', 'cargo', 'forge', 'sprayer'].includes(id))
    assert.equal(first, !received.includes(id))
    if (first) received.push(id)
    else parts[id]++
  }
  assert.deepEqual(drawn.gear.car.parts, parts)
  assert.deepEqual(drawn.cars.map((c) => c.id), received)
  assert(parts.guard >= 2, 'two guaranteed copies from a ten-pull')
  await cmd('close')
  await cmd('gearUse', 'guard')
  await select('[data-f="gearRise"][data-n="2"]')
  const s = await state()
  const levels = received.map((id) => (id === 'engine' || id === 'guard' ? 3 : 1))
  assert.deepEqual(s.profile.cars.map((c) => c.lv), levels)
  assert.equal(s.profile.gear.car.parts.guard, parts.guard - 2)
  assert.equal(s.profile.cars[1].mounts.length, 2)
  assert.equal(s.profile.coins, before.coins - 274)
  assert.equal(await p.locator('[data-f="upgrade"]').count(), 0)
  // Support cars and the locomotive never receive ordinary turret slots.
  for (const id of ['cargo', 'engine']) {
    await cmd('car', id)
    assert.equal(await p.locator('[data-f="slotUpgrade"],[data-f="slotRaise"]').count(), 0)
    assert.deepEqual(s.profile.cars.find((c) => c.id === id).mounts, [])
  }
  await cmd('car', 'guard')
  for (const index of [0, 1]) {
    for (let i = 0; i < 2; i++) await cmd('slotUpgrade', index)
  }
  const upgraded = (await state()).profile
  assert.deepEqual(upgraded.gear.levels.guard, [3, 3, 1, 1])
  assert.equal(upgraded.coins, before.coins - 274 - 2 * (70 + 94))
  await cmd('returnBattle')
  await cmd('home')
  await p.reload()
  await ui('fleet')
  await wait('s.fleet')
  const saved = (await state()).profile
  assert.deepEqual(saved.cars, upgraded.cars)
  assert.deepEqual(saved.gear, upgraded.gear)
  assert.equal(saved.coins, upgraded.coins)
  await cmd('pilot')
  await cmd('pilotTab', 'supply')
  await cmd('policy', 'priority-3')
  assert.match(await p.locator('.pBudget').innerText(), /星火机车/)
  await shot('watch')
  await cmd('close', undefined)
  await cmd('home')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  await ui('workshop')
  await wait('s.tab==="garage"')
  await cmd('car', 'engine')
  await cmd('upgrade', 1)
  await cmd('car', 'guard')
  await cmd('slotUpgrade', 0)
  await cmd('slotUpgrade', 1)
  const limited = (await state()).profile
  assert.equal(limited.coins, upgraded.coins - 358 - 2 * 203)
  assert.deepEqual(limited.gear.levels.guard, [4, 4, 1, 1])
  await cmd('slotRaise', 0)
  await wait('s.dialog==="traction"')
  assert.equal(await p.locator('[data-f="raiseEngine"]').isDisabled(), true)
  await key('Escape')
  assert.equal((await state()).profile.coins, limited.coins)
  await cmd('returnBattle')
  await wait('s.phase==="stop"')
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    touch ? 'touch' : 'keyboard and mouse',
    'version panel, updates without gameplay interruption, traction, coin safety, upgrades, reload, watch and station',
  )
} catch (error) {
  await shot('failure')
  console.error(errors)
  throw error
} finally {
  await browser.close()
}
