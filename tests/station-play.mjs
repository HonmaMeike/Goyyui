import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { writeFile } from 'node:fs/promises'
import { validFleet } from '../src/fleetSave.js'
const { browser, p, ui, state, key, select, touch, errors, dir, wait } = await play({ actionTimeout: 30000 })
const cd = touch ? await p.context().newCDPSession(p) : null
const url = 'http://127.0.0.1/?inspect'
const name = touch ? 'phone' : 'pc'
const stage = () => wait('s.depot?.view?.draws>0', 39000)
const see = async (id) => {
  await p.screenshot({
    path: dir + '/station-' + name + '-' + id + '.jpg',
    quality: 94,
    animations: 'disabled',
    timeout: 45000,
  })
  console.log('captured', id)
}
const st = (id) => ui('st-' + id)
const press = async (sel) => {
  const loc = p.locator(sel).first()
  if (touch) await loc.tap()
  else await loc.click()
}
const drag = async (a, b) => {
  const xy = async (sel) => {
    const r = await p.locator(sel).first().boundingBox()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 6 }
  }
  const from = typeof a === 'string' ? await xy(a) : a,
    to = typeof b === 'string' ? await xy(b) : b
  if (touch) {
    const input = (type, touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
    await input('touchStart', [from])
    for (const part of [0.24, 0.66, 1])
      await input('touchMove', [
        { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, id: from.id },
      ])
    await input('touchEnd', [])
  } else {
    await p.mouse.move(from.x, from.y)
    await p.mouse.down()
    await p.mouse.move(to.x, to.y, { steps: 4 })
    await p.mouse.up()
  }
}
const fleet = (id) => select('[data-f="' + id + '"]')
try {
  await p.goto(url, { timeout: 70000 })
  await stage()
  await p.evaluate(() => document.fonts.ready)
  const first = (await state()).depot
  assert.deepEqual(first.order, ['engine', 'guard', 'cargo'])
  assert(!first.failed)
  assert.equal(first.guide, 'work')
  assert.equal(first.level, 1)
  await see('yard')
  if (touch) {
    const initial = p.viewportSize()
    await p.setViewportSize({ width: 320, height: 320 })
    await see('square')
    await press('.st-controls [data-ui="st-work"]')
    await st('choose2')
    await wait("s.depot.sheet==='work'&&s.depot.focus===2")
    await see('square-car')
    await st('close')
    await st('right')
    await wait('s.depot.focus===0')
    await p.setViewportSize(initial)
  }
  await st('camera')
  await wait('s.depot.photo')
  const { width, height } = p.viewportSize()
  await drag({ x: width * 0.31, y: height * 0.47, id: 7 }, { x: width * 0.63, y: height * 0.4, id: 7 })
  await wait('s.depot.view.heading>.06', 23000)
  if (!touch) {
    await p.mouse.wheel(0, -230)
    await wait('s.depot.view.zoom>1')
  } else {
    const pinch = (type, d) =>
      cd.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: d
          ? [-1, 1].map((i, n) => ({ x: width * 0.5 + d * i, y: height * 0.5, id: n + 11 }))
          : [],
      })
    await pinch('touchStart', 35)
    await pinch('touchMove', 60)
    await pinch('touchEnd')
    await wait('s.depot.view.zoom>1')
  }
  await see('rotate')
  await st('reset')
  await wait('s.depot.view.zoom===1')
  await key('Escape')
  await wait('!s.depot.photo')
  await st('left')
  await wait('s.depot.focus===2')
  await st('right')
  await wait('s.depot.focus===0')
  await press('.st-controls [data-ui="st-work"]')
  await see('work')
  await st('heads')
  await wait("s.depot.sheet==='heads'")
  assert.equal(await p.locator('.st-order button').count(), 8)
  assert.equal(await p.locator('.st-order button:disabled').count(), 7)
  await see('hangar')
  await key('Escape')
  await wait("s.depot.sheet==='work'")
  await st('upgrade')
  await wait('s.depot.level===2&&s.depot.guide==="depart"', 27000)
  assert.equal((await state()).depot.coins, first.coins - 120)
  await stage()
  await st('choose1')
  await wait('s.depot.focus===1')
  await see('coach')
  await drag('[data-car="1"]', '[data-car="2"]')
  await wait('s.depot.focus===2&&s.depot.order[1]==="cargo"', 35000)
  await stage()
  await st('earlier')
  await wait('s.depot.order[1]==="guard"')
  await st('later')
  await wait('s.depot.order[2]==="guard"')
  await ui('garage')
  await wait('s.tab==="garage"&&s.car==="guard"', 35000)
  assert(validFleet((await state()).profile))
  await fleet('returnBattle')
  await stage()
  assert.equal((await state()).depot.sheet, 'work')
  assert.equal((await state()).depot.focus, 2)
  await st('close')
  await p.reload({ timeout: 70000 })
  await stage()
  const saved = (await state()).depot
  assert.equal(saved.coins, first.coins - 120)
  assert.equal(saved.level, 2)
  assert.deepEqual(saved.order, ['engine', 'cargo', 'guard'])
  assert.equal(saved.guide, '')
  await ui('help-rail')
  await see('guide')
  const tiplist = p.locator('#sheet .tiplist')
  const list = await tiplist.boundingBox()
  const exit = p.locator('#sheet [data-ui="resume"]')
  const before = await exit.boundingBox()
  // On a touch device a tap while a list is coasting stops the scroll.
  // Read to the end of this gesture before tapping an action.
  const gesture = await tiplist.evaluateHandle((el) => {
    const result = { stopped: false }
    el.addEventListener('scrollend', () => (result.stopped = true), { once: true })
    return result
  })
  if (touch) {
    const x = list.x + list.width / 2
    await drag({ x, y: list.y + list.height * 0.8, id: 0 }, { x, y: list.y + list.height * 0.2 })
  } else {
    await p.mouse.move(list.x + list.width / 2, list.y + list.height / 2)
    await p.mouse.wheel(0, 480)
  }
  await p.waitForFunction((gesture) => gesture.stopped, gesture, { timeout: 30000 })
  await gesture.dispose()
  assert((await tiplist.evaluate((el) => el.scrollTop)) > 0)
  assert.deepEqual(await exit.boundingBox(), before)
  await ui('coach')
  await wait('s.depot.guide==="work"')
  // Observe the acceleration from before the click. A renderer can deliver
  // its input acknowledgement after the first animation frame is painted.
  const [outbound] = await Promise.all([
    p.waitForFunction(
      () => {
        const depot = window.inspectGame().depot
        if (!depot?.leaving || !(depot.view.elapsed >= 0.32 && depot.view.elapsed < 1.49)) return false
        // Read the station framebuffer in the same animation tick. A separate
        // page screenshot can land on the first combat frame instead.
        const data = document.querySelector('#st-world').toDataURL('image/jpeg', 0.96)
        return data.length > 11000 && data
      },
      null,
      { timeout: 27000 },
    ),
    select('[data-ui="fleet"]'),
  ])
  const data = await outbound.jsonValue()
  await outbound.dispose()
  assert(data.startsWith('data:image/jpeg;base64,'))
  await writeFile(dir + '/station-' + name + '-outbound.jpg', Buffer.from(data.split(',')[1], 'base64'))
  console.log('captured outbound frame')
  await wait('s.fleet&&s.tab==="fight"', 42000)
  const left = await state()
  assert.equal(left.profile.cars[0].lv, 2)
  assert.deepEqual(
    left.profile.cars.map((c) => c.id),
    saved.order,
  )
  await see('cruise')
  if (left.dialog) await key('Escape')
  await fleet('home')
  await stage()
  await p.evaluate(() => {
    document.querySelector('[data-ui="fleet"]').click()
    if (!window.inspectGame().depot.leaving) throw Error('Expected departure')
    document.querySelector('[data-ui="st-skip"]').click()
  })
  await wait('s.fleet&&s.tab==="fight"', 41000)
  await fleet('home')
  await stage()
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.reload({ timeout: 70000 })
  await stage()
  await ui('fleet')
  await wait('s.fleet&&s.tab==="fight"', 45000)
  assert.deepEqual(errors, [])
  console.log('PASS camera, formation, direct garage return, persistence, drive, skip and reduced motion')
} finally {
  if (errors.length) console.log(errors.slice(0, 4))
  await browser.close()
}
