import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { gunIds } from '../src/fleetCatalog.js'
const { p, browser, wait, state, ui, key, select, errors, dir, touch } = await play({ actionTimeout: 42000 })
const mode = touch ? 'phone' : 'pc'
const shot = async (id) =>
  p.screenshot({ path: dir + '/inspection-' + mode + '-' + id + '.jpg', quality: 94, timeout: 55000 })
const look = (id) => select('[data-look="' + id + '"]')
const frame = () => wait('s.inspection?.draws>0 && s.inspection?.detail', 51000)
const save = () =>
  p.evaluate(() =>
    Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.endsWith('.progress'))),
  )
const stats = () => state().then((s) => s.inspection)
const sizes = async () => {
  const box = await p.evaluate(() => {
    const r = document.querySelector('.in-room')
    const panel = r.querySelector('.in-panel')
    const canvas = r.querySelector('canvas')
    return [
      r.clientWidth - r.scrollWidth,
      r.clientHeight - r.scrollHeight,
      panel.clientHeight - panel.scrollHeight,
      canvas.clientHeight,
    ]
  })
  assert(box.slice(0, 3).every((v) => v >= -2) && box[3] > 119, JSON.stringify(box))
}
p.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 260)))
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 260))
})
try {
  await p.goto('http://127.0.0.1/?inspect', { timeout: 79000 })
  await wait('s.depot?.view?.draws>0', 49500)
  await select('.st-controls [data-ui="st-work"]')
  await shot('entry')
  const original = await save()
  await ui('showroom')
  await frame()
  await sizes()
  assert.equal((await stats()).key, 'head-0')
  await shot('spark')
  const canvas = p.locator('.in-display canvas')
  const box = await canvas.boundingBox()
  const start = { x: Math.round(box.x + box.width * 0.34), y: Math.round(box.y + box.height * 0.54) }
  const end = { x: start.x + 116, y: start.y + 27 }
  if (touch) {
    const cdp = await p.context().newCDPSession(p)
    const move = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await move('touchStart', [start])
    await move('touchMove', [end])
    await move('touchEnd', [])
    await move('touchStart', [
      { ...start, id: 1 },
      { ...end, id: 2 },
    ])
    await move('touchMove', [
      { ...start, x: start.x - 18, id: 1 },
      { ...end, x: end.x + 28, id: 2 },
    ])
    await move('touchEnd', [])
  } else {
    await p.mouse.move(start.x, start.y)
    await p.mouse.down()
    await p.mouse.move(end.x, end.y, { steps: 3 })
    await p.mouse.up()
    await p.mouse.wheel(0, -203)
  }
  await wait('s.inspection.turn<.4&&s.inspection.zoom>1.09')
  await shot('orbit')
  await look('reset')
  await look('cuesalvo')
  await wait('s.sound.effects.recent.includes("launch0")', 14000)
  await shot('fire')
  await wait('s.sound.effects.recent.some(k=>k.startsWith("impact"))')
  await look('cueawaken')
  await wait("s.inspection?.shot==='awaken'")
  await shot('unstoppable')
  await look('cuemotion')
  await wait('s.sound.effects.loops===2&&s.inspection.distance>1')
  await look('cuemotion')
  await wait('s.sound.effects.loops===0')
  await look('tab1')
  await look('pick8')
  await shot('cargo')
  await sizes()
  if (touch) {
    await p.setViewportSize({ width: 844, height: 390 })
    await frame()
    await sizes()
    await shot('wide')
  }
  await look('tab2')
  await look('pick13')
  await look('cueshot')
  await wait('s.sound.effects.recent.includes("gun-saw")')
  await shot('saw')
  await look('tab3')
  await look('pick5')
  await shot('ark')
  await sizes()
  await look('tab4')
  await look('pick5')
  assert.equal((await stats()).key, 'giant-arbiter')
  await look('cuewarning0')
  await wait("s.inspection?.shot==='warning0'")
  await shot('arbiter')
  await sizes()
  if (!touch || process.argv.includes('--all')) {
    // Deliberately change models while clips and other banks are loading.
    const keys = await p.evaluate(async () => {
      const results = []
      const oneFrame = () => new Promise((ok) => requestAnimationFrame(ok))
      for (const tab of [0, 1, 2, 3, 4]) {
        document.querySelector('[data-look="tab' + tab + '"]').click()
        const list = [...document.querySelectorAll('.in-list button')]
        for (const b of list) {
          b.click()
          const s = window.inspectGame().inspection
          results.push([s.key, s.detail, s.triangles])
          if (tab === 2) document.querySelector('[data-sample="shot"]').click()
          await oneFrame()
        }
      }
      return results
    })
    assert.equal(new Set(keys.map(([k]) => k)).size, 65)
    assert(
      keys.every(([, close, n]) => close && n > 1000),
      JSON.stringify(keys),
    )
    assert(gunIds.every((id) => keys.find((row) => row[0] === 'gun-' + id)))
    console.log('PASS all', keys.length, 'models with common sockets')
  }
  await key('Escape')
  await wait('!s.panel&&!s.inspection')
  assert.deepEqual(await save(), original)
  await ui('st-close')
  await ui('mix')
  await ui('showroom')
  await frame()
  await ui('unview')
  await wait('s.panel==="mix"&&s.sound.playing')
  await ui('resume')
  assert.equal((await state()).panel, '')
  assert.deepEqual((await state()).sound.effects.failed, [])
  assert.deepEqual(errors, [])
  console.log('PASS', mode, 'drag, zoom, station and radio, layered audio, save unchanged')
} catch (e) {
  console.log(JSON.stringify((await state())?.inspection), JSON.stringify((await state())?.sound))
  await shot('failure').catch(() => {})
  throw e
} finally {
  await browser.close()
}
