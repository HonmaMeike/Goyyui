import assert from 'node:assert/strict'
import { play } from './play.mjs'
const { browser, p, errors, touch, state, wait, key, ui, shot, press, startFire, endFire, signal } =
  await play()
const campaign = () =>
  p.evaluate(() => [
    localStorage.getItem('goyyui.rail.progress'),
    localStorage.getItem('goyyui.rail.progress.bak'),
  ])
const fail = process.argv.includes('--fail')
const size = async (width, height) => {
  await p.setViewportSize({ width, height })
  await p.waitForTimeout(300)
}
const fit = async () => {
  const box = await p
    .locator('#sheet')
    .evaluate((s) => [s.clientWidth, s.scrollWidth, s.clientHeight, s.scrollHeight])
  assert(box[1] - box[0] <= 1 && box[3] - box[2] <= 1, 'clipping ' + box.join('/'))
}
try {
  await p.goto('http://127.0.0.1/?inspect')
  await shot('rush-home')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  await key('f')
  await key('f')
  await key('f')
  await key('1')
  await ui('pause')
  await ui('menu')
  const archived = await campaign()
  assert(JSON.parse(archived[0]).run)
  await shot('rush-home-save')
  await ui('sprint')
  await wait('s.panel==="sprint"')
  await shot('rush-brief')
  await fit()
  await ui('rush')
  await wait('s.phase==="run" && s.rush', 16000)
  await ui('pause')
  await wait('s.panel==="pause"')
  await ui('again')
  await wait('s.panel==="confirm"')
  await ui('back')
  await ui('resume')
  await wait('s.phase==="run"')
  assert.deepEqual(await campaign(), archived)
  if (fail) await key('a')
  if (!fail) {
    await startFire()
    await press('w')
  }
  const seen = new Set()
  let halfway = false
  for (let i = 0; i < 1200; i++) {
    const s = await state()
    if (s.panel || s.phase !== 'run') break
    if (!fail) {
      await signal(s.rescue)
      if (s.turbo <= 0 && (s.barrage || s.enemies > 5)) await press('w')
      if (s.shock <= 0 && (s.barrage || s.enemies >= 6)) await press('q')
      if (s.charge >= 100 && s.enemies >= 3) await press('e')
    }
    const r = s.rescue
    if (
      r &&
      !seen.has(r.id + r.phase) &&
      ['approach', 'aim', 'transfer', 'aboard', 'lost'].includes(r.phase) &&
      (r.phase !== 'transfer' || r.age > 0.84)
    ) {
      await shot('rush-' + r.id + '-' + r.phase)
      seen.add(r.id + r.phase)
    }
    if (!halfway && s.elapsed >= 30) {
      halfway = true
      await shot('rush-midway')
    }
    await p.waitForTimeout(s.rescue ? 83 : 245)
  }
  await endFire()
  await wait('s.panel==="rushOver"')
  await shot('rush-report')
  await fit()
  const s = await state()
  console.log('Result', JSON.stringify(s.rush), s.elapsed)
  assert.deepEqual(await campaign(), archived)
  if (fail) {
    assert(!s.rush.survived)
    assert.equal(s.rushBest, 0)
  } else {
    assert(s.rush.survived)
    assert.equal(s.escorts.length, 3)
    assert.equal(s.rush.score, s.rushBest)
    assert(s.rush.score >= 3000)
    assert(s.elapsed >= 60 && s.elapsed < 60.02)
    assert(s.salvos > 0)
  }
  if (touch) {
    await size(568, 320)
    await shot('rush-short')
    await fit()
  }
  await ui('rush')
  await wait('s.phase==="run" && s.rush')
  const retry = await state()
  assert.deepEqual(retry.escorts, [])
  assert.equal(retry.rush.score, 0)
  await ui('pause')
  await ui('menu')
  await p.reload()
  assert.deepEqual(await campaign(), archived)
  assert.equal((await state()).rushBest, s.rushBest)
  await shot('rush-best')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  const train = await state()
  assert.equal(train.stage, 0)
  assert.deepEqual(train.cars, ['loco', 'coach', 'gun'])
  assert.deepEqual(errors, [])
  console.log('PASS independent timed rescue, retry, high score and campaign continuity')
} catch (error) {
  console.error(error, errors)
  await shot('rush-error').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
