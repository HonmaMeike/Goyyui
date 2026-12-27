// Render only the ticket cues with the shipping effects bus and limiter.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { play } from './play.mjs'

const bundle = await build({
  entryPoints: ['src/audio.js'],
  bundle: true,
  format: 'iife',
  globalName: 'Game',
  write: false,
})
const { p, browser, errors } = await play()
try {
  for (const rate of [44100, 48000]) {
    await p.goto('about:blank')
    await p.addScriptTag({ content: bundle.outputFiles[0].text })
    const report = await p.evaluate(async (rate) => {
      const ctx = new OfflineAudioContext(2, rate * 11, rate)
      // Offline suspensions give us exact frame boundaries for simulated clicks.
      // The game must still see a running context at those boundaries.
      window.AudioContext = function () {
        return ctx
      }
      Object.defineProperty(ctx, 'state', { value: 'running' })
      const { audio } = Game
      audio.unlock()
      const events = []
      function at(t, apply) {
        events.push(
          ctx.suspend(t).then(() => {
            apply()
            return ctx.resume()
          }),
        )
      }
      const cue = (t, name, rank) => at(t, () => audio.arrival(name, rank))
      cue(0.05, 'departure')
      cue(1.25, 'punch')
      cue(1.73, 'reveal', 0)
      cue(2.55, 'reveal', 1)
      cue(3.8, 'reveal', 2)
      cue(5.8, 'reveal', 2)
      at(6.023, () => audio.stopArrival())
      cue(6.6, 'departure')
      at(6.81, () => audio.blur(true))
      cue(6.91, 'punch')
      at(7.07, () => audio.blur(false))
      cue(7.6, 'punch')
      at(7.66, () => audio.setLevel('effects', 0))
      cue(7.71, 'reveal', 2)
      at(7.76, () => audio.setLevel('effects', 43))
      cue(8.14, 'reveal', 2)
      at(8.76, () => audio.setLevel('effects', 100))
      for (let i = 0; i < 12; i++) cue(9 + i * 0.025, i % 2 ? 'departure' : 'reveal', 2)
      at(9.31, () => audio.stopArrival())
      // Stopping ticket audio must leave unrelated UI sounds alone.
      at(10, () => audio.basic('ding'))
      at(10.02, () => audio.stopArrival())
      const [pcm] = await Promise.all([ctx.startRendering(), ...events])
      const l = pcm.getChannelData(0),
        r = pcm.getChannelData(1)
      function level(start, end) {
        let peak = 0,
          sum = 0,
          mono = 0
        const a = Math.round(start * rate),
          b = Math.round(end * rate)
        for (let i = a; i < b; i++) {
          peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
          sum += (l[i] ** 2 + r[i] ** 2) / 2
          mono += ((l[i] + r[i]) / 2) ** 2
        }
        return { peak, rms: Math.sqrt(sum / (b - a)), mono: Math.sqrt(mono / (b - a)) }
      }
      return {
        cues: [level(0.05, 1.25), level(1.25, 1.73), level(1.73, 2.48), level(2.55, 3.75), level(3.8, 5.6)],
        silence: [level(6.05, 6.6), level(6.84, 7.6), level(7.69, 8.14), level(9.34, 10)],
        ratio: level(8.14, 8.74).rms / level(3.8, 4.4).rms,
        rapid: level(9, 9.33),
        ding: level(10.08, 10.2),
      }
    }, rate)
    for (const { peak, rms, mono } of [...report.cues, report.rapid]) {
      assert(peak < 0.6 && rms > 0.01 && mono > rms * 0.9)
    }
    for (const { peak } of report.silence) assert.equal(peak, 0)
    assert(Math.abs(report.ratio - 0.25) < 0.01)
    assert(report.ding.peak > 0.01)
    console.log(
      rate,
      'Hz ticket peak/RMS dBFS',
      report.cues.map(({ peak, rms }) => [peak, rms].map((n) => (20 * Math.log10(n)).toFixed(1)).join('/')),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
