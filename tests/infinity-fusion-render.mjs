import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { play } from './play.mjs'

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { audio } from './src/audio.js'
      export { Resonance } from './src/infinity/resonance.js'
      export { fusionLife } from './src/infinity/fusionFx.js'
      export { Scene, Group, PerspectiveCamera, WebGLRenderer } from 'three'`,
  },
  bundle: true,
  format: 'iife',
  globalName: 'Fusion',
  write: false,
})
const { p, browser, errors } = await play()
try {
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const report = await p.evaluate(async () => {
    const { audio, Resonance, fusionLife, Scene, Group, PerspectiveCamera, WebGLRenderer } = Fusion
    const scene = new Scene(),
      rail = new Group()
    scene.add(rail)
    const camera = new PerspectiveCamera(50, 1, 0.1, 100)
    camera.position.set(1, 17, 20)
    camera.lookAt(0, 0, 0)
    const world = {
      rail,
      view: { camera, quality: 1 },
      cars: [-4.65, 0, 4.65].map((x) => ({ root: { position: { x, z: 0 } } })),
    }
    const renderer = new WebGLRenderer()
    renderer.setSize(320, 320)
    const gl = renderer.getContext(),
      pixels = new Uint8Array(320 * 320 * 4)
    const b = { infinitePhase: 'battle', enemies: [] }
    const data = { x: -1, y: 0.8, z: -3, radius: 6, tier: 3, pulse: 1, origin: { x: 5, y: 3, z: 0 } }
    const visual = Object.keys(fusionLife)
    const fx = new Resonance(world)
    const counts = []
    function check(ok, message) {
      if (!ok) throw Error(message)
    }
    for (const mode of ['full', 'crowd', 'still']) {
      world.still = mode === 'still'
      b.enemies.length = mode === 'crowd' ? 160 : 0
      const row = {}
      for (const key of visual) {
        for (let n = 0; n < 50; n++) fx.event(key, data, b)
        fx.sync(b, 0.16)
        renderer.render(scene, camera)
        gl.readPixels(0, 0, 320, 320, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
        let visible = 0
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 35) visible++
        check(visible > 60 && visible < 320 * 320 * 0.33, key + ' coverage ' + visible)
        check(fx.active.length === 1 && renderer.info.render.calls === 1, 'duplicate ' + key)
        row[key] = fx.batch.count
        const before = fx.active[0].age
        fx.sync({ infinitePhase: 'pause' }, 0)
        check(fx.active[0].age === before, 'motion while paused')
        fx.sync(b, 1)
        check(!fx.batch.mesh.visible, 'expired ' + key)
      }
      for (const key of visual) fx.event(key, data, b)
      fx.sync(b, 0.12)
      renderer.render(scene, camera)
      check(fx.batch.count <= (mode === 'full' ? 1200 : 420), 'geometry budget')
      check(renderer.info.render.calls === 1 && rail.children.length === 1, 'unbounded batches')
      check(gl.getError() === gl.NO_ERROR, 'WebGL error')
      fx.sync({ infinitePhase: 'switching' }, 1)
      check(!fx.batch.mesh.visible, 'residual combat FX on the switch')
      fx.event('infWave', {}, b)
      check(!fx.active.length, 'residual effects in the following wave')
      counts.push(row)
    }
    fx.destroy()
    renderer.dispose()
    check(!rail.children.length, 'orphan mesh')

    // Render a burst of identical cues per second through the real mixer.
    // Verify the peak and the release of each voice, including mute.
    const rate = 48000
    const ctx = new OfflineAudioContext(2, (visual.length + 1) * rate, rate)
    window.AudioContext = function () {
      return ctx
    }
    Object.defineProperty(ctx, 'state', { value: 'running' })
    audio.unlock()
    const sound = new Resonance(world)
    const schedule = visual.map((key, i) =>
      ctx.suspend(i + 0.02).then(() => {
        for (let n = 0; n < 50; n++) sound.event(key, data, b)
        check(sound.sound.voices.size === 1, 'voice budget ' + key)
        return ctx.resume()
      }),
    )
    schedule.push(
      ctx.suspend(visual.length + 0.02).then(() => {
        audio.on = false
        for (const key of visual) sound.event(key, data, b)
        return ctx.resume()
      }),
    )
    const [out] = await Promise.all([ctx.startRendering(), ...schedule])
    const levels = []
    const channel = out.getChannelData(0)
    for (let i = 0; i <= visual.length; i++) {
      let peak = 0
      for (let j = i * rate; j < (i + 1) * rate; j++) peak = Math.max(peak, Math.abs(channel[j]))
      if (i < visual.length) check(peak > 0.018 && peak < 0.84, 'peak ' + visual[i] + ' ' + peak)
      else check(peak === 0, 'sound bypassed mute')
      levels.push(+peak.toFixed(3))
    }
    check(!sound.sound.voices.size, 'orphan voices')
    sound.destroy()
    return { counts, levels }
  })
  assert.deepEqual(errors, [])
  const [full, lite, still] = report.counts
  for (const key of Object.keys(full)) assert(full[key] > lite[key] && lite[key] > still[key], key)
  console.log('Infinity fusion', report)
} finally {
  await browser.close()
}
