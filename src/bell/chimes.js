import { audio } from '../audio.js'

const rate = 24000
const library = new Map()
export const sounds = [
  'call',
  'anchor',
  'boarding',
  'horn',
  'alarm',
  'break',
  'mist',
  'echo',
  'clear',
  'shore',
  'transform',
  'home',
  'thunder',
]
// The small handbell, harbor buoy and the giant use the same bronze partials
// at different sizes. This renders one mono buffer per sound, not per voice.
// No wall-clock timers: the game's effects bus owns pause, mute and disposal.
export function renderChime(name) {
  const pcm = new Float32Array(4 * rate)
  let end = 0,
    seed = 431
  function part(at, duration, freq, gain, decay = 3, attack = 0.003, finish = freq, air = 0) {
    const offset = Math.round(at * rate),
      n = Math.round(duration * rate)
    const start = attack * rate
    let phase = 0,
      low = 0
    const step = (finish / freq) ** (1 / n)
    end = Math.max(end, offset + n)
    for (let i = 0; i < n; i++) {
      const t = i / n
      phase += (Math.PI * 2 * freq) / rate
      freq *= step
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      low += (seed / 2147483648 - 1 - low) * Math.min(0.99, (freq * 5) / rate)
      const tone = Math.sin(phase + Math.sin(i * 0.0014) * 0.085)
      const env = Math.min(1, i / start) * Math.exp(-t * decay) * Math.min(1, (1 - t) * 9)
      pcm[i + offset] += gain * env * (air * low + (1 - air) * tone)
    }
  }
  function bell(at, hz, gain, life) {
    const ratios = [0.501, 1, 1.005, 1.191, 1.498, 2.008, 2.623, 3.011, 4.77, 5.31, 8.04]
    for (const [i, r] of ratios.entries()) {
      const vol = [0.47, 0.77, 0.28, 0.35, 0.31, 0.42, 0.29, 0.12, 0.21, 0.09, 0.09][i]
      part(at, life, hz * r, gain * vol, 2.7 + i * 0.53, 0.002 + i * 0.00023)
    }
    part(at, 0.095, 5800, gain * 0.9, 5, 0.002, 410, 0.92)
  }
  function ratchet(at, v) {
    part(at, 0.24, 133, v * 0.49, 4, 0.002, 42)
    part(at, 0.14, 2300, v, 5, 0.001, 445, 1)
    part(at, 0.22, 733, v * 0.23, 7, 0.003, 712)
  }
  if (name === 'call') {
    bell(0, 554, 0.18, 1.4)
    bell(0.33, 831, 0.17, 1.9)
  } else if (name === 'anchor' || name === 'transform') {
    const raised = name === 'transform'
    part(0.05, 0.84, raised ? 162 : 560, 0.4, 1, 0.28, raised ? 872 : 143, 0.86)
    for (let i = 0; i < 6; i++) ratchet(0.022 * i * i, 0.45 + i * 0.055)
    part(0.61, 0.53, 96, 0.39, 3, 0.004, 39)
    if (raised)
      for (let i = 0; i < 4; i++) part(0.68 + i * 0.075, 0.48, 205 * (1 + i), 0.13, 3, 0.003, 241 * (1 + i))
  } else if (name === 'boarding') bell(0, 733, 0.17, 1.15)
  else if (name === 'horn') {
    for (const at of [0, 0.57]) {
      const len = at ? 0.95 : 0.42
      for (const hz of [219, 277, 330, 442, 659]) {
        part(at, len, hz, 0.1, 1.1, 0.08, hz * 0.957, 0.22)
        part(at, len, hz * 2.003, 0.033, 1.5, 0.055, hz * 1.93)
      }
      part(at, len, 1325, 0.18, 2, 0.06, 811, 1)
    }
  } else if (name === 'alarm') {
    part(0, 1.62, 84, 0.3, 0.7, 0.21, 41)
    bell(0.06, 146, 0.29, 2.1)
  } else if (name === 'echo') {
    bell(0, 466, 0.24, 1.65)
    bell(0.4, 699, 0.16, 1.83)
    bell(0.8, 932, 0.1, 2.1)
  } else if (name === 'break' || name === 'shore') {
    part(0, 0.85, 141, 0.41, 3.4, 0.006, 21)
    part(0.019, 1.4, 3131, 0.65, 4, 0.025, 267, 1)
    for (let i = 0; i < 6; i++) part(i * 0.027, 0.35, 1381 - i * 132, 0.08, 4, 0.002, 200 + i * 30, 0.61)
    if (name === 'break') bell(0.24, 89, 0.21, 2.5)
  } else if (name === 'mist') {
    part(0, 1.35, 436, 0.55, 2, 0.18, 3702, 1)
    part(0.01, 0.79, 344, 0.12, 1, 0.017, 195)
  } else if (name === 'clear') {
    part(0, 0.8, 1552, 0.38, 3, 0.11, 248, 0.98)
    bell(0.07, 880, 0.2, 1.29)
  } else if (name === 'thunder') {
    part(0, 0.26, 3127, 0.5, 4, 0.006, 452, 1)
    part(0.04, 1.86, 321, 0.72, 2.9, 0.067, 49, 1)
    part(0.27, 1.77, 97, 0.17, 1.8, 0.115, 32, 0.71)
    part(0.53, 2.68, 189, 0.56, 2.4, 0.285, 58, 1)
  } else if (name === 'home') {
    bell(0, 220, 0.16, 3.1)
    bell(0.15, 554, 0.11, 2.8)
    bell(0.35, 830, 0.12, 2.2)
    bell(0.73, 1108, 0.1, 2.5)
  }
  const out = pcm.slice(0, end)
  for (let n = 0; n < out.length; n++) out[n] = Math.tanh(out[n] * 1.19) * 0.78
  return out
}
export function chime(name) {
  if (!audio.audible() || !sounds.includes(name)) return
  if (!library.has(name)) library.set(name, renderChime(name))
  audio.sample(library.get(name), rate, 0.82)
}
