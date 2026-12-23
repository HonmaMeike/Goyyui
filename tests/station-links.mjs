import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { newFleet } from '../src/fleetState.js'
import { heads, types } from '../src/arena/catalog.js'
import { enlist, applyResult, recruitEngine, focusHead } from '../src/arena/league.js'
import { Contest } from '../src/arena/match.js'

const { browser, p, ui, state, errors, dir, key, select, wait, touch } = await play({ actionTimeout: 36000 })
const url = 'http://127.0.0.1/?inspect'
const ar = (k) => select('[data-ar="' + k + '"]')
const station = () => wait('s.depot?.view?.draws>0', 60000)
const shot = async (id) => {
  await p.screenshot({
    path: dir + '/station-link-' + id + '.jpg',
    quality: 94,
    animations: 'disabled',
    timeout: 54000,
  })
  console.log('captured', id)
}
async function fireFromStation(active, suffix = '') {
  await p.evaluate(() => {
    document.querySelector('[data-ui="fleet"]').click()
    if (window.inspectGame().depot?.leaving) document.querySelector('[data-ui="st-skip"]').click()
  })
  await wait("s.tab==='fight'&&s.fleet", 65000)
  if ((await state()).dialog) await key('Escape')
  assert.equal((await state()).locomotive, active)
  // The last enemy can die while Playwright is checking stability. Aim in
  // the frame that reports a target. Only retry if the wave has cleared.
  for (let i = 0; i < 3; ++i) {
    const aim = await p.waitForFunction(
      () => {
        const skill = document.querySelector('[data-f="skill"][data-id="pulse"]:enabled')
        if (!skill) return null
        const r = skill.getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
      },
      null,
      { timeout: 45000 },
    )
    const { x, y } = await aim.jsonValue()
    await aim.dispose()
    if (touch) await p.touchscreen.tap(x, y)
    else await p.mouse.click(x, y)
    const battle = await state()
    if (battle.cool.pulse > 0) break
    assert.equal(battle.targets.length, 0, 'an available target should allow the main cannon to fire')
  }
  await wait('s.firing===' + active + '&&s.cool.pulse>0', 20000)
  await shot('main' + suffix)
  await wait('s.firing===undefined', 65000)
  await select('[data-f="home"]')
  await station()
  assert.equal((await state()).depot.head, active)
}

async function testCatalog() {
  // Earn the first two and two weeks' worth of permits in real contests.
  // Only the recruit RNG is fixed so every model can be checked in one run.
  const today = Date.now()
  const lastWeek = today - 7 * 86400000
  const s = newFleet(lastWeek)
  for (let k = 1; k < heads.length; k++) {
    const t = enlist(s, 'boss', 800 + k, k <= 5 ? lastWeek : today)
    const run = new Contest(t, s.arena.owned)
    run.update(61)
    assert.equal(applyResult(s, t, run.end).pulls, 1)
    assert(focusHead(s.arena, k))
    assert.equal(recruitEngine(s.arena, () => (k + 0.5) / heads.length).id, k)
  }
  s.lastAt = today
  assert(validFleet(s))
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  await p.evaluate((raw) => localStorage.setItem('goyyui.rail.fleet.progress', raw), slot.serialize())
  await p.reload({ timeout: 90000 })
  await station()
  for (const [k, head] of heads.entries()) {
    await ui('st-work')
    await ui('st-heads')
    await ui('st-head' + k)
    await wait('s.depot.head===' + k)
    assert.equal(await p.locator('.st-drawer .st-pair b').innerText(), types[k].name)
    await ui('st-close')
    await wait('!s.depot.sheet && s.depot.view?.draws > 1')
    assert((await p.locator('.st-readout').innerText()).includes(head.name))
    await shot('head-' + k)
    await fireFromStation(k, '-' + k)
    console.log('PASS', k, head.name, types[k].name, 'station → fire → station')
  }
}

try {
  // A genuine finished match feeds a single free permit to the station.
  const s = newFleet()
  const t = enlist(s, 'boss', 544)
  const m = new Contest(t, s.arena.owned)
  m.update(61)
  applyResult(s, t, m.end)
  const v = new FleetSlot(null)
  assert(v.persist(s))
  await p.goto(url, { timeout: 90000 })
  await p.evaluate((raw) => localStorage.setItem('goyyui.rail.fleet.progress', raw), v.serialize())
  await p.reload({ timeout: 90000 })
  await station()
  for (const [door, tab] of Object.entries({
    crew: 'crew',
    supply: 'draw',
    market: 'market',
    range: 'range',
    homeCar: 'cabin',
  })) {
    await ui(door)
    await wait("s.tab==='" + tab + "'", 50000)
    assert.equal((await state()).dialog, '')
    assert.equal((await state()).paused, true, 'Cruise waits for departure when accessing ' + door)
    const back = p.locator('.fHome:visible')
    assert.equal(await back.innerText(), '回车站')
    await select('.fHome')
    await station()
    console.log('PASS', door, 'returns directly to station')
  }
  await ui('st-work')
  await ui('st-heads')
  await ui('hangar')
  await wait("s.arena&&s.modal==='hangar'")
  assert.equal((await state()).pulls, 1)
  await ar('recruit')
  await wait('s.pulls===0')
  const earned = (await state()).standing.engines.findIndex((n, i) => i && n > 0)
  await shot('reward')
  if (earned > 0) await ar('fit:' + earned)
  else await ar('close')
  await ar('home')
  await station()
  assert.equal((await state()).depot.head, Math.max(0, earned))
  // Exercise a real acquired head even when the random prize was a duplicate.
  if (earned < 1) {
    assert.equal(recruitEngine(s.arena, () => 0.55).id, 4)
    assert(v.persist(s))
    await p.evaluate((raw) => localStorage.setItem('goyyui.rail.fleet.progress', raw), v.serialize())
    await p.reload({ timeout: 90000 })
    await station()
  }
  const active = earned > 0 ? earned : 4
  await ui('st-work')
  await ui('st-heads')
  await ui('st-head0')
  await wait('s.depot.head===0')
  await ui('st-head' + active)
  await wait('s.depot.head===' + active)
  await ui('st-close')
  await p.reload({ timeout: 90000 })
  await station()
  assert.equal((await state()).depot.head, active)
  await shot('custom')
  await fireFromStation(active)
  if (process.argv.includes('--all-heads')) await testCatalog()
  assert.deepEqual(errors, [])
  console.log(
    'PASS station shortcuts, permit, hangar, engine selection, persistent 3D train and cruise main',
    active,
  )
} finally {
  if (errors.length) console.log(errors.slice(0, 4))
  await browser.close()
}
