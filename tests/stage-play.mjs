// Exercise the two player-facing entrances in the offline build. The railway,
// player wallet and record must not change while inspecting enemy formations.
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import assert from 'node:assert/strict'

const { p, ui, state, select, wait, browser, dir, touch, key, errors } = await play({ actionTimeout: 30000 })
const label = touch ? 'phone' : 'desk'
const cmd = (name, id) => select(`[data-f="${name}"]` + (id == null ? '' : `[data-id="${id}"]`))
const shot = (name) =>
  p.screenshot({
    path: dir + '/stage-' + label + '-' + name + '.jpg',
    quality: 94,
    timeout: 45000,
    animations: 'disabled',
  })
const entry = p.locator('#fRoute')
const profile = async () => {
  const s = (await state()).profile
  assert(validFleet(s))
  return s
}
const home = () => wait('s.depot?.view?.draws>0', 60000)
try {
  await p.goto('http://127.0.0.1/?inspect', { timeout: 75000 })
  await home()
  await select('[data-guide-act="skip"]')
  await ui('stages')
  await wait('s.dialog==="route"')
  const init = await profile()
  assert.equal(await entry.inputValue(), '1')
  await cmd('upcoming')
  assert.equal(await entry.inputValue(), '2')
  await cmd('frontier')
  assert.equal(await entry.inputValue(), '1')
  await entry.fill('25')
  assert.match(await p.locator('.vBoss').innerText(), /首领/)
  assert.match(await p.locator('.vRisk').innerText(), /战败风险/)
  assert.match(await p.locator('.vPrizes').innerText(), /首通/)
  await shot('boss')
  for (const raw of ['-1', '0', '', '2.5', '1e6', String(Number.MAX_SAFE_INTEGER + 1)]) {
    await entry.fill(raw)
    await key('Enter')
    assert.equal(await entry.getAttribute('aria-invalid'), 'true')
    for (const key of ['travel', 'pioneer', 'formations'])
      assert(await p.locator(`[data-f="${key}"]`).isDisabled())
  }
  await entry.fill(String(Number.MAX_SAFE_INTEGER))
  assert(await p.locator('[data-f="more"]').isDisabled())
  await entry.fill('10001')
  await key('Enter')
  assert.equal((await state()).selection, 10001)
  if (touch) {
    await p.setViewportSize({ width: 844, height: 390 })
    await shot('rotate')
    await p.setViewportSize({ width: 390, height: 844 })
  }
  await cmd('close')
  await home()
  assert.match(await p.locator('.st-stages').getAttribute('aria-label'), /第 1 关 · 最高通关 0/)
  await ui('stages')
  await wait('s.dialog==="route"')
  assert.deepEqual((await profile()).network, init.network)
  await entry.fill('00025')
  await key('Enter')
  await cmd('pioneer')
  await home()
  await p.reload({ timeout: 75000 })
  await home()
  assert.match(await p.locator('.st-stages').getAttribute('aria-label'), /第 25 关 · 最高通关 0 · 自动推关/)
  await shot('station')
  await ui('stages')
  await wait('s.dialog==="route"')
  const restored = await profile()
  assert.equal(restored.stage, 25)
  for (const key of ['wins', 'best', 'tickets', 'stars', 'coins']) assert.equal(restored[key], init[key])
  assert.equal(restored.network.legs, 0)
  await entry.fill('2')
  await cmd('travel')
  await home()
  assert.match(await p.locator('.st-stages').getAttribute('aria-label'), /固定难度/)
  await ui('fleet')
  await wait('s.fleet && s.tab==="fight" && s.stage===2', 55000)
  await cmd('chooseStage')
  await wait('s.dialog==="route"')
  const path = (await profile()).network.plan
  assert(path)
  await cmd('upcoming')
  assert.equal(await entry.inputValue(), '3')
  await cmd('pioneer')
  await wait('s.dialog==="netCancel"')
  await cmd('back')
  await wait('s.dialog==="route"')
  assert.equal((await profile()).stage, 2)
  await cmd('pioneer')
  await cmd('netStop')
  await wait('s.stage===3 && !s.dialog')
  const selected = await profile()
  assert(selected.auto)
  assert.deepEqual(selected.network.plan.path, path.path)
  assert.equal(selected.wins, 0)
  assert.equal(selected.best, 0)
  await cmd('speed')
  await wait('s.profile.best===3', 180000)
  const won = await profile()
  assert.equal(won.stage, 4)
  assert.equal(won.wins, 1)
  assert.equal(won.network.legs, 1)
  await shot('jump')
  assert.match(await p.locator('#fResult .stageStamp').textContent(), /首通 3 关.+下一关 4/)
  await cmd('chooseStage')
  await wait('s.dialog==="route"')
  await cmd('highest')
  assert.equal(await entry.inputValue(), '3')
  assert.match(await p.locator('.vPrizes').innerText(), /巡航/)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    label,
    'free selection, no preview payouts, manual dispatch, in-flight confirmation, one real win and high-water record',
  )
} catch (e) {
  console.error(
    'Last view',
    await p.evaluate(() => [window.inspectGame().dialog, window.inspectGame().stage]),
    errors,
  )
  await shot('failure').catch(() => {})
  throw e
} finally {
  await browser.close()
}
