// Check the common sequence "drag, immediately nudge back". A native
// fling must not consume the next tap or make a normal swipe into a drop.
import assert from 'node:assert/strict'
import { switchCar } from '../src/loadout.js'
import { unlock } from './gear-fixture.mjs'
import { journey } from './journey-ui.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import { dragControls } from './drag-controls.mjs'
await journey(async ({ p, touch, cmd, data, load, wait, shot }) => {
  const { box, drag } = dragControls(p, touch)
  const cdp = await p.context().newCDPSession(p)
  const send = (type, point) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ ...point, id: 1 }] : [] })
  const swipe = async (point, dx, dy) => {
    await send('touchStart', point)
    for (let i = 1; i <= 7; i++)
      await send('touchMove', { x: point.x + (dx * i) / 7, y: point.y + (dy * i) / 7 })
    await send('touchEnd')
  }
  const train = huntTrain(15, 1)
  assert(unlock(train, 'car', 'maglev'))
  assert(switchCar(train, 'maglev', train.cars.at(-1).id))
  const before = await load(train)
  const [, a, b] = before.cars
  await cmd('tab', 'garage')
  await cmd('rigOrder')
  if (!touch) {
    await cmd('deckMode', 'guns')
    const shelf = p.locator('.rgTools')
    await shelf.hover()
    await p.mouse.wheel(0, 2000)
    await wait('document.querySelector(".rgTools").scrollLeft>600')
    const gun = p.locator('[data-f=deckGun][data-id=gauss]')
    assert(
      await gun.evaluate((el) => {
        const r = el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }),
    )
    await gun.click()
    await wait('document.querySelector(".rgTools").scrollLeft>600')
    await shelf.hover()
    await p.mouse.wheel(0, -2000)
    await wait('document.querySelector(".rgTools").scrollLeft===0')
    assert.deepEqual((await data()).cars, before.cars)
    console.log('PASS mouse wheel, model unchanged and shelf position retained after selecting last gun')
    return
  }
  const row = (c) => '[data-unit="' + c.id + '"] '
  const back = '[data-f=rigMove][data-id="-1"]'
  const move = (x) => 's.profile.cars[1].id==="' + x.id + '"'
  // The target position of the arrow is known before moving the car.
  // Don't give Chromium an artificial cooldown or send an extra tap.
  for (let n = 0; n < 4; n++) {
    const from = await box(row(a) + '.rigHandle')
    const into = await box(row(b) + '>div:nth-child(3)')
    const undo = await box(row(b) + back)
    await drag(from, into)
    await wait(move(b))
    await p.touchscreen.tap(undo.x, undo.y)
    await wait(move(a))
    assert.deepEqual((await data()).cars, before.cars)
  }
  const from = await box(row(a) + '.rigHandle')
  await send('touchStart', from)
  await send('touchMove', { x: from.x, y: from.y + 71 })
  await send('touchCancel')
  assert.equal(await p.locator('.lifting,.landing,.rigFloat').count(), 0)
  await cmd('deckMode', 'guns')
  const shelf = await p.locator('.rgTools').boundingBox()
  await swipe({ x: shelf.x + shelf.width * 0.84, y: shelf.y + shelf.height * 0.5 }, -shelf.width * 0.69, 0)
  await p.waitForFunction(() => document.querySelector('.rgTools').scrollLeft > 40)
  assert.equal(await p.locator('[data-f=deckGun][aria-pressed=true]').count(), 0)
  const list = await p.locator('.rgCars').boundingBox()
  await swipe({ x: list.x + list.width * 0.48, y: list.y + list.height * 0.86 }, 0, -list.height * 0.7)
  await p.waitForFunction(() => document.querySelector('.rgCars').scrollTop > 65)
  assert.equal(await p.locator('.lifting,.landing,.rigFloat').count(), 0)
  const after = await data()
  assert.deepEqual(after.cars, before.cars)
  assert.deepEqual(after.hunt, before.hunt)
  assert.deepEqual(after.gear, before.gear)
  // Don't let locator.tap scroll the selected item into view for us.
  const toEnd = async (selector, horizontal) => {
    const outer = p.locator(selector)
    const b = await outer.boundingBox()
    for (let n = 0; n < 12; n++) {
      const remaining = await outer.evaluate(
        (el, h) =>
          h
            ? el.scrollWidth - el.clientWidth - el.scrollLeft
            : el.scrollHeight - el.clientHeight - el.scrollTop,
        horizontal,
      )
      if (remaining < 2) return
      if (horizontal) await swipe({ x: b.x + b.width * 0.86, y: b.y + b.height * 0.5 }, -b.width * 0.7, 0)
      else await swipe({ x: b.x + b.width * 0.52, y: b.y + b.height * 0.86 }, 0, -b.height * 0.72)
    }
    assert.fail('touch could not reach end of ' + selector)
  }
  const tapVisible = async (sel) => {
    const point = await p.locator(sel).evaluate((el) => {
      const b = el.getBoundingClientRect()
      const x = b.x + b.width / 2,
        y = b.y + b.height / 2
      return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null
    })
    assert(point, sel)
    await p.touchscreen.tap(point.x, point.y)
  }
  await toEnd('.rgTools', true)
  await toEnd('.rgCars', false)
  const last = '[data-f=deckGun][data-id=gauss]'
  await tapVisible(last)
  await p.locator(last + '[aria-pressed=true]').waitFor()
  await tapVisible('[data-f=deckDrop][data-car=maglev][data-id="0"]')
  await wait('s.profile.cars.at(-1).mounts[0].gun==="gauss"')
  await shot('shelf')
  await cmd('deckUndo')
  await wait('s.profile.cars.at(-1).mounts[0].gun!=="gauss"')
  assert.deepEqual((await data()).cars, before.cars)
  console.log(
    'PASS 8 cars, immediate taps after four drags, cancelled drop, two-axis scrolling and last gun installed on car 8 then undone',
  )
})
