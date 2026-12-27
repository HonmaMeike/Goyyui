// Drive the real depot → bridge → train sequence in Chromium with no network.
// Only the browser clock advances. Every command is a pointer or a key.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { beforeBridge } from './revival-fixture.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'
const { p, browser, state, touch, dir, errors, key } = await play()
const at = Date.UTC(2026, 11, 21, 12)
const initial = beforeBridge(at, 0, true)
const profile = 'goyyui.rail.fleet.progress'
const cmd = (n) => '#fModal [data-f="' + n + '"]'
const radio = p.locator('#lineRadio')
const block = '#lineRadio [data-id="guard"]'
const shot = async (name) => {
  await p.screenshot({
    path: dir + '/convoy-' + name + '.jpg',
    quality: 96,
    timeout: 60000,
    animations: 'disabled',
  })
  const s = await state()
  console.log(name, s.dialog, s.time, s.freightRun?.index, s.freightRun?.perfect)
}
async function press(sel) {
  const [x, y] = await p
    .locator(sel + ':visible')
    .first()
    .evaluate(
      (el) => {
        const r = el.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2
        if (el.disabled || !el.contains(document.elementFromPoint(x, y)))
          throw new Error('blocked ' + el.outerHTML.slice(0, 130))
        return [x, y]
      },
      undefined,
      { timeout: 12000 },
    )
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
}
async function advance(until, frames = 320) {
  let s
  for (let i = 0; i < frames; i++) {
    await p.clock.fastForward(116)
    s = await state()
    assert.deepEqual(errors, [])
    if (until(s)) return s
    if (s.result || s.warning || s.storage) break
  }
  assert.fail(
    String(until) +
      ' at ' +
      JSON.stringify({
        time: s.time,
        dialog: s.dialog,
        freight: s.freightRun,
        warning: s.warning,
        result: s.result,
      }),
  )
}
try {
  await p.clock.install({ time: new Date(at - 10000) })
  await p.clock.pauseAt(new Date(at))
  await p.addInitScript(
    ([k, raw]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, raw)
    },
    [profile, archiveFleet(initial)],
  )
  await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
  await p.evaluate(() => document.fonts.ready)
  await advance((s) => s.depot?.view?.draws > 0, 80)
  await press('[data-ui="works"]')
  await advance((s) => s.dialog === 'rrTown')
  await press(cmd('rrSelect') + '[data-id="3"]')
  await p.clock.fastForward(400)
  await shot('town')
  await press(cmd('rrRoute'))
  const map = await advance((s) => s.dialog === 'netMap')
  assert.equal(map.profile.network.plan, null)
  assert.match(await p.locator('#nwDetails').innerText(), /晨钟高架专线/)
  await shot('map')
  await press(cmd('netGo'))
  const start = await advance((s) => s.fleet && s.time > 1)
  assert.equal(start.leg.line, 52)
  assert.equal(start.aid.realm, 0)
  assert.equal(start.freightRun.index, 0)
  await shot('departure')
  await advance((s) => s.time >= 25.77)
  assert.match(await radio.innerText(), /护送工务车/)
  assert(await p.locator(block).isDisabled())
  await shot('arrival')
  for (let i = 0; i < 3; i++) {
    const target = await advance((s) => s.freightRun?.precise)
    assert.equal(target.freightRun.index, i)
    const active = await p
      .locator(block)
      .evaluate((e) => [e.dataset.phase, getComputedStyle(e).backgroundImage, e.innerText])
    assert.equal(active[0], 'perfect')
    assert.match(active[2], /精准开盾/)
    assert.match(active[1], /145, 255, 147/)
    await shot('incoming-' + i)
    if (touch) await press(block)
    else await key('f')
    assert((await state()).freightRun.aim)
    await p.clock.fastForward(173)
    await shot('guard-' + i)
    await key('f')
    const blocked = await advance((s) => s.freightRun?.index === i + 1)
    assert.equal(blocked.freightRun.perfect, i + 1)
    assert.equal(blocked.freightRun.crates, 3)
    await p.clock.fastForward(97)
    await shot('shield-' + i)
  }
  assert.match(await radio.innerText(), /精准 3 次.*45%/)
  await advance((s) => s.time >= 36.5)
  assert.equal(await p.locator(block).count(), 0)
  const end = await advance((s) => s.result)
  assert(end.result.win)
  assert.deepEqual(end.result.arrival.escort, { crates: 3, perfect: 3, extra: 45 })
  assert.equal(end.profile.network.express, 1)
  assert(validFleet(end.profile))
  await p.clock.fastForward(720)
  await shot('receipt')
  assert.match(await p.locator('body').innerText(), /护航 \+45%/)
  const disk = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).run.data, profile)
  assert.equal(disk.network.express, 1)
  assert(validFleet(disk))
  assert.deepEqual(errors, [])
  console.log(touch ? 'touch' : 'keyboard', end.result.arrival.row, 'offline bridge passed')
} catch (e) {
  await shot('error')
  console.error(errors, (await radio.count()) ? await radio.innerText() : '')
  throw e
} finally {
  await browser.close()
}
