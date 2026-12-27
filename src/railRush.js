import { readEpoch, writeProgress } from './saves.js'
import { initial } from './railJourney.js'
import { specialists } from './railRescue.js'

// The sprint is a single encounter, never a station or a story checkpoint.
// Same seed, kit, signal timing and waves on every attempt. Boost affects
// movement, incoming fire and enemies, but not the sixty-second clock.
export const storm = {
  title: '雷鸣海峡',
  dest: '海岸电台',
  length: 60,
  brief: '守住列车，接回车队成员',
  light: 0xa7cdff,
  sky: 0x91ceff,
  ground: 0x9b85be,
  sun: 1.75,
  ambient: 1.22,
  mist: 0x445586,
  first: 11,
  interval: 13.6,
}
export const rushSignals = specialists.map((person, i) => ({ person, at: [3, 19.5, 37.5][i] }))
export function rushTrain() {
  const s = initial(80917)
  s.path[3] = 'storm'
  return {
    ...s,
    stage: 3,
    scrap: 0,
    team: 3,
    jobs: [0, 1, 2],
    level: 2,
    cars: ['loco', 'coach', 'gun', 'ice', 'gun'],
    perks: ['battery', 'arc', 'split'],
  }
}
export class Rush {
  bonus = 0
  errors = 0
  boxes = 0
  rescue(seconds) {
    const points = 1000 + 5 * Math.floor(seconds * 10)
    this.bonus += points
    return points
  }
  collect() {
    this.boxes++
    this.bonus += 30
  }
  score(state) {
    return state.kills * 10 + this.bonus
  }
  report(state, survived) {
    const count = state.escorts.length
    const rank = survived ? (count === 3 && !this.errors ? 'S' : ['D', 'C', 'B', 'A'][count]) : '—'
    return {
      survived,
      rank,
      score: this.score(state),
      count,
      errors: this.errors,
      boxes: this.boxes,
      kills: state.kills,
    }
  }
}

export const rushKey = 'goyyui.rail.rush.best'
export class RushRecords {
  best = 0
  constructor(storage) {
    this.storage = storage
    this.load()
  }
  load() {
    try {
      this.epoch = this.storage ? readEpoch(this.storage) : null
      this.best = 0
      this.read()
    } catch {
      this.storage = null
    }
  }
  read() {
    try {
      const current = Number(this.storage?.getItem(rushKey))
      if (Number.isSafeInteger(current) && current > this.best && current <= 999999) this.best = current
    } catch {
      this.storage = null
    }
    return this.best
  }
  record(report) {
    if (!report.survived || this.read() >= report.score) return false
    try {
      if (this.storage && !writeProgress(this.storage, this.epoch, rushKey, String(report.score)))
        return false
    } catch {
      this.storage = null
    }
    this.best = report.score
    return true
  }
}
