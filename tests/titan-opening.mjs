// A real, unplayed profile in each run. The preview, receipt and deployed
// train must agree even with intelligent duty off and no manual attacks.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import { stats } from '../src/fleetState.js'
import { outfitForDeparture } from './gear-fixture.mjs'

for (const refit of [false, true]) {
  const { p, browser, ui, state, select, wait, dir, errors, touch } = await play({ actionTimeout: 40000 })
  const prefix = 'titan-' + (touch ? 'touch' : 'mouse') + (refit ? '-refit' : '-stock')
  const shot = (step) =>
    p.screenshot({
      path: dir + '/' + prefix + '-' + step + '.jpg',
      animations: 'disabled',
      timeout: 45000,
      quality: 94,
    })
  const platform = () => wait('s.depot?.view?.draws > 0', 75000)
  const cmd = (id) => select('[data-f="' + id + '"]')
  try {
    await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 28)))
    await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
    await platform()
    await select('[data-guide-act="skip"]')
    await ui('stages')
    await wait('s.dialog==="route"')
    const expected = (await state()).profile
    assert(validFleet(expected))
    assert.equal(expected.best, 0)
    assert.equal(expected.wins, 0)
    assert.equal(expected.pilot.on, false)
    if (refit) {
      // Calculate the expected quote on an isolated copy. Only real button
      // presses affect the browser's inventory, money or current level.
      outfitForDeparture(expected)
      await cmd('close')
      await platform()
      await select('.st-controls [data-ui="st-work"]')
      await ui('rapid')
      await ui('rapid-apply')
      await wait('s.depot.coins===' + expected.coins)
      await ui('st-close')
      await ui('stages')
      await wait('s.dialog==="route"')
    }
    const entry = p.locator('#fRoute')
    await entry.fill('5')
    await wait('s.selection===5')
    const prediction = await p.locator('.vRisk').innerText()
    assert.match(prediction, refit ? /预计余血/ : /战败风险/)
    await shot('forecast')
    const checked = (await state()).profile
    for (const key of ['coins', 'cars', 'stars', 'gear', 'tickets', 'draws', 'best', 'wins'])
      assert.deepEqual(checked[key], expected[key], 'unexpected change before departure: ' + key)
    await cmd('travel')
    await platform()
    await ui('fleet')
    await wait('s.fleet && s.tab==="fight" && s.stage===5', 65000)
    const battle = await state()
    assert.equal(battle.kit.dps, stats(expected).dps)
    assert.equal(battle.profile.pilot.on, false)
    await cmd('speed')
    await wait('s.result', 240000)
    const { result, profile, time } = await state()
    assert.equal(result.win, refit)
    assert.equal(result.stage, 5)
    assert.equal(profile.best, refit ? 5 : 0)
    assert.equal(profile.wins, Number(refit))
    assert(validFleet(profile))
    if (!refit) {
      // Exercise the real low-armour warning after a defeat. Its text must
      // be light against the red dial, including on the small touch HUD.
      const gauge = p.locator('.fHealth.fLow')
      assert(await gauge.isVisible())
      assert.equal(await gauge.locator('#fHP').evaluate((el) => getComputedStyle(el).color), 'rgb(255, 255, 255)')
    }
    await shot('result')
    assert.deepEqual(errors, [])
    console.log('PASS', prefix, Math.round(battle.kit.dps), Math.round(time), prediction)
  } catch (e) {
    await shot('error').catch(() => {})
    console.log('Screen', await p.locator('body').innerText().then((s) => s.slice(-280)).catch(() => ''))
    throw e
  } finally {
    await browser.close()
  }
}
