// Decode the same 14 MP3s embedded in the offline release. Render real Web Audio
// nodes, including the master compressor, at two common phone output rates.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { play } from './play.mjs'
import cues from '../assets/effects/cues.json' with { type: 'json' }
import { fxLevel } from '../src/soundtrack.js'

const url = 'http://127.0.0.1/?inspect'
const src = await readFile(process.env.RAIL_HTML || new URL('../dist/Rail.html', import.meta.url), 'utf8')
const data = src.match(/<script id="fx-[^"]+"[^>]*>[^<]+<\/script>/g)
assert.equal(data?.length, 14)
const bundle = await build({
  entryPoints: ['src/effectDeck.js'],
  bundle: true,
  format: 'iife',
  globalName: 'Bus',
  write: false,
})
const { p, browser, errors, ui, wait, select, state } = await play({ actionTimeout: 38000 })
try {
  for (const rate of [44100, 48000]) {
    await p.setContent(data.join('\n'))
    await p.addScriptTag({ content: bundle.outputFiles[0].text })
    const report = await p.evaluate(
      async ({ rate, cues, level }) => {
        const { Bus } = window
        const times = Object.entries(cues.timings)
        const length = times.reduce((t, [, [, , len]]) => t + len / cues.rate + 0.088, 5)
        const ctx = new OfflineAudioContext(2, Math.ceil(rate * length), rate)
        const fx = ctx.createGain()
        fx.gain.value = level
        fx.connect(Bus.createMaster(ctx))
        const deck = new Bus.EffectDeck(ctx, fx)
        // Cancel before asynchronous decoding completes. Neither requests
        // nor a delayed motion loop should come back after leaving a scene.
        deck.play('horn')
        deck.drive(17)
        deck.stop()
        await deck.prepare(Object.keys(cues.timings))
        const ready = deck.snapshot()
        if (ready.failed.length) throw Error('Bank decode failed ' + ready.failed.join(' '))
        if (ready.voices || ready.pending || ready.played) throw Error('Stale sound')
        const cuts = []
        let cursor = 0.025
        const at = (t, f) =>
          ctx.suspend(t).then(() => {
            f()
            return ctx.resume()
          })
        const pending = []
        for (const [name, [, , frames]] of times) {
          const length = frames / cues.rate
          pending.push(
            at(cursor, () => {
              cuts.push([name, ctx.currentTime, length])
              deck.play(name, { audition: true, pitch: 1 })
            }),
          )
          cursor += length + 0.088
        }
        const guns = Object.keys(cues.timings).filter((s) => s.startsWith('gun-'))
        let peakChannels = 0,
          peakGuns = 0,
          alerts = 0
        pending.push(at(cursor, () => deck.drive(24)))
        for (let i = 0; i < 9; i++) {
          pending.push(
            at(cursor + 0.3 + i * 0.174, () => {
              // Force a busy mixed formation at maximum effects volume.
              deck.play('warning' + (i % 3))
              for (const k of [
                'launch' + (i % 8),
                'destroy',
                'repair',
                'boom',
                'hurt',
                'impact',
                'impact',
                'guard',
                'absorb',
              ]) {
                deck.play(k, { pitch: 1 })
              }
              for (let n = 0; n < 60; n++)
                deck.play(guns[(n + i) % guns.length], { pan: ((n % 3) - 1) * 0.61, pitch: 1 })
              peakChannels = Math.max(peakChannels, deck.voices.size)
              peakGuns = Math.max(peakGuns, [...deck.voices].filter((v) => v.small).length)
              if ([...deck.voices].some((v) => v.key === 'warning' + (i % 3))) alerts++
            }),
          )
        }
        pending.push(at(cursor + 2.5, () => deck.stop()))
        const [pcm] = await Promise.all([ctx.startRendering(), ...pending])
        const l = pcm.getChannelData(0),
          r = pcm.getChannelData(1)
        function measure(start, end) {
          let peak = 0,
            power = 0,
            mono = 0,
            diff = 0
          const a = Math.round(start * rate),
            b = Math.round(end * rate)
          for (let j = a; j < b; j++) {
            peak = Math.max(peak, Math.abs(l[j]), Math.abs(r[j]))
            power += l[j] ** 2 + r[j] ** 2
            mono += ((l[j] + r[j]) * 0.5) ** 2
            diff += Math.abs(l[j] - r[j])
          }
          return { peak, rms: Math.sqrt(power / (2 * (b - a))), mono: Math.sqrt(mono / (b - a)), diff }
        }
        return {
          ready,
          peakChannels,
          peakGuns,
          alerts,
          takes: cuts.map(([name, start, length]) => [
            name,
            measure(start, start + length + 0.04),
            measure(start + length + 0.051, start + length + 0.073).peak,
          ]),
          battle: measure(cursor + 0.1, cursor + 2.5),
          silence: measure(cursor + 3.25, cursor + 4).peak,
          final: deck.snapshot(),
        }
      },
      { rate, cues, level: fxLevel(100) },
    )
    const { battle, peakChannels, peakGuns, takes, alerts, silence, ready, final } = report
    console.log(
      rate,
      'Hz',
      ready.ready.length,
      'banks,',
      takes.length,
      'takes, mix peak',
      battle.peak.toFixed(4),
      'RMS',
      battle.rms.toFixed(4),
      'max voices',
      peakChannels,
      'turrets',
      peakGuns,
      'alerts',
      alerts,
    )
    for (const [key, energy, gap] of takes) {
      assert(
        energy.peak > 0.008 && energy.peak < 1 && energy.rms > 0.001 && energy.mono > 0.0009,
        key + ' ' + JSON.stringify(energy),
      )
      assert(gap < 0.0001, key + ' bleed ' + gap)
    }
    assert.equal(takes.length, 121)
    assert.equal(ready.ready.length, 14)
    assert.equal(alerts, 9)
    assert(peakChannels <= 16 && peakGuns <= 5)
    assert(battle.peak > 0.1 && battle.peak < 1 && battle.diff > 1)
    assert(silence < 0.0001 && final.voices === 0 && final.loops === 0)
  }

  // Tap the real game's final bus without connecting an extra audible output.
  await p.addInitScript(() => {
    localStorage.setItem('goyyui.rail.mix', JSON.stringify({ music: 0, effects: 86 }))
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination) {
        const meter = this.context.createAnalyser()
        meter.fftSize = 4096
        connect.call(this, meter)
        const capture = new Float32Array(meter.fftSize)
        window.measuredPeak = () => {
          meter.getFloatTimeDomainData(capture)
          let peak = 0
          for (const v of capture) peak = Math.max(peak, Math.abs(v))
          return peak
        }
      }
      return connect.apply(this, args)
    }
  })
  await p.goto(url, { timeout: 61000 })
  await wait('s.depot?.view?.draws>0', 60000)
  await ui('mix')
  await ui('showroom')
  const click = (id) => select('.in-room [data-look="' + id + '"]')
  await click('cuemotion')
  await wait('s.sound.effects.loops===2 && window.measuredPeak()>.002', 20000)
  const silence = async () => wait('s.sound.effects.voices===0&&window.measuredPeak()<.00001', 12000)
  await select('.in-room [data-ui="sound"]')
  await silence()
  await select('.in-room [data-ui="sound"]')
  await click('cuesalvo')
  await wait('s.sound.effects.recent.includes("wind0")')
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await silence()
  const n = (await state()).sound.effects.played
  await wait('!s.inspection.shot')
  await p.waitForTimeout(1750)
  assert.equal((await state()).sound.effects.played, n)
  await click('cuehorn')
  await wait('s.sound.effects.recent.at(-1)==="horn" && window.measuredPeak()>.025')
  await p.locator('.in-room input').evaluate((el) => {
    el.value = 0
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await silence()
  await ui('unview')
  assert.deepEqual(errors, [])
  console.log('PASS audible train, mute, interrupt, clean restart and volume zero')
} finally {
  await browser.close()
}
