import { audio } from '../audio.js'
import { TideCrowd } from './crowd.js'
import { BreakerArt } from './breakerArt.js'
import { aimPart } from './breakerBattle.js'

// Lazily allocate the batches only for an accepted rescue. Nothing on the
// normal network, inside a cabin or in the workshop owns a second renderer.
export class TideStage {
  constructor(world) {
    const { view, rail, still } = world
    this.v = view
    this.still = still
    this.crowd = new TideCrowd(view, rail, still)
    this.breaker = new BreakerArt(view, rail, still)
  }
  sync(b, dt, targets) {
    this.crowd.sync(b, dt, targets)
    this.breaker.sync(b, dt)
    if (!dt) return audio.stopTide()
    const g = b.tide?.boss
    if (!g || g.dead) return
    // Follow the 1.06 Hz tripod gait in breakerArt. Sample state instead
    // of queuing a loop, so changing speed or freezing a raid stays in sync.
    const tick = Math.floor(g.age * 2.12)
    if (tick >= 4 && tick !== this.step) {
      this.step = tick
      if (tick === 4 || (!g.final && !g.stun && !this.v.powerSave && (b.s.speed === 1 || tick % 2 === 0)))
        audio.tide('breakerStep', { side: tick % 2 ? -1 : 1, landing: tick === 4 })
    }
    if (g.final > 0) {
      const alarm = Math.ceil(g.final > 3 ? (g.final - 3) / 1.5 + 4 : g.final / 0.75)
      if (alarm !== this.alarm && alarm <= 9) audio.tide('breakerAlarm')
      this.alarm = alarm
    } else if (g.attack && this.primed !== g.attack) {
      const { type, left, duration } = g.attack
      if (type === 'missiles' ? left < duration * 0.66 : left <= 0.76) {
        this.primed = g.attack
        audio.tide('breakerPrime', g.attack)
      }
    }
  }
  pick(b, x, y) {
    const g = b.tide?.boss
    if (!g || g.dead || g.final || g.age < 2.5) return false
    let distance = 46,
      part = null
    for (let i = -1; i < 5; i++) {
      if (i !== -1 && !g.parts[i].hp) continue
      const p = this.breaker.point(i),
        screen = this.v.project(p.x, p.y, p.z)
      const d = Math.hypot(screen.x - x, screen.y - y)
      if (d < distance) {
        distance = d
        part = i
      }
    }
    return part !== null && aimPart(b, part)
  }
  event(key, data, b) {
    const v = this.v
    this.crowd.event(key, data)
    this.breaker.event(key, data)
    if (key === 'tideHorn') {
      audio.tide('tideHorn', data)
      if (!this.still) {
        const x = (b.s.cars.length - 1) * 2.325 + 0.46
        v.wave(x, 2.4, 0, 0xffdd88, 10, 0.98)
        v.wave(x, 2.4, 0, 0xff9e4a, 18, 1.13)
        v.kick(0.077)
      }
    }
    if (key.startsWith('breaker') || key === 'tideCall' || key === 'tideBlast')
      audio.tide(key, data, b.s.speed)
    if (key === 'kill' && data.breaker) audio.tide('breakerDeath', data, b.s.speed)
    if (key === 'tideBlast' && !this.still) v.burst(data.x, data.y, data.z, 0xff742d, v.eco ? 2 : 6)
    if (key === 'impact' && data.e.tide) {
      this.damage = (this.damage || 0) + data.value
      if (v.clock - (this.hitAt ?? -1) > 0.42) {
        this.hitAt = v.clock
        audio.fx(this.damage ? 'hurt' : 'guard', { gap: 0.32 })
        if (!this.still && v.preferences?.numbers)
          v.number(
            data.e.goal,
            2.55,
            0,
            this.damage ? '−' + Math.ceil(this.damage) : '抵挡',
            '#ffb291',
            false,
          )
        this.damage = 0
      }
    }
  }
  destroy() {
    audio.stopTide()
    this.crowd.destroy()
    this.breaker.destroy()
  }
}
