import * as T from 'three'
import { pivot } from '../tide/breakerRig.js'
import { Signals } from './harborSignals.js'
import { Quay, cabinLights } from './harborQuay.js'
import { Pools, pair, atmosphere, clamp, enamel, lerp, smoothstep } from './harborLight.js'
import { tidalBay, rain, Wash, fogBank } from './harborSea.js'
import { trestle, shoreline } from './harborWorks.js'

const { max, min, sin, cos } = Math
const dusk = new T.Color(0x977ba4),
  peach = new T.Color(0xf79b81)
const ice = new T.Color(0xeee7ff),
  gold = new T.Color(0xffd69d)
const wrap = (n, span) => n - span * Math.round(n / span)

// Move the horizon down for the open-water approach, then lift the camera
// to see both flanks and all the gangways as the engine brakes alongside.
export function harborCamera(world, battle, rect, f) {
  const { orbit, cars, still, view } = world
  const bell = battle.bell
  if (orbit.free || orbit.lens || !rect.width || !rect.height) return
  const { width, height } = rect
  const tall = width < height * 1.08
  const n = cars.length,
    pose = orbit.pose
  const moving = !still && view.preferences?.cinema !== false
  const intro = moving && bell.leg === 1 ? 1 - smoothstep(bell.age, 1.1, 5.1) : 0
  const dock =
    bell.leg === 3
      ? moving
        ? bell.leaving
          ? 1 - smoothstep(bell.departAge, 0.71, 2.46)
          : smoothstep(bell.age, 0.23, 2.4)
        : 1
      : 0
  const yaw = tall ? 1.13 + 0.04 * intro - 0.052 * dock : 0.4 + 0.195 * intro - 0.14 * dock
  const base = tall ? (bell.leg === 2 ? 0.254 : 0.37 - 0.203 * intro) : 0.223 - 0.095 * intro
  // After the establishing shot, reveal the swimmers on the far flank.
  // Hold the low angle while the player compares the two shore circuits.
  const sweep =
    bell.leg === 3 || bell.leg === 5
      ? 0
      : !moving
        ? 1
        : bell.leg === 2
          ? smoothstep(bell.age, 12.8, 16.68)
          : smoothstep(bell.age, 3.54, 7.61)
  const pitch = lerp(lerp(base, tall ? 0.56 : 0.49, sweep), tall ? 0.76 : 0.64, dock)
  const span = max(5.23 * n + 3.7, 20 + 5 * dock)
  const h = tall ? max(18 + 5 * dock, n * 4.02 + 3) : 11 + 0.54 * n + dock * 6 + sweep * 2.91
  const x = 0.71 - (tall ? 0.27 : 0) * dock
  const y = lerp(2.44 - 0.97 * sweep, tall ? -0.96 - 0.72 * max(0, n - 4) : 1.53, dock)
  const z = -0.75 + 0.91 * sweep - (tall ? 2.68 : 3) * dock
  let distance = max(15, f * max((tall ? max(13, n * 2.18 + 6) : span) / width, h / height))

  // The fFocus rectangle may be substantially smaller than the canvas,
  // particularly in split screen. Fit the neutral pose first, then let the
  // player's tilt, azimuth and zoom move freely through it.
  // Leave the locomotive above the whistle and departure controls.
  const bottom = lerp(0.431, tall ? clamp(0.5 - 105 / height, 0.25, 0.416) : 0.397, dock)
  const extent = 2.325 * (n - 1) + 2.91
  for (const side of pair) {
    const px = side * extent - x
    for (const edge of pair) {
      const pz = edge * 1.56 - z
      const along = px * sin(yaw) + pz * cos(yaw)
      const across = Math.abs(px * cos(yaw) - pz * sin(yaw))
      for (const py of [-y, 3.76 - y]) {
        const up = py * cos(pitch) - along * sin(pitch)
        const depth = py * sin(pitch) + along * cos(pitch)
        distance = max(
          distance,
          depth + f * max(across / (width * 0.47), Math.abs(up) / (height * (up < 0 ? bottom : 0.431))),
        )
      }
    }
  }
  const d = max(12, distance * pose.zoom)
  const a = yaw + pose.yaw,
    e = clamp(pitch + pose.tilt, 0.094, 1.34)
  view.aim(x, y, z, sin(a) * cos(e) * d, sin(e) * d, cos(a) * cos(e) * d)
}

export class Harbor {
  constructor(world) {
    this.world = world
    const { view: v } = world
    this.saved = {
      background: v.scene.background.clone(),
      fog: v.scene.fog.clone(),
      position: v.key.position.clone(),
      key: v.key.color.clone(),
      sun: v.key.intensity,
      sky: v.ambient.color.clone(),
      ground: v.ambient.groundColor.clone(),
      ambient: v.ambient.intensity,
    }
    this.build()
  }
  build() {
    const { view: v, rail } = this.world
    const root = (this.root = pivot(rail))
    const lite = (this.lite = !!(v.eco || v.powerSave))
    const u = (this.u = atmosphere())
    const material = (this.material = enamel(u))
    this.bulbs = new Pools(root)
    this.shade = new Pools(root, true)
    this.sky = tidalBay(root, u, lite)
    this.rain = rain(root, u)
    this.lamps = cabinLights(root, material, lite)
    this.wash = new Wash(root, u, lite)
    this.signals = new Signals(root, material, lite)
    this.row = trestle(root, material, lite)
    this.city = shoreline(root, material, lite)
    if (!lite) fogBank(this.city, u)
  }
  // Drive every animation from simulation time, including zero-delta redraws.
  sync(b, dt) {
    const { view: v, still } = this.world
    const g = b.bell,
      { leg, meters } = g
    if (this.lite !== !!(v.eco || v.powerSave)) {
      // A player can change power mode in the middle of a rescue.
      const moor = this.dock?.moor
      this.release()
      this.build()
      this.moor = moor
    }
    const u = this.u
    const t = still ? 0 : b.time
    const calm = g.boss?.dead ? smoothstep(g.boss.fall ?? 0, 0.08, 2.31) : 0
    const storm = leg === 1 ? 1 : leg === 2 ? 0.41 : leg === 5 ? 0.67 * (1 - calm) : 0.04
    const dawn =
      leg === 1 ? 0.08 : leg === 2 ? 0.26 : leg === 3 ? 0.56 : leg === 4 ? 0.92 : 0.29 + 0.71 * calm
    u.vapour.value = leg === 2 ? 0.79 - 0.32 * smoothstep(t, 8, 20) : leg === 4 ? 0.17 : 0.32
    const tall = this.world.narrow ?? v.camera.aspect < 0.92
    const yaw = tall ? -1.07 : -0.209
    u.sun.value.set(sin(yaw), 0.066 + 0.023 * dawn, -cos(yaw)).normalize()
    const period = (t + 6.25) % 6.9
    const cinema = !still && v.preferences?.cinema !== false && v.preferences?.sparks !== false
    u.flash.value =
      leg === 1 && cinema ? smoothstep(period, 0, 0.105) * (1 - smoothstep(period, 0.105, 0.55)) : 0
    u.time.value = t
    u.travel.value = meters
    u.squall.value = storm
    u.dawn.value = dawn
    u.mist.value.copy(dusk).lerp(peach, dawn)
    v.scene.fog.color.copy(u.mist.value)
    v.scene.background.copy(u.mist.value)
    v.scene.fog.density = min(0.012, 0.265 / max(10, v.camera.position.length()))
    v.key.position.set(-12, 22, 13)
    v.key.color.copy(ice).lerp(gold, dawn)
    v.key.intensity = 2.65 + 1.13 * u.flash.value
    v.ambient.color.set(0xffecf5)
    v.ambient.groundColor.set(0xffaca2)
    v.ambient.intensity = 2.21
    this.sky.position.copy(v.camera.position)
    const motion = !still && v.preferences?.sparks !== false
    const low = this.lite || v.quality < 0.8
    this.rain.visible = motion && storm > 0.1
    this.rain.geometry.setDrawRange(0, (low ? 515 : 1650) * 6)
    this.wash.sync(b, t, motion, low)
    this.row(v.camera, meters)
    const drift = leg === 5 ? meters * 0.029 : meters * 0.174
    const bearing = tall ? 1.055 : 0.191
    const offset = 12 - drift
    this.city.position.set(offset * cos(bearing), 0, -offset * sin(bearing) - (leg === 1 ? 12 : 0))
    this.city.rotation.y = bearing
    u.coastline.value.set(cos(bearing), sin(bearing), this.city.position.x, this.city.position.z)
    const { bulbs, shade } = this
    if (leg === 3) {
      const dock = (this.dock ??= new Quay(this.root, this.material, u, this.world.cars, this.lite))
      dock.root.visible = true
      dock.moor ??= this.moor
      dock.sync(g, t, bulbs, shade, still, v.camera.position)
      u.quay.value.set(dock.root.position.x, dock.half, 1)
    } else {
      if (this.dock) this.dock.root.visible = false
      u.quay.value.z = 0
    }
    for (const c of this.world.cars) shade.add(c.root.position.x, 0.195, 0, 7.7, 4.7, 0.009, 0.006, 0.016)
    for (let i = -7; i <= 7; i++) {
      const x = i * 7.2 - wrap(meters, 7.2)
      for (const s of pair) bulbs.add(x, 0.31, s * 2.47, 2.39, 0.73)
    }
    this.lamps(this.world.cars, g, t, still, bulbs)
    this.signals.sync(g, t, tall, still, bulbs, u, b.enemies, v.camera.position)
    bulbs.draw()
    shade.draw()
  }
  destroy() {
    const { key, ambient, scene } = this.world.view,
      s = this.saved
    scene.background.copy(s.background)
    scene.fog.color.copy(s.fog.color)
    scene.fog.density = s.fog.density
    key.position.copy(s.position)
    key.color.copy(s.key)
    key.intensity = s.sun
    ambient.color.copy(s.sky)
    ambient.groundColor.copy(s.ground)
    ambient.intensity = s.ambient
    this.release()
  }
  release() {
    const resources = new Set([this.u.weather.value])
    this.root.removeFromParent()
    this.root.traverse((m) => {
      if (m.geometry) resources.add(m.geometry)
      if (m.material) resources.add(m.material)
      if (m.isInstancedMesh) resources.add(m)
    })
    for (const resource of resources) resource.dispose()
    this.dock = null
  }
}
