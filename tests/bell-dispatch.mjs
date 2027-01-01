import assert from 'node:assert/strict'
import { harness, sizes } from './bell-client.mjs'
import { starter } from './bell-fixture.mjs'
import { heads } from '../src/arena/catalog.js'
import { shapes } from '../src/bell/catalog.js'

const s = starter()
const h = await harness(s)
const { step, shot, station, resize, p, state, data } = h
async function check(name, devices) {
  for (const size of devices) {
    await resize(size)
    await step()
    const covered = await p.evaluate(() => {
      const failures = []
      for (const el of document.querySelectorAll('.brPin,.tdPin,.brTabs button,.brBody button')) {
        const r = el.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2
        if (!r.width || !r.height || el.disabled || getComputedStyle(el).visibility === 'hidden') continue
        const inPanel = el.closest('.brBody')
        if (inPanel && y < inPanel.getBoundingClientRect().top) continue
        if (y > innerHeight || y < 0) continue
        const hit = document.elementFromPoint(x, y)
        if (!el.contains(hit) || r.left < -2 || r.right > innerWidth + 2 || el.scrollWidth > r.width + 3)
          failures.push([
            el.dataset.ui,
            hit?.closest('button')?.dataset.ui,
            Math.round(r.width),
            el.scrollWidth,
          ])
      }
      return failures
    })
    assert.deepEqual(covered, [], name + ' ' + size + ' ' + JSON.stringify(covered))
    if ([390, 844, 1280].includes(size[0])) await shot(name)
  }
  console.log(name, devices.length, 'sizes')
}
async function holdDispatchPin(name) {
  const b = p.locator('[data-ui="st-' + name + '"]:visible').first()
  const box = await b.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  // Exercise the end of the pressed-state transition, even with a paused game clock.
  await step(320)
  const held = await b.evaluate(
    (button, [x, y]) => {
      for (const anim of button.getAnimations()) if (anim instanceof CSSTransition) anim.finish()
      return button.contains(document.elementFromPoint(x, y))
    },
    [x, y],
  )
  await p.mouse.up()
  assert(held, name + ' moved away from a held pointer')
  await step(65)
  assert.equal((await state()).depot.sheet, name)
  await station('close')
}
await h.test(async () => {
  await check('depot', [...sizes, [640, 360], [500, 340], [360, 640], [720, 375], [896, 414], [1080, 660]])
  for (const motion of ['reduce', 'no-preference']) {
    await p.emulateMedia({ reducedMotion: motion })
    await resize(motion === 'reduce' ? [390, 844] : [1132, 700])
    await holdDispatchPin('tide')
    await holdDispatchPin('bell')
  }
  await resize([1280, 720])
  await h.open()
  assert.match(await p.locator('.brHint').innerText(), /应变预计接 20 人/)
  assert.match(await p.locator('.brBonuses').innerText(), /首航 20 人奖励/)
  await check('orders', sizes)
  await station('bellLevel4')
  assert.match(await p.locator('.brHint').innerText(), /海况危险/)
  await station('bellConfig')
  await check('policy', sizes)
  const marked = async (name) => p.locator('[data-ui="st-bell' + name + '"]').getAttribute('aria-pressed')
  await station('bellAuto')
  assert.equal(await marked('Auto'), 'false')
  await station('bellRepeat')
  assert.equal(await marked('Auto'), 'true')
  await station('bellAuto')
  assert.equal(await marked('Repeat'), 'false')
  await station('bellRoutegun')
  await station('bellPlanearly')
  await station('bellApply')
  const { bell } = await data()
  assert(!bell.auto && !bell.repeat && bell.level === 4 && bell.route === 'gun' && bell.policy === 'early')
  await station('bellForm')
  await check('gallery', sizes)
  for (let i = 0; i < heads.length; i++) {
    await station('bellHead' + i)
    for (let frame = 0; frame < 12; frame++) await step()
    const d = (await state()).depot
    assert(!d.failed)
    assert.equal(d.exhibit, i)
    assert.equal(await p.locator('.brModel b').innerText(), heads[i].name)
    assert.equal(await p.locator('.brProfile h2').innerText(), shapes[i][0])
    await shot('engine' + i)
  }
  await station('bellRest')
  assert.equal(await marked('Rest'), 'false')
  await station('bellReplay')
  assert.equal(await marked('Rest'), 'true')
  await station('bellCenter')
  await station('bellJobs')
  assert.equal(await p.locator('.brRoles li').count(), s.cars.length)
  assert.equal((await state()).depot.exhibit, undefined)
  await station('bellBook')
  await check('diary', sizes)
  await station('bellSynopsis')
  assert.match(await p.locator('.brLetter').innerText(), /黄铜|铃绳/)
  await station('close')
  const read = await data()
  assert.deepEqual(read.arena, s.arena)
  assert.deepEqual(read.cars, s.cars)
  assert.deepEqual(read.bell, bell)
  assert(!(await state()).depot.sheet)
})
