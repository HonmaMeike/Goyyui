// The motion and battle reels are original, short stereo recordings baked
// by scripts/effects. Only the banks needed by this run are decoded.
import index from '../assets/effects/cues.json' with { type: 'json' }
const { timings, rate } = index

const aliases = { depart: 'horn', load: 'reload', go: 'boost', shot: 'gun-burst', rocket: 'gun-rocket' }
const decibels = {
  horn: -1.66,
  boost: -3,
  brake: -3.7,
  destroy: -1,
  hurt: -1.4,
  warning: -4,
  lock: -8.7,
  tick: -13.6,
  reload: -5.25,
  rail: -9,
  air: -19,
  tap: -14,
  select: -10,
  ding: -8.5,
  cog: -9,
  miss: -7.5,
  winch: -8,
  inRange: -9,
  latched: -7,
  slip: -5,
  signal: -8,
  arrive: -5,
  level: -4,
  rare: -2,
  repair: -5,
  guard: -5,
  absorb: -6,
  reforge: -5,
  draw: -6,
  fit: -6,
  scrap: -7,
  thunder: -5,
  storm: -3,
  boom: -4,
  pulse: -4,
  win: -3,
  lose: -4,
}
const toGain = (db) => 10 ** (db / 20)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const gun = (key) => key.startsWith('gun-')
const main = (key) => /^(wind|launch|strike)\d$/.test(key)
const warning = (key) => key.startsWith('warning')
const heavy = (key) => /^(launch|counter|strike|destroy|boom|surge|roar|siege|dodge|revive)/.test(key)
const priority = (key) =>
  warning(key)
    ? 6
    : main(key) || heavy(key) || key === 'horn'
      ? 4
      : gun(key)
        ? 1
        : ['tap', 'tick', 'cog'].includes(key)
          ? 0
          : 2
function dbFor(key) {
  if (key.startsWith('roar')) return -1.25
  if (key.startsWith('siege')) return -1.83
  if (key.startsWith('surge')) return -3.22
  if (key.startsWith('launch')) return 1.39
  if (key.startsWith('wind')) return -2.6
  if (key.startsWith('strike') || key.startsWith('impact')) return -1.97
  if (key.startsWith('lamp')) return -8
  if (warning(key)) return decibels.warning
  if (gun(key)) return -4.35
  return decibels[key] ?? 0
}

const output = (ctx, to) => {
  const gain = ctx.createGain()
  gain.connect(to)
  return gain
}
function ease(param, target, now, seconds) {
  param.cancelScheduledValues(now)
  param.setTargetAtTime(target, now, seconds)
}
function unpack(tag) {
  const s = atob(tag.textContent.trim())
  const data = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) data[i] = s.charCodeAt(i)
  return data.buffer
}

export function createMaster(ctx) {
  const master = ctx.createGain()
  master.gain.value = 0.48
  const guard = ctx.createDynamicsCompressor()
  guard.threshold.value = -4.5
  guard.knee.value = 2
  guard.ratio.value = 16
  guard.attack.value = 0.002
  guard.release.value = 0.104
  master.connect(guard).connect(ctx.destination)
  return master
}

export class EffectDeck {
  constructor(ctx, outputBus) {
    this.ctx = ctx
    this.fx = outputBus
    this.beds = output(ctx, outputBus)
    this.shots = output(ctx, outputBus)
    this.banks = new Map()
    this.buffers = new Map()
    this.failed = new Set()
    this.voices = new Set()
    this.next = new Map()
    this.played = 0
    this.recent = []
    this.take = 0
    this.generation = 0
    this.speed = 0
    this.loops = new Map()
    this.pending = 0
    this.load('console')
  }
  load(name) {
    if (!this.banks.has(name)) {
      const got = (async () => {
        const script = document.getElementById('fx-' + name)
        const audio = await this.ctx.decodeAudioData(unpack(script))
        if (audio.numberOfChannels !== 2) throw Error('Incorrect channel count')
        const v = audio.getChannelData(0)
        // Browsers differ over encoder padding and output sample rate.
        // Measure the offset in seconds with the inaudible leader.
        let peak = 0
        for (let i = 1; i < Math.floor(audio.sampleRate * 0.093); i++)
          if (Math.abs(v[i]) > Math.abs(v[peak])) peak = i
        const delay = peak / audio.sampleRate - 0.035
        if (Math.abs(delay) > 0.049 || Math.abs(v[peak]) < 0.086) throw Error('Decoder sync error')
        const buffer = { audio, delay }
        this.buffers.set(name, buffer)
        script.textContent = ''
        return buffer
      })().catch(() => {
        this.failed.add(name)
        return null
      })
      this.banks.set(name, got)
    }
    return this.banks.get(name)
  }
  prepare(keys) {
    const names = new Set(keys.map((k) => timings[aliases[k] || k]?.[0]).filter(Boolean))
    return Promise.all(Array.from(names, (n) => this.load(n)))
  }
  stopVoice(voice, fade = 0.008) {
    if (!this.voices.delete(voice)) return
    const t = this.ctx.currentTime
    ease(voice.gain.gain, 0, t, fade)
    voice.source.stop(t + 5 * fade)
  }
  stop() {
    this.generation++
    this.pending = 0
    this.speed = 0
    this.next.clear()
    this.loops.clear()
    for (const v of this.voices) this.stopVoice(v)
    for (const bus of [this.beds, this.shots]) ease(bus.gain, 1, this.ctx.currentTime, 0.03)
  }
  play(name, opt = {}) {
    const key = name === 'impact' ? 'impact' + (this.take++ % 3) : aliases[name] || name
    const cue = timings[key]
    if (!cue || this.failed.has(cue[0])) return false
    const t = this.ctx.currentTime
    const gateKey = opt.gate || (name === 'impact' ? name : key)
    const gap = opt.gap ?? (gun(key) ? 0.117 : priority(key) === 0 ? 0.048 : main(key) ? 0.048 : 0.113)
    if (!opt.audition) {
      if (t < (this.next.get(gateKey) || 0)) return true
      this.next.set(gateKey, t + gap)
    }
    const buffer = this.buffers.get(cue[0])
    if (buffer) this.start(key, cue, buffer, opt)
    else if (this.pending < 16 || priority(key) >= 4) {
      const gen = this.generation
      this.pending++
      this.load(cue[0]).then((data) => {
        if (gen !== this.generation) return
        this.pending--
        if (!data) return opt.fallback?.()
        const late = this.ctx.currentTime - t
        if (!opt.audition && late > (priority(key) >= 4 ? 0.74 : 0.28)) return
        this.start(key, cue, data, opt)
      })
    }
    return true
  }
  start(key, cue, buffer, opt) {
    const ctx = this.ctx,
      t = ctx.currentTime
    const loop = !!opt.loop
    const small = gun(key) && !opt.audition
    const rank = opt.audition ? 7 : priority(key)
    const active = Array.from(this.voices).filter((v) => !v.loop)
    const shots = small ? active.filter((v) => v.small).length : 0
    if (small && shots >= 5) {
      this.stopVoice(active.find((v) => v.small))
    } else if (!loop && active.length >= 14) {
      const spare = active.reduce((a, b) => (a.rank <= b.rank ? a : b))
      if (spare.rank > rank) return
      this.stopVoice(spare)
    }
    const source = ctx.createBufferSource()
    const bus = loop ? this.beds : small ? this.shots : this.fx
    const gain = output(ctx, bus)
    const pan = ctx.createStereoPanner?.()
    if (pan) {
      pan.pan.value = clamp(opt.pan || 0, -0.88, 0.88)
      source.connect(pan).connect(gain)
    } else source.connect(gain)
    const pitch = opt.pitch ?? (small || key.startsWith('impact') ? 0.969 + Math.random() * 0.062 : 1)
    const strength = (opt.level ?? 1) * toGain(dbFor(key)) * (small ? 1 / Math.sqrt(1 + 0.66 * shots) : 1)
    const from = cue[1] / rate + buffer.delay
    const length = cue[2] / rate
    source.buffer = buffer.audio
    source.playbackRate.value = pitch
    const when = t + (opt.delay || 0)
    gain.gain.value = loop ? 0 : strength
    const voice = { source, gain, pan, loop, small, key, rank }
    source.onended = () => {
      this.voices.delete(voice)
      source.disconnect()
      pan?.disconnect()
      gain.disconnect()
    }
    if (loop) {
      source.loop = true
      source.loopStart = from
      source.loopEnd = from + length
      source.start(when, from)
    } else {
      source.start(when, from, length)
      if (!opt.audition && (heavy(key) || warning(key))) {
        // Leave a hole for the salvo/telegraph without touching the radio slider.
        const alert = warning(key)
        for (const [bus, to] of [
          [this.shots, alert ? 0.32 : 0.51],
          [this.beds, alert ? 0.48 : 0.64],
        ]) {
          const param = bus.gain
          ease(param, to, t, 0.018)
          param.setTargetAtTime(1, t + (alert ? 0.89 : 0.263), 0.123)
        }
      }
    }
    this.voices.add(voice)
    if (this.recent.length >= 24) this.recent.shift()
    this.recent.push(key)
    this.played++
    return voice
  }
  drive(speed) {
    speed = clamp(speed, 0, 27)
    if (speed === this.speed) return
    this.speed = speed
    if (!speed) {
      for (const v of this.loops.values()) this.stopVoice(v, 0.042)
      this.loops.clear()
      return
    }
    const motion = this.buffers.get('motion')
    if (!motion) {
      if (!this.starting) {
        this.starting = true
        this.load('motion').then((bank) => {
          this.starting = false
          const n = this.speed
          if (!bank || n <= 0) return
          this.speed = 0
          this.drive(n)
        })
      }
      return
    }
    const n = clamp(speed / 12, 0.23, 1.86)
    for (const key of ['rail', 'air']) {
      let v = this.loops.get(key)
      if (!v) {
        v = this.start(key, timings[key], motion, { loop: true })
        this.loops.set(key, v)
      }
      const rails = key === 'rail'
      const volume = toGain(dbFor(key)) * (rails ? 0.84 : 0.94) * clamp(n ** 0.52, 0.29, 1.13)
      ease(v.gain.gain, volume, this.ctx.currentTime, 0.097)
      ease(v.source.playbackRate, rails ? Math.max(0.45, n) : 0.77 + 0.27 * n, this.ctx.currentTime, 0.085)
    }
  }
  snapshot() {
    return {
      ready: [...this.buffers.keys()],
      failed: [...this.failed],
      pending: this.pending,
      voices: this.voices.size,
      loops: this.loops.size,
      speed: this.speed,
      played: this.played,
      recent: this.recent.slice(),
    }
  }
}
