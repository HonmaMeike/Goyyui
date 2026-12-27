// A single offline profile. Change each paint through both real control rooms.
// Use the game clock to prove that changing paint doesn't resume combat.
import assert from 'node:assert/strict'
import { play } from './play.mjs'

const { p, dir, errors, browser, state, touch } = await play({ actionTimeout: 60000 })
const epoch = Date.UTC(2026, 10, 17, 12)
const key = 'Goyyui-rail.theme'
const paints = { sunset: '#fff2e2', orchid: '#f7eaff', carbon: '#f9f6f1' }
const root = p.locator('html')
const mode = touch ? 'touch' : 'mouse'
const shot = (page, id) =>
  p.screenshot({
    path: dir + '/livery-' + mode + '-' + page + '-' + id + '.jpg',
    quality: 95,
    type: 'jpeg',
    animations: 'disabled',
    timeout: 90000,
  })
const step = async (n) => {
  await p.clock.fastForward(n)
  assert.deepEqual(errors, [])
}
async function until(test) {
  for (let i = 0; i < 160; ++i) {
    if (test(await state())) return
    await step(110)
  }
  throw Error('timed out ' + test)
}
async function tap(selector, keyboard = false) {
  const button = p.locator(selector + ':visible').first()
  const [x, y] = await button.evaluate(
    (b) => {
      b.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      const r = b.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2
      if (b.disabled || !b.contains(document.elementFromPoint(x, y)))
        throw Error('button not reachable ' + b.outerHTML.slice(0, 100))
      if (b.dataset.f === 'livery' && (b.clientWidth + 1 < b.scrollWidth || r.height < 40))
        throw Error('paint control clipped')
      return [x, y]
    },
    null,
    { timeout: 60000 },
  )
  if (keyboard && !touch) {
    await button.focus()
    await p.keyboard.press('Enter')
    assert(await button.evaluate((b) => b === document.activeElement))
  } else if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
  await step(65)
}
async function selected(id, expected = id) {
  assert.equal(await root.getAttribute('data-livery'), id)
  assert.equal(await p.locator('meta[name="theme-color"]').getAttribute('content'), paints[id])
  const pressed = p.locator('.cxLivery [aria-pressed="true"]:visible')
  assert.equal(await pressed.count(), 1)
  assert.equal(await pressed.getAttribute('data-id'), id)
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), key), expected)
}
async function change(id) {
  await tap('.cxLivery button[data-id="' + id + '"]', true)
  await selected(id)
}
// Prices have a coin icon and a nested amount. Level labels must not tint
// that amount dark on a primary button (or white on the pale bulk button).
async function prices(panel, expected) {
  const amounts = await p.locator(panel + ' [data-f=slotUpgrade]:visible').evaluateAll((buttons) => {
    function luminance(rgb) {
      const [r, g, b] = rgb
        .match(/\d+/g)
        .slice(0, 3)
        .map((n) => {
          const v = Number(n) / 255
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    return buttons.map((button) => {
      const cost = button.querySelector('.fCash b')
      const style = getComputedStyle(button)
      const ink = getComputedStyle(cost).color
      const stops = style.backgroundImage.match(/rgb\([^)]+\)/g) || [style.backgroundColor]
      if (ink !== style.color || cost.offsetWidth < 1) throw Error('hidden price ' + button.textContent)
      for (const color of stops) {
        const a = luminance(color),
          b = luminance(ink)
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
        if (ratio < 4.5) throw Error('low price contrast ' + [button.textContent, ink, color, ratio])
      }
      return Number(cost.textContent)
    })
  })
  assert.deepEqual(amounts, expected)
}
async function checkSurface(selectors) {
  const result = await p.evaluate((selectors) => {
    const styles = selectors.map((sel) => {
      const b = document.querySelector(sel)
      if (!b || !b.getClientRects().length) throw Error('missing ' + sel)
      const style = getComputedStyle(b)
      const colors = [
        ...(style.backgroundImage + ' ' + style.backgroundColor).matchAll(
          /rgba?\((\d+), (\d+), (\d+)(?:, ([.\d]+))?\)/g,
        ),
      ]
        .map((m) => m.slice(1).map(Number))
        .filter(([, , , a]) => Number.isNaN(a) || a > 0.5)
      if (!colors.length || colors.some(([r, g, b]) => g > r + 13 && g > b && r < 130))
        throw Error('unexpected paint on ' + sel + ' ' + style.backgroundImage)
      return [sel, style.backgroundImage, style.backgroundColor].join(' ')
    })
    return styles
  }, selectors)
  return result
}
try {
  await p.clock.install({ time: new Date(epoch - 10000) })
  await p.clock.pauseAt(new Date(epoch))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  const ready = () => until((s) => s.depot?.view?.draws > 0 || s.depot?.failed)
  await ready()
  assert.equal(await root.getAttribute('data-livery'), 'sunset')
  await tap('[data-ui=settings]')
  await selected('sunset', null)
  const saved = (await state()).profile
  for (const id of Object.keys(paints)) {
    await change(id)
    await shot('station', id)
  }
  assert.deepEqual((await state()).profile, saved)
  await p.reload({ timeout: 90000 })
  await ready()
  assert.equal(await root.getAttribute('data-livery'), 'carbon')
  await tap('[data-ui=fleet]')
  await until((s) => s.fleet && s.time > 1.75)
  await tap('[data-f=pause]')
  const paused = (await state()).time
  const hud = [],
    tickets = []
  for (const id of Object.keys(paints)) {
    await tap('.fTopTools [data-f=settings]')
    await change(id)
    await step(310)
    await tap('#fModal [data-f=close]')
    assert.equal((await state()).time, paused)
    hud.push(
      await checkSurface([
        '.fTop',
        '.fSpeedTip',
        '.fHealth',
        '.fBattleBar .fReceive',
        '.fNav button[aria-pressed=true]',
      ]),
    )
    await shot('battle', id)
    await tap('[data-f=tab][data-id=draw]')
    tickets.push(await checkSurface(['.geBar', '.fWishlist', '.rrCounter', '.rrDrawButtons .fMint']))
    await shot('booking', id)
    await tap('[data-f=tab][data-id=fight]')
    assert.equal((await state()).time, paused)
  }
  for (const shots of [hud, tickets]) {
    for (const [i] of shots[0].entries())
      assert.equal(new Set(shots.map((s) => s[i])).size, 3, 'distinct finishes ' + shots[0][i])
  }
  await tap('[data-f=tab][data-id=market]')
  await tap('[data-f=supply][data-id=daily]')
  await tap('[data-f=morning]')
  await tap('#fModal [data-f=close]')
  await tap('[data-f=tab][data-id=garage]')
  await tap('[data-f=car][data-id=engine]')
  await tap('[data-f=upgrade][data-id="1"]')
  await tap('[data-f=upgrade][data-id="1"]')
  await tap('[data-f=tab][data-id=fight]')
  const coins = (await state()).profile.coins
  for (const id of Object.keys(paints)) {
    await tap('.fTopTools [data-f=settings]')
    await change(id)
    await tap('#fModal [data-f=close]')
    await tap('[data-f=tab][data-id=garage]')
    await tap('[data-f=car][data-id=guard]')
    await prices('.fGarage', [70])
    await tap('[data-f=gun][data-id="0"]')
    await prices('#fModal', [70, 164, 42])
    await shot('prices', id)
    await tap('#fModal [data-f=close]')
    await tap('[data-f=tab][data-id=fight]')
    assert.equal((await state()).profile.coins, coins)
    assert.equal((await state()).time, paused)
  }
  await tap('[data-f=pause]')
  await until((s) => s.time > paused + 0.1)
  await p.evaluate((k) => localStorage.setItem(k, 'outdated-name'), key)
  await p.reload({ timeout: 90000 })
  await ready()
  assert.equal(await root.getAttribute('data-livery'), 'sunset')
  // Simulate a viewer allowing reads but denying writes only to the theme.
  await p.evaluate((k) => {
    const native = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === k) throw new DOMException('Preferences blocked', 'QuotaExceededError')
      return native.call(this, key, value)
    }
  }, key)
  await tap('[data-ui=settings]')
  await p.setViewportSize({ width: 320, height: 568 })
  await step(88)
  await tap('.cxLivery button[data-id=orchid]')
  await selected('orchid', 'outdated-name')
  assert.match(await p.locator('.cxLivery [role=status]:visible').textContent(), /仅本次/)
  await p.setViewportSize({ width: 568, height: 320 })
  await step(88)
  await tap('.cxLivery button[data-id=sunset]')
  await selected('sunset', 'outdated-name')
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    mode,
    'three finishes, two settings panels, battle, tickets, restart, storage failure and small screen rotation',
  )
} finally {
  await browser.close()
}
