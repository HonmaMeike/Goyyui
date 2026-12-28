// Render actual raid event routing through the shipping FX mixer and
// compressor. Set TIDE_WAV to keep a 48 kHz stereo audition of just the cues.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { play } from './play.mjs'

const js = await build({
  stdin: {
    contents: "export {audio} from './src/audio.js'; export {TideStage} from './src/tide/stage.js'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Game',
})
const { p, browser, errors } = await play()
try {
  for (const rate of [44100, 48000]) {
    await p.goto('about:blank')
    await p.addScriptTag({ content: js.outputFiles[0].text })
    const report = await p.evaluate(
      async ({ rate, save }) => {
        const ctx = new OfflineAudioContext(2, rate * 36, rate)
        window.AudioContext = function () {
          return ctx
        }
        Object.defineProperty(ctx, 'state', { value: 'running' })
        let seed = 1701
        Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
        const { audio, TideStage } = Game
        const noArt = { event() {}, sync() {}, destroy() {} }
        const stage = Object.assign(Object.create(TideStage.prototype), {
          still: true,
          v: {},
          crowd: noArt,
          breaker: noArt,
        })
        const g = { age: 0, final: 0 }
        const b = { tide: { boss: g }, s: { speed: 1 } }
        const event = (key, data = {}) => stage.event(key, data, b)
        const schedule = []
        let voices = 0,
          peakVoices = 0
        for (const name of ['createBufferSource', 'createOscillator']) {
          const create = ctx[name].bind(ctx)
          ctx[name] = () => {
            const source = create()
            voices++
            peakVoices = Math.max(peakVoices, voices)
            source.addEventListener('ended', () => {
              voices--
            })
            return source
          }
        }
        audio.unlock()
        function at(t, action) {
          schedule.push(
            ctx.suspend(t).then(() => {
              action()
              return ctx.resume()
            }),
          )
        }
        const cue = (t, key, data) => at(t, () => event(key, data))
        const windows = []
        function listen(name, t, duration) {
          windows.push([name, t, t + duration])
        }
        for (let i = 1; i <= 3; i++) {
          const t = 0.1 + (i - 1) * 1.24
          cue(t, 'tideHorn', { index: i })
          listen('horn' + i, t, 1.12)
        }
        cue(3.86, 'tideCall')
        cue(4.53, 'tideBlast')
        listen('crowd', 3.86, 1.51)
        cue(5.7, 'breakerRise')
        listen('rise', 5.7, 1.26)
        for (const t of [7.59, 8.06, 8.54])
          at(t, () => {
            g.age = t - 5.7
            stage.sync(b, 1 / 60)
          })
        listen('landing', 7.59, 1.28)
        for (const [i, type] of ['fist', 'rock', 'missiles', 'grab', 'rail'].entries()) {
          const t = 9 + i * 2.27
          const a = { type, left: 2, duration: 2 }
          cue(t, 'breakerWind', a)
          at(t + 0.72, () => {
            a.left = 0.63
            g.attack = a
            stage.sync(b, 1 / 60)
          })
          at(t + 1.22, () => {
            g.attack = null
            event('breakerHit', a)
          })
          listen(type + '-wind', t, 1.17)
          listen(type, t + 1.22, 1.01)
        }
        cue(20.45, 'breakerBreak', { part: 1 })
        cue(20.92, 'breakerStun')
        cue(21.41, 'breakerPhase', { phase: 3 })
        listen('shatter', 20.45, 1.8)
        cue(22.41, 'breakerFinal')
        listen('overload', 22.41, 1.27)
        for (const [i, t] of [23.77, 24.38, 24.81].entries())
          at(t, () => {
            g.final = [4.5, 2.7, 0.5][i]
            stage.sync(b, 1 / 60)
          })
        listen('alarm', 23.77, 1.32)
        cue(25.21, 'kill', { breaker: true })
        listen('collapse', 25.21, 2.56)
        listen('reactor', 26.46, 1.24)
        // Abort delayed sounds by pausing the scene, switching apps, moving
        // the FX fader, muting the master, and leaving a battle respectively.
        cue(28, 'kill', { breaker: true })
        at(28.11, () => stage.sync(b, 0))
        cue(28.53, 'tideHorn', { index: 3 })
        at(28.62, () => audio.blur(true))
        cue(28.68, 'breakerFinal')
        at(28.88, () => audio.blur(false))
        cue(29.1, 'breakerRise')
        at(29.21, () => audio.setLevel('effects', 0))
        cue(29.27, 'breakerWind', { type: 'rail' })
        at(29.49, () => audio.setLevel('effects', 100))
        at(29.66, () => {
          event('breakerFinal')
          audio.toggle()
        })
        cue(29.78, 'breakerPhase', { phase: 3 })
        at(30, () => {
          audio.on = true
          audio.blur(false)
        })
        at(30.3, () => {
          for (let j = 0; j < 100; j++) {
            event('tideBlast')
            event('breakerBreak', { part: j % 5 })
          }
          event('breakerHit', { type: 'rail' })
          event('breakerPhase', { phase: 2 })
        })
        listen('pileup', 30.3, 0.97)
        cue(31.54, 'kill', { breaker: true })
        at(31.72, () => stage.destroy())
        at(32.17, () => audio.basic('ding'))
        at(32.19, () => audio.stopTide())
        // At 2x the delayed reactor explosion should already be audible
        // 860 ms into the fall, before its usual normal-speed ignition.
        at(32.45, () => audio.setLevel('effects', 86))
        at(32.8, () => audio.tide('breakerDeath', {}, 2))
        listen('reactor-2x', 33.66, 0.29)
        const [pcm] = await Promise.all([ctx.startRendering(), ...schedule])
        const l = pcm.getChannelData(0),
          r = pcm.getChannelData(1)
        const meter = (start, end) => {
          let peak = 0,
            sum = 0,
            mono = 0,
            edge = 0
          const a = Math.round(start * rate),
            b = Math.round(end * rate)
          for (let i = a; i < b; i++) {
            peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
            sum += (l[i] ** 2 + r[i] ** 2) / 2
            mono += ((l[i] + r[i]) / 2) ** 2
            edge += ((l[i] - l[i - 1]) ** 2 + (r[i] - r[i - 1]) ** 2) / 2
          }
          return {
            peak,
            rms: Math.sqrt(sum / (b - a)),
            mono: Math.sqrt(mono / (b - a)),
            edge: Math.sqrt(edge / sum),
          }
        }
        let wav = ''
        if (save) {
          const frames = rate * 28,
            bytes = frames * 4
          const raw = new ArrayBuffer(44 + bytes),
            v = new DataView(raw)
          function label(i, s) {
            for (let j = 0; j < s.length; j++) v.setUint8(i + j, s.charCodeAt(j))
          }
          label(0, 'RIFF')
          v.setUint32(4, 36 + bytes, true)
          label(8, 'WAVEfmt ')
          v.setUint32(16, 16, true)
          v.setUint16(20, 1, true)
          v.setUint16(22, 2, true)
          v.setUint32(24, rate, true)
          v.setUint32(28, rate * 4, true)
          v.setUint16(32, 4, true)
          v.setUint16(34, 16, true)
          label(36, 'data')
          v.setUint32(40, bytes, true)
          for (let i = 0; i < frames; i++) {
            v.setInt16(44 + i * 4, l[i] * 32767, true)
            v.setInt16(46 + i * 4, r[i] * 32767, true)
          }
          const out = new Uint8Array(raw)
          for (let i = 0; i < out.length; i += 16384)
            wav += String.fromCharCode(...out.subarray(i, i + 16384))
          wav = btoa(wav)
        }
        return {
          wav,
          peakVoices,
          voices,
          active: audio.snapshot().active,
          stats: windows.map(([name, a, b]) => [name, meter(a, b)]),
          silence: [
            [28.16, 28.51],
            [28.67, 29.08],
            [29.26, 29.62],
            [29.71, 30.26],
            [31.77, 32.14],
          ].map(([a, b]) => meter(a, b).peak),
          ding: meter(32.23, 32.34).peak,
        }
      },
      { rate, save: !!process.env.TIDE_WAV && rate === 48000 },
    )
    if (report.wav) await writeFile(process.env.TIDE_WAV, Buffer.from(report.wav, 'base64'))
    delete report.wav
    const db = (n) => (20 * Math.log10(n)).toFixed(1)
    console.log(
      rate,
      'Hz, peak voices',
      report.peakVoices,
      'peak/RMS dBFS',
      report.stats.map(([name, m]) => name + ' ' + db(m.peak) + '/' + db(m.rms)).join('  '),
    )
    for (const [name, { peak, rms, mono, edge }] of report.stats) {
      if (name === 'reactor-2x') assert(peak > 0.18)
      assert(peak < 0.72 && rms > 0.003 && mono > rms * 0.88 && edge < 0.39, name)
    }
    assert(report.silence.every((n) => n === 0))
    assert(report.ding > 0.01)
    assert(report.peakVoices <= 28)
    assert.equal(report.active, 0)
    assert.equal(report.voices, 0)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
