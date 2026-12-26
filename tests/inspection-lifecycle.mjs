// A live station and the inspection sheet own separate GL contexts.
// Keep the former drawing across rapid changes, context loss and fallback.
import assert from 'node:assert/strict'
import { play } from './play.mjs'

const { p, state, browser, select, ui, wait, errors } = await play({ actionTimeout: 60000 })
const categories = 5
const count = process.argv.includes('--soak') ? 4 * categories : categories
const model = () => wait('s.inspection?.detail && s.inspection.draws > 1', 60000)
const progress = () =>
  p.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.endsWith('.progress'))))
const pick = (id) => select('[data-look="' + id + '"]')

try {
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 60000)
  await select('.st-controls [data-ui="st-work"]')
  const before = await progress()
  for (let i = 0; i < count; i++) {
    await ui('showroom')
    await model()
    const giant = i % categories === 4
    const restore = i === 0 || i === 4
    await pick('tab' + (i % categories))
    await model()
    if (giant) {
      await pick('cuewarning0')
      await wait(
        's.inspection?.key==="giant-strider" && s.inspection.shot==="warning0" && !s.inspection.waiting',
        30000,
      )
    }
    const handle = await p.locator('.in-display canvas').evaluateHandle((canvas) => {
      const gl = canvas.getContext('webgl2')
      const ext = gl.getExtension('WEBGL_lose_context')
      const stats = { canvas, gl, ext, calls: 0 }
      const lose = ext.loseContext.bind(ext)
      ext.loseContext = () => {
        stats.calls++
        lose()
      }
      return stats
    })
    if (restore) {
      await handle.evaluate(
        ({ canvas, ext }) =>
          new Promise((resolve) => {
            canvas.addEventListener(
              'webglcontextlost',
              (e) => {
                e.preventDefault()
                requestAnimationFrame(() => ext.restoreContext())
              },
              { once: true },
            )
            canvas.addEventListener('webglcontextrestored', () => requestAnimationFrame(() => resolve()), {
              once: true,
            })
            ext.loseContext()
          }),
      )
      const frames = (await state()).inspection.draws
      await pick('next')
      await model()
      await wait('s.inspection.draws>' + frames + ' && s.inspection.triangles>1000', 30000)
      if (giant) {
        assert.equal((await state()).inspection.key, 'giant-drake')
        await pick('cuewarning1')
        await wait('s.sound.effects.recent.includes("siege11")', 30000)
      }
      assert.equal(await handle.evaluate(({ gl }) => gl.isContextLost()), false)
    }
    // Close before the sound or gesture necessarily finishes.
    await p.evaluate(() => {
      document.querySelector('.in-actions button').click()
      document.querySelector('.in-room [data-ui="unview"]').click()
    })
    await wait('!s.inspection && s.depot?.sheet === "work"', 35000)
    const [calls, lost, attached] = await handle.evaluate(({ gl, calls, canvas }) => [
      calls,
      gl.isContextLost(),
      canvas.isConnected,
    ])
    await handle.dispose()
    assert.equal(calls, restore ? 2 : 1, 'release the display exactly once')
    assert(lost && !attached)
    assert.equal(await p.locator('.in-display').count(), 0)
    assert.equal((await state()).sound.effects.loops, 0)
  }
  assert.deepEqual(errors, [])
  const fallback = await p.evaluate(() => {
    const old = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...opts) {
      if (name === 'webgl2' && this.closest('.in-display')) return null
      return old.call(this, name, ...opts)
    }
    try {
      document.querySelector('.st-drawer [data-ui="showroom"]').click()
      return document.querySelector('.in-tip').textContent
    } finally {
      HTMLCanvasElement.prototype.getContext = old
    }
  })
  assert.match(fallback, /静态预览/)
  await pick('tab2')
  await pick('pick13')
  await pick('cueshot')
  await wait('s.sound.effects.recent.includes("gun-saw")', 30000)
  await pick('tab4')
  await pick('pick5')
  assert.equal(await p.locator('.in-fallback .ct-arbiter').count(), 1)
  await pick('cuewarning2')
  await wait('s.sound.effects.recent.includes("siege52")', 30000)
  assert.equal((await state()).inspection.key, 'giant-arbiter')
  await ui('unview')
  await ui('showroom')
  await model()
  await ui('unview')
  await ui('st-close')
  // renderer.info.render.calls counts calls within the latest frame, not
  // frames. Count a real draw on the original station after releasing the panel.
  const ok = await p.locator('#st-world').evaluate((canvas) => {
    const gl = (canvas.querySelector('canvas') || canvas).getContext('webgl2')
    if (gl.isContextLost()) return false
    window.stationDraws = 0
    for (const method of ['drawElements', 'drawArrays']) {
      const draw = gl[method].bind(gl)
      gl[method] = (...args) => {
        window.stationDraws++
        draw(...args)
      }
    }
    return true
  })
  assert(ok)
  await ui('st-right')
  await p.waitForFunction(() => window.stationDraws > 0, null, { timeout: 40000 })
  assert.equal((await state()).depot.focus, 1)
  assert.deepEqual(await progress(), before)
  // Three logs a single error when the test explicitly denies it a context.
  assert.equal(errors.length, 1, JSON.stringify(errors))
  assert.match(errors[0], /WebGLRenderer:.*Error creating WebGL context\./)
  console.log(
    'PASS',
    count,
    'open/close cycles, GL restore with engine and giant, fallback gun and siege audio, live station, unchanged save',
  )
} finally {
  await browser.close()
}
