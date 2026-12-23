// Check the links to individual cars in a long train while the camera is
// controlled by the captain. Use both touch scrolling and the paging keys.
import assert from 'node:assert/strict'
import { journey } from './journey-ui.mjs'
import { huntTrain } from './hunt-fixture.mjs'

await journey(async ({ p, cmd, load, state, shot, wait, select, data, key, touch }) => {
  const s = huntTrain(15, 0)
  await load(s)
  await key('c')
  await wait('document.querySelector(".fDutyList")?.offsetWidth>0')
  await shot('duty-start')
  const line = p.locator('.fDutyList')
  const page = (i) => cmd('dutyPage', i)
  // Momentum and scroll snapping can outlast the nominal animation time on
  // a software renderer. Wait for forward motion, a stable position, and
  // the actual end-stop state before considering another touch.
  const scrolled = (from) =>
    line.evaluate(
      (row, from) =>
        new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error('Duty strip failed to settle after ' + from)),
            20000,
          )
          let last = from,
            still = 0
          function measure() {
            const x = row.scrollLeft
            const end = x >= row.scrollWidth - row.clientWidth - 1
            still = x === last ? still + 1 : 0
            if (x > from && still >= 3 && row.nextElementSibling.disabled === end) {
              clearTimeout(timeout)
              resolve()
              return
            }
            last = x
            requestAnimationFrame(measure)
          }
          requestAnimationFrame(measure)
        }),
      from,
    )
  const bounds = async () => {
    await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))
    const issues = await p.evaluate(() => {
      const row = document.querySelector('.fDutyList')
      const area = row.getBoundingClientRect()
      const cells = [...row.querySelectorAll('.fBadge')]
      const bad = []
      const check = (el) => {
        const r = el.getBoundingClientRect()
        const onTop = el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        if (r.y < 0 || r.bottom > innerHeight || !onTop || r.height < 30 || r.width < 29)
          bad.push([el.dataset.f, el.dataset.id, r.x, r.y, r.width, r.height])
      }
      const buttons = document.querySelectorAll(
        '.fDutyStrip > button,.fArena [data-f="htBoard"],.fArena [data-f="tactics"], .fArena [data-f="idle"]',
      )
      for (const btn of buttons) if (!btn.disabled) check(btn)
      if (area.width < 135 || cells.length !== 15) bad.push(['line', area.width, cells.length])
      let last = -Infinity
      for (const cell of cells) {
        const r = cell.getBoundingClientRect()
        if (r.x < last || cell.scrollWidth > cell.clientWidth + 1) bad.push(['collision', cell.dataset.id])
        last = r.right
        if (r.x >= area.x - 1 && r.right <= area.right + 1) check(cell)
      }
      return bad
    })
    assert.deepEqual(issues, [], JSON.stringify(p.viewportSize()))
  }
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [568, 320],
    [844, 390],
    [1152, 648],
    [1440, 900],
    [384, 768],
  ]) {
    await p.setViewportSize({ width, height })
    await bounds()
    if ([320, 568, 1152, 384].includes(width)) await shot('duty-' + width)
  }
  if (touch) {
    const { x, y, width, height } = await line.boundingBox()
    const cdp = await p.context().newCDPSession(p)
    for (let i = 0; i < 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + width * (0.94 - i * 0.17), y: y + height * 0.5, id: 1 }],
      })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await wait('document.querySelector(".fDutyList").scrollLeft>30')
    await scrolled(0)
  }
  const next = p.locator('[data-f=dutyPage][data-id="1"]')
  for (let i = 0; i < 14 && (await next.isEnabled()); i++) {
    const from = await line.evaluate((row) => row.scrollLeft)
    await page(1)
    await scrolled(from)
  }
  await wait('document.querySelector(\'[data-f=dutyPage][data-id="1"]\').disabled')
  await bounds()
  await shot('duty-tail')
  const last = s.cars.at(-1).id
  await select('.fDutyList [data-f=inspectCar][data-id="' + last + '"]')
  await wait('s.tab==="garage"')
  assert.equal((await state()).car, last)
  assert.deepEqual((await data()).cars, s.cars)
  await cmd('tab', 'fight')
  await key('c')
  assert(!(await line.isVisible()))
  console.log('PASS 15 duty badges, 8 viewports, unobstructed actions, tail navigation, garage and toggle')
})
