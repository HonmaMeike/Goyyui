import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { resizeGame } from './storm-sizes.mjs'
import { trained, readyAt, advance, startedAt } from './infinity-fixture.mjs'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { validFleet, migrateFleet } from '../src/fleetSave.js'
import { checkpoint } from '../src/infinity/run.js'

// Reach an intermission through ordinary wave victories. Each browser has its
// own offline storage, and receives a normal export, never a debug command.
export function intermission(wave, s = trained(), signal) {
  readyAt(wave, s, false, signal)
  const b = new InfinityBattle(simulation(s), s.infinity.run)
  b.open()
  advance(b)
  assert(checkpoint(s, b))
  assert(validFleet(s))
  return s
}
export async function field() {
  const { p, browser, dir, state, errors, touch } = await play({ actionTimeout: 40000 })
  const key = 'goyyui.rail.fleet.progress'
  const size = touch ? [390, 844] : [1280, 760]
  await p.setViewportSize({ width: size[0], height: size[1] })
  await p.clock.install({ time: new Date(startedAt - 3000) })
  await p.clock.pauseAt(new Date(startedAt))
  const step = async (ms = 124) => {
    await p.clock.fastForward(ms)
    assert.deepEqual(errors, [])
  }
  const advanceFrames = async (n, dt = 124) => {
    for (let i = 0; i < n; i++) await step(dt)
  }
  async function until(fn, n = 220) {
    let g = await state()
    for (let i = 0; i < n; i++) {
      if (fn(g)) return g
      await step()
      g = await state()
    }
    throw Error([fn, g.phase, g.wave, g.time, g.issue, g.living].join(' '))
  }
  async function shot(name) {
    const { width, height } = p.viewportSize()
    await p.screenshot({
      path: dir + '/fate-' + name + '-' + width + 'x' + height + '.jpg',
      quality: 96,
      timeout: 60000,
    })
  }
  async function press(query) {
    const el = p.locator(query + ':visible').first()
    const pt = await el.evaluate((e) => {
      e.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      const r = e.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      return !e.disabled && e.contains(document.elementFromPoint(x, y)) ? [x, y] : null
    })
    assert(pt, 'Unreachable ' + query)
    if (touch) await p.touchscreen.tap(...pt)
    else await p.mouse.click(...pt)
    await step(36)
  }
  const station = (id) => press('[data-ui="st-' + id + '"]')
  const ix = (id) => press('[data-ix="' + id + '"]')
  const raw = async () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).run.data, key)
  async function load(s) {
    // Replacing the page first stops a previous owner from autosaving over
    // the next fixture. Only the most recent initializer wins on navigation.
    if (s) {
      const archive = typeof s === 'string' ? s : archiveFleet(s)
      await p.addInitScript(
        ({ archive, key, id }) => {
          const seen = Number(sessionStorage.getItem('fixture') || 0)
          if (seen < id) {
            localStorage.setItem(key, archive)
            sessionStorage.setItem('fixture', String(id))
          }
        },
        { archive, key, id: ++serial },
      )
    }
    await p.goto('http://127.0.0.1/?inspect', { timeout: 120000 })
    await p.evaluate(() => document.fonts.ready)
    await until((g) => g.depot?.view?.draws)
    await station('tide')
    await station('tideTab4')
    await station('tideEndless')
    const g = await until((g) => g.infinity)
    assert(!g.issue, g.issue)
    const current = await raw()
    assert(validFleet(migrateFleet(current)))
    assert.deepEqual(g.pending, migrateFleet(current).infinity.run)
    return g
  }
  let serial = 0
  const resize = (width, height) => resizeGame(p, { width, height }, 48)
  async function checkLayout() {
    const overflow = await p.evaluate(() => {
      const fails = []
      for (const b of document.querySelectorAll('.ixRoot :is(button,select)')) {
        const r = b.getBoundingClientRect()
        if (!r.width || !r.height || b.closest('[inert]') || getComputedStyle(b).visibility === 'hidden')
          continue
        if (r.x < -1 || r.right > innerWidth + 1 || r.height < 30 || b.scrollWidth > b.clientWidth + 3)
          fails.push([b.dataset.ix || b.tagName, r.x, r.width, r.height, b.scrollWidth - b.clientWidth])
      }
      if (document.documentElement.scrollWidth > innerWidth + 1) fails.push('page')
      return fails
    })
    assert.deepEqual(overflow, [], JSON.stringify(p.viewportSize()) + ' ' + JSON.stringify(overflow))
  }
  async function sizes(label) {
    await checkLayout()
    await shot(label)
    if (!touch) return
    for (const [w, h] of [[320, 568], [568, 320], [844, 390], [768, 1024], [412, 915], size]) {
      await resize(w, h)
      if (w === 320 || h === 320 || w === 844) await shot(label)
      await checkLayout()
    }
  }
  return {
    p,
    shot,
    state,
    ix,
    step,
    press,
    browser,
    load,
    raw,
    errors,
    touch,
    until,
    advanceFrames,
    resize,
    sizes,
    checkLayout,
  }
}
