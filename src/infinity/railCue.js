import { audio } from '../audio.js'

// Relay, brake cylinder, telemetry and the tuning crystals share the existing
// effects bus. Render once per cue. Never queue timers across a pause or save.
const rate = 24000
const cache = new Map()
export function renderRailCue(key) {
  const pcm = new Float32Array(Math.ceil(rate * 1.55))
  let noise = 17,
    end = 0
  function strike(delay, length, hz, tail, level, attack = 0.002, steam = false) {
    let angle = 0,
      filter = 0
    const start = Math.round(delay * rate),
      n = Math.round(length * rate)
    end = Math.max(end, start + n)
    for (let i = 0; i < n; i++) {
      const p = i / n,
        f = hz * (tail / hz) ** p
      angle += (Math.PI * 2 * f) / rate
      noise = (Math.imul(1664525, noise) + 1013904223) >>> 0
      filter += (noise / 2147483648 - 1 - filter) * Math.min(0.99, (f * 4) / rate)
      const wave = steam ? filter : Math.sin(angle) + 0.2 * Math.sin(angle * 2.017)
      pcm[start + i] += wave * Math.min(1, i / (rate * attack)) * level * (1 - p) ** 2
    }
  }
  const relay = (at, w) => {
    strike(at, 0.12, 238, 64, 0.38 * w)
    strike(at + 0.008, 0.083, 5360, 860, 0.64 * w, 0.002, true)
    strike(at + 0.015, 0.18, 841, 716, 0.12 * w)
  }
  if (key === 'signal') {
    relay(0, 0.72)
    for (const t of [0.08, 0.43]) {
      strike(t, 0.8, 1120, 1100, 0.16, 0.007)
      strike(t, 0.51, 2735, 2703, 0.06)
      strike(t, 0.36, 554, 540, 0.15)
    }
  } else if (key === 'points') {
    strike(0.045, 1.37, 670, 92, 0.64, 0.29, true)
    for (const t of [0, 0.13, 0.65, 0.76, 1.04, 1.13]) relay(t, t < 0.2 ? 0.97 : 0.67)
    strike(0.075, 0.55, 130, 37, 0.33)
    strike(0.28, 0.85, 1880, 920, 0.065, 0.12)
  } else if (key === 'radio') {
    strike(0, 0.71, 5400, 1700, 0.32, 0.04, true)
    for (const t of [0.03, 0.21, 0.32]) strike(t, t === 0.03 ? 0.19 : 0.09, 983, 983, 0.15, 0.01)
  } else if (key === 'install') {
    relay(0.01, 0.87)
    relay(0.21, 1)
    strike(0.27, 0.63, 185, 734, 0.2, 0.045)
    strike(0.37, 0.62, 1459, 1490, 0.15, 0.015)
  } else if (key === 'merge') {
    strike(0, 0.69, 2060, 5500, 0.26, 0.24, true)
    strike(0.035, 0.54, 87, 758, 0.26, 0.025)
    strike(0.21, 0.92, 152, 48, 0.37)
    for (let i = 1; i <= 5; i++)
      strike(0.15 + i * 0.045, 0.97, 253 * i, 261.6 * i, 0.22 / Math.sqrt(i), 0.025)
  }
  return pcm.slice(0, end)
}
export function railCue(key) {
  if (!audio.audible()) return
  if (!cache.has(key)) cache.set(key, renderRailCue(key))
  audio.sample(cache.get(key), rate, 0.8)
}
