// One short, cancellable Web Audio graph per ticket animation phase.
// All timings share the audio clock, including strikes after the current frame.
export function arrivalSound(ctx, effects, noise, cue, rank) {
  const start = ctx.currentTime
  const bus = ctx.createGain()
  bus.connect(effects)
  const sources = new Set()
  function pan(from, to = from, duration = 1) {
    if (!ctx.createStereoPanner) return bus
    const node = ctx.createStereoPanner()
    node.pan.setValueAtTime(from, start)
    if (from !== to) node.pan.linearRampToValueAtTime(to, start + duration)
    node.connect(bus)
    return node
  }

  function strike(source, target, at, length, level, attack, filter) {
    const t = start + at
    const end = t + length
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(level, t + attack)
    env.gain.linearRampToValueAtTime(level * 0.53, t + attack + (length - attack) * 0.21)
    // Let glass and brass keep ringing at low level before returning to silence.
    env.gain.exponentialRampToValueAtTime(level * 0.009, end - length * 0.075)
    env.gain.linearRampToValueAtTime(0, end)
    if (filter) source.connect(filter).connect(env)
    else source.connect(env)
    env.connect(target)
    sources.add(source)
    source.onended = () => {
      source.disconnect()
      sources.delete(source)
      if (!sources.size) bus.disconnect()
    }
    if (filter) source.start(t, Math.random() * (noise.duration - length))
    else source.start(t)
    source.stop(end)
  }

  function ring(target, at, hz, length, level, end = hz, attack = 0.003) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(hz, start + at)
    if (end !== hz) osc.frequency.exponentialRampToValueAtTime(end, start + at + length)
    strike(osc, target, at, length, level, attack)
  }

  function air(target, at, hz, end, length, level, attack, q = 0.8) {
    const source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(hz, start + at)
    filter.frequency.exponentialRampToValueAtTime(end, start + at + length)
    strike(source, target, at, length, level, attack, filter)
  }

  if (cue === 'departure') {
    // The wheel pairs slow and widen as the steam whistle passes the platform.
    const train = pan(-0.57, 0.21, 1.1)
    air(train, 0, 114, 255, 1.19, 0.66, 0.62)
    air(train, 0.09, 440, 1640, 1.1, 0.19, 0.67)
    for (const [i, at] of [0.018, 0.079, 0.265, 0.338, 0.564, 0.65, 0.925, 1.03].entries()) {
      const weight = (i % 2 ? 0.68 : 1) * (0.54 + i * 0.075)
      ring(train, at, 184, 0.138, 0.17 * weight, 59)
      air(train, at, 1520, 415, 0.085, 0.33 * weight, 0.002)
    }
    for (const hz of [390, 466, 584]) {
      ring(train, 0.045, hz, 0.96, 0.068, hz * 0.948, 0.185)
      ring(train, 0.062, hz * 2.01, 0.81, 0.013, hz * 1.89, 0.22)
    }
    air(pan(0.34), 0.685, 4610, 870, 0.515, 0.205, 0.078)
  } else if (cue === 'punch') {
    // Paper shear, die impact, spring return and the lamp's brass contact.
    air(pan(-0.25, 0.24, 0.084), 0, 960, 5760, 0.094, 0.216, 0.034)
    air(bus, 0.044, 3870, 730, 0.067, 0.237, 0.001)
    ring(bus, 0.045, 235, 0.136, 0.143, 71, 0.001)
    ring(bus, 0.046, 957, 0.075, 0.076, 724)
    air(bus, 0.112, 2490, 6300, 0.044, 0.15, 0.002)
    ring(bus, 0.112, 657, 0.203, 0.084)
    ring(bus, 0.131, 1318, 0.349, 0.063)
    ring(bus, 0.132, 3527, 0.154, 0.017)
  } else {
    const left = pan(-0.43)
    const right = pan(0.43)
    // A struck glass body with a short, slightly inharmonic metal edge.
    function glint(target, at, hz, length, level) {
      ring(target, at, hz, length, level)
      ring(target, at, hz * 2.013, length * 0.48, level * 0.33)
      ring(target, at, hz * 3.068, length * 0.21, level * 0.14)
    }
    ring(bus, 0, 165, 0.32, rank === 0 ? 0.091 : 0.109, 56, 0.009)
    air(left, 0, 3200, 545, 0.38, 0.14, 0.012)
    if (rank === 2) {
      // Wide, slow foundation under the cascade of small foil reflections.
      ring(bus, 0.017, 196, 1.56, 0.071, 196, 0.136)
      ring(left, 0.025, 293.66, 1.65, 0.081, 293.1, 0.162)
      ring(right, 0.036, 392, 1.64, 0.076, 393.2, 0.173)
      air(right, 0.048, 780, 6330, 1.26, 0.116, 0.38)
      glint(left, 0.012, 493.88, 0.85, 0.109)
      glint(right, 0.082, 659.25, 0.81, 0.095)
      glint(left, 0.164, 880, 0.85, 0.081)
      glint(right, 0.272, 1174.66, 1.1, 0.08)
      glint(bus, 0.446, 1567.98, 1.35, 0.054)
      for (const [i, hz] of [2349, 1976, 3136, 2637, 3951, 3136].entries())
        ring(i % 2 ? left : right, 0.53 + i * 0.067 + i * i * 0.014, hz, 0.54, 0.024 - i * 0.003)
    } else if (rank === 1) {
      ring(bus, 0.021, 329.63, 1.12, 0.068, 329.63, 0.075)
      glint(left, 0.009, 659.25, 0.66, 0.105)
      glint(right, 0.123, 987.77, 0.83, 0.094)
      glint(bus, 0.267, 1318.51, 0.93, 0.062)
    } else {
      glint(bus, 0.011, 587.33, 0.67, 0.085)
      ring(right, 0.103, 880, 0.64, 0.066)
    }
  }

  return {
    get active() {
      return sources.size > 0
    },
    stop(immediate) {
      const now = ctx.currentTime
      // A frozen context cannot finish a fade until the app comes back.
      const end = immediate ? now : now + 0.012
      if (immediate) bus.disconnect()
      else {
        bus.gain.setValueAtTime(1, now)
        bus.gain.linearRampToValueAtTime(0, end)
      }
      for (const source of sources) source.stop(end)
    },
  }
}
