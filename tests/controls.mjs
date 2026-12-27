import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunIds } from '../src/fleetCatalog.js'
import { play } from './play.mjs'
import { newFleet } from '../src/fleetState.js'
import { FleetSlot } from '../src/fleetSave.js'
import { earnCopies } from './gear-fixture.mjs'

const { browser, p, dir, errors, key, select, ui, act, state, wait, touch } = await play()
const cmd = (f, id) => select(`[data-f="${f}"]` + (id === undefined ? '' : `[data-id="${id}"]`))
const shot = (name) =>
  p.screenshot({ path: dir + '/controls-' + (touch ? 'phone-' : 'pc-') + name + '.jpg', quality: 92 })
const cdp = touch && (await p.context().newCDPSession(p))
const gesture = (type, points = []) =>
  cdp.send('Input.dispatchTouchEvent', {
    type: 'touch' + type,
    touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  })
const neutral = { yaw: 0, tilt: 0, zoom: 1, free: false, fingers: 0 }
async function turn() {
  if (touch) {
    await gesture('Start', [
      [132, 345],
      [230, 345],
    ])
    for (let i = 1; i <= 6; i++)
      await gesture('Move', [
        [132 + 9 * i, 345 + 5 * i],
        [230 + 13 * i, 345 + 5 * i],
      ])
    await gesture('End')
  } else {
    await p.mouse.move(400, 296)
    await p.mouse.down({ button: 'right' })
    await p.mouse.move(535, 343, { steps: 5 })
    await p.mouse.up({ button: 'right' })
    await p.mouse.wheel(0, -120)
  }
  await wait('s.camera.zoom<0.92 && s.camera.yaw< -0.5 && s.camera.tilt>0.04')
  assert.equal((await state()).camera.fingers, 0)
}
async function tools() {
  await ui('camera')
  if (touch) {
    await gesture('Start', [[230, 410]])
    await gesture('Move', [[90, 500]])
    await gesture('End')
  } else {
    await p.mouse.move(524, 322)
    await p.mouse.down()
    await p.mouse.move(379, 408, { steps: 4 })
    await p.mouse.up()
  }
  await wait('s.camera.free && s.camera.yaw>0.55 && s.camera.tilt>0 && s.camera.fingers===0')
  await key('Escape')
  const s = await state()
  assert(!s.camera.free && s.camera.yaw > 0.55)
  assert.equal(s.tab, 'fight')
  await key('z')
  assert.deepEqual((await state()).camera, neutral)
}
const sizes = [
  [320, 568],
  [320, 460],
  [360, 640],
  [390, 844],
  [380, 460],
  [460, 320],
  [464, 520],
  [465, 335],
  [540, 328],
  [568, 320],
  [667, 375],
  [681, 520],
  [705, 396],
  [740, 535],
  [790, 400],
  [800, 380],
  [844, 390],
  [720, 600],
  [768, 1024],
  [1080, 660],
  [1440, 900],
]
// Beacon and radio are both present in this real save. Keep room for the
// second camera button, which only appears when away from the neutral pose.
async function stationBounds() {
  await ui('log-rail')
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), ui('import-rail')])
  await chooser.setFiles({
    name: 'rail.json',
    mimeType: 'application/json',
    buffer: await readFile(new URL('./fixtures/rail-0.2-final.json', import.meta.url)),
  })
  await ui('accept-rail')
  await select('#sheet [data-ui="start-rail"]')
  await wait('s.phase==="stop"')
  await key('ArrowRight')
  await wait('s.camera.yaw>0')
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    const issues = await p.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const buttons = [...document.querySelectorAll('#game button,#game .railhp')].filter(
        (n) => n.getClientRects().length && !n.disabled && !n.closest('[inert]'),
      )
      const name = (n) => n && (n.dataset.ui || n.dataset.act || n.id || String(n.className))
      const issues = []
      const box = (n) => n.getBoundingClientRect()
      for (const n of buttons) {
        const a = box(n)
        const el = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
        if (n.matches('button') && !n.contains(el)) issues.push([name(n), 'covered', name(el)])
        for (const m of buttons.slice(buttons.indexOf(n) + 1)) {
          const b = box(m)
          if (
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 &&
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1
          )
            issues.push([name(n), 'overlap', name(m)])
        }
      }
      return issues
    })
    assert.deepEqual(issues, [], width + '×' + height)
  }
}
try {
  // Spend earned vouchers through the equipment pools so both upgrades are
  // deterministic, even if the extra draw below produces a different gun.
  const setup = newFleet()
  earnCopies(setup, 'car', 'guard', 2)
  earnCopies(setup, 'gun', 'burst', 2)
  const slot = new FleetSlot(null)
  assert(slot.persist(setup))
  await p.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
    },
    { key: slot.key, raw: slot.serialize() },
  )
  await p.goto('http://127.0.0.1/?inspect')
  await ui('fleet')
  await cmd('pause')
  await wait('s.paused')
  const initial = await state()
  await turn()
  await shot('orbit')
  assert.equal((await state()).focus, -1)
  if (touch) {
    // Sliding off the control after a pinch must not reset the camera.
    const recenter = await p.locator('[data-ui="recenter"]:visible').boundingBox()
    const x = recenter.x + recenter.width / 2
    const y = recenter.y + recenter.height / 2
    const pose = (await state()).camera
    await gesture('Start', [[x, y]])
    await gesture('Move', [[x - 54, y]])
    await gesture('End')
    assert.deepEqual((await state()).camera, pose)
  }
  await ui('recenter')
  assert.deepEqual((await state()).camera, neutral)
  await tools()

  await cmd('tab', 'garage')
  await cmd('car', 'engine')
  await cmd('upgrade', 1)
  await cmd('upgrade', 1)
  assert.equal(await p.locator('.fGarage [data-f=gun]').count(), 0)
  await cmd('refit')
  await cmd('specialize', 2)
  await cmd('car', 'guard')
  for (let i = 0; i < 2; i++) await select('[data-f="gearRise"][data-id="guard"][data-n="1"]')
  const expanded = (await state()).profile
  assert.equal(expanded.coins, initial.profile.coins - 274)
  // The first equipment draw also awarded an unarmed forge.
  assert.deepEqual(expanded.cars.map((c) => c.id), ['engine', 'guard', 'cargo', 'forge'])
  assert.deepEqual(expanded.cars.map((c) => c.mounts.length), [0, 2, 0, 0])
  assert.equal(expanded.cars[1].mounts[1].gun, null)
  await cmd('quickFit')
  const filled = (await state()).profile
  assert(filled.cars[1].mounts[1].gun)
  assert.notEqual(filled.cars[1].mounts[1].op, null)
  assert.deepEqual(filled.cars[1].mounts[0], expanded.cars[1].mounts[0])
  await cmd('undoFit')
  assert.deepEqual((await state()).profile.cars, expanded.cars)
  await cmd('quickFit')
  await cmd('gun', 0)
  await cmd('gearGo', 'burst')
  await cmd('gearPull', 1)
  await cmd('close')
  await cmd('gearTab', 'crew')
  await cmd('tab', 'garage')
  await cmd('car', 'guard')
  await cmd('gun', 0)
  await cmd('gearRise', 'burst')
  await cmd('gearRise', 'burst')
  await cmd('tune')
  await cmd('specialize', 1)
  await cmd('close')
  const garage = await state()
  assert.equal(garage.profile.engineering.refits.engine, 2)
  assert.equal(garage.profile.engineering.mods.burst, 1)
  await shot('garage')

  await cmd('range')
  await cmd('slowMo')
  for (const gun of gunIds) {
    await cmd('range', gun)
    await wait(
      `s.range.gun==="${gun}"&&s.range.shots>=1&&s.graphics.weapons.active.includes("${gun}")&&s.graphics.weapons.instances.some(n=>n>0)`,
    )
    if (gun === 'rocket' || gun === 'arc') await shot('range-' + gun)
    await wait('s.range.hits>0')
    assert((await state()).range.damage > 0)
  }
  // The range uses borrowed equipment, including specializations which this
  // save has never unlocked. Switching between trials resets only the range.
  await cmd('range', 'arc')
  await cmd('trialMod', 1)
  await wait('s.range.mod===1 && s.range.hits===6')
  await cmd('range', 'flak')
  await wait('s.range.mod===1 && s.range.hits===3')
  await cmd('range', 'rail')
  await cmd('trialMod', 2)
  await wait('s.range.mod===2 && s.range.hits===1')
  const precise = (await state()).range.damage
  await cmd('trialMod', 0)
  await wait('s.range.mod===0 && s.range.hits===1')
  assert(Math.abs((await state()).range.damage * 1.35 - precise) < 1e-6)
  await key('Escape')
  const after = await state()
  assert.equal(after.tab, 'garage')
  assert.equal(after.time, initial.time)
  for (const field of ['coins', 'stars', 'tickets', 'kills', 'cars', 'lab', 'engineering'])
    assert.deepEqual(after.profile[field], garage.profile[field])
  await cmd('returnBattle')
  await cmd('home')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  const stop = await state()
  assert.equal(stop.phase, 'stop')
  assert.equal(stop.train.mounts.length, 2)
  assert.equal(stop.train.mounts[1].gun, filled.cars[1].mounts[1].gun)
  assert.equal(stop.train.mounts[1].person, filled.cars[1].mounts[1].op)
  await turn()
  assert.equal((await state()).loot, stop.loot)
  await ui('recenter')
  await ui('workshop')
  assert.equal((await state()).tab, 'garage')
  await key('Escape')
  await wait('s.phase==="stop"')
  const back = await state()
  for (const field of ['hp', 'scrap', 'stage', 'loot', 'train']) assert.deepEqual(back[field], stop[field])
  await act('gather')
  await act('depart')
  await wait('s.phase==="run"')
  assert((await state()).auto)
  await act('auto')
  await wait('s.enemies>0')
  const prior = await state()
  await turn()
  const orbit = await state()
  assert.equal(orbit.locked, null)
  assert(!orbit.auto)
  assert.equal(orbit.shots, prior.shots, 'camera gesture fired the main gun')
  assert.equal(orbit.shock, prior.shock, 'right drag consumed shock')
  if (!touch) {
    const reticle = p.locator('#cross')
    await p.mouse.move(401, 230)
    await reticle.waitFor({ state: 'visible', timeout: 3000 })
    await p.locator('[data-act="shock"]').hover()
    await reticle.waitFor({ state: 'hidden', timeout: 3000 })
  }
  await act('auto')
  await wait(
    's.shots>0&&s.train.shots>0&&s.graphics.weapons.fired.cannon>0&&s.graphics.weapons.fired.burst>0',
  )
  await shot('combined')
  await ui('recenter')
  if (touch) {
    await ui('pause')
    await ui('menu')
    await stationBounds()
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    touch ? 'touch + ' + sizes.length + ' station sizes' : 'mouse + keyboard',
    `orbit, zoom, aim, refit, undo, all ${gunIds.length} live trials, shared train and station return`,
  )
} catch (error) {
  await shot('failure')
  console.error(error, errors)
  process.exitCode = 1
} finally {
  await browser.close()
}
