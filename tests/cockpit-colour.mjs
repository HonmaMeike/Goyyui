// Exercise the independent league cockpit. Restore real, deterministic matches
// in an isolated offline context so the charged skill and final ten seconds
// can be checked without speeding up the browser or bypassing combat input.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import { newFleet } from '../src/fleetState.js'
import { enlist } from '../src/arena/league.js'
import { Contest } from '../src/arena/match.js'

const { p, browser, ui, dir, select, state, wait, touch, errors, key } = await play({ actionTimeout: 60000 })
const ar = (cmd) => select('[data-ar="' + cmd + '"]')
const issues = []
const sizes = touch
  ? [
      [390, 844],
      [844, 390],
      [460, 320],
      [320, 568],
      [568, 320],
      [360, 640],
    ]
  : [
      [1280, 720],
      [900, 540],
      [740, 412],
    ]
const size = async ([width, height]) => {
  await p.setViewportSize({ width, height })
  await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))
}
async function inspect(name) {
  const { width, height } = p.viewportSize()
  const id = name + '-' + width + 'x' + height
  const problems = await p.evaluate(() => {
    const panel = document.querySelector('.ar-pane,.ar-field:not([inert] *)')
    const found = []
    const names = (n) => n?.dataset.ar || n?.className || n?.tagName
    for (const n of panel.querySelectorAll(
      '.ar-scroll,.ar-opponent,.ar-armor,.ar-aim button span,.ar-bottom,.ar-pips,.ar-tally,.ar-contrib,.ar-options,button',
    )) {
      if (!n.offsetWidth) continue
      // Two circular tools deliberately let the P/H key caps project outside
      // their rim. Their actual button bounds and hit tests still apply.
      if (!n.matches('.ar-top button') && n.scrollWidth > n.clientWidth + 1)
        found.push([names(n), 'overflow', n.scrollWidth - n.clientWidth])
      if (n.tagName !== 'BUTTON') continue
      const r = n.getBoundingClientRect()
      if (n.closest('.ar-field') && Math.min(r.height, r.width) < 38) found.push([names(n), 'small'])
      if (n.closest('.ar-aim,.ar-scroll')) continue
      if (r.x < -1 || r.y < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
        found.push([names(n), 'clipped'])
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (!n.disabled && !n.contains(hit)) found.push([names(n), 'covered', names(hit)])
    }
    return found
  })
  if (problems.length) issues.push([id, problems])
  await p.screenshot({
    path: dir + '/cockpit-' + id + '.jpg',
    quality: 92,
    animations: 'disabled',
    timeout: 60000,
  })
  console.log(id, JSON.stringify(problems))
}
async function open(profile, mode) {
  await size(sizes[0])
  await p.evaluate((raw) => localStorage.setItem('goyyui.rail.fleet.progress', raw), archiveFleet(profile))
  await p.reload({ timeout: 75000 })
  await ui(mode === 'boss' ? 'boss' : 'arena')
  await wait("s.phase==='lobby'", 60000)
  if (mode === 'peak') await ar('mode:peak')
  await ar('start')
  await ar('engage')
  await wait("s.phase==='run'", 100000)
}
try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('http://127.0.0.1/?inspect', { timeout: 75000 })
  const longTrain = huntTrain(15, 0)
  enlist(longTrain, 'peak', 350)
  await open(longTrain, 'peak')
  await ar('focusCar:0')
  await wait('s.contest.us.locked && s.contest.us.focus===0', 30000)
  const selected = await p
    .locator('.ar-aim button:enabled')
    .evaluateAll((buttons) =>
      buttons.map((n) => [n.getAttribute('aria-pressed'), getComputedStyle(n).backgroundImage.slice(0, 80)]),
    )
  assert.equal(selected.filter(([v]) => v === 'true').length, 1)
  assert.notEqual(selected[0][1], selected[1][1], 'focus must have a distinct plate')
  assert.equal((await state()).plan.cars.length, 8)
  if (!touch) {
    await key('8')
    await wait('s.contest.us.focus===7', 30000)
    const visible = await p.locator('[data-ar="focusCar:7"]').evaluate((n) => {
      const target = n.getBoundingClientRect(),
        strip = n.parentElement.getBoundingClientRect()
      return target.left >= strip.left - 1 && target.right <= strip.right + 1
    })
    assert(visible, 'number key brings the selected target into the strip')
  }
  for (const dims of sizes) {
    await size(dims)
    await inspect('peak')
  }
  await ar('pause')
  await inspect('pause')
  await ar('rules')
  await inspect('rules')
  await ar('close')
  await ar('retire')
  await inspect('retire')
  await ar('forfeit')
  await inspect('contributions')
  await size(sizes[1])
  await inspect('contributions')
  await ar('home')

  const s = newFleet()
  s.tempest.auto = 0
  const match = new Contest(enlist(s, 'boss', 1584), s.arena.owned)
  match.update(43)
  assert.equal(match.drive.charge, 100)
  await open(s, 'boss')
  await inspect('primed')
  if (touch) await ar('awaken')
  else await key('s')
  await wait('s.contest.drive.ultimates>0', 30000)
  await inspect('cast')
  for (const dims of sizes.slice(1)) {
    await size(dims)
    await inspect('ring')
  }
  await wait('s.contest.left<10', 120000)
  await inspect('urgent')
  await wait("s.phase==='result'", 180000)
  await inspect('score')
  await size(sizes[1])
  await inspect('score')
  await size(sizes[0])
  await inspect('score')
  await ar('prize')
  await ar('recruit')
  await inspect('prize')
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log('PASS long formation, focus, pause and ring skill through settlement')
} finally {
  await browser.close()
}
