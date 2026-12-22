import { rushSignals } from './railRush.js'
import { audio } from './audio.js'
import { clamp, vec, PI } from './scene.js'
import { advanceCall, barrierCapacity, callSnapshot, latch, specialistAt, startCall } from './railRescue.js'
import { RadioDisplay } from './railRadio.js'
import { recoveryTruck, updateTow, scout, launcher, shieldBank } from './railConvoyArt.js'

// Only the roster survives a stop. Clocks, cable attempts, and in-flight
// equipment live with this instance, never inside a departure checkpoint.
export class Convoy {
  radio = new RadioDisplay()
  constructor(game) {
    this.game = game
    const { view, cars } = game
    this.truck = recoveryTruck(view.scene)
    this.drone = scout(view.scene)
    this.battery = shieldBank(cars[1].body)
    this.rack = launcher(view.scene, cars[1].body)
    this.home = vec()
    this.hook = vec()
  }
  reset() {
    this.call = this.pickup = null
    this.queue = []
    this.barrier = this.collected = this.blocked = this.salvos = 0
    this.droneDelay = this.rocketDelay = 0
    this.truck.root.visible = false
    this.radio.hide()
    for (const shot of this.rack.shots) {
      shot.root.visible = false
      shot.target = null
    }
    this.equip()
  }
  equip() {
    const { escorts } = this.game.state
    const wasDeployed = this.drone.root.visible
    this.drone.root.visible = escorts.includes('kite')
    this.battery.visible = escorts.includes('shield')
    this.rack.mount.visible = escorts.includes('salvo')
    if (this.drone.root.visible && (!wasDeployed || this.game.phase !== 'run'))
      this.drone.root.position.set(-2, 4.35, -1.7)
  }
  get next() {
    return this.queue[0]
  }
  depart() {
    const person = specialistAt(this.game.state.stage)
    this.queue = this.game.rush ? [...rushSignals] : person ? [{ person, at: person.at }] : []
    if (this.battery.visible) this.barrier = barrierCapacity
  }
  latch() {
    const event = latch(this.call)
    if (this.game.rush && (event === 'miss' || event === 'lost')) this.game.rush.errors++
    this.react(event)
  }
  react(event) {
    if (!event) return
    const { view, state, cars } = this.game
    const anchor = cars[1].body.position.x
    switch (event) {
      case 'ready':
        audio.fx('inRange')
        break
      case 'lock':
      case 'transfer':
        audio.fx('latched')
        if (event === 'transfer') audio.fx('winch')
        view.kick(0.053)
        view.burst(anchor, 3.8, 1, 0x98ffce, 12, 0.84)
        break
      case 'miss':
      case 'lost':
        audio.fx('slip')
        break
      case 'aboard': {
        const { id, color } = this.call.person
        state.escorts.push(id)
        if (this.game.rush) {
          const points = this.game.rush.rescue(this.call.left)
          view.number(anchor, 4.35, 1, '救援 +' + points + ' 分', '#a1ffdb', true)
        }
        this.equip()
        if (id === 'shield') this.barrier = barrierCapacity
        audio.fx('level')
        view.wave(anchor, 0.34, 0, color, 5, 0.65)
        view.burst(anchor, 3.8, 0.93, color, 35, 1.48)
        break
      }
      case 'done':
        this.call = null
        this.truck.root.visible = false
        this.radio.hide()
        break
    }
  }
  absorb(damage, x) {
    const used = Math.min(this.barrier, damage)
    if (!used) return damage
    this.barrier -= used
    this.blocked += used
    const v = this.game.view
    v.number(x, 4.75, 0.4, '护盾 −' + used, '#91ffff', true)
    v.wave(x, 1, 0, 0x68f9ff, 3.16, 0.52, 0.14)
    v.burst(x, 3, 0, 0x9fffff, 12, 0.91)
    v.kick(0.043)
    audio.fx('absorb')
    return damage - used
  }
  fly(dt) {
    const g = this.game,
      drone = this.drone
    const p = drone.root.position,
      t = g.view.clock
    this.droneDelay = Math.max(0, this.droneDelay - dt)
    if (this.pickup && !g.loot.includes(this.pickup)) this.pickup = null
    if (!this.pickup && !this.droneDelay) {
      this.pickup = g.loot.find((item) => item.kind === 'box' && item.x <= 9 && item.x >= -5)
    }
    if (this.pickup) {
      const item = this.pickup
      this.home.set(item.x, 2.1, item.z)
      const gap = p.distanceTo(this.home)
      p.lerp(this.home, Math.min(1, (dt * 19) / Math.max(0.01, gap)))
      if (gap < 0.46) {
        this.collected++
        this.droneDelay = 14
        this.pickup = null
        g.view.streak(p, this.hook.set(item.x, 0.4, item.z), 0xffed77, 0.13, 0.22)
        g.collect(item)
      }
    } else {
      this.home.set(
        -2.2 + Math.sin(t * 1.7) * 1.5,
        4.13 + Math.sin(t * 3) * 0.33,
        -2 + Math.sin(t * 0.73) * 0.57,
      )
      p.lerp(this.home, 1 - Math.exp(-dt * 3.2))
    }
    drone.root.rotation.z = clamp((p.x - this.home.x) * 0.1, -0.38, 0.38)
    drone.root.rotation.x = clamp((this.home.z - p.z) * 0.1, -0.28, 0.28)
  }
  target() {
    const g = this.game
    if (g.boss?.hp > 0) return g.boss
    let best
    for (const enemy of g.enemies) {
      if (
        enemy.hp > 0 &&
        Math.abs(enemy.x) <= g.span + 7 &&
        Math.abs(enemy.z) < 12 &&
        (!best || enemy.hp > best.hp)
      )
        best = enemy
    }
    return best
  }
  rockets(dt) {
    const g = this.game,
      v = g.view,
      shots = this.rack.shots
    this.rocketDelay = Math.max(0, this.rocketDelay - dt)
    if (!this.rocketDelay) {
      const target = this.target()
      if (target) {
        this.rocketDelay = 6
        this.salvos++
        audio.fx('rocket')
        for (const shot of shots) {
          shot.target = target
          shot.timer = shot.side === 1 ? 0 : -0.16
          shot.smoke = 0
          shot.start.set(g.cars[1].body.position.x - 1.42, 3.55, shot.side * 0.62)
          shot.root.position.copy(shot.start)
        }
      }
    }
    for (const shot of shots) {
      if (!shot.target) continue
      shot.timer += dt
      if (shot.timer < 0) continue
      // An ally or a manual shot may kill the target during flight.
      // Keep flying towards its last position if the entire wave is gone.
      if (shot.target.hp <= 0) shot.target = this.target() || shot.target
      const e = shot.target,
        f = clamp(shot.timer / 0.69, 0, 1),
        arc = Math.sin(PI * f)
      const { root, start, side, point } = shot
      root.visible = true
      point.set(e.x, e.y, e.z).lerp(start, 1 - f)
      point.y += arc * 3.9
      point.z += arc * side * 2.35
      root.lookAt(point)
      root.position.copy(point)
      shot.smoke -= dt
      if (shot.smoke <= 0) {
        shot.smoke = 0.045
        v.particle(point.x, point.y, point.z, -2, 0.6, 0, 0xffbe7d, 0.18, 0.39, 0, true)
      }
      if (f >= 1) {
        root.visible = false
        shot.target = null
        v.burst(e.x, e.y, e.z, 0xff752f, 14, 0.91)
        if (e.hp > 0) g.hit(e, 42, true)
      }
    }
  }
  update(dt) {
    const g = this.game
    if (!this.call && this.next && g.elapsed >= this.next.at) {
      this.call = startCall(this.queue.shift().person)
      this.truck.root.visible = true
      audio.fx('signal')
    }
    if (this.call) {
      this.react(advanceCall(this.call, dt))
      if (this.call) updateTow(this.truck, this.call, g, dt)
    }
    if (this.drone.root.visible) this.fly(dt)
    if (this.rack.mount.visible) this.rockets(dt)
  }
  draw() {
    if (this.call) this.radio.show(this.call)
    if (this.drone.root.visible) {
      const t = this.game.view.clock
      for (const rotor of this.drone.rotors) rotor.rotation.y = t * 27 * rotor.userData.spin
    }
  }
  refresh(stop) {
    const armor = stop ? 0 : this.game.train?.protection || 0
    this.radio.refresh(this.game.state, stop, this.barrier, armor)
  }
  snapshot() {
    return {
      rescue: callSnapshot(this.call),
      barrier: this.barrier,
      recovered: this.collected,
      absorbed: this.blocked,
      salvos: this.salvos,
    }
  }
}
