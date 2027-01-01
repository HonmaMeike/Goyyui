// The recordings are embedded in the offline HTML. Decode only what is
// playing, plus the last location for quick switches to and from a cabin.
export const tracks = [
  ['title', '末班车的灯', '主菜单', 'lamp'],
  ['cabin', '餐车的热汤', '车厢生活', 'cup'],
  ['night', '荒原回声', '铁路地图', 'moon'],
  ['line', '向着晨光', '列车巡航', 'train'],
  ['hunt', '钢铁追猎', '追猎战', 'shot'],
  ['duel', '并轨追逐', '并轨排位', 'award'],
  ['titan', '熔炉之心', '世界 BOSS', 'flame'],
  ['harbor', '潮汐灯站', '鸣钟归航', 'lamp'],
  ['leviathan', '第十三次心跳', '噬钟者', 'bell'],
]
export function themeFor(current) {
  if (!current) return 'title'
  if (current.bell) {
    if (current.phase === 'lost' || (current.phase === 'guide' && current.from === 'lost')) return 'night'
    if (current.phase === 'result' || current.phase === 'details') return 'title'
    return current.battle?.bell?.boss ? 'leviathan' : 'harbor'
  }
  if (current.infinity) {
    if (current.phase === 'draft') return 'night'
    if (current.phase === 'result') return current.a.last.lost ? 'night' : 'title'
    return current.battle?.eclipse ? 'titan' : 'hunt'
  }
  if (current.arena) {
    if (current.phase === 'lobby') return 'night'
    if (current.phase === 'brief') return 'night'
    if (current.phase === 'result') return current.result.outcome === 'win' ? 'title' : 'night'
    return current.mode === 'boss' ? 'titan' : 'duel'
  }
  if (current.rush || current.hunt || current.page === 'hunt' || current.boss?.kind === 'titan') return 'hunt'
  if (current.fleet) {
    if (current.modal?.kind?.startsWith('net') || current.modal?.kind === 'route') return 'night'
    if (['cabin', 'crew', 'draw', 'market'].includes(current.page)) return 'cabin'
    if (current.page === 'garage' || current.page === 'range') return 'night'
  }
  return current.phase === 'stop' ? 'cabin' : 'line'
}
const key = 'goyyui.rail.mix'
const defaults = { music: 78, effects: 86 }
export function loadMixer() {
  const result = { ...defaults }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    for (const k of Object.keys(result))
      if (Number.isInteger(saved?.[k]) && saved[k] >= 0 && saved[k] <= 100) result[k] = saved[k]
  } catch {
    /* An offline file viewer may not provide storage. */
  }
  return result
}
export function saveMixer(values) {
  try {
    localStorage.setItem(key, JSON.stringify(values))
  } catch {
    /* Session-only settings. */
  }
}
export const musicLevel = (value) => 1.84 * (value / 100) ** 2
export const fxLevel = (value) => (value / 86) ** 2

const startAt = (point, duration) => Math.max(0, point) % duration
export class Soundtrack {
  constructor(context, master, volume) {
    this.ctx = context
    this.volume = context.createGain()
    this.volume.gain.value = musicLevel(volume)
    this.duck = context.createGain()
    this.duck.connect(this.volume).connect(master)
    this.target = ''
    this.cache = new Map()
    this.unavailable = new Set()
    this.suspended = false
    this.anchor = 0
    this.clock = null
    this.dim = false
    this.live = null
  }
  async load(id) {
    if (this.cache.has(id)) {
      const data = this.cache.get(id)
      this.cache.delete(id)
      this.cache.set(id, data)
      return data
    }
    const entry = document.getElementById('music-' + id)
    if (!entry) throw Error('Missing embedded score')
    const bytes = atob(entry.textContent)
    const packed = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) packed[i] = bytes.charCodeAt(i)
    const buffer = await this.ctx.decodeAudioData(packed.buffer)
    if (this.cache.size >= 2) this.cache.delete(this.cache.keys().next().value)
    this.cache.set(id, buffer)
    return buffer
  }
  stop(fade) {
    const voice = this.live
    this.live = null
    if (!voice) return
    const { source, level, when, from } = voice
    const now = this.ctx.currentTime
    this.anchor = startAt(from + now - when, source.buffer.duration)
    level.gain.cancelScheduledValues(now)
    level.gain.setTargetAtTime(0, now, fade / 5)
    source.stop(now + fade)
  }
  play(buffer) {
    if (this.live || this.suspended || !buffer) return
    const { ctx } = this,
      source = ctx.createBufferSource(),
      level = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    source.connect(level).connect(this.duck)
    const when = ctx.currentTime,
      from = startAt(this.clock ?? this.anchor, buffer.duration)
    level.gain.value = 0
    level.gain.setTargetAtTime(1, when, 0.117)
    this.live = { source, level, when, from }
    source.onended = () => {
      source.disconnect()
      level.disconnect()
    }
    source.start(when, from)
  }
  // Serialize decoding. Repeatedly tapping a list of seven tracks on a phone
  // must not decode seven stereo recordings concurrently or restart stale ones.
  async prepare(id) {
    if (this.decoding || this.unavailable.has(id)) return
    this.decoding = id
    try {
      const buffer = await this.load(id)
      if (id === this.target) this.play(buffer)
    } catch {
      this.unavailable.add(id)
    } finally {
      this.decoding = ''
    }
  }
  set(id, suspended, clock = null, dim = false) {
    this.clock = clock
    if (id !== this.target) {
      this.stop(0.52)
      this.target = id
      this.anchor = 0
    }
    if (suspended !== this.suspended) {
      this.suspended = suspended
      if (suspended) this.stop(0.087)
    }
    if (this.dim !== dim) {
      this.dim = dim
      this.duck.gain.setTargetAtTime(dim ? 0.53 : 1, this.ctx.currentTime, dim ? 0.052 : 0.184)
    }
    if (!this.suspended && !this.live) this.prepare(id)
    return !this.unavailable.has(id)
  }
  snapshot() {
    const live = this.live
    const position = live
      ? startAt(live.from + this.ctx.currentTime - live.when, live.source.buffer.duration)
      : this.anchor
    return {
      track: this.target,
      playing: !!live,
      position,
      cached: this.cache.size,
      duck: this.dim,
      unavailable: [...this.unavailable],
    }
  }
}
