import { Soundtrack, loadMixer, saveMixer, fxLevel, musicLevel } from './soundtrack.js'

import { TideFoley } from './tide/foley.js'
import { arrivalSound } from './arrivalSound.js'
import { createMaster, EffectDeck } from './effectDeck.js'

// The previous oscillator score and procedural effects remain a fallback
// for file viewers without MP3 decoding.
const scales = {
  rail: [38, 38, 50, 45, 41, 41, 53, 48, 43, 43, 50, 55, 36, 43, 48, 41],
  titan: [
    38, 50, 45, 38, 39, 50, 45, 38, 34, 46, 41, 34, 36, 43, 48, 49, 38, 50, 45, 53, 52, 50, 45, 38, 34, 46,
    48, 50, 33, 45, 49, 52,
  ],
  library: [57, 64, 69, 71, 72, 67, 64, 60, 55, 62, 67, 69, 71, 67, 62, 59],
}
let ctx, master, effects, music, noiseBuffer, deck, arrivalCue, tide
const samples = new WeakMap()
const voices = new Set()
export const audio = {
  on: true,
  held: false,
  scene: 'library',
  mix: loadMixer(),
  preview: '',
  mutedWindow: false,
  step: 0,
  next: 0,
  unlock() {
    if (!this.on || this.held) return
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      ctx = new AC()
      master = createMaster(ctx)
      effects = ctx.createGain()
      effects.gain.value = fxLevel(this.mix.effects)
      effects.connect(master)
      deck = new EffectDeck(ctx, effects)
      music = new Soundtrack(ctx, master, this.mix.music)
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate)
      const data = noiseBuffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  },
  sample(pcm, rate, level = 1) {
    if (!this.audible() || ctx.state !== 'running' || voices.size >= 24) return
    if (!samples.has(pcm)) {
      const buffer = ctx.createBuffer(1, pcm.length, rate)
      buffer.getChannelData(0).set(pcm)
      samples.set(pcm, buffer)
    }
    const source = ctx.createBufferSource()
    source.buffer = samples.get(pcm)
    const gain = ctx.createGain()
    gain.gain.value = level
    source.connect(gain).connect(effects)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      gain.disconnect()
    }
    voices.add(source)
    source.start()
    return source
  },
  arrival(cue, rank = 0) {
    if (!this.audible() || ctx.state !== 'running') return
    if (!['departure', 'punch', 'reveal'].includes(cue)) return
    this.stopArrival()
    arrivalCue = arrivalSound(ctx, effects, noiseBuffer, cue, rank)
  },
  stopArrival() {
    arrivalCue?.stop(this.held || this.mutedWindow || ctx.state !== 'running')
    arrivalCue = null
  },
  tide(cue, data, speed) {
    if (!this.audible() || ctx.state !== 'running') return
    tide ??= new TideFoley(ctx, effects, noiseBuffer)
    tide.play(cue, data, speed)
  },
  stopTide() {
    if (!tide) return
    tide.stop(this.held || this.mutedWindow || ctx.state !== 'running')
    tide = null
  },
  stopSamples() {
    this.stopTide()
    this.stopArrival()
    deck?.stop()
    for (const source of voices) source.stop()
    voices.clear()
  },
  setLevel(group, level) {
    if (!Object.hasOwn(this.mix, group) || !Number.isInteger(level) || level < 0 || level > 100) return
    if (group === 'effects' && !level) this.stopSamples()
    this.mix[group] = level
    saveMixer(this.mix)
    if (!ctx) return
    const bus = group === 'music' ? music.volume : effects
    const gain = group === 'music' ? musicLevel(level) : fxLevel(level)
    bus.gain.setTargetAtTime(gain, ctx.currentTime, 0.025)
  },
  snapshot() {
    return {
      on: this.on,
      held: this.held,
      mix: this.mix,
      preview: this.preview,
      active:
        voices.size + (deck?.voices.size || 0) + (arrivalCue?.active ? 1 : 0) + (tide?.channels.size || 0),
      effects: deck?.snapshot(),
      ...music?.snapshot(),
    }
  },
  toggle() {
    if (this.on) this.stopSamples()
    this.on = !this.on
    this.unlock()
    if (master) master.gain.setTargetAtTime(this.on ? 0.48 : 0, ctx.currentTime, 0.03)
    if (this.on) this.fx('ding')
  },
  mode(name) {
    if (this.scene !== name && this.scene !== 'library') this.stopSamples()
    this.scene = name
    this.arrangement = name
    this.step = 0
    this.next = 0
  },
  tick(driving = false, chapter = this.scene, track = 'title', paused = false, at = null, dim = false) {
    if (!ctx) return
    if (paused) this.stopTide()
    const silent =
      !this.on || this.held || this.mutedWindow || this.mix.music === 0 || (paused && !this.preview)
    if (music.set(this.preview || track, silent, this.preview ? null : at, !this.preview && dim)) return
    if (silent || ctx.state !== 'running') return
    const t = ctx.currentTime
    if (chapter !== this.arrangement) {
      this.arrangement = chapter
      this.step = 0
      this.next = t + 0.045
    }
    if (t < this.next - 0.1) return
    if (t > this.next + 0.25) this.next = t + 0.04
    const i = this.step++,
      scale = scales[chapter],
      rail = this.scene === 'rail'
    const p = 440 * 2 ** ((scale[i % scale.length] - 69) / 12)
    const delay = Math.max(0, this.next - t)
    if (chapter === 'titan') {
      // Double strokes evoke a piston, with a low brass pulse on each downbeat.
      this.next += driving ? 0.195 : 0.36
      tone(p, p * 0.995, 0.355, 'triangle', 0.079, delay, 0.015)
      if (i % 4 === 0) {
        tone(122, 33, 0.31, 'sine', 0.225, delay)
        tone(p * 2, p * 2, 1.28, 'triangle', 0.083, delay, 0.08)
        tone(p * 3, p * 2.99, 1.15, 'sine', 0.043, delay, 0.1)
      }
      if (i % 4 === 2) noise(0.19, 0.112, 1570, delay)
      if (driving && i % 2 === 1) {
        noise(0.082, 0.046, 4300, delay)
        noise(0.065, 0.025, 3450, delay + 0.085)
      }
      return
    }
    this.next += rail ? (driving ? 0.235 : 0.38) : 0.49
    if (rail) {
      tone(p, p * 0.999, 0.55, 'triangle', 0.065, delay, 0.025)
      if (i % 4 === 0) tone(105, 38, 0.28, 'sine', 0.18, delay)
      if (i % 4 === 2 || driving) noise(0.13, 0.045, i % 4 === 2 ? 1900 : 4200, delay)
      if (i % 8 === 0) tone(p * 2, p * 2, 3, 'sine', 0.047, delay, 0.35)
    } else {
      if (i % 8 === 0) {
        tone(p / 2, p / 2, 4, 'sine', 0.07, delay, 0.28)
        tone(p * 0.749, p * 0.75, 4, 'sine', 0.048, delay, 0.28)
      }
      if (![3, 6, 7].includes(i % 8)) {
        tone(p * 1.01, p, 1.62, 'sine', 0.079, delay, 0.012)
        tone(p * 2, p * 2, 0.31, 'triangle', 0.018, delay)
        tone(p, p, 1.3, 'sine', 0.023, delay + 0.32)
      }
    }
  },
  audible() {
    return !!ctx && this.on && !this.held && !this.mutedWindow && this.mix.effects > 0
  },
  prepare(keys) {
    return this.audible() ? deck.prepare(keys) : Promise.resolve([])
  },
  motion(speed) {
    deck?.drive(this.audible() && !this.preview ? speed : 0)
  },
  fx(name, options = {}) {
    if (!this.audible()) return
    const fallback =
      options.fallback ||
      (() => {
        if (this.audible()) this.basic(name)
      })
    if (!deck.play(name, { ...options, fallback })) fallback()
  },
  cannon(phase, k, options = {}) {
    const key = phase === 'impact' ? (k ? 'strike' + k : 'impact') : phase + k
    this.fx(key, {
      ...options,
      fallback:
        options.fallback ||
        (() => this.basic(phase === 'wind' ? 'load' : phase === 'launch' ? 'shot' : 'boom')),
    })
  },
  basic(name) {
    if (!this.audible()) return
    switch (name) {
      case 'depart':
        for (const f of [322, 392, 483]) tone(f, f * 0.952, 1.54, 'triangle', 0.164, 0.015, 0.085)
        noise(1.89, 0.334, 3730, 0.166)
        for (let j = 0; j < 7; j++) {
          const at = 0.136 + Math.sqrt(j * 0.44)
          tone(121, 41, 0.194, 'sine', 0.21, at)
          noise(0.099, 0.181, 1240, at + 0.1)
        }
        break
      case 'lamp0':
      case 'lamp1':
      case 'lamp2': {
        const note = [392, 494, 587.33][Number(name.at(-1))]
        tone(note, note, 0.36, 'triangle', 0.12, 0, 0.009)
        tone(note * 2, note * 2, 0.22, 'sine', 0.046, 0.012)
        break
      }
      case 'switchRail':
        noise(0.044, 0.085, 3200)
        tone(175, 92, 0.081, 'triangle', 0.135)
        noise(0.056, 0.091, 1640, 0.093)
        tone(480, 296, 0.071, 'sine', 0.09, 0.099)
        break
      case 'forge':
        for (const d of [0, 0.16, 0.4]) {
          noise(0.043, 0.16, 1780, d)
          tone(238, 127, 0.115, 'triangle', 0.12, d)
          tone(1547, 1511, 0.25, 'sine', 0.067, d)
        }
        noise(0.54, 0.069, 2850, 0.44)
        break
      case 'clockBell':
        for (const d of [0, 0.46]) {
          noise(0.035, 0.11, 1470, d)
          for (const [f, v] of [
            [464, 0.12],
            [925, 0.07],
            [1249, 0.044],
            [2113, 0.026],
          ])
            tone(f, f * 0.995, 1.66, 'sine', v, d, 0.006)
        }
        break
      case 'raiseGuard':
        tone(146, 835, 0.31, 'triangle', 0.13)
        noise(0.34, 0.125, 3810)
        break
      case 'deflect':
        tone(450, 1700, 0.146, 'sine', 0.15)
        tone(1753, 821, 0.52, 'sine', 0.068, 0.084)
        noise(0.18, 0.205, 3180)
        break
      case 'cog':
        noise(0.057, 0.064, 3000)
        tone(215, 330, 0.093, 'triangle', 0.086)
        tone(740, 710, 0.061, 'sine', 0.04, 0.058)
        break
      case 'lock':
        tone(350, 261, 0.07, 'triangle', 0.15)
        noise(0.045, 0.127, 1690, 0.054)
        tone(784, 784, 0.35, 'sine', 0.084, 0.082)
        break
      case 'miss':
        tone(262, 174, 0.256, 'triangle', 0.106)
        tone(195, 147, 0.23, 'sine', 0.081, 0.089)
        break
      case 'tap':
        tone(595, 420, 0.09, 'sine', 0.09)
        break
      case 'ding':
        tone(880, 887, 0.35, 'sine', 0.12)
        tone(1318, 1320, 0.62, 'sine', 0.096, 0.085)
        break
      case 'arrive':
      case 'rare': {
        const rare = name === 'rare'
        const notes = rare ? [392, 494, 587, 784, 880, 988, 1175, 1568] : [392, 494, 587, 784, 988]
        notes.forEach((p, i) => {
          tone(p, p, 0.53, 'triangle', 0.086, i * 0.084, 0.012)
          tone(2 * p, 2 * p, 0.38, 'sine', 0.041, i * 0.084 + 0.015, 0.012)
        })
        if (rare) for (const p of [587, 784, 988]) tone(p, p, 1.34, 'sine', 0.078, 0.74, 0.06)
        break
      }
      case 'signal':
        noise(0.45, 0.14, 3900)
        for (const d of [0, 0.38]) {
          tone(740, 740, 0.19, 'triangle', 0.13, d)
          tone(988, 988, 0.23, 'triangle', 0.15, d + 0.12)
        }
        break
      case 'inRange':
        tone(1480, 1480, 0.14, 'sine', 0.085)
        break
      case 'latched':
        noise(0.097, 0.34, 2200)
        tone(260, 105, 0.16, 'triangle', 0.24)
        tone(740, 1108, 0.23, 'sine', 0.12, 0.06)
        break
      case 'winch':
        noise(0.63, 0.18, 3300)
        tone(95, 455, 0.78, 'triangle', 0.11)
        tone(554, 1108, 0.54, 'sine', 0.07, 0.35)
        break
      case 'slip':
        tone(330, 120, 0.25, 'triangle', 0.17)
        noise(0.13, 0.12, 1120, 0.08)
        break
      case 'absorb':
        tone(740, 202, 0.29, 'sine', 0.14)
        tone(1108, 277, 0.22, 'triangle', 0.087)
        break
      case 'gun-void':
        tone(347, 33, 0.69, 'sine', 0.22)
        tone(519, 44, 0.63, 'triangle', 0.1, 0.12)
        break
      case 'gun-orbit':
        tone(1280, 1640, 0.58, 'sine', 0.045)
        noise(0.28, 0.22, 1320, 0.58)
        tone(90, 22, 0.39, 'triangle', 0.26, 0.59)
        break
      case 'gun-swarm':
        for (const d of [0, 0.08, 0.19]) tone(180, 515, 0.23, 'triangle', 0.085, d)
        break
      case 'gun-barrage':
        for (const d of [0, 0.048, 0.095, 0.15]) noise(0.18, 0.115, 1520, d)
        tone(112, 487, 0.41, 'sine', 0.1)
        break
      case 'gun-plasma':
        tone(736, 115, 0.35, 'triangle', 0.17)
        tone(1020, 212, 0.32, 'sine', 0.1)
        break
      case 'gun-saw':
        tone(150, 472, 0.29, 'sawtooth', 0.045)
        noise(0.15, 0.081, 2120, 0.26)
        break
      case 'gun-acid':
        noise(0.36, 0.14, 1740)
        tone(804, 353, 0.13, 'sine', 0.06, 0.22)
        break
      case 'gun-gauss':
        tone(155, 1024, 0.14, 'sine', 0.14)
        noise(0.26, 0.26, 1820, 0.14)
        tone(168, 25, 0.5, 'triangle', 0.28, 0.14)
        break
      case 'gun-burst':
        for (const d of [0, 0.049, 0.098]) {
          noise(0.055, 0.104, 2400, d)
          tone(170, 76, 0.083, 'triangle', 0.114, d)
        }
        break
      case 'gun-arc':
        for (const d of [0, 0.072, 0.18]) {
          noise(0.072, 0.13, 4700, d)
          tone(1430, 93, 0.09, 'sawtooth', 0.037, d)
        }
        break
      case 'gun-frost':
        noise(0.32, 0.135, 4600)
        for (const [i, f] of [1245, 1864, 2489].entries()) tone(f, f * 0.94, 0.37, 'sine', 0.035, 0.046 * i)
        break
      case 'gun-flak':
        for (const d of [0, 0.063]) {
          tone(283, 108, 0.14, 'triangle', 0.137, d)
          noise(0.13, 0.11, 1500, d + 0.16)
        }
        break
      case 'gun-rail':
        tone(347, 1860, 0.135, 'sine', 0.107)
        noise(0.23, 0.19, 2130, 0.134)
        tone(150, 33, 0.31, 'sine', 0.29, 0.134)
        break
      case 'gun-ember':
        noise(0.4, 0.24, 812)
        tone(74, 54, 0.297, 'triangle', 0.144)
        break
      case 'gun-laser':
        tone(960, 306, 0.39, 'triangle', 0.084)
        tone(480, 153, 0.37, 'sine', 0.09)
        break
      case 'gun-rocket':
        noise(0.4, 0.23, 1800)
        tone(106, 593, 0.42, 'triangle', 0.084)
        break
      case 'rocket':
        for (const d of [0, 0.16]) {
          noise(0.36, 0.25, 2100, d)
          tone(113, 720, 0.44, 'triangle', 0.073, d)
        }
        break
      case 'load':
        noise(0.12, 0.35, 1500)
        tone(310, 120, 0.18, 'triangle', 0.2)
        noise(0.13, 0.29, 2550, 0.15)
        break
      case 'go':
        for (const f of [186, 221, 278]) tone(f, f * 0.94, 1.55, 'triangle', 0.097, 0.02, 0.14)
        noise(1.3, 0.18, 386)
        break
      case 'shot':
        noise(0.16, 0.19, 1700)
        tone(135, 47, 0.135, 'triangle', 0.2)
        break
      case 'boom':
        noise(0.63, 0.33, 640)
        tone(95, 32, 0.59, 'sine', 0.34)
        break
      case 'impact':
        noise(0.19, 0.29, 740)
        tone(115, 61, 0.25, 'triangle', 0.24)
        break
      case 'pulse':
        tone(145, 20, 0.76, 'sine', 0.3)
        tone(960, 130, 0.59, 'triangle', 0.065)
        noise(0.66, 0.32, 2900)
        break
      case 'thunder':
        noise(0.87, 0.37, 259)
        tone(74, 34, 1.3, 'sine', 0.26, 0.15, 0.09)
        break
      case 'storm':
        noise(1, 0.26, 2200)
        ;[587, 880, 1174, 1760].forEach((p, i) => tone(p, p * 0.96, 0.8, 'sine', 0.065, i * 0.05))
        break
      case 'win':
      case 'lose':
      case 'level':
        ;(name === 'win'
          ? [392, 494, 587, 784, 988, 1175, 1568]
          : name === 'lose'
            ? [294, 279, 220, 147]
            : [440, 660, 880, 1320]
        ).forEach((p, i) => tone(p, p, 1.38, 'sine', 0.14, i * 0.13, 0.022))
        break
    }
  },
  hold(flag) {
    this.held = flag
    if (!ctx) return
    this.blur(flag || document.hidden)
    if (flag) {
      this.resumeAfterAd = ctx.state === 'running'
      ctx.suspend().catch(() => {})
    } else if (this.resumeAfterAd && this.on && !document.hidden) ctx.resume().catch(() => {})
  },
  blur(flag) {
    this.mutedWindow = flag
    if (flag) this.stopSamples()
    if (flag && music) music.set(music.target, true)
    if (ctx) master.gain.setTargetAtTime(flag || this.held || !this.on ? 0 : 0.48, ctx.currentTime, 0.05)
  },
}
function env(length, v, delay, attack) {
  const t = ctx.currentTime + delay,
    g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(v, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  g.connect(effects)
  return [t, g]
}
function tone(f, end, length, type, v, delay = 0, attack = 0.005) {
  const [t, g] = env(length, v, delay, attack),
    osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(f, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + length)
  osc.connect(g)
  osc.start(t)
  osc.stop(t + length + 0.02)
}
function noise(length, v, hz, delay = 0) {
  const [t, g] = env(length, v, delay, 0.009),
    node = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(hz, t)
  filter.frequency.exponentialRampToValueAtTime(hz * 0.16, t + length)
  node.buffer = noiseBuffer
  node.connect(filter)
  filter.connect(g)
  node.start(t)
  node.stop(t + length + 0.005)
}
