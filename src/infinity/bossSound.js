import { audio } from '../audio.js'

// One short mono buffer per cue, lazily synthesized on the game's sample
// bus. Air uses two tracking lowpasses. Metallic and creature calls use
// a moving, inharmonic sideband and a short attack to avoid clicks.
const rate = 24000
const cache = new Map()
const pitch = { furnace: 91, leviathan: 516, thunder: 338, decay: 131, whale: 197, night: 67 }
const tau = 2 * Math.PI

function synth(id, cue) {
  const pcm = new Float32Array(rate * 1.3)
  let seed = 53,
    end = 0
  function sweep(at, length, hz, to, volume, attack = 0.006, air = false) {
    const offset = Math.round(at * rate),
      n = Math.round(length * rate)
    const step = (to / hz) ** (1 / n),
      rise = Math.round(attack * rate)
    let phase = 0,
      fast = 0,
      slow = 0,
      speed = (hz * tau) / rate
    for (let i = 0; i < n; i++, speed *= step) {
      const gain = volume * (i < rise ? i / rise : ((n - 1 - i) / (n - rise)) ** 2)
      if (air) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        fast += (seed / 2147483648 - 1 - fast) * Math.min(0.95, speed)
        slow += (fast - slow) * speed * 0.25
        pcm[offset + i] += (fast - slow) * gain
      } else {
        phase += speed
        pcm[offset + i] += Math.sin(phase + 0.63 * Math.sin(2.13 * phase)) * gain
      }
    }
    end = Math.max(end, offset + n)
  }
  const hiss = (at, length, from, to, volume, attack) => sweep(at, length, from, to, volume, attack, true)
  const hit = (at, v) => {
    sweep(at, 0.38, 176, 42, 0.31 * v)
    hiss(at, 0.62, 2170, 159, 0.53 * v)
  }
  const hz = pitch[id]
  if (cue === 'eclipseAim') {
    sweep(0, 0.71, 167, 632, 0.128, 0.26)
    sweep(0, 0.66, hz, hz * 3.41, 0.116, 0.18)
    hiss(0, 0.76, 431, 3210, 0.34, 0.32)
  } else if (cue === 'eclipseEnter') {
    hiss(0, 1.02, 154, 1990, 0.41, 0.51)
    sweep(0.06, 0.98, hz * 1.41, hz * 0.53, 0.19, 0.35)
    hit(0.49, 0.79)
  } else if (cue === 'eclipseRage') {
    hiss(0, 0.67, 2480, 110, 0.43)
    sweep(0.016, 0.87, hz * 0.77, hz * 2.31, 0.16, 0.15)
    sweep(0.029, 0.89, hz * 0.83, hz * 1.98, 0.13, 0.16)
  } else if (cue === 'eclipseCollapse') {
    hit(0, 1.11)
    hiss(0.033, 1.14, 712, 61, 0.8, 0.105)
    sweep(0.047, 1.13, 117, 31, 0.21, 0.06)
    sweep(0.18, 0.79, hz * 2.41, 41, 0.138)
  } else if (id === 'furnace') {
    const jet = cue === 'lava'
    hiss(0, 0.94, jet ? 730 : 2900, jet ? 3400 : 152, 0.48, jet ? 0.21 : 0.01)
    hit(0, 0.73)
    if (!jet) for (let j = 0; j < 3; j++) hit(0.25 + 0.11 * j, 0.58)
  } else if (id === 'leviathan') {
    const breath = cue === 'freeze'
    hiss(0, 0.86, breath ? 310 : 4620, breath ? 4250 : 537, 0.41, breath ? 0.29 : 0.004)
    for (let i = 0; i < 7; i++) {
      const f = 923 + ((i * 779) % 1761)
      sweep(0.065 * i, 0.38, f, f * 0.89, 0.08)
    }
    if (!breath) hit(0.06, 0.55)
  } else if (id === 'thunder') {
    for (let i = 0; i < 8; i++) {
      const at = i * 0.016 + (i % 3) * 0.115
      hiss(at, 0.075, 4460, 545, 0.46)
      sweep(at, 0.067, cue === 'storm' ? 1421 : 547, 86, 0.14)
    }
    hit(0.18, cue === 'storm' ? 0.97 : 0.61)
  } else if (id === 'decay') {
    for (let i = 0; i < 9; i++) {
      const f = 152 + ((i * 89) % 193)
      sweep(i * 0.061, 0.127, f, cue === 'blight' ? 680 : 54, 0.18, 0.025)
      hiss(i * 0.061, 0.109, 1358, 378, 0.31)
    }
  } else if (id === 'whale') {
    const collapse = cue === 'gravity'
    hiss(0, 1.21, 187, 1450, 0.39, 0.54)
    sweep(0, 1.19, collapse ? 360 : 911, 68, 0.22, 0.25)
    sweep(0.09, 0.94, collapse ? 321 : 1121, 87, 0.16, 0.18)
    hit(0.46, 0.63)
  } else {
    const count = cue === 'sabre' ? 2 : cue === 'eclipseWing' ? 5 : 1
    for (let i = 0; i < count; i++) {
      hiss(0.087 * i, 0.26, 4890, 229, 0.43, 0.048)
      sweep(0.087 * i, 0.21, 1070, 141, 0.14)
    }
    hit(0.23, count === 1 ? 1.15 : 0.69)
    if (count === 1) sweep(0.18, 1, 191, 31, 0.26, 0.19)
  }
  return pcm.slice(0, end)
}

export class BossSound {
  sources = new Set()
  event(key, data, g) {
    if (!Object.hasOwn(pitch, g.boss)) return
    const aimed = key === 'eclipseAim'
    if (key === 'eclipseStop' || key === 'eclipseDeath' || key === 'eclipseFire') this.warning?.stop()
    if (
      !aimed &&
      !['eclipseEnter', 'eclipseFire', 'eclipseRage', 'eclipseBreak', 'eclipseCollapse'].includes(key)
    )
      return
    if (!audio.audible()) return
    const cue = key === 'eclipseFire' ? data.type : key
    const id = g.boss + cue
    if (!cache.has(id)) cache.set(id, synth(g.boss, cue))
    const source = audio.sample(cache.get(id), rate)
    if (!source) return
    if (aimed) this.warning = source
    this.sources.add(source)
    source.addEventListener(
      'ended',
      () => {
        this.sources.delete(source)
        if (source === this.warning) this.warning = null
      },
      { once: true },
    )
  }
  stop() {
    for (const source of this.sources) source.stop()
    this.sources.clear()
    this.warning = null
  }
}
