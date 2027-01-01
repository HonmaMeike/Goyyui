import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { resizeGame } from './storm-sizes.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { startedAt } from './infinity-fixture.mjs'

export const slotKey = 'goyyui.rail.fleet.progress'
export const offline = 'http://127.0.0.1/?inspect'
export const sizes = [
  [320, 568],
  [568, 320],
  [844, 390],
  [412, 915],
  [768, 1024],
  [390, 844],
  [1280, 720],
]
export async function harness(s) {
  const h = await play({ actionTimeout: 50000 })
  const { p, touch, state, errors, dir } = h
  const start = touch ? [390, 844] : [1280, 720]
  const step = async (ms = 125) => {
    await p.clock.fastForward(ms)
    assert.deepEqual(errors, [])
  }
  const until = async (f, n = 260) => {
    for (let i = 0; i < n; i++) {
      await step()
      const g = await state()
      if (f(g)) return g
    }
    const g = await state()
    assert.fail([f, g.phase, g.time, g.issue, g.bell?.leg, g.depot?.sheet, g.depot?.failed].join(' '))
  }
  const shot = async (name) => {
    const { width, height } = p.viewportSize()
    await p.screenshot({ path: dir + '/bell-' + name + '-' + width + 'x' + height + '.png', timeout: 75000 })
  }
  const tap = async (x, y) => {
    if (touch) await p.touchscreen.tap(x, y)
    else await p.mouse.click(x, y)
    await step(34)
  }
  const press = async (selector) => {
    const pos = await p
      .locator(selector + ':visible')
      .first()
      .evaluate(
        (el) => {
          el.scrollIntoView({ block: 'nearest', behavior: 'instant' })
          const r = el.getBoundingClientRect(),
            x = r.x + r.width / 2,
            y = r.y + r.height / 2
          return { x, y, enabled: !el.disabled && el.contains(document.elementFromPoint(x, y)) }
        },
        null,
        { timeout: 7500 },
      )
    assert(pos.enabled, 'Control is covered or disabled ' + selector + ' ' + JSON.stringify(pos))
    await tap(pos.x, pos.y)
  }
  const station = (id) => press('[data-ui="st-' + id + '"]')
  const command = (id) => press('[data-br="' + id + '"]')
  const keyboard = async (k) => {
    await p.keyboard.press(k)
    await step(33)
  }
  const resize = async ([width, height]) => {
    await resizeGame(p, { width, height }, 127)
    assert.deepEqual(errors, [])
  }
  const load = async () => {
    await p.goto(offline, { timeout: 120000 })
    await p.evaluate(() => document.fonts.ready)
    await until((g) => g.depot?.view?.draws)
  }
  const open = async () => {
    if (touch) await station('bell')
    else await keyboard('h')
    assert.equal((await state()).depot.sheet, 'bell')
  }
  const launch = async () => {
    await station('bellGo')
    return until((g) => g.fleet && g.bell)
  }
  const data = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)).run.data, slotKey)
  const setup = async () => {
    await p.setViewportSize({ width: start[0], height: start[1] })
    await p.clock.install({ time: new Date(startedAt - 3000) })
    await p.clock.pauseAt(new Date(startedAt))
    if (s)
      await p.addInitScript(
        ({ key, raw }) => {
          if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
        },
        { key: slotKey, raw: typeof s === 'string' ? s : archiveFleet(s) },
      )
  }
  const test = async (f) => {
    try {
      await setup()
      await load()
      await f()
      assert.deepEqual(errors, [])
    } catch (e) {
      await shot('failure').catch(() => {})
      console.error(errors.slice(-2))
      throw e
    } finally {
      await h.browser.close()
    }
  }
  return {
    ...h,
    test,
    launch,
    open,
    data,
    load,
    step,
    until,
    shot,
    station,
    command,
    tap,
    press,
    resize,
    keyboard,
    start,
  }
}
