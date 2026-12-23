import { types } from './catalog.js'
export const frequency = 32000
const pi2 = Math.PI * 2
const roots = [123.47, 82.41, 146.83, 207.65, 65.41, 164.81, 220, 185]
const timbre = (n, d) => n.indexOf(d) !== -1
const cache = new Map()
export function soundOf(which, head = 0, alt = 0) {
  const uid = which + head + '.' + alt
  if (cache.has(uid)) return cache.get(uid)
  const rate = frequency,
    h = head % 8,
    k = h,
    g = types[h],
    r = roots[h]
  const duration =
    which === 'wind'
      ? g.wind + 0.227
      : which === 'rail'
        ? 4
        : which === 'turret'
          ? 0.534
          : which === 'tick'
            ? 0.15
            : which === 'warning'
              ? 1
              : which === 'destroy'
                ? 1.94
                : 1.62
  let out = new Float32Array(Math.ceil(rate * duration)),
    seed = 21493 + head * 3711 + alt * 151
  function noise() {
    seed = (seed * 16807) % 2147483647
    return (2 * seed) / 2147483647 - 1
  }
  function note(t, d, v, f0, f1 = f0, attack = 0.01, shape = 1, decay = 1.61, det = 0, trem = 0) {
    let angle = 0,
      end = Math.min(Math.round(d * rate), out.length - Math.round(t * rate)),
      first = Math.floor(t * rate)
    for (let j = 0; j < end; j++) {
      const s = j / rate,
        u = s / d
      const freq = f0 + (f1 - f0) * (shape === 1 ? u : Math.pow(u, shape))
      angle += (pi2 * freq) / rate
      const env = Math.min(1, s / attack) * Math.pow(1 - u, decay)
      out[first + j] +=
        v *
        env *
        Math.sin(angle + det * Math.sin(angle * 1.993)) *
        (trem ? 0.82 + 0.18 * Math.sin(trem * s * pi2) : 1)
    }
  }
  function grit(t, d, v, cut = 3200, atk = 0.004, exp = 2.51, hipass = 0, flutter = 0) {
    let a = 0,
      b = 0
    const mul = 1 - Math.exp((-pi2 * cut) / rate),
      mult = 1 - Math.exp((-pi2 * hipass) / rate),
      first = Math.floor(t * rate)
    const N = Math.min(Math.round(d * rate), out.length - first)
    for (let j = 0; j < N; j++) {
      let s = j / rate,
        u = s / d
      a += mul * (noise() - a)
      b += mult * (a - b)
      out[j + first] +=
        (a - b) *
        v *
        Math.min(1, s / atk) *
        Math.pow(1 - u, exp) *
        (flutter ? 0.69 + 0.31 * Math.cos(s * pi2 * flutter) : 1)
    }
  }
  function impact(t, v, tone = 90) {
    note(t, 0.167, 0.38 * v, 236, tone, 0.003, 0.19, 2, 0.087)
    note(t, 0.641, 0.58 * v, tone, 36, 0.004, 0.236, 2.04, 0.135)
    grit(t, 0.144, 0.48 * v, 8809, 0.002, 3.783, 1510)
    grit(t, 0.49, 0.68 * v, 1352, 0.003, 2.34, 50)
    grit(t + 0.026, 1.33, 0.64 * v, 397, 0.017, 2.68, 40, 15)
  }
  switch (which) {
    case 'rail':
      for (let i = 0; i < 16; i++) {
        const t = i * 0.25
        note(t, 0.148, 0.045, 138, 56, 0.005, 0.17, 1.93)
        grit(t, 0.145, 0.065, 1275, 0.003, 2.293, 70)
        grit(t + 0.062, 0.147, 0.048, 2911, 0.003, 2.93, 600)
      }
      for (const t of [0, 1, 2, 3]) {
        grit(t, 0.99, 0.083, 675, 0.214, 1.36, 26)
        note(t, 1, 0.047, 46, 46, 0.32, 1, 0.64, 0.36, 8)
      }
      break
    case 'wind': {
      let d = g.wind
      grit(0, d + 0.074, 0.186, 4545, d * 0.76, 0.42, 740)
      note(
        0,
        d + 0.071,
        0.093,
        r * 1.531,
        r * [6, 3.1, 9, 10, 5, 4.5, 6, 7][k],
        d * 0.83,
        1.54,
        0.33,
        0.42,
        8 + k * 2,
      )
      note(0, d + 0.09, 0.177, r, 0.5 * r, d * 0.64, 0.61, 1.14, 0.57, 34)
      grit(0, 0.069, 0.221, 8221, 0.002, 2, 700)
      note(0.045, 0.059, 0.094, 477, 254, 0.001, 0.63, 1.911, 1.166)
      break
    }
    case 'launch':
      impact(0, [0.85, 1, 0.639, 0.593, 0.993, 0.563, 0.558, 0.566][h], r * 0.582 + 26)
      if (h === 0) {
        note(0, 0.331, 0.224, 1480, 132, 0.002, 0.317, 1.803, 0.542)
        note(0.013, 0.41, 0.278, 655, 122, 0.006, 0.421, 2.339, 0.381)
        for (let j = 0; j < 4; j++)
          note(0.038 + j * 0.053, 0.164, 0.106, 1139 + j * 196, 560, 0.002, 0.239, 2.45)
      } else if (h === 1) {
        note(0.034, 0.588, 0.197, 296, 181, 0.003, 0.204, 2, 0.291)
        grit(0.038, 0.711, 0.385, 570, 0.063, 1.23, 92)
        note(0.112, 0.491, 0.095, 645, 389, 0.127, 2.1, 0.723)
      } else if (h === 2) {
        for (let j = 0; j < 8; j++) {
          grit(j * 0.058, 0.074, 0.266, 8600, 0.001, 3, 1248)
          note(j * 0.058, 0.12, 0.106, 1277 + j * 126, 211, 0.004, 0.36, 1.62, 2.3)
        }
        note(0, 0.926, 0.116, 156, 92, 0.041, 0.531, 1.86, 2.126, 61)
      } else if (h === 3) {
        for (let j = 0; j < 3; j++) {
          note(j * 0.105, 0.295, 0.125, 1886, 744 + j * 250, 0.003, 1.21, 2.34, 0.471)
          grit(j * 0.105, 0.284, 0.271, 8736, 0.034, 2.19, 2950)
        }
      } else if (h === 4) {
        grit(0.065, 0.852, 0.572, 1617, 0.188, 1.156, 88, 29)
        note(0.016, 0.673, 0.22, 192, 47, 0.005, 0.684, 0.97, 1.08, 21)
      } else if (h === 5) {
        for (let j = 0; j < 7; j++) {
          note(j * 0.076, 0.243, 0.212, 564 - j * 29, 68, 0.003, 0.41, 2.41, 0.306)
          grit(j * 0.076, 0.305, 0.372, 4587, 0.005, 3, 331)
        }
      } else if (h === 6) {
        for (const s of [1, 1.5, 2.04]) note(0, 0.76, 0.102, 260 * s, 441 * s, 0.079, 0.44, 1.77, 0.126, 7)
        grit(0.07, 0.631, 0.203, 4263, 0.195, 1.13, 483)
      } else {
        note(0.04, 0.504, 0.124, 1776, 406, 0.024, 0.761, 2)
        note(0.342, 0.778, 0.113, 164, 988, 0.326, 1.63, 0.67, 0.135)
        for (let j = 0; j < 3; j++)
          note(0.362 + 0.143 * j, 0.36, 0.092, 555 * 2 ** (j / 3), 552 * 2 ** (j / 3), 0.004, 1, 1.94)
      }
      break
    case 'impact':
      impact(0, [0.862, 1.07, 0.761, 0.776, 1.012, 0.644, 0.565, 1.083][k])
      if (k === 0) {
        note(0.012, 0.427, 0.124, 537, 193, 0.008, 0.173, 1.33, 0.72)
        grit(0, 0.599, 0.35, 5806, 0.005, 3, 1896)
      }
      if (k === 1) {
        impact(0.147, 0.429, 115)
        impact(0.267, 0.362, 84)
      }
      if (k === 2) {
        for (let j = 0; j < 3; j++) {
          grit(j * 0.171, 0.236, 0.454, 7681, 0.002, 2.917, 1299, 48)
          note(j * 0.17, 0.225, 0.186, 846, 98, 0.003, 0.461, 1.76, 2.541, 39)
        }
      }
      if (k === 3) {
        for (let j = 0; j < 11; j++) {
          const t = fseed2(j) * 0.413
          const v = 1143 + fseed2(j + 164) * 2517
          note(t, 0.534, 0.048, v, v * 0.934, 0.002, 0.4, 4, 0.134)
          grit(t, 0.103, 0.116, 9500, 0.001, 3, 3401)
        }
      }
      if (k === 4) {
        impact(0.265, 0.661, 77)
        grit(0.074, 1.525, 0.611, 1241, 0.02, 1.66, 91, 21)
        for (let j = 0; j < 16; j++) grit(0.087 + j * 0.071, 0.091, 0.226, 6171, 0.002, 1.683, 274)
      }
      if (k === 5) for (let j = 1; j < 7; j++) impact(j * 0.076, 0.273, 82 + j * 12)
      if (k === 6)
        for (const [j, v] of [330, 440, 659].entries())
          note(0.085 + 0.097 * j, 0.93, 0.096, v * 0.84, v, 0.104, 0.207, 1.47, 0.09)
      if (k === 7) {
        note(0.004, 0.706, 0.224, 1025, 44, 0.007, 0.266, 2.148, 0.139)
        grit(0.007, 0.873, 0.603, 3341, 0.003, 2.165, 206)
        impact(0.26, 0.664, 67)
      }
      break
    case 'repair':
    case 'guard':
      for (const [i, v] of (which === 'repair' ? [554, 659, 830, 1109] : [246, 370, 494]).entries())
        note(i * 0.066, 0.729, 0.147, v, v, 0.008, 1, 2.13, 0.047)
      break
    case 'warning': {
      const pitch = [523, 330, 659][alt]
      for (let j = 0; j < 3; j++) {
        const f = alt === 1 ? pitch - j * 37 : alt === 2 ? pitch + j * 83 : pitch
        note(0.264 * j, 0.163, 0.156, f, f * 0.99, 0.009, 1, 0.92, 0.227)
        note(0.264 * j, 0.126, 0.081, f * 2, f * 1.99, 0.012, 1, 1.37)
      }
      if (alt === 1) grit(0, 0.97, 0.437, 934, 0.68, 1.24, 77, 18)
      if (alt === 2) note(0.021, 0.95, 0.116, 141, 1139, 0.141, 1.1, 0.776, 2.37, 13)
      break
    }
    case 'destroy':
      impact(0, 1.04)
      impact(0.214, 0.815, 65)
      impact(0.493, 0.512, 112)
      grit(0.031, 1.741, 0.736, 1827, 0.027, 1.93, 100, 17)
      break
    case 'hurt':
      impact(0, 1, 92)
      note(0.016, 0.615, 0.21, 219, 96, 0.013, 0.117, 2.73, 1.387)
      break
    case 'counter':
      if (!alt) {
        for (let j = 0; j < 6; j++) {
          const at = 0.103 * j
          grit(at, 0.382, 0.251, 3460, 0.015, 1.764, 351, 47)
          note(at, 0.243, 0.108, 910 - j * 54, 158, 0.029, 0.975, 0.893, 1.22)
          impact(0.768 + 0.065 * j, 0.346, 96 + 8 * j)
        }
      } else if (alt === 1) {
        impact(0, 1.16, 70)
        note(0.028, 0.834, 0.221, 105, 31, 0.028, 0.571, 0.68, 0.63, 4)
        grit(0, 1.17, 0.594, 943, 0.037, 1.291, 92, 16)
        for (const f of [193, 283, 432]) note(0, 0.725, 0.068, f, f * 0.917, 0.002, 1, 1.749, 0.427)
      } else {
        for (const base of [274, 551, 814])
          note(0.023, 0.902, 0.131, base, base * 0.226, 0.064, 0.829, 0.84, 1.091, 22)
        grit(0.086, 0.818, 0.318, 3141, 0.072, 1.79, 122)
      }
      break
    case 'turret':
      grit(0, 0.182, 0.251, 5470, 0.001, 2.233, 425)
      note(0, 0.19, 0.186, 243 + head * 41, 71, 0.003, 0.224, 2.04, 0.412)
      note(0.017, 0.29, 0.116, 95, 38, 0.006, 0.21, 3.4)
      break
    case 'tick':
      note(0, 0.068, 0.073, 644, 974, 0.003, 0.7, 2)
      break
  }
  const delay = Math.floor(rate * 0.093)
  const gain = which === 'rail' ? 0.98 : which === 'wind' ? 0.97 : 0.73
  for (let i = 0; i < out.length; i++) {
    const s = out[i] + (i > delay ? 0.139 * out[i - delay] : 0)
    out[i] = 0.923 * Math.tanh(s * gain) * Math.min(1, (out.length - i) / 89)
  }
  cache.set(uid, out)
  return out
}
function fseed2(i) {
  const z = Math.sin(3 + i * 733.47) * 867.189
  return z - Math.floor(z)
}
export const voiceKey = (n, k, blocked = 0, weapon = '', attack = 0) => {
  if (n === 'counter' || n === 'warning') return [n, 0, attack]
  if (n === 'hurt' && blocked) return ['guard', 0]
  if (n === 'turret') return ['turret', (weapon || 'x').charCodeAt(0) % 5]
  if (['launch', 'impact', 'wind'].includes(n)) return [n, k]
  return ['destroy', 'hurt', 'repair'].includes(n) ? [n, 0] : null
}
