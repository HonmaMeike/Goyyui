// Real input on the packed, offline page. No test hooks mutate the battle.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { gearTickets } from '../src/fleetGear.js'
import { validFleet } from '../src/fleetSave.js'
import { stats } from '../src/fleetState.js'
import { allowedGuns } from '../src/loadout.js'
const { browser, p, dir, errors, touch, ui, wait, select, state, key } = await play()
const root = 'http://127.0.0.1/?inspect'
const cmd = (name, id, from = '') =>
  select(from + '[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const ht = (name, id) => cmd('ht' + name, id)
const modal = (name) => wait('s.dialog==="' + name + '"', 20000)
// SwiftShader can take several HDR frames to complete a click or tap.
// Only those controls share graphics-play's render allowance.
async function renderButton(selector) {
  const { graphics } = await state()
  if (!graphics.soft || !['cinema', 'ultra'].includes(graphics.detail)) return select(selector)
  const start = performance.now()
  const control = p.locator(selector + ':visible').first()
  if (touch) await control.tap({ timeout: 60000 })
  else await control.click({ timeout: 60000 })
  const elapsed = Math.round(performance.now() - start)
  console.log('Software renderer', touch ? 'tap' : 'click', graphics.detail, selector, elapsed, 'ms')
}
const snap = async (label) => {
  await p.screenshot({
    path: dir + '/hunt-' + (touch ? 'phone-' : 'pc-') + label + '.jpg',
    quality: 94,
    animations: 'disabled',
  })
}
import { dragControls } from './drag-controls.mjs'
const { box, drag } = dragControls(p, touch)
async function profile() {
  const s = await state()
  assert(!s.storage && !s.warning)
  assert(validFleet(s.profile))
  return s.profile
}
try {
  if (touch)
    await p.addInitScript(() => {
      window.RailDevice = {}
    })
  await p.goto(root)
  await wait('s.depot?.view?.draws > 0', 60000)
  await ui('hunt')
  await modal('htBoard')
  const before = await profile()
  await snap('board')
  for (const [mode, title] of [
    ['gun', '蜂群机炮 · 仅限铁壁战车'],
    ['crew', '请选择新岗位'],
  ]) {
    await select('.htAdvise summary')
    if (mode === 'gun') assert.match(await p.locator('.htAdvise').innerText(), /已装配 · 仅限铁壁战车/)
    await ht('Suggest', mode)
    await modal('order')
    assert((await p.locator('.rgToolsHead').innerText()).includes(title))
    await cmd('back')
    await modal('htBoard')
  }
  assert.deepEqual((await profile()).cars, before.cars)
  await ht('Select', 5)
  assert(!(await p.locator('[data-f=htStart]:enabled').count()))
  await ht('Select', 0)
  await ht('Guide')
  await modal('htGuide')
  await cmd('back')
  await ht('Tactic', 1)
  await ht('Start')
  await wait('s.hunt&&s.hunt.time>.12', 30000)
  await ht('Assist')
  await wait('!s.hunt.assist')
  // Cut the winch before spending real time testing locks and animations.
  // Otherwise screenshots on slower renderers can outlast the cargo timer.
  await ht('Target', 1)
  await wait('s.hunt.focus===1')
  await wait('s.hunt.parts[0].hp===0', 45000)
  const start = (await state()).hunt
  assert(start.cargo)
  assert.equal(start.tactic, 1)
  const pos = start.positions.e2
  assert(pos.visible)
  if (touch) await p.touchscreen.tap(pos.x, pos.y)
  else await p.mouse.click(pos.x, pos.y)
  await wait('s.hunt.focus===2')
  await snap('aim')
  await ht('Unlock')
  await wait('s.hunt.focus===-1')
  if (touch) {
    await ht('Target', 3)
    await ht('Skill', 'brace')
  } else {
    await key('3')
    await key('w')
  }
  await wait('s.hunt.focus===3&&s.hunt.cool.brace>0')
  await ht('Car', 1)
  await wait('s.hunt.repairTarget===1')
  await ht('Unlock')
  if (touch) {
    await p.evaluate(() => window.railSuspend(Date.now()))
    const clock = (await state()).hunt.time
    await p.setViewportSize({ width: 844, height: 390 })
    await p.waitForTimeout(300)
    await p.evaluate(() => window.railResume())
    await modal('htPause')
    assert.equal((await state()).hunt.time, clock)
  } else await key('p')
  await modal('htPause')
  await select('.htCrew summary')
  assert.equal(
    await p.locator('.htCrew > div').count(),
    before.cars.flatMap((c) => [c.work, ...c.mounts.map((t) => t.op)]).filter((id) => id !== null).length,
  )
  assert((await p.locator('.htCrew').innerText()).includes('轮 · 伤害'))
  await snap('crew')
  const at = (await state()).hunt.time
  await cmd('picture', 'cinema')
  await wait('s.graphics.detail==="cinema"')
  await wait('s.graphics.finish==="cinema" && s.graphics.draws>0', 60000)
  await snap('cinema')
  assert.equal((await state()).hunt.time, at)
  assert(await p.locator('.htCrew[open]').count())
  await renderButton('[data-f="picture"][data-id="lite"]')
  await wait('s.graphics.detail==="lite"&&s.graphics.reduced')
  await wait('s.graphics.finish==="lite" && s.graphics.draws>0', 60000)
  await ht('Tactic', 0)
  await snap('paused')
  assert.equal((await state()).hunt.time, at)
  await cmd('close', undefined, '.htPlayRow ')
  // Keep the conductor off until all four camera inputs have landed.
  // A strong automatic volley can settle this battle while re-centering.
  for (let i = 1; i <= 4; i++) {
    if (touch) await ht('Camera')
    else await key('c')
    await wait('s.hunt.camera===' + (i % 4))
    if (i === 2) await snap('top')
  }
  await ui('camera')
  await wait('s.camera.free')
  await ui('recenter')
  await wait('!s.camera.free')
  await ht('Assist')
  if (touch) await p.setViewportSize({ width: 390, height: 844 })
  await ht('Speed')
  await wait('s.hunt.speed===2')
  assert.equal(await p.locator('[data-f="htSpeed"] span:visible').innerText(), '2×')
  await wait('s.dialog==="htEnd"', 130000)
  const end = await state()
  assert(end.hunt.result.win && end.hunt.result.loot.cargo)
  assert.equal(end.hunt.result.loot.part, 0)
  assert.equal(gearTickets(end.profile), gearTickets(before) + 1)
  assert.equal(end.profile.hunt.records[0].wins, 1)
  assert.equal(end.profile.hunt.records[0].recovered, 1)
  await snap('win')
  await ht('Garage')
  await modal('rigs')
  await cmd('rigPath', 1)
  await cmd('rigPart', 0)
  await wait('s.profile.hunt.rigs["guard-0"]?.parts===1')
  const first = await profile()
  assert.deepEqual(first.hunt.rigs['guard-0'], { route: 1, parts: 1 })
  assert(stats(first).dps > stats(before).dps)
  await cmd('rigPart', 0)
  await wait('s.profile.hunt.rigs["guard-0"]?.parts===0')
  assert.equal((await profile()).hunt.rigs['guard-0'].parts, 0)
  await cmd('rigPart', 0)
  await cmd('rigPath', 2)
  await wait('s.profile.hunt.rigs["guard-0"]?.route===2 && s.profile.hunt.rigs["guard-0"]?.parts===1')
  await snap('rig')
  await cmd('rigGun')
  await modal('gun')
  const now = await profile()
  const options = allowedGuns('guard')
  const fitted = now.cars.find((c) => c.id === 'guard').mounts[0].gun
  const grid = p.locator('.fGunGrid [data-pool="gun"]')
  assert.deepEqual(await grid.evaluateAll((nodes) => nodes.map((e) => e.dataset.id)), options)
  assert.equal(await p.locator('.fGunGrid [aria-pressed=true]').getAttribute('data-id'), fitted)
  assert.equal(await p.locator('.rigDelta').count(), options.filter((g) => now.lab[g] && g !== fitted).length)
  await cmd('close')
  await cmd('rigOrder')
  await modal('order')
  await drag(await box('[data-unit=guard] .rigHandle'), await box('[data-unit=cargo]>div:nth-child(3)'))
  await wait('s.profile.cars[1].id==="cargo"')
  assert.deepEqual((await profile()).cars[2], before.cars[1])
  await cmd('rigMove', -1, '[data-unit=guard] ')
  await wait('s.profile.cars[1].id==="guard"')
  assert.deepEqual((await profile()).cars, before.cars)
  await cmd('rigMove', 1, '[data-unit=guard] ')
  await wait('s.profile.cars[1].id==="cargo"')
  await snap('order')
  await cmd('close')
  await ht('Board')
  await modal('htBoard')
  await ht('Start')
  await wait('s.hunt.index===1&&s.hunt.time>.2', 20000)
  if (touch) await p.evaluate(() => window.railBack())
  else await key('Escape')
  await modal('htRetreat')
  await ht('Return')
  await modal('htBoard')
  await cmd('close')
  await wait('s.tab==="fight"')
  const saved = await profile()
  assert.deepEqual(saved.hunt.records, end.profile.hunt.records)
  assert.equal(saved.cars[1].id, 'cargo')
  await p.reload()
  await ui('fleet')
  await wait('s.fleet')
  const resumed = await profile()
  assert.deepEqual(resumed.hunt, saved.hunt)
  assert.deepEqual(resumed.cars, saved.cars)
  assert.equal((await state()).graphics.detail, 'lite')
  if ((await state()).dialog) await cmd('close')
  await cmd('settings')
  await cmd('picture', 'sharp')
  await wait('s.graphics.detail==="sharp"&&!s.graphics.reduced')
  await cmd('picture', 'ultra')
  await wait('s.graphics.detail==="ultra"')
  // The preference changes before the first frame with the new materials.
  // Verify that frame, then capture the unobstructed scene before input.
  await wait('s.graphics.finish==="ultra" && s.graphics.draws>0', 60000)
  await renderButton('[data-f="close"]')
  await wait('!s.dialog && s.tab==="fight" && s.graphics.finish==="ultra"')
  await snap('ultra')
  await renderButton('[data-ui="camera"]')
  await wait('s.camera.free')
  const lens = p.locator('[data-ui="lens"]:visible span')
  assert.equal(await lens.innerText(), '侧追')
  for (const name of ['车头', '俯瞰', '电影']) {
    await renderButton('[data-ui="lens"]')
    assert.equal(await lens.innerText(), name)
  }
  await renderButton('[data-ui="recenter"]')
  await wait('!s.camera.free')
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    touch ? 'touch + Android callbacks' : 'mouse + keyboard',
    'hunt, camera, receipt, workshop, drag, retreat, settings, reload',
  )
} catch (e) {
  await snap('failure').catch(() => {})
  const s = await state().catch(() => ({}))
  console.error({
    dialog: s.dialog,
    tab: s.tab,
    time: s.hunt?.time,
    focus: s.hunt?.focus,
    result: s.hunt?.result,
    errors,
  })
  throw e
} finally {
  await browser.close()
}
