// Real station and workshop controls on a clean offline profile. No seeded
// inventory, save imports or automatic clicks on hidden controls.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { dragControls } from './drag-controls.mjs'
import { quoteUpgrade } from '../src/quickUpgrade.js'
import { carIds } from '../src/fleetCatalog.js'
import { validFleet } from '../src/fleetSave.js'

const { p, browser, state, wait, ui, select, errors, touch, dir } = await play({ actionTimeout: 40000 })
const original = p.viewportSize()
const cmd = (key, id) => select('[data-f="' + key + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const scope = (key) => select('[data-f="rapid"][data-scope="' + key + '"]')
const station = () => wait('s.depot?.view?.draws>0', 85000)
const profile = async () => {
  const s = (await state()).profile
  assert(validFleet(s))
  return s
}
async function settle() {
  await p.evaluate(async () => {
    await document.fonts.ready
    // Wait for the renderer to apply the new preview and camera viewport.
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  })
}
async function shot(name) {
  await settle()
  await p.screenshot({
    path: dir + '/workshop-' + name + (touch ? '-phone' : '') + '.jpg',
    quality: 96,
    animations: 'disabled',
    timeout: 65000,
  })
  console.log(name)
}

// Probe the actual touch target. Lists can scroll in either direction, but
// a clipped control or one behind a sticky footer is not reachable.
async function probe(name, root, controls) {
  const sizes = touch
    ? [
        [320, 568],
        [568, 320],
        [844, 390],
      ]
    : []
  const panel = p.locator(root).first()
  await panel.waitFor({ state: 'visible', timeout: 50000 })
  // Validate the actual embedded painting, including the WebGL bay texture.
  const painted = await panel.evaluate(async (el) => {
    const art = el.querySelector('.rrDispatch, .quForecast, .rhLog')
    const src = art
      ? getComputedStyle(art).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]
      : el.matches('.fGarage') && document.querySelector('#roundhouse')?.dataset.src
    if (!src || !src.startsWith('data:image/webp;base64,')) return false
    const img = new Image()
    img.src = src
    await img.decode()
    return img.naturalWidth > 0
  })
  assert(painted, name + ' painting must be available offline')
  await shot(name)
  for (const [width, height] of [[original.width, original.height], ...sizes]) {
    if (width !== original.width) {
      await p.setViewportSize({ width, height })
      await settle()
      if (process.env.TRACE_SIZES) await shot(name + '-' + width)
    }
    const issues = await panel.evaluate((el, selectors) => {
      const out = []
      const box = el.matches('.quBody') ? el.parentElement : el
      if (box.clientWidth + 1 < box.scrollWidth)
        out.push('panel width ' + box.scrollWidth + '/' + box.clientWidth)
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push('page scrolls horizontally')
      for (const selector of selectors) {
        const button = [...el.querySelectorAll(selector)].find((n) => n.getClientRects().length)
        if (!button) {
          out.push('missing ' + selector)
          continue
        }
        if (button.scrollWidth > button.clientWidth + 2 || button.scrollHeight > button.clientHeight + 2)
          out.push('text overflow ' + selector)
        const exposed = () => {
          const r = button.getBoundingClientRect()
          return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        }
        if (!exposed()) {
          // Keep every viewport independent. Ancestor scroll positions also
          // matter when the same list changes from two columns to four.
          const offsets = []
          for (let n = button.parentElement; n; n = n.parentElement)
            offsets.push([n, n.scrollLeft, n.scrollTop])
          button.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
          if (!exposed()) out.push('obscured ' + selector)
          for (const [n, x, y] of offsets) n.scrollTo({ left: x, top: y, behavior: 'instant' })
        }
      }
      return out
    }, controls)
    assert.deepEqual(issues, [], name + ' ' + width + '×' + height + ' ' + issues.join(', '))
  }
  if (sizes.length) await p.setViewportSize(original)
}
try {
  await p.clock.setFixedTime(new Date('2026-12-27T08:00:00Z'))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await station()
  const opening = (await state()).depot
  await select('.st-controls [data-ui="st-work"]')
  await probe('assembly', '.st-drawer', ['[data-ui="rapid"]', '[data-ui="st-close"]', '[data-ui="garage"]'])
  await ui('st-choose1')
  await wait('s.depot.focus===1')
  await ui('st-choose0')
  await ui('st-heads')
  await shot('heads')
  await ui('st-work')
  await ui('rapid')
  await select('.quReserve button:has-text("25%")')
  await probe('forecast', '.quBody', [
    '[data-ui="rapid-cancel"]',
    '.quReserve [aria-pressed="true"]',
    '[data-ui="rapid-apply"]',
  ])
  assert.match(await p.locator('.quReserve [aria-pressed="true"]').innerText(), /25%/)
  const held = await p.locator('.quBalance b').innerText()
  assert.equal(held, Math.ceil(opening.coins / 4).toLocaleString('zh-CN'))
  await ui('rapid-cancel')
  await ui('st-links')
  await ui('st-style1')
  await shot('links')
  await ui('st-close')
  await select('.st-controls [data-ui="st-work"]')
  await ui('garage')
  await wait('s.tab==="garage"', 60000)
  const before = await profile()
  assert.deepEqual(
    before.cars.map((c) => c.id),
    opening.order,
  )
  assert.equal(before.coins, opening.coins)
  assert.equal(before.cars[0].lv, opening.level)
  await probe('garage', '.fGarage', [
    '[data-f="rotateR"]',
    '[data-f="rotateL"]',
    '[data-f="carIndex"]',
    '[data-f="look"]',
    '[data-f="range"]',
    '[data-f="car"][data-id="guard"]',
    '[data-f="rapid"][data-scope="engine"]',
  ])
  await cmd('range')
  await wait('s.tab==="range" && !!s.range')
  await cmd('returnBattle')
  await wait('s.tab==="garage"')
  await cmd('car', 'cargo')
  await wait('s.car==="cargo"')
  await cmd('carIndex')
  await wait('s.dialog==="carIndex"')
  await probe('index', '.rhBook', ['[data-id="guard"]', '[data-id="zenith"]'])
  const ids = await p
    .locator('#fModal [data-f="chooseCar"]')
    .evaluateAll((nodes) => nodes.map((n) => n.dataset.id))
  assert.deepEqual(ids.sort(), [...carIds].sort())
  assert.equal(await p.locator('[data-f="chooseCar"][aria-pressed="true"]').getAttribute('data-id'), 'cargo')
  await cmd('chooseCar', 'zenith')
  await wait('!s.dialog && s.car==="zenith"')
  assert.equal(await p.locator('.fGarage [data-f="rapid"]').count(), 0, 'unowned cars cannot be upgraded')
  await cmd('carIndex')
  await cmd('chooseCar', 'guard')
  await wait('!s.dialog && s.car==="guard"')
  const selected = await profile()
  for (const field of ['coins', 'stars', 'tickets', 'vouchers', 'medals', 'gear']) {
    assert.deepEqual(selected[field], before[field], field + ' changed while browsing the garage')
  }
  await shot('guard')
  await cmd('look')
  await wait('s.preview!==null')
  const start = (await state()).garageAngle
  await cmd('rotateR')
  assert((await state()).garageAngle > start)
  await shot('preview')
  await cmd('rotateL')
  assert(Math.abs((await state()).garageAngle - start) < 1e-6)
  const { box, drag } = dragControls(p, touch)
  const center = await box('[data-orbit]')
  // Each drag must be followed by one real tap. Rotation alone is not
  // enough to synchronize a new finger with the previous pointer release.
  for (let turn = 0; turn < (touch ? 3 : 1); turn++) {
    if (turn) {
      await cmd('look')
      await wait('s.preview!==null')
    }
    const angle = (await state()).garageAngle
    const gesture = touch && (await p.evaluateHandle(() => {
      const controller = new AbortController()
      const events = []
      for (const event of ['pointerdown', 'pointerup', 'pointercancel', 'touchend', 'click']) {
        document.addEventListener(
          event,
          (e) => {
            const element = e.target.closest?.('[data-f],[data-orbit]')
            events.push([event, element?.dataset.f ?? element?.className, Math.round(performance.now())])
          },
          { passive: true, capture: true, signal: controller.signal },
        )
      }
      return { events, controller }
    }))
    try {
      await drag(center, { x: center.x + 60, y: center.y })
      assert((await state()).garageAngle > angle, 'drag the model in the garage')
      if (touch) {
        await p.waitForFunction(({ events }) => events.some(([name]) => name === 'touchend'), gesture)
        if (!turn) await shot('turned')
        const button = p.locator('[data-f="look"]:visible')
        assert.equal(await button.getAttribute('aria-pressed'), 'true')
        const { x, y } = await box('[data-f="look"]:visible')
        assert(await button.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y]))
        await p.touchscreen.tap(x, y)
      } else await cmd('look')
      await wait('s.preview===null')
      if (touch) {
        const clicks = await gesture.evaluate(({ events }) =>
          events.filter(([name, target]) => name === 'click' && target === 'look'),
        )
        assert.equal(clicks.length, 1, 'exactly one toggle after the gesture')
      }
    } catch (err) {
      if (touch) {
        console.error('Garage gesture', browser.version(), 'turn', turn + 1)
        for (const row of await gesture.evaluate(({ events }) => events)) console.error(row.join(' '))
      }
      throw err
    } finally {
      if (touch) {
        await gesture.evaluate(({ controller }) => controller.abort())
        await gesture.dispose()
      }
    }
  }
  assert.deepEqual((await profile()).cars, before.cars)
  await cmd('rigOrder')
  await shot('order')
  await drag(await box('[data-unit="guard"] .rigHandle'), await box('[data-unit="cargo"]'))
  await wait('s.profile.cars[1].id==="cargo"')
  if (touch) await settle()
  await select('[data-car="guard"][data-f="rigMove"][data-id="-1"]')
  assert.deepEqual((await profile()).cars, before.cars, 'restoring the order retains crew and equipment')
  await cmd('close')
  await cmd('formations')
  await probe('plans', '.vFleetTrial', ['[data-f="inspectPlan"]', '[data-f="drill"]'])
  await cmd('drill')
  await p.locator('.vTrial').first().waitFor()
  await shot('drill')
  await cmd('close')
  assert.equal((await profile()).coins, before.coins)

  await cmd('car', 'engine')
  await scope('engine')
  await probe('engine', '.quBody', ['[data-id="engine"]', '[data-id="apply"]'])
  const quote = quoteUpgrade(before, { scope: 'engine' })
  assert(quote.coins > 0)
  const linePrice = async (name) =>
    Number((await p.locator('.quBuy ' + name).innerText()).replace(/[^0-9]/g, ''))
  assert.equal(await linePrice('b'), quote.coins)
  assert.equal(await linePrice('small'), quote.balance)
  assert.equal((await profile()).coins, before.coins)
  await cmd('rapid', 'apply')
  await wait('!s.dialog')
  const after = await profile()
  assert.equal(after.coins, quote.balance)
  assert.equal(after.cars[0].lv, quote.items[0].after)
  await p.reload({ timeout: 90000 })
  await station()
  const saved = (await state()).depot
  assert.equal(saved.level, after.cars[0].lv)
  assert.equal(saved.coins, quote.balance)
  assert.deepEqual(errors, [])
  console.log('PASS', touch ? 'touch' : 'mouse', 'assembly, reserve, garage, plans, upgrade and reload')
} catch (e) {
  await shot('issue').catch(() => {})
  console.error(errors.slice(0, 2))
  throw e
} finally {
  await browser.close()
}
