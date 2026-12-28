// Short, cancellable mechanical effects. A single channel owns the sources
// of one event (including delayed air releases). No timers or looping nodes.
class Burst {
  sources = new Set()
  constructor(bank, lane, pan) {
    const { ctx } = bank
    this.ctx = ctx
    this.bank = bank
    this.lane = lane
    this.start = ctx.currentTime
    this.gate = ctx.createGain()
    // One gentle roll-off for the whole burst keeps the pneumatic hiss
    // below the sharper UI ticks. The game master owns peak limiting.
    this.rolloff = ctx.createBiquadFilter()
    this.rolloff.type = 'lowpass'
    this.rolloff.frequency.value = 5050
    this.rolloff.Q.value = -3
    this.rolloff.connect(this.gate)
    this.output = this.rolloff
    if (pan && ctx.createStereoPanner) {
      this.output = ctx.createStereoPanner()
      this.output.pan.value = pan
      this.output.connect(this.rolloff)
    }
    this.gate.connect(bank.effects)
  }
  stop(immediate) {
    const now = this.ctx.currentTime
    const end = immediate ? now : now + 0.014
    if (immediate) this.gate.disconnect()
    else {
      this.gate.gain.setValueAtTime(1, now)
      this.gate.gain.linearRampToValueAtTime(0, end)
    }
    for (const source of this.sources) source.stop(end)
  }
  voice(source, filter, at, seconds, level, attack, sustain) {
    const t = this.start + at,
      end = t + seconds
    const env = this.ctx.createGain()
    const peak = t + attack
    const knee = peak + (end - peak) * sustain
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(level, peak)
    env.gain.linearRampToValueAtTime(0.64 * level, knee)
    env.gain.exponentialRampToValueAtTime(0.008 * level, end - 0.006)
    env.gain.linearRampToValueAtTime(0, end)
    if (filter) source.connect(filter).connect(env)
    else source.connect(env)
    env.connect(this.output)
    this.sources.add(source)
    source.onended = () => {
      source.disconnect()
      filter?.disconnect()
      env.disconnect()
      this.sources.delete(source)
      if (!this.sources.size) {
        if (this.output !== this.rolloff) this.output.disconnect()
        this.rolloff.disconnect()
        this.gate.disconnect()
        if (this.bank.channels.get(this.lane) === this) this.bank.channels.delete(this.lane)
      }
    }
    if (filter) source.start(t, Math.random() * (this.bank.noise.duration - seconds))
    else source.start(t)
    source.stop(end)
  }
  sweep(at, hz, end, seconds, level, attack = 0.004, shape = 'sine', sustain = 0.16) {
    const osc = this.ctx.createOscillator()
    if (shape === 'whistle') osc.setPeriodicWave(this.bank.reed)
    else osc.type = shape
    const t = this.start + at
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + seconds)
    this.voice(osc, null, at, seconds, level, attack, sustain)
  }
  air(at, hz, end, seconds, level, attack = 0.006, resonance = 0.86) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.bank.noise
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = resonance
    filter.frequency.setValueAtTime(hz, this.start + at)
    filter.frequency.exponentialRampToValueAtTime(end, this.start + at + seconds)
    this.voice(src, filter, at, seconds, level, attack, 0.23)
  }
  // Staggered piston head, bearing noise and the much slower bedplate.
  piston(at, power) {
    this.sweep(at, 221, 56, 0.34, 0.24 * power, 0.003, 'triangle')
    if (power > 0.4) this.sweep(at + 0.019, 91, 44, 0.51, 0.14 * power, 0.007)
    this.air(at, 1530, 258, 0.153, 0.47 * power)
    this.air(at + 0.024, 326, 95, 0.47, 0.55 * power)
  }
  latch(at, power) {
    this.air(at, 2950, 615, 0.106, 0.29 * power, 0.002)
    this.sweep(at, 646, 504, 0.122, 0.081 * power)
    if (power > 0.8) this.sweep(at + 0.026, 1239, 1180, 0.189, 0.026 * power)
    this.sweep(at + 0.039, 221, 83, 0.141, 0.116 * power)
  }
  blast(at, power) {
    this.sweep(at, 124, 45, 0.78, 0.26 * power, 0.008, 'triangle')
    this.air(at, 2140, 147, 0.41, 0.64 * power, 0.003)
    this.air(at + 0.036, 425, 88, 1.06, 0.94 * power, 0.024, 0.55)
    if (power > 0.7) this.air(at + 0.098, 155, 72, 0.864, 0.68 * power, 0.057)
  }
}

function whistle(b, n) {
  // A locomotive manifold opens one, two or three times. Each puff has
  // a small pressure sag, then a breath of steam from the relief valve.
  const interval = n === 2 ? 0.315 : 0.197
  for (let i = 0; i < n; i++) {
    const at = i * interval,
      last = i === n - 1
    const length = last ? 0.91 - n * 0.082 : interval * 0.83
    b.air(at, 1740, 428, length, 0.172, 0.023)
    for (const hz of [244, 307, 366]) {
      const pitch = hz * (1 + 0.026 * n - 0.009 * i)
      b.sweep(at + 0.008, pitch, pitch * (last ? 0.937 : 0.983), length, 0.107, 0.027, 'whistle', 0.64)
    }
    if (last) b.air(at + 0.56 * length, 3590, 657, 0.399, 0.132, 0.045)
  }
}

function charge(b, type) {
  if (type === 'rail') {
    b.latch(0, 0.69)
    b.air(0.065, 184, 1870, 1.04, 0.24, 0.68, 2.3)
    b.sweep(0.071, 101, 804, 1.02, 0.102, 0.66, 'triangle')
    b.sweep(0.082, 209, 1550, 1.04, 0.043, 0.64)
  } else if (type === 'missiles') {
    b.air(0, 388, 2110, 0.61, 0.24, 0.23)
    for (let i = 0; i < 3; i++) b.latch(0.036 + i * 0.136, 0.71 - i * 0.09)
  } else if (type === 'grab') {
    b.sweep(0, 136, 343, 0.58, 0.098, 0.27, 'triangle')
    b.air(0, 387, 1650, 0.62, 0.31, 0.23, 2.24)
    b.latch(0.033, 0.59)
    b.latch(0.398, 0.71)
  } else if (type === 'rock') {
    b.air(0, 198, 463, 0.656, 0.62, 0.196, 0.49)
    for (let i = 0; i < 4; i++) b.air(0.14 + 0.071 * i, 1542 - i * 166, 178, 0.17, 0.26)
    b.sweep(0.021, 168, 85, 0.51, 0.113, 0.036, 'triangle')
  } else {
    b.latch(0, 0.71)
    b.sweep(0.043, 77, 186, 0.73, 0.13, 0.31, 'triangle')
    b.air(0.021, 181, 1036, 0.671, 0.33, 0.31)
  }
}

function hit(b, type) {
  if (type === 'grab') {
    b.piston(0, 0.71)
    b.latch(0.057, 1)
    b.air(0.085, 3710, 590, 0.54, 0.224, 0.032, 3.8)
    b.sweep(0.137, 429, 164, 0.448, 0.087, 0.061, 'triangle')
  } else if (type === 'rail' || type === 'core') {
    b.sweep(0, 1412, 65, 0.228, 0.143, 0.002, 'triangle')
    b.air(0, 3970, 126, 0.26, 0.36, 0.003)
    b.blast(0.054, 1.04)
    b.sweep(0.12, 355, 56, 0.63, 0.103)
  } else if (type === 'missiles') {
    b.blast(0, 0.71)
    b.blast(0.127, 0.63)
    b.blast(0.269, 0.54)
  } else if (type === 'rock') {
    b.piston(0, 0.91)
    b.air(0.064, 641, 103, 0.832, 0.83, 0.021, 0.61)
    for (let i = 0; i < 6; i++) b.air(0.074 + i * i * 0.014, 2710 - i * 198, 432, 0.123, 0.232 - i * 0.02)
  } else {
    b.piston(0, 1.16)
    b.latch(0.019, 0.76)
    b.piston(0.175, 0.38)
  }
}

const lanes = {
  tideHorn: 'signal',
  tideBlast: 'crowd',
  tideCall: 'crowd',
  breakerStep: 'step',
  breakerRise: 'signal',
  breakerWind: 'charge',
  breakerPrime: 'charge',
  breakerHit: 'impact',
  breakerPhase: 'signal',
  breakerStun: 'charge',
  breakerBreak: 'metal',
  breakerFinal: 'signal',
  breakerAlarm: 'charge',
  breakerDeath: 'signal',
}
const pan = { missiles: -0.29, rail: 0.29, grab: -0.36, fist: 0.26, rock: 0.32 }

export class TideFoley {
  channels = new Map()
  constructor(ctx, effects, noise) {
    this.ctx = ctx
    this.effects = effects
    this.noise = noise
    // Narrow air-reed spectrum. No discontinuous sawtooth or square edges.
    this.reed = ctx.createPeriodicWave(
      new Float32Array(7),
      new Float32Array([0, 1, 0.54, 0.33, 0.129, 0.083, 0.042]),
    )
  }
  cancel(lane, immediate = false) {
    const voice = this.channels.get(lane)
    if (!voice) return
    voice.stop(immediate)
    this.channels.delete(lane)
  }
  stop(immediate = false) {
    for (const lane of this.channels.keys()) this.cancel(lane, immediate)
  }
  play(cue, data = {}, speed = 1) {
    const lane = lanes[cue]
    if (!lane) return
    const now = this.ctx.currentTime
    const last = this.channels.get(lane)
    // Bursts can arrive together in a single combat tick at double speed.
    if (
      last &&
      now - last.start < (lane === 'crowd' ? 0.37 : lane === 'metal' ? 0.18 : lane === 'step' ? 0.26 : 0)
    )
      return
    if (cue === 'breakerDeath' || cue === 'breakerRise') this.stop()
    if (cue === 'breakerPhase' || cue === 'breakerHit' || cue === 'breakerFinal') this.cancel('charge')
    if (cue === 'breakerFinal' || cue === 'breakerPhase') this.cancel('step')
    this.cancel(lane)
    const side =
      cue === 'breakerStep'
        ? data.side * 0.24
        : cue === 'breakerBreak'
          ? data.part % 2
            ? 0.22
            : -0.22
          : pan[data.type] || 0
    const b = new Burst(this, lane, side)
    this.channels.set(lane, b)
    switch (cue) {
      case 'tideHorn':
        whistle(b, data.index)
        break
      case 'tideCall':
        b.air(0, 332, 1208, 0.6, 0.19, 0.161, 1.68)
        b.sweep(0.06, 314, 129, 0.432, 0.056, 0.097, 'triangle')
        break
      case 'tideBlast':
        b.blast(0, 0.43)
        break
      case 'breakerRise':
        b.air(0, 74, 327, 1.35, 0.86, 0.57, 0.64)
        b.sweep(0.036, 72, 121, 1.1, 0.142, 0.42, 'triangle')
        b.sweep(0.083, 127, 74, 1.17, 0.113, 0.58)
        b.air(0.325, 1927, 241, 0.83, 0.26, 0.221)
        b.latch(0.14, 0.77)
        break
      case 'breakerStep':
        b.piston(0, data.landing ? 1.14 : 0.33)
        if (data.landing) {
          b.piston(0.098, 0.64)
          b.air(0.12, 2190, 223, 0.72, 0.22, 0.076)
        }
        break
      case 'breakerWind':
        charge(b, data.type)
        break
      case 'breakerPrime':
        if (data.type === 'missiles') {
          for (let i = 0; i < 4; i++) b.air(i * 0.069, 518, 2470, 0.358, 0.291, 0.082)
        } else {
          b.air(0, 288, 1768, 0.412, 0.22, 0.248)
          b.sweep(0, 214, 682, 0.411, 0.079, 0.263, 'triangle')
        }
        break
      case 'breakerHit':
        hit(b, data.type)
        break
      case 'breakerBreak':
        b.latch(0, 0.84)
        b.air(0.018, 1717, 326, 0.391, 0.37)
        b.sweep(0.084, 318, 186, 0.382, 0.076)
        b.air(0.236, 2380, 167, 0.26, 0.18)
        break
      case 'breakerStun':
        b.sweep(0, 707, 85, 0.31, 0.097, 0.005, 'triangle')
        b.air(0.02, 2427, 101, 0.37, 0.32)
        break
      case 'breakerPhase':
        b.piston(0, 0.68)
        b.air(0.027, 122, 1144, 0.73, 0.38, 0.288)
        b.sweep(0.04, 71, data.phase === 3 ? 327 : 183, 0.766, 0.119, 0.376, 'triangle')
        b.latch(0.4, 0.81)
        break
      case 'breakerFinal':
        b.sweep(0, 56, 294, 1.31, 0.169, 0.78, 'triangle')
        b.sweep(0.018, 144, 592, 1.23, 0.079, 0.632)
        b.air(0.076, 334, 2551, 1.34, 0.36, 0.83)
        break
      case 'breakerAlarm':
        b.air(0, 1931, 240, 0.227, 0.146)
        b.sweep(0, 516, 371, 0.233, 0.087, 0.01, 'whistle', 0.44)
        break
      case 'breakerDeath': {
        // The impact hold slows the first 680 ms of the collapse.
        const delay = speed === 2 ? 0.86 : 1.29
        b.blast(0, 0.79)
        b.sweep(0.033, 431, 49, delay, 0.104, 0.028, 'triangle')
        b.air(0.04, 833, 241, delay, 0.38, delay * 0.66)
        b.blast(delay, 1.21)
        b.air(delay + 0.125, 3580, 146, 1.17, 0.277, 0.063)
        b.sweep(delay + 0.036, 102, 43, 1.12, 0.116, 0.071)
        break
      }
    }
  }
}
