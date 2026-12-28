// Exercise the dispatcher's real hit areas, including the locked state and
// the densest wave. A returning player unlocks V via four simulated trips.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { newFleet } from '../src/fleetState.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { beginLine } from '../src/line.js'
import { crossing } from '../src/lineBattle.js'
import { Expedition } from '../src/fleetBattle.js'
import { afterBattle } from '../src/fleetPilot.js'
import { breeds, swarms, mutations, traits } from '../src/tide/catalog.js'
import { archiveFleet } from './journey-fixture.mjs'
import { play } from './play.mjs'
import { resizeGame } from './storm-sizes.mjs'

function returning() {
  const raw = readFileSync(new URL('./fixtures/rail-fleet-1.3.0.json', import.meta.url), 'utf8')
  const s = new FleetSlot(null).parse(raw).value.run.data
  s.line.auto = true
  s.pilot.on = false
  s.speed = 2
  for (let level = 1; level <= 4; level++) {
    s.tide.level = level
    beginLine(s)
    const b = new Expedition(s)
    while (!b.result && b.time < 240) {
      if (b.waiting) b.choose(0)
      if (b.ride.incoming) crossing(b, 1, true)
      b.tick(1 / 60)
    }
    assert(b.result?.win)
    afterBattle(b, false)
    assert(validFleet(s))
  }
  return s
}
const { browser, p, touch, state, errors, dir } = await play({ actionTimeout: 50000 })
const home = touch ? [390, 844] : [1440, 900]
const url = 'http://127.0.0.1/?inspect'
const key = 'goyyui.rail.fleet.progress'
const save = newFleet(Date.UTC(2026, 11, 28))
const ui = (id) => '[data-ui="st-' + id + '"]'
const step = async (ms = 120) => {
  await p.clock.fastForward(ms)
  assert.deepEqual(errors, [])
}
async function until(test) {
  let s
  for (let i = 0; i < 325; i++) {
    await step()
    s = await state()
    if (test(s)) return s
  }
  throw Error(
    'Timeout waiting for ' +
      String(test) +
      ' at ' +
      s.time +
      's, ' +
      JSON.stringify([s.dialog, s.waiting, s.tide?.horns, s.targets?.length, s.result]),
  )
}
const shot = async (name) => {
  const { width, height } = p.viewportSize()
  await p.screenshot({
    path: dir + '/dispatch-' + name + '-' + width + 'x' + height + '.jpg',
    quality: 95,
    timeout: 60000,
  })
}
async function click(selector) {
  const pt = await p
    .locator(selector + ':visible')
    .first()
    .evaluate((el) => {
      el.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      const r = el.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      return !el.disabled && el.contains(document.elementFromPoint(x, y)) ? [x, y] : null
    })
  assert(pt, 'Control unavailable ' + selector)
  if (touch) await p.touchscreen.tap(...pt)
  else await p.mouse.click(...pt)
  await step(36)
}
const cmd = (id) => click(ui(id))
const size = ([width, height]) => resizeGame(p, { width, height }, 60)
async function ready() {
  await p.evaluate(() => document.fonts.ready)
  await until((s) => s.depot?.view?.draws > 0)
}
try {
  await p.setViewportSize({ width: home[0], height: home[1] })
  await p.clock.install({ time: new Date(save.lastAt - 5000) })
  await p.clock.pauseAt(new Date(save.lastAt))
  await p.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
    },
    { key, raw: archiveFleet(save) },
  )
  await p.goto(url, { timeout: 95000 })
  await ready()
  await shot('station')
  if (touch) await cmd('tide')
  else await p.keyboard.press('v')
  await step()
  assert.equal((await state()).depot.sheet, 'tide')
  await shot('mission')
  await cmd('tideLevel5')
  assert(await p.locator(ui('tideGo')).isDisabled())
  assert.match(await p.locator('.tdRating').innerText(), /60 程/)
  await cmd('tideLevel1')
  for (const [i, rate] of [32, 52, 77, 107].entries()) {
    await cmd('tideAuto' + i)
    assert((await p.locator('.tdQuota').innerText()).includes('+' + rate + '%'))
  }
  await cmd('tideLoop')
  await cmd('tideTab1')
  assert.equal(await p.locator('.tdAlbum button').count(), 10)
  for (const [i, k] of breeds.entries()) {
    await cmd('tideFoe' + i)
    assert.equal(await p.locator('.tdPoster h2').innerText(), swarms[k].name)
    assert.equal(await p.locator('.tdPoster p').innerText(), swarms[k].tip)
  }
  const tips = new Set()
  for (const [i, k] of mutations.entries()) {
    await cmd('tideTrait' + i)
    assert.equal(await p.locator('.tdTraits [aria-pressed=true]').innerText(), traits[k])
    tips.add(await p.locator('.tdExplain').innerText())
  }
  assert.equal(tips.size, 7)
  await cmd('tideFoe6')
  await shot('bestiary')
  await cmd('tideTab2')
  assert.equal(await p.locator('.tdTactics li').count(), 5)
  await shot('guide')
  await cmd('tideTab0')
  assert.equal(await p.locator(ui('tideAuto3')).getAttribute('aria-pressed'), 'true')
  for (const viewport of touch
    ? [[320, 568], [568, 320], [380, 460], [844, 390], [768, 1024], home]
    : [[960, 600], home]) {
    await size(viewport)
    const bad = await p.locator('.tdDesk').evaluate((el) => {
      const list = []
      for (const target of el.querySelectorAll('.tdTabs button,.tdBrief button')) {
        const r = target.getBoundingClientRect()
        if (
          r.x < -1 ||
          r.right > innerWidth + 1 ||
          target.scrollWidth > target.clientWidth + 2 ||
          r.height < 30
        )
          list.push([target.dataset.ui, r.x, r.width, r.height, target.scrollWidth - target.clientWidth])
      }
      return list
    })
    assert.deepEqual(bad, [], String(viewport))
  }
  await p.keyboard.press('Escape')
  await step()
  assert(!(await state()).depot.sheet)
  assert.deepEqual((await state()).depot.tide, save.tide)
  const s = returning()
  await p.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw: archiveFleet(s) })
  await p.reload({ timeout: 90000 })
  await ready()
  await cmd('tide')
  await cmd('tideLevel5')
  await cmd('tideAuto3')
  assert(!(await p.locator(ui('tideGo')).isDisabled()))
  assert.match(await p.locator('.tdQuota').innerText(), /235%/)
  await shot('level-five')
  await cmd('tideGo')
  const boarding = await until((s) => s.tide || s.dialog)
  if (boarding.dialog === 'idle') await click('.fDialogTop [data-f=close]')
  const dense = await until((s) => s.tide?.level === 5 && s.tide.horns === 1 && s.targets.length >= 160)
  assert.equal(dense.profile.cars.length, 8)
  assert.equal(dense.profile.tide.limit, 3)
  console.log(
    'Threat V at',
    dense.time.toFixed(1),
    's, active',
    dense.targets.length,
    'spawned',
    dense.tide.spawned,
  )
  await shot('horde')
  await click('.tdEye')
  assert(await p.locator('.tdRestore').isVisible())
  await shot('clear')
  await click('.tdRestore')
  if (touch) await size([844, 390])
  await until((s) => s.tide?.horns === 1 && s.targets.length >= 190)
  await shot('salvo')
  await click('[data-f=pause]')
  const frozen = await state()
  assert(frozen.paused)
  await step(1500)
  assert.equal((await state()).time, frozen.time)
  assert.deepEqual(errors, [])
  console.log('PASS order draft, five threats, ten counters, seven traits and live 8-unit horde')
} finally {
  await browser.close()
}
