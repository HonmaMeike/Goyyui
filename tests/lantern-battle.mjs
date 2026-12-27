// Settle through the ordinary HUD. No profile injection or outcome overrides.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
const { browser, p, ui, wait, state, select, touch, dir, errors } = await play({ actionTimeout: 45000 })
const ar = (id) => select('[data-ar="' + id + '"]')
const shot = (name) =>
  p.screenshot({
    path: dir + '/lantern-' + name + (touch ? '-phone' : '') + '.jpg',
    quality: 94,
    timeout: 65000,
    animations: 'disabled',
  })
const title = async () => {
  await p.goto('http://127.0.0.1/?inspect', { timeout: 85000 })
  await wait('s.depot?.view?.draws>0', 80000)
}
try {
  await title()
  await ui('arena')
  await wait("s.phase==='lobby'", 50000)
  await ar('mode:peak')
  await ar('start')
  await ar('engage')
  await wait("s.phase==='run'&&s.contest.time>0", 80000)
  await ar('pause')
  await ar('retire')
  await ar('forfeit')
  await wait("s.phase==='result'", 45000)
  await p.locator('.ar-total.rrRain').waitFor()
  assert.equal((await state()).standing.logs[0].outcome, 'retreat')
  await shot('rain')
  await ar('home')
  await wait('s.depot?.view?.draws>0', 80000)
  if (touch) {
    await ui('fleet')
    await wait('s.time>0', 70000)
    await select('[data-f="speed"]')
    await wait('s.result?.arrival', 200000)
    await p.locator('#fResult.nwArrival:not(.rrRain)').waitFor({ timeout: 13000 })
    await shot('arrival')
    await select('#fResult [data-f="netMap"]')
    await wait('s.dialog==="netWorld"', 27000)
    await select('[data-f="netRealm"][data-id="0"]')
    await wait('s.dialog==="netMap"', 27000)
  } else {
    await ui('boss')
    await wait("s.phase==='lobby'", 50000)
    await ar('start')
    await ar('engage')
    await wait("s.phase==='result'", 850000)
    await p.locator('.ar-total:not(.rrRain)').waitFor()
    const s = await state()
    assert.equal(s.contest.end.elapsed, 60)
    assert.equal(s.contest.end.damage, s.standing.best)
    await shot('summit')
    await p.setViewportSize({ width: 390, height: 844 })
    await shot('summit-portrait')
    await ar('dock')
    await wait("s.phase==='lobby'", 50000)
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS retreat, ' + (touch ? 'route and first arrival' : 'timed boss, both orientations and return'),
  )
} catch (e) {
  await shot('issue').catch(() => {})
  throw e
} finally {
  await browser.close()
}
