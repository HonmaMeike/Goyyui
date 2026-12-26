// Advance only the browser clock. The offline game decodes its own audio
// banks and draws all effects to the production WebGL inspection scene.
import { play } from './play.mjs'
import assert from 'node:assert/strict'
import { giants, awakenings } from '../src/cataclysm/catalog.js'

const { p, browser, errors, state, dir, touch } = await play({ actionTimeout: 40000 })
const mode = touch ? 'phone' : 'pc'
const shot = (tag) =>
  p.screenshot({ path: dir + '/specimen-' + mode + '-' + tag + '.jpg', quality: 93, timeout: 58000 })
const advance = async (test) => {
  let observed
  for (let i = 0; i < 90; i++) {
    await p.clock.fastForward(119)
    observed = await state()
    if (test(observed)) return observed
  }
  assert.fail('Stalled at ' + JSON.stringify(observed?.inspection))
}
async function click(selector) {
  const item = p.locator(selector + ':visible').first()
  await item.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'nearest' }))
  const { x, y } = await item.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })
  assert(
    await item.evaluate((el, { x, y }) => el.contains(document.elementFromPoint(x, y)), { x, y }),
    selector,
  )
  if (touch) await p.touchscreen.tap(x, y)
  else {
    await p.mouse.click(x, y)
    await p.mouse.move(1, 1)
  }
}
const look = (name) => click('[data-look="' + name + '"]')
const progress = () =>
  p.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.endsWith('.progress'))))
const audition = async (k, age, cue, id) => {
  await look('cue' + k)
  const s = await advance(
    (s) => s.inspection?.shot === k && !s.inspection.waiting && s.inspection.elapsed >= age,
  )
  assert(s.sound.effects.recent.includes(cue), JSON.stringify({ k, cue, recent: s.sound.effects.recent }))
  assert(s.inspection.detail && s.inspection.triangles > 1000)
  assert.equal(s.inspection.lights.overflow, 0)
  assert.deepEqual(s.sound.effects.failed, [])
  if (id) await shot(id)
}
try {
  const date = new Date('2026-12-21T12:00:00Z')
  await p.clock.install({ time: new Date(+date - 10000) })
  await p.clock.pauseAt(date)
  await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
  await p.evaluate(() => document.fonts.ready)
  await advance((s) => s.depot?.view?.draws > 0)
  await click('[data-ui="st-storm"]')
  await p.clock.fastForward(125)
  const before = await progress()
  await click('[data-ui="showroom-giant0"]')
  await advance((s) => s.inspection?.key === 'giant-strider' && s.inspection.detail)
  for (const [k, def] of giants.entries()) {
    await look('pick' + k)
    await p.clock.fastForward(125)
    await audition('roar', 0.31, 'roar' + k)
    for (const i of def.skills.keys()) {
      const seconds = i === 0 && [1, 4, 5].includes(k) ? 1.51 : 1.26
      await audition('warning' + i, seconds, 'siege' + k + i, def.id + '-' + i)
    }
    await audition('destroy', 1.79, 'destroy', k === 0 ? 'sever' : '')
    console.log('PASS', def.name, def.skills.join('、'), 'roar and destruction')
  }
  await look('tab0')
  for (const k of awakenings.keys()) {
    await look('pick' + k)
    await p.clock.fastForward(93)
    await audition('awaken', k === 7 ? 1.22 : 0.88, 'surge' + k, 'cast-' + k)
  }
  await click('[data-ui="unview"]')
  const restored = await advance((s) => s.depot?.sheet === 'storm' && !s.inspection)
  assert.deepEqual(await progress(), before)
  assert.equal(restored.sound.effects.loops, 0)
  assert.deepEqual(errors, [])
  console.log('PASS', mode, 'eight engine awakenings, no profile writes')
} catch (e) {
  console.log(errors, (await state()).inspection)
  await shot('failed').catch(() => {})
  throw e
} finally {
  await browser.close()
}
