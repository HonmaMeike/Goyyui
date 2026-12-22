// Pass slow frame timestamps to the actual WebGL renderer. Inspect the
// drawing buffer in the callback that changed it, before the next composite.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
const { browser, p, ui, wait, errors } = await play()
try {
  await p.setViewportSize({ width: 460, height: 320 })
  await p.addInitScript(() => {
    const schedule = window.requestAnimationFrame.bind(window)
    let stamp = performance.now(),
      previous = -1
    window.resizeSamples = []
    window.requestAnimationFrame = (fn) =>
      schedule((t) => {
        if (previous !== t) {
          stamp += 110
          previous = t
        }
        const source = document.querySelector('#stage canvas')
        const before = source?.width
        fn(stamp)
        if (!source || !source.isConnected || source.width === before) return
        const gl = source.getContext('webgl2')
        const w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight
        const pixels = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        let lit = 0
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 35) lit++
        window.resizeSamples.push({ before, width: w, lit: lit / (w * h) })
      })
  })
  await p.goto('http://127.0.0.1/?inspect')
  await ui('fleet')
  await wait('s.fleet && s.time>0')
  await p.keyboard.press('p')
  await wait('s.paused')
  await wait('window.resizeSamples.length>=2', 70000)
  const result = await p.evaluate(() => window.resizeSamples)
  assert(
    result.every((f) => f.width < f.before),
    JSON.stringify(result),
  )
  assert(
    result.every((f) => f.lit > 0.5),
    'empty WebGL frame on resize ' + JSON.stringify(result),
  )
  assert.deepEqual(errors, [])
  console.log('PASS adaptive resolution kept the image on both resize frames', JSON.stringify(result))
} finally {
  await browser.close()
}
