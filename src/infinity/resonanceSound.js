import { audio } from '../audio.js'

// Render each variant once. The game sample bus owns volume, limiting,
// app suspension and the shared voice budget. No clock or audio graph here.
const rate = 24000
const cache = new Map()
const tau = 2 * Math.PI
function synth(key, variant) {
  const out = new Float32Array(rate)
  let end = 0
  let seed = 507
  // Exponential pitch slides with an independent attack and rounded tail.
  // For air, take the difference between two rolling low-pass filters.
  function layer(at, seconds, from, to, volume, attack = 0.003, air = false) {
    const start = Math.round(at * rate)
    const n = Math.round(seconds * rate)
    const step = (to / from) ** (1 / n)
    let f = (from * tau) / rate,
      phase = 0,
      fast = 0,
      slow = 0
    end = Math.max(end, start + n)
    for (let i = 0; i < n; i++, f *= step) {
      let sample
      if (air) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const noise = seed / 2147483648 - 1
        fast += (noise - fast) * Math.min(0.95, f)
        slow += (noise - slow) * f * 0.18
        sample = fast - slow
      } else {
        phase += f
        sample = Math.sin(phase) + 0.21 * Math.sin(phase * 2.015)
      }
      const rise = attack * rate
      const env = i < rise ? i / rise : ((n - 1 - i) / (n - rise)) ** 2
      out[start + i] += volume * env * sample
    }
  }
  const air = (at, seconds, from, to, level, rise) => layer(at, seconds, from, to, level, rise, true)
  function slam(at, power) {
    layer(at, 0.29, 183, 38, power * 0.42)
    air(at, 0.46, 2540, 180, power * 0.58)
    layer(at + 0.009, 0.105, 527, 76, power * 0.14)
  }
  function glint(at, freq, power) {
    layer(at, 0.41, freq, freq * 0.986, power, 0.008)
    layer(at, 0.23, freq * 2.68, freq * 2.71, power * 0.41)
    air(at, 0.06, 4400, 890, power)
  }
  const lift = 1 + (variant - 1) * 0.12
  switch (key) {
    case 'infPrison':
      glint(0, 1260 * lift, 0.12)
      for (let i = 0; i < 3; i++) {
        air(0.043 * i, 0.09, 4990, 340, 0.27)
        layer(0.043 * i, 0.16, 1092 * lift, 89, 0.095)
      }
      layer(0.09, 0.37, 148, 49, 0.19, 0.02)
      break
    case 'infStar':
      slam(0, 0.88)
      layer(0.032, 0.49, 102, 34, 0.18)
      air(0.024, 0.45, 307, 2900, 0.19, 0.114)
      for (let i = 0; i < 5; i++) air(0.11 + i * 0.048, 0.042, 3120, 520, 0.23)
      break
    case 'infBastion':
      layer(0, 0.37, 91, 221, 0.19, 0.039)
      layer(0.068, 0.53, 374 * lift, 383 * lift, 0.11, 0.046)
      glint(0.077, 868 * lift, 0.12)
      glint(0.15, 1319 * lift, 0.072)
      break
    case 'infSlayer':
      air(0, 0.095, 620, 4300, 0.29, 0.046)
      layer(0, 0.084, 189, 1248 * lift, 0.21, 0.056)
      slam(0.068, 0.91)
      layer(0.069, 0.49, 904 * lift, 82, 0.16)
      layer(0.072, 0.66, 867 * lift, 48, 0.115)
      break
    case 'infShort':
      air(0, 0.12, 3200, 870, 0.14)
      layer(0, 0.12, 912, 85, 0.057)
      break
    case 'infArc':
      for (let i = 0; i < 3; i++) {
        const t = i * 0.042
        air(t, 0.071, 4540, 600, 0.29)
        layer(t, 0.063, (1570 + i * 312) * lift, 137, 0.12)
      }
      break
    case 'infFrost':
      air(0, 0.36, 720, 4300, 0.23, 0.082)
      glint(0.031, 1420 * lift, 0.103)
      glint(0.107, 1921 * lift, 0.067)
      break
    case 'infMeteor':
      layer(0, 0.132, 1210, 81, 0.18, 0.051)
      air(0, 0.18, 4100, 541, 0.26, 0.087)
      slam(0.097, 0.85 + variant * 0.06)
      break
    case 'infAegis':
      layer(0, 0.39, 154, 349, 0.23, 0.04)
      glint(0.046, 647 * lift, 0.16)
      layer(0.046, 0.53, 651 * lift, 649 * lift, 0.11)
      break
    case 'infBoost':
      for (let i = 0; i < 3; i++) {
        air(0.06 * i, 0.19, 344, 3180, 0.23, 0.061)
        layer(0.06 * i, 0.235, 86 + i * 31, 870 * lift, 0.18)
      }
      break
    case 'infPick':
      layer(0, 0.093, 487, 110, 0.23)
      glint(0.032, 1014 * lift, 0.14)
      break
    case 'infWave':
      slam(0, variant ? 0.68 : 0.4)
      air(0.068, 0.43, 640, 2790, 0.25, 0.092)
      layer(0.105, 0.47, variant ? 241 : 317, variant ? 119 : 356, 0.17, 0.065)
      if (variant) slam(0.18, 0.49)
      break
    case 'infClear':
      air(0, 0.32, 114, 3780, 0.32, 0.13)
      layer(0, 0.38, 186, 611, 0.19, 0.043)
      glint(0.135, 954, 0.165)
      if (variant) glint(0.267, 1912, 0.127)
      break
    case 'infRetreat':
      air(0, 0.51, 2210, 118, 0.36)
      layer(0, 0.54, variant ? 289 : 532, variant ? 49 : 317, 0.21, 0.016)
      if (variant) slam(0.231, 0.64)
      else glint(0.16, 636, 0.098)
      break
    case 'infTen':
      slam(0, 0.72)
      layer(0.047, 0.47, 124, 1720, 0.195, 0.078)
      for (let i = 0; i < 6; i++) glint(0.21 + i * 0.048, 1280 + ((i * 379) % 810), 0.086)
      break
    case 'eclipseFire':
      if (variant === 'beam') {
        layer(0, 0.52, 1460, 83, 0.21)
        layer(0, 0.47, 1497, 51, 0.17)
        air(0, 0.43, 3940, 232, 0.29)
      } else if (variant === 'mines') {
        for (let i = 0; i < 3; i++) {
          air(i * 0.1, 0.16, 3100, 378, 0.38)
          layer(i * 0.1, 0.17, 145, 713, 0.23)
        }
      } else {
        slam(0, 1)
        layer(0.034, 0.63, 117, 41, 0.31, 0.061)
        air(0.045, 0.54, 730, 3140, 0.29, 0.12)
      }
      break
    case 'eclipseStop':
      for (let i = 0; i < 4; i++) {
        layer(i * 0.053, 0.051, 1244 - i * 312, 76, 0.23)
        air(i * 0.053, 0.045, 3880, 1610, 0.34)
      }
      break
    case 'eclipseDeath':
      slam(0, 0.86)
      layer(0.051, 0.34, 932, 44, 0.23)
      slam(0.302, 1.07)
      air(0.32, 0.65, 2480, 110, 0.56)
      break
  }
  return out.slice(0, end)
}

function variation(key, data) {
  switch (key) {
    case 'infShort':
    case 'infStar':
      return 1
    case 'infSlayer':
    case 'infBastion':
    case 'infPrison':
    case 'infArc':
    case 'infFrost':
    case 'infMeteor':
    case 'infAegis':
    case 'infBoost':
    case 'infPick':
      return [1, 2, 3].includes(data.tier) ? data.tier : 1
    case 'infWave':
    case 'infClear':
      return +!!data.gate
    case 'infRetreat':
      return +!!data.lost
    case 'eclipseFire':
      return ['beam', 'mines', 'nova'].includes(data.type) ? data.type : null
    case 'infTen':
    case 'eclipseStop':
    case 'eclipseDeath':
      return 0
    default:
      return null
  }
}

export class ResonanceSound {
  last = new Map()
  voices = new Map()
  play(key, data, overlay) {
    const variant = variation(key, data)
    if (variant === null || !audio.audible()) return
    const now = performance.now()
    if (now - this.last.get(key) < (key === 'infArc' ? 130 : 200)) return
    this.last.set(key, now)
    const id = key + variant
    if (!cache.has(id)) cache.set(id, synth(key, variant))
    const source = audio.sample(cache.get(id), rate, data.pulse > 0 ? 0.62 : 1)
    if (!source) return
    this.voices.set(source, overlay)
    source.addEventListener('ended', () => this.voices.delete(source), { once: true })
  }
  stop(all) {
    for (const [source, overlay] of this.voices) {
      if (!all && overlay) continue
      source.stop()
      this.voices.delete(source)
    }
  }
}
