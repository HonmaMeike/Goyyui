import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Exercise the actual offline build with keyboard or concurrent touch inputs.
export async function play({ actionTimeout = 16000 } = {}) {
  const root = process.env.RAIL_HTML || fileURLToPath(new URL('../dist/Rail.html', import.meta.url))
  const dir = process.env.PLAY_OUTPUT || 'playtest-output'
  await mkdir(dir, { recursive: true })
  const exe = process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({ executablePath: exe, args: ['--enable-unsafe-swiftshader'] })
  const errors = []
  const touch = process.argv.includes('--touch')
  const context = await browser.newContext({
    viewport: touch ? { width: 390, height: 844 } : { width: 1080, height: 660 },
    offline: true,
    hasTouch: touch,
    isMobile: touch,
  })
  const page = await context.newPage()
  const p = page
  async function connect(page) {
    page.on('pageerror', (e) => errors.push(String(e.stack)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('requestfailed', (r) => errors.push('request failed ' + r.url().slice(0, 85)))
    // Serve a single HTML response from disk. Fail any attempt to fetch other assets.
    await page.route('**/*', (route) => {
      if (route.request().url() === 'http://127.0.0.1/?inspect')
        return route.fulfill({ path: root, contentType: 'text/html; charset=utf-8' })
      return route.abort()
    })
    return page
  }
  await connect(page)
  // A second isolated tab shares this test's origin, never a real profile.
  const newTab = async () => connect(await context.newPage())
  const state = () => p.evaluate(() => window.inspectGame())
  const wait = async (expr, t = 10000) =>
    p.waitForFunction('(()=>{const s=window.inspectGame();return ' + expr + '})()', null, { timeout: t })
  const key = async (k) => p.keyboard.press(k)
  const select = async (sel) => {
    const loc = p.locator(sel + ':visible').first()
    if (touch && sel.includes('^="loot"')) {
      const rect = await loc.boundingBox({ timeout: 9000 })
      await p.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
    } else if (touch) await loc.tap({ timeout: actionTimeout })
    else await loc.click({ timeout: actionTimeout })
  }
  const ui = async (id) => {
    // A software renderer can still be compiling the first station frame
    // after the document loads. Keep that cost out of the input timeout.
    if (['fleet', 'start-rail', 'help-rail', 'log-rail'].includes(id))
      await wait('!s.depot || s.depot.failed || s.depot.view?.draws > 0', 60000)
    // Old-line recordings are deliberately reached through the log.
    // Use real navigation so that a missing link in the release fails here.
    if (
      (id === 'start-rail' || id === 'sprint') &&
      !(await p.locator('[data-ui="' + id + '"]:visible').count())
    )
      await ui('log-rail')
    if (id === 'hunt') {
      await ui('network')
      await select('[data-f="netRealm"][data-id="0"]')
      return select('.nwDetails [data-f="htBoard"]')
    }
    await select('[data-ui="' + id + '"]')
    if (id === 'fleet') await wait('!s.depot?.leaving', 30000)
  }
  const act = (id) => select('[data-act="' + id + '"]')
  const cdp = touch ? await page.context().newCDPSession(page) : null
  let touching = false
  async function touchInput(type, touchPoints = []) {
    // If a skill ended the leg, both fingers were already lifted. Chromium
    // rejects a second touchEnd without an intervening touchStart.
    if (type === 'touchEnd' && !touching) return
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    touching = type === 'touchStart'
  }
  const center = async (id, index) => {
    // The leg can finish between observing the cooldown and tapping. Read
    // phase and geometry in one frame, skipping inputs after arrival.
    const box = await page.evaluate((name) => {
      const { phase, panel } = window.inspectGame()
      if (phase !== 'run' || panel) return null
      const button = document.querySelector('[data-act="' + name + '"]')
      if (!button?.getClientRects().length) throw Error('Missing battle control ' + name)
      return button.getBoundingClientRect().toJSON()
    }, id)
    if (!box) return null
    const { x, y, width: w, height: h } = box
    const { width, height } = page.viewportSize()
    assert(x >= -0.8 && y >= -0.8 && x + w <= width + 0.8 && y + h <= height + 0.8, 'out of bounds ' + id)
    return { x: x + w / 2, y: y + h / 2, id: index }
  }
  // Read button positions before the green interval. Waiting for layout and
  // visibility checks after the cue would add a few frames to a touch.
  let cable
  async function startFire() {
    cable = null
    if (!touch) return p.keyboard.down('Space')
    if (!(await state()).auto) await act('auto')
    assert((await state()).auto, 'touch auto-fire remains on after release')
  }
  const endFire = () => (touch ? touchInput('touchEnd') : p.keyboard.up('Space'))
  async function signal(rescue) {
    if (!rescue) return
    if (touch && cable?.target !== rescue.id) {
      cable = { target: rescue.id, button: await center('cable', 2) }
    }
    if (rescue.inside) await press('f')
  }
  const press = async (k) => {
    if (!touch) return key(k)
    const name = { w: 'turbo', q: 'shock', e: 'arc', f: 'cable' }[k]
    const button = k === 'f' ? cable.button : await center(name, 2)
    if (!button) return
    await touchInput('touchStart', [button])
    await touchInput('touchEnd')
  }
  async function log(id) {
    const s = await state()
    await writeFile(dir + '/' + id + '.json', JSON.stringify(s, null, 2))
    console.log(
      id,
      JSON.stringify({
        ...s,
        near: undefined,
        foes: undefined,
        targets: undefined,
        graphics: s.graphics?.fps,
      }),
    )
  }
  async function shot(id) {
    if ((await state()).panel) await p.waitForTimeout(280)
    await p.screenshot({ path: dir + '/' + id + '.jpg', quality: 91 })
    await log(id)
  }

  return {
    browser,
    newTab,
    p,
    dir,
    errors,
    touch,
    state,
    wait,
    key,
    ui,
    act,
    select,
    shot,
    press,
    startFire,
    endFire,
    signal,
  }
}
