// Check the separate character stage stays bounded. Opening the book and
// browsing all passengers must never alter staff, their stories or the train.
import { play } from './play.mjs'
import { firstCircuit } from './journey-fixture.mjs'
import { upload } from './network-fixture.mjs'
import { passengers } from '../src/fleetCast.js'
import { memories } from '../src/personalLines.js'
import { greetings } from '../src/fleetGreetings.js'
import assert from 'node:assert/strict'
const h = await play({ actionTimeout: 20000 })
const { p, state, ui, wait, select, dir, errors, browser } = h
const tick = Date.UTC(2026, 11, 23, 9)
const cmd = (name, id, from = '') =>
  select(from + '[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const cm = (name, id) => cmd('cm' + name, id, '#fModal ')
const snap = async (label) =>
  p.screenshot({ path: dir + '/roster-' + label + '.jpg', quality: 94, animations: 'disabled' })
try {
  await p.clock.setFixedTime(new Date(tick))
  await p.goto('http://127.0.0.1/?inspect')
  const s = firstCircuit(tick)
  await ui('homeCar')
  await upload(h, s)
  await cmd('pause')
  await cmd('tab', 'crew')
  await cmd('cmIndex')
  await wait('s.dialog==="cmIndex"&&s.paused')
  assert.equal(await p.locator('.cmIndex button').count(), 80)
  await snap('all')
  await cm('Book', 0)
  const canvas = await p.locator('.cmActor.painted canvas').elementHandle({ timeout: 15000 })
  const start = await state()
  let peak = 0
  let max = 0
  for (const [id, person] of passengers.entries()) {
    if (id) await cm('Step', 1)
    const details = await state()
    assert.equal(details.portrait.id, id)
    assert.equal(details.time, start.time)
    const v = details.portrait
    peak = Math.max(peak, v.geometries)
    max = Math.max(max, v.triangles)
    assert(v.triangles > 1000 && v.calls > 0)
    // The complete set of eyelids, irises and mouths fits in one face atlas.
    assert(v.calls < 32 && v.geometries < 35 && v.textures === 1)
    assert.equal(await p.locator('.cmChat').textContent(), greetings[id])
    assert((await p.locator('.cmIdentity').innerText()).includes(person.name))
    assert((await p.locator('.cmChapter').innerText()).includes(memories[id].title))
    assert(
      await canvas.evaluate(
        (c) => c.isConnected && c.parentElement.classList.contains('painted') && c.width > 1 && c.height > 1,
      ),
    )
    if (id % 10 === 9 || process.env.CAPTURE_VISITORS) {
      await cm('Greet')
      assert.equal(await p.locator('.cmChat').textContent(), person.quote)
      await snap(id)
      console.log(id, person.name, v.triangles, v.geometries)
    }
  }
  await cm('Step', 1)
  assert.equal((await state()).portrait.id, 0)
  await cm('Step', -1)
  assert.equal((await state()).portrait.id, 79)
  await cmd('back', undefined, '.fDialogTop ')
  assert.equal((await state()).dialog, 'cmIndex')
  await cmd('close', undefined, '.fDialogTop ')
  const after = await state()
  assert(!after.storage && !after.warning && after.paused)
  assert.deepEqual(after.profile.home, s.home)
  assert.deepEqual(after.profile.cars, s.cars)
  console.log('PASS 80 interactive portraits, one WebGL canvas. Peak geometries', peak, 'and triangles', max)
  assert.deepEqual(errors, [])
} catch (e) {
  console.log(errors)
  await snap('fail').catch(() => {})
  throw e
} finally {
  await browser.close()
}
