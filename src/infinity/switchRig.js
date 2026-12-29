import { Batch, PI, group } from '../scene.js'
import { pack, release, sides } from './switchTerrain.js'

const black = 0x18273b,
  navy = 0x24537c,
  silver = 0xa4c8d5,
  gold = 0xf8aa46
const sparks = 0xff6830,
  ice = 0x62fbff

// Put the accelerator on the actual recoil slide so even the rotary and
// triple barrels carry their coils through every elevation and yaw.
function accelerator(b, l, arm, level) {
  const radius = arm.index === 3 ? 1.01 : arm.index === 5 ? 0.88 : 0.63
  const x0 = arm.tip.position.x - 0.45
  for (let k = 0; k < level; k++) {
    const x = x0 - k * 0.382
    for (let j = 0; j < 10; j++) {
      const a = (j * PI) / 5,
        y = Math.cos(a) * radius,
        z = Math.sin(a) * radius
      b.box(k % 2 ? black : gold, x, y, z, 0.267, 0.165, radius * 0.662, 0, 0, a)
      l.box(k === 2 ? 0xfff189 : sparks, x, y * 1.073, z * 1.073, 0.108, 0.108, radius * 0.671, 0, 0, a)
    }
  }
  for (const s of sides) b.box(navy, x0 - level * 0.191, 0, s * radius, level * 0.382 + 0.43, 0.26, 0.17)
}

function flank(b, l, s, level) {
  for (let i = 0; i < level; i++) {
    const x = 0.07 + [0, 1.27, -1.27][i]
    const z = s * (i === 0 ? 1.87 : 1.76)
    b.box(black, x, 1.32, z - s * 0.24, 1.26, 0.94, 0.55, 0, 0, -0.2 * s)
    b.box(silver, x, 1.35, z, 1.22, 0.91, 0.26, 0, 0, -0.2 * s)
    b.box(navy, x, 1.36, z + s * 0.1, 1.12, 0.77, 0.22, 0, 0, -0.2 * s)
    b.box(gold, x, 1.86, z - 0.121 * s, 1.17, 0.143, 0.49)
    for (const a of sides) l.bar(ice, x + 0.36 * a, 1.59, z + 0.232 * s, x, 1.24, z + 0.32 * s, 0.116)
  }
}

function turbine(b, l, f, s, level) {
  const z = s * 1.82,
    y = 2.5,
    x = -2.36
  b.box(black, x + 0.74, y, z - s * 0.58, 1.85, 0.43, 1.29)
  b.cyl(navy, x + 0.45, y, z, 0.47, 0.34, 1.68, 9, PI / 2)
  b.cyl(gold, x - 0.21, y, z, 0.48, 0.54, 0.27, 9, PI / 2)
  b.cyl(black, x - 0.53, y, z, 0.39, 0.42, 0.39, 9, PI / 2)
  l.cyl(ice, x - 0.76, y, z, 0.32, 0.32, 0.13, 9, PI / 2)
  for (let i = 0; i < level; i++) {
    l.cyl(ice, x + 0.034 + i * 0.34, y, z, 0.49, 0.48, 0.141, 9, PI / 2)
    b.box(navy, x + 0.28 * i, y + 0.43, z, 0.23, 0.91, 0.17, 0.47)
    l.box(ice, x + 0.28 * i - 0.13, y + 0.72, z + s * 0.079, 0.139, 0.33, 0.065, 0.47)
  }
  f.tube(0x2a99ff, 0, y, z, -0.99 - level * 0.5, y, z, 0.29, 0.013, 8)
  f.tube(ice, 0, y, z, -0.77 - level * 0.39, y, z, 0.325, 0.01, 8)
}

export class SwitchRig {
  mounts = []
  sync(world, b, clock) {
    const { coil = 0, armor = 0, drive = 0 } = b.checkpoint.fate?.mods || {}
    const id = coil + 4 * armor + 16 * drive
    const cars = world.cars
    if (this.id !== id || this.cars !== cars) {
      this.destroy()
      this.cars = cars
      this.id = id
      if (id)
        for (const car of cars) {
          const { root, main } = car
          if (coil && main) {
            const paint = new Batch(),
              lights = new Batch()
            const mount = group(main.slide)
            accelerator(paint, lights, main, coil)
            pack(mount, paint, lights)
            this.mounts.push(mount)
          }
          if (!armor && !(main && drive)) continue
          const solid = new Batch(),
            glow = new Batch(),
            fire = new Batch(),
            mount = group(root)
          for (const s of sides) {
            if (armor) flank(solid, glow, s, armor)
            if (main && drive) turbine(solid, glow, fire, s, drive)
          }
          pack(mount, solid, glow)
          if (fire.p.length) {
            this.flame = fire.build('light')
            this.flame.position.x = -3.12
            mount.add(this.flame)
          }
          this.mounts.push(mount)
        }
    }
    if (this.flame) {
      this.flame.visible = !world.still && world.view.preferences?.sparks !== false
      this.flame.scale.x = 0.95 + 0.14 * Math.sin(clock * 24)
    }
  }
  destroy() {
    for (const mount of this.mounts) release(mount)
    this.mounts.length = 0
    this.flame = this.cars = null
  }
}
