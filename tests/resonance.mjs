// Exercise just the infinity effects, with the production mixer and one WebGL pass.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { play } from './play.mjs'

const js = await build({
  stdin: {
    contents: `export { audio } from './src/audio.js'
      export { Resonance } from './src/infinity/resonance.js'
      export { Scene, Group, PerspectiveCamera, WebGLRenderer } from 'three'`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Game',
})
const { p, browser, errors } = await play()
try {
  await p.addScriptTag({ content: js.outputFiles[0].text })
  const report = await p.evaluate(async () => {
    const { audio, Resonance, Scene, Group, PerspectiveCamera, WebGLRenderer } = Game
    const scene = new Scene(),
      rail = new Group()
    scene.add(rail)
    const camera = new PerspectiveCamera(48, 1, 0.1, 100)
    camera.position.set(0, 12, 16)
    camera.lookAt(0, 0, 0)
    const world = {
      rail,
      view: { camera },
      cars: [-4.65, 0, 4.65].map((x) => ({ root: { position: { x, z: 0 } } })),
    }
    const b = { infinitePhase: 'battle' }
    const points = [
      { x: -4, y: 2, z: 1 },
      { x: 0, y: 1, z: 0 },
      { x: 4, y: 2, z: -1 },
    ]
    const data = { x: 0, y: 0.2, z: 0, radius: 4, tier: 3, points }
    const visual = ['infArc', 'infFrost', 'infMeteor', 'infAegis', 'infBoost']
    function check(value, text) {
      if (!value) throw Error(text)
    }
    const renderer = new WebGLRenderer()
    renderer.setSize(256, 256)
    const gl = renderer.getContext()
    const px = new Uint8Array(256 * 256 * 4)
    const r = new Resonance(world)
    const mesh = rail.children[0]
    const pixels = {}
    let disposed = 0
    for (const resource of [mesh.geometry, mesh.material])
      resource.addEventListener('dispose', () => disposed++)
    for (const k of visual) {
      r.event(k, data, b)
      r.sync(b, 0.18)
      renderer.render(scene, camera)
      gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, px)
      pixels[k] = px.filter((v, i) => i % 4 === 1 && v > 20).length
      check(pixels[k] > 50 && pixels[k] < 256 * 256 * 0.35, k + ' coverage ' + pixels[k])
      const version = mesh.geometry.attributes.position.version
      r.sync({ infinitePhase: 'pause' }, 0)
      check(mesh.visible && mesh.geometry.attributes.position.version === version, 'pause geometry')
      r.sync(b, 1)
      check(!mesh.visible, 'expired ' + k)
    }
    const sizes = []
    for (const mode of ['full', 'lite', 'still']) {
      world.still = mode === 'still'
      world.view.eco = mode === 'lite'
      for (let n = 0; n < 200; n++) for (const k of visual) r.event(k, data, b)
      r.sync(b, 0.18)
      renderer.render(scene, camera)
      sizes.push(mesh.geometry.drawRange.count / 6)
      check(r.active.length === 5 && rail.children.length === 1 && renderer.info.render.calls === 1, 'batch')
      r.sync(b, 1)
    }
    check(sizes[0] > sizes[1] && sizes[1] > sizes[2], 'detail ' + sizes)
    r.destroy()
    r.destroy()
    check(!rail.children.length && disposed === 2, 'resource disposal')
    renderer.dispose()

    const cues = [
      ...visual.map((k) => [k, data]),
      ['infPick', data],
      ['infWave', { gate: true }],
      ['infClear', { gate: true }],
      ['infRetreat', { lost: true }],
      ['infRetreat', { lost: false }],
      ['infTen', {}],
      ...['beam', 'mines', 'nova'].map((type) => ['eclipseFire', { type }]),
      ['eclipseStop', {}],
      ['eclipseDeath', {}],
    ]
    const rate = 48000
    const ctx = new OfflineAudioContext(2, (cues.length + 5) * rate, rate)
    window.AudioContext = function () {
      return ctx
    }
    Object.defineProperty(ctx, 'state', { value: 'running' })
    audio.unlock()
    const schedule = []
    const atCleanup = []
    function at(t, fn) {
      schedule.push(
        ctx.suspend(t).then(() => {
          fn()
          return ctx.resume()
        }),
      )
    }
    for (const [i, [k, d]] of cues.entries()) {
      at(i + 0.03, () => {
        const stage = new Resonance(world)
        for (let j = 0; j < 50; j++) stage.event(k, d, b)
        check(stage.sound.voices.size === 1, 'one voice ' + k)
        atCleanup.push(stage)
      })
    }
    const last = cues.length
    const stage = new Resonance(world)
    at(last + 0.03, () => {
      audio.on = false
      stage.event('infArc', data, b)
      audio.on = true
      audio.setLevel('effects', 0)
      stage.event('infFrost', data, b)
      audio.setLevel('effects', 86)
      stage.event('infFrost', data, { infinitePhase: 'pause' })
      stage.event('infFrost', data, { infinitePhase: 'draft' })
      stage.event('unrelated', data, b)
      check(stage.sound.voices.size === 0, 'mute')
    })
    at(last + 1.03, () => stage.event('infMeteor', data, b))
    at(last + 1.15, () => stage.sync({ infinitePhase: 'pause' }, 0))
    at(last + 2.03, () => {
      stage.event('infPick', data, { infinitePhase: 'draft' })
      stage.sync({ infinitePhase: 'draft' }, 0)
    })
    at(last + 3.03, () => {
      stage.event('infClear', data, { infinitePhase: 'result' })
      stage.sync({ infinitePhase: 'result' }, 0)
    })
    at(last + 3.15, () => stage.destroy())
    at(last + 3.71, () => audio.setLevel('effects', 43))
    at(last + 4.03, () => {
      const quiet = new Resonance(world)
      quiet.event('infFrost', data, b)
      atCleanup.push(quiet)
    })
    const [buffer] = await Promise.all([ctx.startRendering(), ...schedule])
    const samples = buffer.getChannelData(0)
    function peak(start, end) {
      let peak = 0
      for (let i = Math.floor(start * rate); i < Math.floor(end * rate); i++)
        peak = Math.max(peak, Math.abs(samples[i]))
      return peak
    }
    const levels = cues.map((_, i) => peak(i + 0.03, i + 1))
    check(
      levels.every((v) => v > 0.025 && v < 0.85),
      'levels ' + levels,
    )
    check(peak(last + 0.1, last + 1) === 0, 'silent')
    check(peak(last + 1, last + 1.15) > 0.02 && peak(last + 1.21, last + 2) === 0, 'pause stop')
    check(peak(last + 2, last + 3) > 0.02, 'draft sound')
    check(peak(last + 3, last + 3.15) > 0.02 && peak(last + 3.21, last + 4) === 0, 'result & destroy')
    check(Math.abs(peak(last + 4, last + 5) / levels[1] - 0.25) < 0.03, 'FX gain')
    for (const s of atCleanup) {
      check(!s.sound.voices.size, 'source released on end')
      s.destroy()
    }
    check(!rail.children.length, 'teardown')
    return { pixels, sizes, levels: levels.map((v) => v.toFixed(3)) }
  })
  assert.deepEqual(errors, [])
  console.log('Infinity resonance', report)
} finally {
  await browser.close()
}
