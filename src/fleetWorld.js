import { Harbor, harborCamera } from './bell/harbor.js'
import { Leviathan, leviathanCamera } from './bell/leviathan.js'
import { bellFlare } from './bell/flares.js'
import { MorphRig } from './bell/morph.js'
import { formAge } from './bell/fortress.js'
import { InfinityStage, eclipseCamera } from './infinity/world.js'
import { TideStage } from './tide/stage.js'
import { breakerCamera } from './tide/breakerArt.js'
import { TextureLoader, SRGBColorSpace } from 'three'
import { giantCamera, puppet, impactPoint } from './cataclysm/puppet.js'
import { sightWindow } from './cataclysm/framing.js'
import { StormFx } from './cataclysm/effects.js'
import { recoveryTruck, scout, updateTow } from './railConvoyArt.js'
import { warn, enemyType } from './hostileFx.js'
import { animateTitan } from './railTitan.js'
import { onboard } from './lineBattle.js'
import { spinSun } from './sunEngine.js'
import { Skybridge, bridgeLine } from './skybridges.js'
import { arrivalAt, clearAt } from './freightRun.js'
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

function ordinaryFoe(e) {
  return e.giant === undefined && !e.tide && !e.breaker && !e.eclipse && !e.bellHeart
}

function aimPoint(world, e) {
  if (e?.bellHeart && world.leviathan) return world.leviathan.point(-1)
  const art = world.infinityStage?.eclipse
  return e?.eclipse && art?.boss?.e === e ? art.core : impactPoint(world, e)
}

function turntable(parent) {
  const root = group(parent),
    b = new Batch(),
    l = new Batch()
  const grid = new Batch()
  grid.box(0xc6af9b, 0, -0.8, 0, 90, 0.16, 90)
  for (let i = -14; i <= 14; i++) {
    grid.box(0xe1d0b8, i * 1.6, -0.71, 0, 0.022, 0.02, 55)
    grid.box(0xe1d0b8, 0, -0.71, i * 1.6, 55, 0.02, 0.022)
  }
  root.userData.rangeGrid = grid.build()
  root.add(root.userData.rangeGrid)
  b.shade(0, 0, 6.3, 6.3, -0.714, 0.95).shade(0, 0, 5.4, 5.4, -0.712, 0.92)
  b.cyl(0x644942, 0, -0.35, 0, 4.22, 4.42, 0.65, 48)
  l.cyl(0xffb55b, 0, -0.32, 0, 4.38, 4.38, 0.071, 48)
  b.cyl(0xf7d59f, 0, -0.119, 0, 4.23, 4.31, 0.07, 48)
  b.cyl(0xc45a36, 0, -0.042, 0, 4.09, 4.21, 0.072, 48)
  b.cyl(0xefe4d5, 0, 0.001, 0, 3.98, 3.98, 0.034, 48)
  for (let j = 0; j < 52; j++) {
    const a = (j * PI) / 26,
      x = Math.sin(a),
      z = Math.cos(a)
    const lit = j % 13 < 3
    ;(lit ? l : b).box(lit ? 0xffa044 : 0xaa7550, x * 3.794, 0.03, z * 3.794, 0.34, 0.02, 0.083, 0, a)
    b.cyl(0x76544a, x * 3.55, 0.03, z * 3.55, 0.05, 0.05, 0.08, 6)
  }
  for (let i = -5; i <= 5; i++) b.box(0x68504a, i * 0.57, 0.063, 0, 0.28, 0.09, 2.77)
  for (const i of [-1, 1]) {
    b.box(0xc79053, 0, 0.12, i * 0.9, 6.83, 0.08, 0.15)
    l.box(0xfc904c, 0, 0.086, i * 1.44, 6.21, 0.023, 0.024)
  }
  b.shade(0, 0, 3.98, 1.94, 0.18, 0.76)
  root.add(b.build(), l.build('light'))
  return root
}
const garageLight = {
  sky: 0xfff9e9,
  ground: 0xe5c6b0,
  light: 0xffeed7,
  mist: 0xfff0d9,
  sun: 2.51,
  ambient: 1.98,
}
export function drawVolley(world, { t, cluster }) {
  const v = world.view,
    m = world.towers?.get(t.key)
  if (!m || m.id !== t.gun) return
  const to = aimPoint(world, cluster[0].e),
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
    cluster.map(({ e }) => aimPoint(world, e)),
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
  // Reserve the hit marker for the cannon or passenger when the whole
  // formation fires at the same spot. Combo damage still counts normally.
  if (world.still || v.clock - (world.lastNumber || 0) <= (v.ordnance.busy ? 0.34 : 0.255)) return
  if (world.round && world.round.age <= world.round.shot.impact + 0.62) return
  if (v.ordnance.field.events.some((e) => e.age < 1.16)) return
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

const routeLighting = [null, 'wind', 'lake', 'rust', 'marsh']
const routeBed = [null, 'port', 'lake', 'dunes', 'marsh']
const oldBed = ['dunes', 'wind', 'hive', 'lake', 'marsh', 'forge', 'dunes', 'city']

export class FleetWorld {
  constructor(battle, orbit) {
    this.orbit = orbit
    this.view = new View()
    this.battle = battle
    this.state = battle.s
    this.view.preferences = this.state.tempest.fx
    this.stormFx = new StormFx(this)
    this.rail = group(this.view.scene)
    this.frontier = battle.bell ? null : new FrontierScene(this)
    this.station = battle.bell ? null : new WayStation(this.rail)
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
    this.morph?.destroy()
    this.morph = null
    this.cars.forEach(disposeCar)
    this.cars = this.state.cars.map((c, i, all) => fleetModel(this.rail, this.state, c, carX(all.length, i)))
    this.towers = new Map(this.cars.flatMap((c) => Array.from(c.towers)))
    this.needBuild = false
  }
  theme() {
    if (this.battle.bell) {
      this.tiles ??= []
      this.harbor ??= new Harbor(this)
      if (this.seaLeg !== this.battle) {
        this.seaLeg = this.battle
        this.round = this.box = null
        this.targetScreen.clear()
        this.stormFx.clear()
        this.effects?.single(null)
        this.view.ordnance.clear()
        if (this.battle.bell.boss) this.leviathan ??= new Leviathan(this)
      }
      return
    }
    const to = this.battle.leg?.to
    const realm = Math.floor(to / 8)
    // Weather, enemies and combat modifiers still use the actual leg.
    const route = routeLighting[realm]
    const key = this.cabin
      ? 'room' + this.cabin.room
      : this.page === 'garage' || this.page === 'range'
        ? 'garage'
        : this.battle.ride?.storm?.id === 0 && [2, 4].includes(this.battle.ride.chapter)
          ? 'storm'
          : route || this.battle.region
    const ground = this.infinityStage?.line.active
      ? 'junction'
      : key === 'storm'
        ? key
        : oldBed[to] || routeBed[realm] || key
    // A giant can change the lighting during a delivery. The parallel rail
    // and its escort still belong to the leg.
    const line = bridgeLine(this.battle.leg)
    const sameBridge = (this.bridge?.line ?? null) === line && (!line || this.bridge.lite === this.view.eco)
    const skyline = to !== undefined && key !== 'storm'
    if (
      this.lighting === key &&
      (this.cabin || key === 'garage' || (this.ground === ground && this.skyline === skyline && sameBridge))
    )
      return
    this.lighting = key
    const v = this.view,
      workshop = key === 'garage',
      data = this.cabin?.light || (workshop ? garageLight : routes[key === 'storm' ? 'wind' : key])
    if (
      !workshop &&
      !this.cabin &&
      (this.biome !== key || this.ground !== ground || this.skyline !== skyline || !sameBridge)
    ) {
      this.ground = ground
      this.skyline = skyline
      this.tiles?.forEach(removeScenery)
      this.biome = key
      this.bridge?.dispose()
      this.bridge = line ? new Skybridge(this.rail, line, v.eco) : null
      this.tiles = this.bridge || ground === 'junction' ? [] : corridor(this.rail, ground, 39017, skyline)
      if (key === 'city' && !skyline)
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
  bindInfinity() {
    const b = this.battle
    if (b.infinity) {
      this.infinityStage ??= new InfinityStage(this)
      if (this.infinityWave === b) return
      this.infinityWave = b
      this.tideStage ??= new TideStage(this)
    } else if (this.infinityStage) {
      this.infinityStage.destroy()
      this.infinityStage = this.infinityWave = null
      this.tideStage?.destroy()
      this.tideStage = null
    } else return
    // Wave-local enemy ids start again at zero. Never inherit a previous
    // salvo's target or a projected tap location while the HUD is changing.
    this.targetScreen.clear()
    this.round = null
    this.effects?.single(null)
    this.box = null
  }
  display(page, preview, changed = false, room = 0, run = null) {
    this.bindInfinity()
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
    this.pad.userData.rangeGrid.visible = range
    if (workshop && !this.hall) {
      this.hall = new TextureLoader().load($('#roundhouse').dataset.src)
      this.hall.colorSpace = SRGBColorSpace
    }
    $('#marks').hidden = !arena
    $('#numbers').hidden = !arena && !run
    if (switched) {
      this.round = null
      this.stormFx.clear()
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
      if (workshop) {
        // The renderer spans the whole game. Map just the visible preview
        // rectangle onto the 16:9 painting, with a centred cover crop.
        const bay = $('.fPreview').getBoundingClientRect()
        const ratio = 16 / 9
        const w = Math.max(bay.width, bay.height * ratio, 1)
        const h = w / ratio
        this.hall.repeat.set(v.w / w, v.h / h)
        this.hall.offset.set(
          0.5 - (bay.left + bay.width / 2) / w,
          0.5 - (v.h - bay.bottom + bay.height / 2) / h,
        )
      }
      const aim = $('.fArena.ct-combat .ct-aim')
      this.sight = aim
        ? sightWindow(r, aim.getBoundingClientRect(), $('.ct-drift')?.getBoundingClientRect(), v.w, v.h)
        : null
      v.camera.setViewOffset(v.w, v.h, (v.w - r.width) / 2 - r.left, (v.h - r.height) / 2 - r.top, v.w, v.h)
    }
    const r = this.box,
      f = v.h / (2 * Math.tan(PI / 9)),
      n = this.cars.length
    if (this.range) return this.range.aim(r, f)
    if (workshop) {
      const tall = [...this.model.towers.values()].some((t) => t.id === 'arc')
      const engine = this.model.id === 'engine'
      const y = (engine ? 2.23 : 1.67) + (tall ? 0.36 : 0)
      const a = this.angle + (this.still ? 0 : Math.sin(v.clock * 0.47) * 0.083)
      // Leave room for the rotation controls even when viewing the
      // locomotive end-on on a short phone.
      const span = engine ? 11.35 : 9.4
      const height = engine ? 7.78 : tall ? 7.6 : 6.96
      const d = Math.max(9, f * Math.max(span / r.width, height / r.height))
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
      // Keep the far edge of the route below the top controls for short
      // trains. The giant and the hidden sun have their own full framing.
      // Frame both flanks during a rush. Keep the train's ordinary lenses
      // and any camera the player has already moved.
      const tide = b.tide && (!b.result || b.infinity) && !this.orbit.free && !this.orbit.lens && !engaged
      const horde = tide && b.infinity
      const vista = tide || !b.leg || boss || b.ride?.storm || this.orbit.lens ? 0 : clamp((7 - n) / 4, 0, 1)
      const a = narrow ? 1.14 - 0.22 * scene - 0.31 * vista : 0.347 - 0.19 * scene,
        pitch = horde
          ? narrow
            ? 0.84
            : 0.89
          : tide
            ? narrow
              ? 0.73
              : 0.74
            : narrow
              ? 0.75 - 0.13 * scene - 0.24 * vista
              : 0.61 - 0.15 * scene - 0.245 * vista
      // Keep the yellow train clear of the distance readout as it pulls
      // alongside. Respect the player's camera, motion settings and boss shots.
      const convoy =
        b.freighter && !this.still && !narrow && !boss && !b.siege && !this.orbit.free && !this.orbit.lens
          ? ease(clamp((b.time - arrivalAt) / 2, 0, 1)) * ease(clamp((clearAt - b.time) / 1.45, 0, 1))
          : 0
      const extra = this.station?.coupled || 0
      const length = n + extra
      const side = narrow
        ? Math.max(horde ? 21.6 : 16.6, 10 + length * 1.72)
        : Math.max(25, 7 + length * 5.31)
      const depth = narrow
        ? Math.max(19, 5 + length * 4.42)
        : Math.max(horde ? 18.4 : 13.45, 8.85 + length * 1.2)
      const dist =
        Math.max(18, (side * f) / r.width, (depth * f) / (r.height * (narrow ? 1 : 1.24))) *
        (1 + scene * (narrow ? 0.18 : 0.12) + 0.12 * convoy) *
        (tide && !narrow ? 1.07 + 0.2 * clamp((8 - n) / 5, 0, 1) : 1)
      this.orbit.aim(
        v,
        n,
        0.6 - extra * 2.26,
        1.04 + scene * 1.04 + vista * 1.23 - 0.73 * convoy,
        -0.35 - scene * 2.35 + 1.12 * convoy,
        Math.sin(a) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist,
        Math.cos(a) * Math.cos(pitch) * dist,
      )
      if (b.bell) {
        harborCamera(this, b, r, f)
        return leviathanCamera(this, b, r, f)
      }
      if (b.infinity && b.eclipse) return eclipseCamera(this, b.eclipse, r, f)
      giantCamera(this, b, r, f)
      if (b.tide?.boss && !b.result) breakerCamera(this, b, r, f)
    }
  }
  trainCrew(dt) {
    const b = this.battle,
      call = b.ride?.call
    if (call) {
      this.tow ??= recoveryTruck(this.rail)
      this.tow.root.visible = true
      updateTow(this.tow, call, this, this.still ? 0 : dt)
    } else if (this.tow) this.tow.root.visible = false
    if (onboard(b, 1)) {
      this.drone ??= scout(this.rail)
      const t = this.still ? 0 : this.view.clock
      const { root, rotors } = this.drone
      root.visible = true
      root.position.set(-2 + Math.sin(t * 1.4), 4.18 + Math.cos(t * 2.63) * 0.2, 1.8 + Math.cos(t) * 0.74)
      root.rotation.z = 0.13 * Math.cos(t * 1.4)
      for (const rotor of rotors) rotor.rotation.y = t * 27 * rotor.userData.spin
    } else if (this.drone) this.drone.root.visible = false
  }
  align(dt) {
    const b = this.battle,
      v = this.view
    // Crowd instances have their own pools. A large all-crowd wave never
    // needs an additional id set or a lookup in the ordinary model pool.
    const ids = this.active.size ? (this.foeIds ??= new Set()) : null
    if (ids) {
      ids.clear()
      for (const e of b.enemies) if (ordinaryFoe(e)) ids.add(e.id)
    }
    for (const [id, model] of this.active)
      if (!ids?.has(id)) {
        model.root.visible = false
        model.el.hidden = true
        this.pool.get(model.key).push(model)
        this.active.delete(id)
      }
    this.targetScreen.clear()
    puppet(this, b, dt)
    if (b.tide && (!b.result || b.infinity || b.bell)) {
      this.tideStage ??= new TideStage(this)
      this.tideStage.sync(b, dt, this.targetScreen)
    } else if (this.tideStage) {
      this.tideStage.destroy()
      this.tideStage = null
    }
    this.infinityStage?.sync(b, dt)
    for (const e of b.enemies) {
      if (!ordinaryFoe(e)) continue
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
        }
        m.root.scale.setScalar((m.model ? 0.96 : def.size) * (e.escort ? 0.74 : 1))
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
      if (e.special === 'titan') {
        m.puff = (m.puff || 0) - dt
        animateTitan(
          {
            model: m.model,
            x: e.x,
            z: e.z,
            t: this.still ? 0 : e.age,
            ouch: e.flash,
            windup: e.mark ? e.wait * 2.5 : 0,
            stun: e.exposed,
            puff: m.puff,
          },
          v,
          this.still ? 0 : dt,
        )
        if (m.puff <= 0) m.puff = 0.09
      }
      if (boss && e.mark && !this.still)
        warn(
          v.ordnance,
          m.model?.core?.getWorldPosition(vec()) ?? vec(e.x, e.y, e.z),
          vec(e.goal, 1.3, 0),
          1 - e.wait / 1.6,
          enemyType(e),
        )
      const p = v.project(e.x, e.y, e.z)
      this.targetScreen.set(e.id, p)
      v.stamp(el, e.x, e.y + 1.6 * def.size, e.z)
      // Flanking couriers can enter just outside a portrait camera. Keep
      // the objective readable without moving its model or hit target.
      if (e.courier && !b.voyage?.missed && !el.hidden) {
        el.style.left = clamp(parseFloat(el.style.left), 36, v.w - 36).toFixed(1) + 'px'
      }
      el.firstChild.style.transform = 'scaleX(' + clamp(e.hp / e.max, 0, 1) + ')'
      el.classList.toggle('chosen', b.focus === e.id)
      el.classList.toggle('courier', e.courier && !b.voyage?.missed)
      el.classList.toggle('large', e.kind === 'queen')
      el.classList.toggle('charged', e.mark)
      el.classList.toggle('cold', e.slow > 0)
      el.classList.toggle('hot', e.burn > 0 || e.embers.length > 0)
      const text =
        e.courier && !b.voyage?.missed
          ? '◆ 邮袋'
          : e.special === 'titan'
            ? e.mark
              ? '蓄力 · 主炮打断'
              : e.exposed
                ? '装甲击穿 +18%'
                : '铁脊巨兽'
            : e.warden || e.wing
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
    if (this.still || !dt || this.infinityStage?.line.junction || (b.bell && b.bell.speed < 1)) return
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

  // Only the simulation chooses the victim, the payload and the contact
  // instant. Resuming a shot after inspecting a car must not replay wind-up.
  fireMain(target, restore = false) {
    const shot = (this.chase?.run.battle ?? this.battle).mainRound
    if (!shot || !target || !this.cars[0]?.main) return
    const { k, age } = shot
    this.round = {
      k,
      age,
      shot,
      target: vec().copy(aimPoint(this, target)),
      sounded: restore && age >= shot.wind,
    }
    if (!restore) audio.cannon('wind', k)
    this.effects ??= salvos(this.view)
  }
  hitMain({ k, target, shot, struck }) {
    const v = this.view,
      profile = types[k]
    const center = struck.find((p) => p.e === target)
    if (this.round?.shot === shot) {
      if (center) this.round.target.set(center.x, center.y, center.z)
      this.round.age = shot.age
      salvoAudio(this.round, profile)
    }
    if (!struck.length) return
    v.kick(k === 1 || k === 7 ? 0.227 : 0.142)
    // Secondary victims receive compact flashes. Only one floating
    // number is necessary even if the pulse cleared an entire wave.
    if (this.still) return
    for (const p of struck.slice(0, 9)) {
      if (p === center) continue
      v.wave(p.x, p.y, p.z, profile.beam, 2.36, 0.4, 0.057)
      v.burst(p.x, p.y, p.z, profile.beam, 5)
    }
    const origin = center ?? struck[0]
    const damage = struck.reduce((sum, p) => sum + p.damage, 0)
    if (damage > 0) {
      v.number(
        origin.x,
        origin.y + 1.39,
        origin.z,
        profile.verb + ' ' + compact(Math.round(damage)),
        tint(profile.light),
        true,
      )
      this.lastNumber = v.clock
    }
  }
  drawMain(delta) {
    const v = this.view
    const arm = this.cars[0]?.main
    const shot = (this.chase?.run.battle ?? this.battle).mainRound
    if (shot && shot !== this.round?.shot) this.fireMain(shot.target, true)
    const round = this.round
    if (arm && round) {
      if (shot && shot === round.shot) {
        round.age = shot.age
        if (shot.target.hp > 0) round.target.copy(aimPoint(this, shot.target))
      } else round.age += delta
      if (delta) {
        const launch = !round.sounded && round.age >= round.shot.wind
        salvoAudio(round, types[round.k])
        if (launch) v.kick(0.124)
      }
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
  }
  huntEvent(key, data) {
    this.stormFx.event(key, data, this.chase?.run.battle)
    if (key === 'fire') drawVolley(this, data)
    else if (key === 'salvoHit') this.hitMain(data)
    else if (key === 'volleyHit') hitNumber(this, data)
    else this.chase?.event(key, data)
  }
  event(key, data) {
    if (this.page !== 'fight') return
    if (this.battle.bell) {
      if (key.startsWith('bell')) return bellFlare(this, key, data)
      if (key === 'kill' && data.bellHeart) return
    }
    if (this.battle.infinity) {
      if (this.infinityWave !== this.battle) this.bindInfinity()
      if (key.startsWith('inf') || key.startsWith('eclipse')) {
        this.infinityStage.event(key, data, this.battle)
        return
      }
      if (key === 'kill' && data.eclipse) return
    }
    if (this.battle.tide) {
      this.tideStage?.event(key, data, this.battle)
      if ((key === 'kill' && (data.tide || data.breaker)) || (key === 'impact' && data.e.tide)) return
    }
    this.stormFx.event(key, data, this.battle)
    const v = this.view
    if (key === 'fire') drawVolley(this, data)
    if (key === 'salvoHit') this.hitMain(data)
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
    if (key === 'escortFire') {
      const base = this.cars[Math.floor(this.cars.length / 2)].root.position.x
      for (const side of [-1, 1]) v.ordnance.fire('rocket', vec(base, 3.12, side * 0.91), [data])
      audio.fx('gun-rocket', { gap: 0.35 })
    }
    if (key === 'rupture') {
      v.burst(data.x, 2.5, data.z + 1.6, 0xffba4a, 28)
      v.wave(data.x, 2.4, data.z + 1, 0xffc845, 6, 0.55)
      audio.fx('guard')
    }
    if (key === 'eclipse') {
      v.wave(data.x, data.y, data.z, 0xff5535, 6, 0.79)
      v.burst(data.x, data.y, data.z, 0xff6a30, 24)
      audio.fx('storm')
    }
    if (
      key === 'impact' &&
      (data.e.giant !== undefined || data.e.breaker || data.e.eclipse || data.e.bellHeart || data.e.id === -3)
    ) {
      if (data.source !== 'toxin') {
        v.number(0, 2.84, 0, data.value > 0 ? '−' + compact(Math.round(data.value)) : '抵挡', '#ffcb87', true)
        if (this.state.tempest.fx.shake && !this.still && data.value > 0) harm()
      }
      return
    }
    if (key === 'impact') {
      const e = data.e,
        special = e.kind === 'queen'
      if (special && !this.still) {
        const origin = this.active.get(e.id)?.model?.core?.getWorldPosition(vec()) ?? vec(e.x, e.y, e.z)
        v.ordnance.strike(enemyType(e), origin, vec(e.goal, 1.16, 0))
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
      if (pulse) this.fireMain(data.target)
      else this.cars.forEach((c) => v.wave(c.root.position.x, 0.41, 0, 0x84ffb3, 3, 0.57))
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
      this.bindInfinity()
      this.theme()
      const delta = paused ? 0 : dt * this.state.speed * (this.impact ? 0.37 : 1)
      this.velocity = this.still
        ? 3.5
        : 10 + Math.max(0, 1 - (this.battle.time - this.battle.dashAt) / 0.87) * 19
      const sea = this.battle.bell
      if (sea) this.velocity = sea.speed
      const meters = sea
        ? sea.meters - this.scroll
        : this.station.approach(this.battle, delta, this.velocity, this.still)
      this.rolling = dt ? Math.round((10 * meters) / dt) / 10 : 0
      this.scroll += meters
      v.odometer = this.scroll
      const len = TILE * this.tiles.length
      this.tiles.forEach((tile, i) => {
        if (tile.userData.beacon && !this.still) tile.userData.beacon.rotation.y = this.battle.time * 1.24
        tile.position.x = (((((i - 3) * TILE - this.scroll + len / 2) % len) + len) % len) - len / 2
      })
      if (!sea && delta && !this.still && !this.infinityStage?.line.active) {
        if (!this.battle.leg || this.biome === 'wind') weather(this, delta)
        if (!this.battle.leg) weatherFront(this, delta)
      }
      this.camera()
      if (!sea) this.frontier.update()
      this.harbor?.sync(this.battle, delta)
      this.leviathan?.sync(this.battle, delta)
      this.infinityStage?.line.sync(this.battle)
      this.bridge?.update(this)
      this.trainCrew(delta)
      this.align(delta)
      this.drawMain(delta)
      this.stormFx.draw(this.battle, delta)
      this.badgesUI()
      for (const tower of this.towers.values()) {
        const elapsed = v.clock - tower.last
        tower.kick.position.x = -0.24 * Math.max(0, 1 - elapsed / 0.21)
      }
      const age = formAge(this.battle)
      if (sea || age >= 0) this.morph ??= new MorphRig(this)
      this.morph?.sync({
        time: this.battle.time,
        anchor: sea?.anchor || 0,
        age,
        head: this.state.arena.owned.head,
        quiet: this.still || !v.preferences.cinema,
      })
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
    // Other views animate a shared Color, so the painting is bound only
    // for this garage frame, including after a switch to the firing range.
    if (this.page !== 'garage' || !this.hall.image) return v.draw(dt)
    const sky = v.scene.background
    v.scene.background = this.hall
    try {
      v.draw(dt)
    } finally {
      v.scene.background = sky
    }
  }
  destroy() {
    this.morph?.destroy()
    this.leviathan?.destroy()
    this.harbor?.destroy()
    this.infinityStage?.destroy()
    this.tideStage?.destroy()
    this.hall?.dispose()
    this.chase?.destroy()
    this.stormFx.clear()
    this.giant?.dispose()
    this.cabin?.destroy()
    this.bridge?.dispose()
    this.station?.dispose()
    this.view.destroy()
  }
}
