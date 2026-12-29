import {
  Color,
  Float32BufferAttribute,
  BufferGeometry,
  PointsMaterial,
  Points,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from 'three'
import { random } from '../scene.js'
import { landscapes } from './switchTerrain.js'

const ink = new Color()

// Rain and blowing snow reuse the world's weather buffer. Hot ash, pollen
// and inverted starfields use a single depth-tested point cloud.
const drift = {
  lava: [0xffa42c, 5.4, 3.3, 220],
  rot: [0xd3ff63, 1.06, 2.8, 130],
  abyss: [0xf9bcff, 2.28, 2.1, 240],
  city: [0xffd07f, -1.31, 1.8, 90],
}
export class Air {
  constructor(world) {
    this.world = world
    const r = random(25973)
    this.origin = Float32Array.from({ length: 720 }, () => r())
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.origin, 3))
    const dots = new Points(
      geometry,
      new PointsMaterial({ size: 0.112, transparent: true, depthWrite: false }),
    )
    dots.frustumCulled = dots.visible = false
    world.rail.add(dots)
    this.dots = dots
    // A long formation viewed from above can see past the outer scenery.
    // Fill those distant pixels after the opaque geometry has written depth.
    const horizon = new Mesh(new PlaneGeometry(1400, 1400), new MeshBasicMaterial())
    horizon.rotation.x = -Math.PI / 2
    horizon.position.y = -0.04
    horizon.renderOrder = 2
    world.rail.add(horizon)
    this.horizon = horizon
  }
  sync(from, to, amount, time, junction) {
    const { world: w, dots } = this
    const { view: v, frontier: f } = w
    const { scene, key, ambient } = v
    const { dome, stars } = f.sky
    const a = landscapes[from] || landscapes.yard,
      b = landscapes[to] || landscapes.yard
    function tint(out, k) {
      out.set(a[k]).lerp(ink.set(b[k]), amount)
    }
    const fx = !w.still && v.preferences?.sparks !== false
    const id = amount > 0.5 ? to : from
    const lite = v.eco || v.quality < 0.8
    const opacity = (junction ? 0.38 + 0.62 * amount : 1) * (w.battle.eclipse ? 0.52 : 1)
    const u = dome.material.uniforms
    this.horizon.material.color.set(a.ground[2]).lerp(ink.set(b.ground[2]), amount)
    tint(scene.fog.color, 'mist')
    scene.background.copy(scene.fog.color)
    scene.fog.density = Math.min(0.018, 0.36 / Math.max(10, v.camera.position.length()))
    u.uLow.value.copy(scene.fog.color)
    tint(u.uHigh.value, 'zenith')
    u.uLight.value.set(1, 0.096, -0.26).normalize()
    u.uNight.value = id === 'abyss' ? 1 : 0.26
    u.uCloud.value = id === 'storm' ? 0.93 : 0.19
    dome.position.copy(v.camera.position)
    stars.position.copy(v.camera.position)
    stars.visible = id === 'abyss' && !lite
    stars.material.opacity = 0.9
    tint(key.color, 'key')
    key.position.set(-13, 24, 16)
    key.intensity = 2.65
    tint(ambient.color, 'sky')
    tint(ambient.groundColor, 'bounce')
    ambient.intensity = 1.99
    f.beams(w.cars[0].root.position.x, junction ? 0 : 0.57)
    const rain = f.squall,
      storm = id === 'storm'
    rain.visible = fx && (storm || id === 'ice')
    if (rain.visible) {
      const u = rain.material.uniforms
      u.uPower.value = opacity * (storm ? 1 : 1.31)
      u.uMode.value = storm ? 0 : 1
      u.uTint.value.set(storm ? 0xbce6ff : 0xffffff).convertLinearToSRGB()
      u.uTime.value = time
      rain.geometry.setDrawRange(0, (lite ? 356 : 960) * 6)
    }
    const phase = time % 4.9
    f.bolt.visible = fx && storm && phase > 2.63 && phase < 2.97 && !w.battle.eclipse
    if (f.bolt.visible) {
      f.bolt.position.set(6 * Math.cos(Math.floor(time / 4.9) * 2.8), 0, -12.75)
      if (!lite && v.preferences?.cinema !== false) key.intensity += Math.sin((phase - 2.63) * 9.24) * 0.92
    }
    dots.visible = fx && !!drift[id]
    if (!dots.visible) return
    const [rgb, speed, size, n] = drift[id]
    const count = lite ? Math.floor(n * 0.42) : n
    dots.material.color.set(rgb)
    dots.material.opacity = opacity * 0.8
    dots.material.size = size * 0.065
    dots.geometry.setDrawRange(0, count)
    const p = dots.geometry.attributes.position,
      o = this.origin
    for (let i = 0; i < count; i++) {
      const x = o[3 * i],
        y = o[3 * i + 1],
        z = o[3 * i + 2]
      p.setXYZ(
        i,
        ((((x * 52 - time * (4.6 + z * 5.9)) % 52) + 52) % 52) - 26,
        (((y * 12 + time * speed) % 12) + 12) % 12,
        (z - 0.5) * 28 + Math.sin(y * 6 + time),
      )
    }
    p.needsUpdate = true
  }
  destroy() {
    for (const layer of [this.dots, this.horizon]) {
      layer.geometry.dispose()
      layer.material.dispose()
      layer.removeFromParent()
    }
  }
}
