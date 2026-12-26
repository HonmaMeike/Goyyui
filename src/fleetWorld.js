import { spinSun } from './sunEngine.js'
import { WayStation } from './wayStation.js'
import { FrontierScene } from './frontierScene.js'
import { HuntScene } from './huntScene.js'
import { Cabin } from './fleetCabin.js'
import { ShootingRange } from './fleetRange.js'
import { View, Batch, group, clamp, vec, PI, rand } from './scene.js'
import { salvoAudio } from './railSound.js'
import { types } from './arena/catalog.js'
import { audio } from './audio.js'
import { $, harm } from './ui.js'
import { routes } from './railJourney.js'
import { TILE } from './railArt.js'
import { airborne } from './fleetRoutes.js'
import { foeKey, makeFoe, animateBoss, weatherFront } from './fleetFoes.js'
import { corridor, removeScenery, weather } from './railScenery.js'
import { disposeCar } from './fleetModels.js'
import { fleetModel, pointMain, showMain } from './arena/convoy.js'
import { salvos } from './arena/salvos.js'
import { compact, tint, weapons, gunStage } from './fleetCatalog.js'
import { carX, monsters } from './fleetBattle.js'

function turntable(parent) {
  const root = group(parent),
    b = new Batch(),
    l = new Batch()
  b.box(0x162636, 0, -0.8, 0, 90, 0.16, 90)
  for (let i = -14; i <= 14; i++) {
    b.box(0x233d4d, i * 1.6, -0.71, 0, 0.022, 0.02, 55)
    b.box(0x233d4d, 0, -0.71, i * 1.6, 55, 0.02, 0.022)
  }
  b.cyl(0x1d2b37, 0, -0.35, 0, 4.22, 4.42, 0.65, 48)
  l.cyl(0x6ab5bb, 0, -0.32, 0, 4.38, 4.38, 0.071, 48)
  b.cyl(0x566776, 0, -0.042, 0, 4.09, 4.21, 0.072, 48)
  b.cyl(0x243849, 0, 0.001, 0, 3.98, 3.98, 0.034, 48)
  for (let j = 0; j < 52; j++) {
    const a = (j * PI) / 26,
      x = Math.sin(a),
      z = Math.cos(a)
    const lit = j % 13 < 3
    ;(lit ? l : b).box(lit ? 0xffcd6e : 0x586776, x * 3.794, 0.03, z * 3.794, 0.34, 0.02, 0.083, 0, a)
    b.cyl(0x1c2a3c, x * 3.55, 0.03, z * 3.55, 0.05, 0.05, 0.08, 6)
  }
  for (let i = -5; i <= 5; i++) b.box(0x172636, i * 0.57, 0.063, 0, 0.28, 0.09, 2.77)
  for (const i of [-1, 1]) {
    b.box(0x687785, 0, 0.12, i * 0.9, 6.83, 0.08, 0.15)
    l.box(0x79d1d1, 0, 0.086, i * 1.44, 6.21, 0.023, 0.024)
  }
  root.add(b.build(), l.build('light'))
  return root
}
const garageLight = {
  sky: 0xe9f9ff,
  ground: 0xcfbbca,
  light: 0xffe6c6,
  mist: 0x132537,
  sun: 2.26,
  ambient: 1.75,
}
export function drawVolley(world, { t, cluster }) {
  const v = world.view,
    m = world.towers?.get(t.key)
  if (!m || m.id !== t.gun) return
  const to = cluster[0].e,
    src = m.yaw.getWorldPosition(vec())
  m.yaw.rotation.y = Math.atan2(src.z - to.z, to.x - src.x)
  m.pitch.rotation.z = ['rocket', 'barrage', 'swarm'].includes(t.gun)
    ? 0.48
    : t.gun === 'arc'
      ? 0
      : clamp(Math.atan2(to.y - src.y - 0.5, Math.hypot(src.x - to.x, src.z - to.z)), -0.36, 0.57)
  m.last = v.clock
  const ports = m.ports?.map((p) => p.getWorldPosition(vec()))
  const a = ports?.length ? ports[(m.fired || 0) % ports.length] : m.muzzle.getWorldPosition(vec())
  m.fired = (m.fired || 0) + 1
  const projection = src.clone().project(v.camera)
  const pan = Number.isFinite(projection.x) ? clamp(projection.x * 0.57, -0.67, 0.67) : 0
  audio.fx('gun-' + t.gun, { pan })
  v.ordnance.fire(
    t.gun,
    a,
    cluster.map(({ e }) => e),
    undefined,
    t.mod,
    t.bonus,
    t.route,
    t.tier,
    ports,
  )
}

function hitNumber(world, { t, cluster }) {
  const v = world.view
  if (world.still || v.clock - (world.lastNumber || 0) <= 0.145) return
  const landed = cluster.find((hit) => hit.combo && hit.amount > 0) || cluster.find((hit) => hit.amount > 0)
  if (!landed) return
  const { e, amount, combo } = landed
  const number = compact(Math.round(amount))
  v.number(
    e.x,
    e.y + 0.51,
    e.z,
    combo ? combo + ' ' + number : number,
    combo ? '#ffe992' : tint(weapons[t.gun].paint),
    !!combo || ['rocket', 'rail', 'gauss', 'barrage', 'orbit'].includes(t.gun),
  )
  world.lastNumber = v.clock
}

export class FleetWorld {
  constructor(battle, orbit) {
    this.orbit = orbit
    this.view = new View()
    this.battle = battle
    this.state = battle.s
    this.rail = group(this.view.scene)
    this.frontier = new FrontierScene(this)
    this.station = new WayStation(this.rail)
    this.pad = turntable(this.view.scene)
    this.pad.visible = false
    this.cars = []
    this.active = new Map()
    this.pool = new Map()
    this.scroll = 0
    this.velocity = 10
    this.skyTimer = 0
    this.sparks = 0
    this.angle = 0.55
    this.targetScreen = new Map()
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches
  }
  rebuild() {
    this.cars.forEach(disposeCar)
    this.cars = this.state.cars.map((c, i, all) => fleetModel(this.rail, this.state, c, carX(all.length, i)))
    this.towers = new Map(this.cars.flatMap((c) => Array.from(c.towers)))
    this.needBuild = false
  }
  theme() {
    const key = this.cabin
      ? 'room' + this.cabin.room
      : this.page === 'garage' || this.page === 'range'
        ? 'garage'
        : this.battle.region
    if (this.lighting === key) return
    this.lighting = key
    const v = this.view,
      workshop = key === 'garage',
      data = this.cabin?.light || (workshop ? garageLight : routes[key])
    if (!workshop && !this.cabin && this.biome !== key) {
      this.tiles?.forEach(removeScenery)
      this.biome = key
      this.tiles = corridor(this.rail, key, 39017)
      if (key === 'city')
        this.tiles.forEach((tile) => {
          tile.userData.windows.visible = true
        })
    }
    v.scene.background.set(data.mist)
    v.scene.fog.color.set(data.mist)
    v.scene.fog.density = this.cabin ? 0.003 : workshop ? 0.009 : 0.014
    if (this.cabin) v.key.position.set(-8, 14, 13)
    else v.key.position.set(workshop ? 10 : -19, 25, workshop ? 15 : -13)
    v.key.color.set(data.light)
    v.key.intensity = data.sun
    v.ambient.color.set(data.sky)
    v.ambient.groundColor.set(data.ground)
    v.ambient.intensity = data.ambient
  }
  display(page, preview, changed = false, room = 0, run = null) {
    if (this.chase && this.chase.run !== run) {
      this.chase.destroy()
      this.chase = null
    }
    this.economize()
    const switched = this.page !== page
    this.page = page
    const arena = page === 'fight',
      range = page === 'range',
      workshop = page === 'garage'
    if (changed || !this.towers) this.needBuild = true
    if ((arena || run) && this.needBuild) this.rebuild()
    this.rail.visible = arena
    this.pad.visible = workshop || range
    $('#marks').hidden = !arena
    $('#numbers').hidden = !arena && !run
    if (switched) {
      this.round = null
      this.effects?.single(null)
      this.view.update(4)
      $('#numbers').replaceChildren()
    }
    const roomState =
      this.dorm && room === 1
        ? { ...this.state, home: { ...this.state.home, room: this.dorm.room } }
        : this.state
    const cabinKey =
      page === 'cabin'
        ? JSON.stringify([
            room,
            this.state.charm,
            room === 1 ? roomState.home.room.finish : 0,
            this.state.mail.slice(0, 7),
            room === 0 ? this.state.cars.filter((c) => c.work !== null).length : 0,
          ])
        : null
    if (this.cabinKey !== cabinKey) {
      this.cabin?.destroy()
      this.cabinKey = cabinKey
      this.cabin = cabinKey ? new Cabin(this.view, roomState, room, this.still) : null
    }
    this.cabin?.bind(roomState, this.dorm)
    if (range) {
      if (!this.range) this.range = new ShootingRange(this.view, this.pad, preview, drawVolley)
      else this.range.change(preview)
    } else if (this.range) {
      this.range.destroy()
      this.range = null
    }
    if (workshop) {
      const refit = this.state.engineering.refits[preview.id]
      const trim = preview.mounts.map(({ gun }) => gunStage(this.state.lab[gun] || 1))
      const key = JSON.stringify([preview, this.state.charm, refit, trim, this.state.hunt.rigs])
      if (key !== this.previewKey) {
        if (this.model) disposeCar(this.model)
        this.model = fleetModel(this.pad, this.state, preview, 0)
        this.previewKey = key
      }
    }
    if (this.model) this.model.root.visible = workshop
    this.box = null
    this.badges = arena ? $('.fBadges') : null
    if (run && !this.chase) this.chase = new HuntScene(this, run)
    if (arena || workshop || range || this.cabin) this.theme()
  }
  economize() {
    const v = this.view,
      eco = this.state.pilot.eco
    if (v.powerSave === eco) return
    v.setDetail(v.detail, eco)
    this.resize()
  }
  resize() {
    this.view.resize()
    this.cabin?.resize()
    if (this.chase) this.chase.box = null
    this.box = null
  }
  animateBuild() {
    if (this.page !== 'garage') return
    const v = this.view
    v.wave(0, 0.15, 0, 0xffd070, 4.6, 0.64)
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * PI * 2
      v.particle(
        Math.cos(a) * 3.2,
        0.3,
        Math.sin(a) * 3.2,
        0,
        rand(1.7, 6),
        0,
        i % 2 ? 0x7affdd : 0xffd087,
        0.08,
        1.1,
        4,
      )
    }
  }
  camera() {
    const v = this.view,
      workshop = this.page === 'garage'
    if (!this.box) {
      const screen = $('.fFocus')?.getBoundingClientRect()
      this.box = screen?.width && screen.height ? screen : { width: v.w, height: v.h, left: 0, top: 0 }
      const r = this.box
      v.camera.setViewOffset(v.w, v.h, (v.w - r.width) / 2 - r.left, (v.h - r.height) / 2 - r.top, v.w, v.h)
    }
    const r = this.box,
      f = v.h / (2 * Math.tan(PI / 9)),
      n = this.cars.length
    if (this.range) return this.range.aim(r, f)
    if (workshop) {
      const tall = [...this.model.towers.values()].some((t) => t.id === 'arc')
      const y = (this.model.id === 'engine' ? 2.6 : 1.84) + (tall ? 0.36 : 0)
      const a = this.angle + (this.still ? 0 : Math.sin(v.clock * 0.47) * 0.083)
      const span = this.model.id === 'engine' ? 10.6 : 8.7
      const d = Math.max(9, f * Math.max(span / r.width, (tall ? 7.46 : 6.43) / r.height))
      v.aim(0, y, 0, d * 0.912 * Math.sin(a), d * 0.41, d * 0.912 * Math.cos(a))
    } else {
      const narrow = r.width < r.height * 1.08
      this.narrow = narrow
      // Leave space above the wing guards for the interrupt cue. Ease out
      // when the eye falls. A free camera always keeps the player's pose.
      const b = this.battle
      const boss = b.leg?.event === 7 && b.leg.pick === 1
      const engaged = boss && b.enemies.some((e) => e.warden || e.wing)
      if (!boss || engaged) this.sunDown = null
      else this.sunDown ??= b.time
      const ease = (t) => t * t * (3 - 2 * t)
      const scene =
        !boss || this.orbit.free || this.orbit.lens
          ? 0
          : (this.still ? 1 : ease(clamp((b.time - 5.2) * 1.8, 0, 1))) *
            (this.sunDown === null ? 1 : 1 - ease(clamp((b.time - this.sunDown) * 0.9, 0, 1)))
      const a = narrow ? 1.14 - 0.22 * scene : 0.347 - 0.19 * scene,
        pitch = narrow ? 0.75 - 0.13 * scene : 0.61 - 0.15 * scene
      const extra = this.station.coupled || 0
      const length = n + extra
      const side = narrow ? Math.max(16.6, 10 + length * 1.72) : Math.max(25, 7 + length * 5.31)
      const depth = narrow ? Math.max(19, 5 + length * 4.42) : Math.max(13.45, 8.85 + length * 1.2)
      const dist =
        Math.max(18, (side * f) / r.width, (depth * f) / (r.height * (narrow ? 1 : 1.24))) *
        (1 + scene * (narrow ? 0.18 : 0.12))
      this.orbit.aim(
        v,
        n,
        0.6 - extra * 2.26,
        1.04 + scene * 1.04,
        -0.35 - scene * 2.35,
        Math.sin(a) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist,
        Math.cos(a) * Math.cos(pitch) * dist,
      )
    }
  }
  align(dt) {
    const b = this.battle,
      v = this.view
    const ids = new Set(b.enemies.map((e) => e.id))
    for (const [id, model] of this.active)
      if (!ids.has(id)) {
        model.root.visible = false
        model.el.hidden = true
        this.pool.get(model.key).push(model)
        this.active.delete(id)
      }
    this.targetScreen.clear()
    for (const e of b.enemies) {
      const def = monsters[e.kind],
        fly = airborne(e),
        boss = e.kind === 'queen'
      let m = this.active.get(e.id)
      if (!m) {
        const key = foeKey(e)
        if (!this.pool.has(key)) this.pool.set(key, [])
        m = this.pool.get(key).pop()
        if (!m) {
          const el = document.createElement('span')
          el.className = 'fEnemy'
          el.innerHTML = '<i></i><em></em>'
          $('#marks').append(el)
          m = { ...makeFoe(this.rail, e), el, key }
          m.root.scale.setScalar(def.size)
        }
        this.active.set(e.id, m)
      }
      const { root, limbs, torso, el } = m
      root.visible = true
      root.position.set(e.x, fly ? e.y - 0.814 * def.size : 0.05 + e.flash, e.z)
      root.rotation.y = Math.atan2(e.z, e.goal - e.x)
      const rigid = e.kind === 'drone' || (boss && e.region === 'city')
      torso.position.y = rigid || this.still ? 0 : Math.sin(e.age * 14) * 0.079
      torso.rotation.z = rigid ? 0 : e.flash * 1.91
      limbs.forEach((limb, j) => {
        if (rigid || this.still) return
        limb.rotation.x = fly
          ? (j === 0 ? -1 : 1) * Math.sin(e.age * (boss ? 7 : 16)) * (boss ? 0.274 : 0.389)
          : 0
        limb.rotation.y = fly ? 0 : Math.sin(e.age * 18 + j * PI) * 0.23
      })
      const p = v.project(e.x, e.y, e.z)
      this.targetScreen.set(e.id, p)
      v.stamp(el, e.x, e.y + 1.6 * def.size, e.z)
      el.firstChild.style.transform = 'scaleX(' + clamp(e.hp / e.max, 0, 1) + ')'
      el.classList.toggle('chosen', b.focus === e.id)
      el.classList.toggle('large', e.kind === 'queen')
      el.classList.toggle('charged', e.mark)
      el.classList.toggle('cold', e.slow > 0)
      el.classList.toggle('hot', e.burn > 0 || e.embers.length > 0)
      const text =
        e.warden || e.wing
          ? spinSun(b, e, m, this.still)
          : boss
            ? animateBoss(b, e, m, this.still)
            : b.focus === e.id
              ? '集火 +22%'
              : e.exposed > 0
                ? '破绽 +18%'
                : ''
      if (el.lastChild.textContent !== text) el.lastChild.textContent = text
    }
    if (this.still || !dt) return
    this.sparks -= dt
    if (this.sparks <= 0) {
      this.sparks = 0.095
      const x = carX(this.cars.length, 0) - 2.28
      for (const s of [-1, 1]) {
        v.particle(x, 3.29, s * 0.64, -this.velocity, rand(1, 2.8), 0, 0x806956, 0.37, 0.73, 0, true)
        v.particle(x, 0.45, s * 1.2, -this.velocity, rand(1, 2.68), s, 0xffaf52, 0.069, 0.45, 6)
      }
    }
  }
  badgesUI() {
    if (!this.badges || this.badges.hidden) return
    if (this.badges.classList.contains('fDutyStrip')) {
      const [prev, list, next] = this.badges.children
      const x = list.scrollLeft,
        end = list.scrollWidth - list.clientWidth
      if (prev.disabled !== x <= 1) prev.disabled = x <= 1
      if (next.disabled !== x >= end - 1) next.disabled = x >= end - 1
      return
    }
    const narrow = this.narrow,
      v = this.view
    this.badges.classList.toggle('side', narrow)
    for (const [i, c] of this.cars.entries()) {
      const el = this.badges.children[i]
      const p = v.project(c.root.position.x, narrow ? 1 : 0.6, narrow ? -1.65 : 1.55)
      if (!el) continue
      const half = el.offsetWidth / 2
      const x = clamp(p.x + (narrow ? half + 3 : 0), half + 4, v.w - half - 4)
      const y = clamp(
        p.y + (narrow ? 0 : el.offsetHeight / 2 + 6),
        this.box.top + 12,
        this.box.top + this.box.height - 24,
      )
      if (el._targetX !== x || el._targetY !== y) {
        el.style.left = x + 'px'
        el.style.top = y + 'px'
        el._targetX = x
        el._targetY = y
      }
    }
  }
  pick(x, y) {
    let nearest = -1,
      d = 57
    for (const [id, p] of this.targetScreen) {
      const dist = Math.hypot(x - p.x, y - p.y)
      if (dist < d) {
        nearest = id
        d = dist
      }
    }
    return nearest
  }

  huntEvent(key, data) {
    if (key === 'fire') drawVolley(this, data)
    else if (key === 'volleyHit') hitNumber(this, data)
    else this.chase?.event(key, data)
  }
  event(key, data) {
    if (this.page !== 'fight') return
    const v = this.view
    if (key === 'fire') drawVolley(this, data)
    if (key === 'volleyHit') hitNumber(this, data)
    if (key === 'kill' && data.kind === 'queen') audio.fx('destroy')
    if (key === 'kill')
      v.burst(
        data.x,
        data.y,
        data.z,
        monsters[data.kind].color || 0xf47642,
        data.kind === 'queen' ? 42 : 10,
        1.13,
      )
    if (key === 'eclipse') {
      v.wave(data.x, data.y, data.z, 0xff5535, 6, 0.79)
      v.burst(data.x, data.y, data.z, 0xff6a30, 24)
      audio.fx('storm')
    }
    if (key === 'impact') {
      const e = data.e,
        special = e.kind === 'queen'
      if (e.warden) {
        v.streak(vec(e.x, e.y, e.z), vec(e.goal, 1.4, 0), 0xff7834, 0.6, 0.35)
        v.wave(e.goal, 0.54, 0, 0xff8134, 7, 0.55, 0.17)
      }
      v.kick(special ? 0.27 : 0.066)
      v.streak(vec(e.x, e.y, e.z), vec(e.goal, 1.4, 0), monsters[e.kind].color || 0xff3d4d, 0.13)
      v.burst(e.goal, 2, 0.61, 0xff8c4a, 10)
      if (special || v.clock - (this.lastImpact || 0) > 0.45) {
        this.lastImpact = v.clock
        const lost = data.value > 0
        audio.fx(lost ? 'hurt' : 'guard', { gap: 0.25 })
        if (!this.still && lost) harm()
        v.number(
          e.goal,
          2.4,
          0.2,
          lost ? '−' + compact(Math.round(data.value)) : '抵挡',
          lost ? '#ffb4a1' : '#87dfff',
          special,
        )
      }
    }
    if (key === 'repair' || key === 'pulse') {
      const pulse = key === 'pulse'
      if (!pulse) audio.fx('repair')
      else if (!data.target || !this.cars[0]?.main) audio.fx('pulse')
      this.cars.forEach((c) =>
        v.wave(c.root.position.x, 0.41, 0, pulse ? 0x84f7ff : 0x84ffb3, pulse ? 11 : 3, 0.57),
      )
      if (pulse) {
        v.kick(0.165)
        if (data.target && this.cars[0]?.main) {
          const { x, y, z } = data.target
          const k = this.cars[0].main.index
          this.round = { k, age: 0, target: vec(x, y, z) }
          audio.cannon('wind', k)
          this.effects ??= salvos(v)
        }
      }
    }
    if (key === 'result') {
      if (!data.win || data.first) audio.fx(data.win ? 'level' : 'lose')
      if (data.win) for (const c of this.cars) v.burst(c.root.position.x, 3, 0, 0xffdd66, 12)
    }
  }
  draw(dt, paused, playback = 1) {
    if (this.chase) return this.chase.draw(dt, paused)
    if (this.cabin) return this.cabin.draw(dt)
    if (this.range) {
      this.camera()
      this.range.tick(dt * playback)
      return this.view.draw(dt)
    }
    if (!['fight', 'garage'].includes(this.page)) return
    const v = this.view
    if (this.page === 'fight') {
      this.theme()
      const delta = paused ? 0 : dt * this.state.speed
      this.velocity = this.still ? 3.5 : 10
      const meters = this.station.approach(this.battle, delta, this.velocity, this.still)
      this.rolling = dt ? Math.round((10 * meters) / dt) / 10 : 0
      this.scroll += meters
      v.odometer = this.scroll
      const len = TILE * this.tiles.length
      this.tiles.forEach((tile, i) => {
        tile.position.x = (((((i - 3) * TILE - this.scroll + len / 2) % len) + len) % len) - len / 2
      })
      if (delta && !this.still) {
        if (!this.battle.leg || this.biome === 'wind') weather(this, delta)
        if (!this.battle.leg) weatherFront(this, delta)
      }
      this.camera()
      this.frontier.update()
      this.align(delta)
      const arm = this.cars[0]?.main
      if (arm && this.round) {
        const round = this.round
        round.age += delta
        if (delta) salvoAudio(round, types[round.k])
        showMain(arm, v.clock, round.age)
        if (round.age >= 2.853) {
          this.effects.single(null)
          this.round = null
        } else {
          const tip = pointMain(arm, round.target)
          const spot = this.cars[0].root.localToWorld(vec(0, 2, 0))
          this.effects.single(
            round,
            tip,
            spot,
            round.target,
            this.cars.slice(1, 4).map((c) => c.root.localToWorld(vec(0, 2, 0))),
          )
        }
      } else if (arm && !this.still) showMain(arm, v.clock, 9)
      this.badgesUI()
      for (const tower of this.towers.values()) {
        const elapsed = v.clock - tower.last
        tower.kick.position.x = -0.24 * Math.max(0, 1 - elapsed / 0.21)
      }
      v.update(paused ? 0 : dt, 0)
    } else {
      this.camera()
      v.odometer = 0
      v.update(dt)
      if (this.model.main && !this.still) showMain(this.model.main, v.clock, 9)
      for (const t of this.model.towers.values()) {
        t.yaw.rotation.y = t.angle * 0.44 + (this.still ? 0 : Math.sin(v.clock * 0.5 + t.angle) * 0.24)
      }
    }
    v.draw(dt)
  }
  destroy() {
    this.chase?.destroy()
    this.cabin?.destroy()
    this.station.dispose()
    this.view.destroy()
  }
}
