// Drive the offline build through one real first-day raid. Freeze animation
// time for rotations so that every hit test uses the same attack window.
import assert from 'node:assert/strict'
import { newFleet } from '../src/fleetState.js'
import { archiveFleet } from './journey-fixture.mjs'
import { play } from './play.mjs'
import { resizeGame } from './storm-sizes.mjs'

const profile = newFleet(1008800224)
profile.speed = 2
const { p, dir, browser, touch, errors, state } = await play({ actionTimeout: 45000 })
const home = touch ? [390, 844] : [1280, 720]
const sizes = touch
  ? [[320, 568], [380, 460], [460, 320], [568, 320], [667, 375], [844, 390], [768, 1024], home]
  : [[1024, 640], [1440, 900], home]
const issues = []
const step = async (ms = 120) => {
  await p.clock.fastForward(ms)
  assert.deepEqual(errors, [])
}
const until = async (condition) => {
  for (let n = 0; n < 650; n++) {
    await step()
    const s = await state()
    if (condition(s)) return s
    if (s.result) assert.fail(JSON.stringify(s.result))
  }
  assert.fail(String(condition))
}
const hit = async (selector) => {
  const point = await p
    .locator(selector + ':visible')
    .first()
    .evaluate((button) => {
      const r = button.getBoundingClientRect()
      const x = r.left + r.width / 2
      const y = r.top + r.height / 2
      return button.contains(document.elementFromPoint(x, y)) && !button.disabled ? [x, y] : null
    })
  assert(point, selector)
  if (touch) await p.touchscreen.tap(...point)
  else await p.mouse.click(...point)
  await step(32)
}
const shot = async (id) => {
  const { width, height } = p.viewportSize()
  await p.screenshot({
    path: dir + '/tide-' + id + '-' + width + 'x' + height + '.jpg',
    animations: 'disabled',
    quality: 95,
    timeout: 65000,
  })
}
async function rotate(id) {
  for (const [width, height] of sizes) {
    await resizeGame(p, { width, height }, 24)
    const problems = await p.evaluate(() => {
      const list = []
      for (const el of document.querySelectorAll('.fArena button')) {
        const r = el.getBoundingClientRect()
        if (!r.width || getComputedStyle(el).visibility === 'hidden') continue
        const name = el.dataset.f || el.dataset.ui
        if (r.left < -1 || r.right > innerWidth + 1 || r.y < -1 || r.bottom > innerHeight + 1)
          list.push([name, 'edge', r.x, r.y, r.width, r.height])
        if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          list.push([name, 'covered'])
        if (r.width < 32 || r.height < 32) list.push([name, 'small', r.width, r.height])
        if (el.scrollWidth > el.clientWidth + 2)
          list.push([name, 'overflow', el.scrollWidth - el.clientWidth])
      }
      const view = document.querySelector('.fFocus').getBoundingClientRect()
      if (view.height < innerHeight * 0.36) list.push(['view', view.height])
      return list
    })
    if (problems.length) issues.push([id, width, height, problems])
    await shot(id)
  }
}

try {
  await p.setViewportSize({ width: home[0], height: home[1] })
  await p.clock.install({ time: new Date(profile.lastAt - 10000) })
  await p.clock.pauseAt(new Date(profile.lastAt))
  const theme = process.env.RAIL_THEME || 'sunset'
  await p.addInitScript(
    ({ raw, theme }) => {
      localStorage.setItem('goyyui.rail.fleet.progress', raw)
      localStorage.setItem('Goyyui-rail.theme', theme)
    },
    { raw: archiveFleet(profile), theme },
  )
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await p.evaluate(() => document.fonts.ready)
  await until((s) => s.depot?.view?.draws > 0)
  await hit('[data-ui=st-tide]')
  await hit('[data-ui=st-tideGo]')
  await until((s) => s.tide && s.time > 1.55)
  assert.equal(await p.locator('html').getAttribute('data-livery'), theme)
  assert.match(await p.locator('.tdHorn').innerText(), /20%/)
  await hit('[data-f=pause]')
  const stopped = (await state()).time
  await rotate('approach')
  assert.equal((await state()).time, stopped)
  await hit('.tdMore')
  assert(await p.locator('.fDock').isVisible())
  await shot('navigation')
  await hit('.tdMore')
  await hit('[data-ui=camera]')
  await hit('[data-ui=lens]')
  await hit('[data-ui=recenter]')
  if (touch) await hit('.tdEye')
  else await p.keyboard.press('u')
  assert(await p.locator('.fDock').isHidden())
  assert(await p.locator('.tdHorn').isHidden())
  await shot('quiet')
  if (touch) await hit('.tdRestore')
  else await p.keyboard.press('u')
  assert(await p.locator('.tdHorn').isVisible())
  await hit('[data-f=pause]')
  await until((s) => s.time >= 3.2)
  if (touch) await hit('.tdHorn')
  else await p.keyboard.press('v')
  assert.equal((await state()).tide.horns, 1)
  assert(await p.locator('.tdHorn').isDisabled())
  await until((s) => s.time > 12.7)
  assert.match(await p.locator('.tdHorn').innerText(), /45%/)
  await shot('swarm')
  const rise = await until((s) => s.tide?.boss?.age >= 1)
  console.log('Boss appeared at', rise.time)
  await hit('[data-f=pause]')
  await rotate('boss')
  await hit('[data-f=pause]')
  await hit('[data-f=tidePart][data-id="2"]')
  assert.equal((await state()).tide.boss.target, 2)
  await hit('.tdCore')
  assert.equal((await state()).tide.boss.target, -1)
  await until((s) => s.tide.boss.attack)
  await step()
  await shot('warning')
  await until((s) => s.tide.boss.phase === 3)
  if (touch) await hit('[data-f=ride][data-id=auto]')
  await until((s) => s.tide.boss.final > 0)
  await step()
  await shot('core')
  assert.match(await p.locator('.tdAlert').innerText(), /主炮/)
  assert.equal((await state()).tide.boss.primed, false)
  if (touch) await hit('[data-id=pulse]')
  await until((s) => s.result?.win)
  await shot('arrival')
  assert.deepEqual(issues, [])
  assert.deepEqual(errors, [])
  console.log(
    'PASS tide horn, pause, camera, part targeting, final cannon and arrival on',
    sizes.length,
    'screens',
  )
} finally {
  await browser.close()
}
