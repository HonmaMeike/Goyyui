import { MathUtils, Vector3 } from 'three'
import { forgeEclipse } from './eclipseModel.js'
import { EclipseFx } from './eclipseFx.js'
import { bossId } from './bosses.js'
import { forgeBoss } from './bossModels.js'
import { animateBranch } from './bossRig.js'
import { BossFx } from './bossFx.js'
import { BossSound } from './bossSound.js'

const { sin, cos, PI, max, min } = Math
const ease = (n) => MathUtils.smoothstep(n, 0, 1)
const closed = [0.24, 0.11, -0.02, -0.14]
const spread = [0.55, 0.19, -0.19, -0.57]
const vec = () => new Vector3()

export class EclipseArt {
  sound = new BossSound()
  core = vec()
  nozzles = [vec(), vec()]
  bombs = Array.from({ length: 6 }, vec)
  constructor(world) {
    this.world = world
  }
  event(key, data, b) {
    if (!b?.eclipse || (this.boss && b.eclipse !== this.boss)) return
    if (b.infinitePhase !== 'pause' && key.startsWith('eclipse')) this.sound.event(key, data, b.eclipse)
    if (key === 'eclipseFire' || key === 'eclipseStop')
      this.release = { type: key === 'eclipseStop' ? 'stop' : data.type, cast: data.type, age: 0 }
    if (key === 'eclipseBreak') this.release = { type: 'break', age: 0 }
    if (key === 'eclipseDeath') this.release = null
  }
  sync(b, dt) {
    const g = b.eclipse
    if (!dt && b.infinitePhase === 'pause') this.sound.stop()
    if (!g) {
      if (this.model) this.destroy()
      return
    }
    const { view: v, rail, still } = this.world
    const lite = !!(v.eco || v.powerSave || ((v.detail === 'auto' || v.detail === 'lite') && min(v.w, v.h) <= 540))
    if (this.model && (this.boss !== g || this.lite !== lite)) {
      const release = this.boss === g ? this.release : null
      this.destroy()
      this.release = release
    }
    if (!this.model) {
      this.boss = g
      this.lite = lite
      const id = bossId(g.boss)
      const parent = rail || v.scene
      this.model = id === 'eclipse' ? forgeEclipse(parent, lite) : forgeBoss(parent, lite, id)
      this.fx = id === 'eclipse' ? new EclipseFx(parent, lite) : new BossFx(parent, lite)
      this.drive = g.phase === 2 ? 1 : 0
      this.spin = g.age * 0.24
    }
    this.enemies = b.enemies
    if (g.dead || (this.release && (this.release.age += dt) >= 1.25)) this.release = null
    const m = this.model,
      { e, age, dead } = g
    const fall = dead ? g.fall : 0
    const t = still ? 0 : age + fall
    const attack = dead ? null : g.attack
    const charge = attack ? MathUtils.clamp(1 - attack.left / attack.duration, 0, 1) : 0
    if (g.phase === 2) this.drive = min(1, this.drive + 1.45 * dt)
    const rage = this.drive
    const folded = still || v.preferences?.cinema === false ? 0 : 1 - ease((age - 0.22) / 1.08)
    const stun = ease((g.stun || 0) / 0.47)
    const recoil = !still && this.release ? 1 - ease(this.release.age / 0.51) : 0
    if (m.motion) return animateBranch(this, g, t, charge, folded, stun, recoil, fall)
    const open = attack ? charge : recoil
    const drop = ease((fall - 0.41) / 1.12)
    const shake = still ? 0 : (stun * 0.035 + (dead ? 0.09 : 0)) * sin(t * 37)
    m.root.position.set(e.x, e.y, e.z)
    m.body.position.set(
      shake,
      0.16 * sin(t * 2.2) + folded * 2.16 - 0.49 * stun - drop * 6,
      -folded * 9 - recoil * 0.86,
    )
    m.body.rotation.set(
      -0.25 + 0.27 * stun + drop * 0.49 - recoil * 0.16,
      0.049 * sin(t * 1.63),
      shake + 0.031 * sin(t * 2.14) + drop * 1.1,
    )
    m.body.scale.setScalar(max(0.001, 1 - ease((fall - 0.8) / 0.58)))
    if (!still) this.spin += dt * (0.24 + rage * 0.34 + charge ** 2 * 2.3 + drop * 6)
    m.iris.rotation.z = -this.spin * 4
    m.corona.rotation.z = this.spin + folded * 1.55
    m.corona.scale.setScalar(1 + rage * 0.08 + 0.1 * open - folded * 0.66 + drop)
    m.rays.scale.setScalar(0.68 + 0.32 * ease(rage))
    m.rays.rotation.z = -1.6 * this.spin
    for (let j = 0; j < 2; j++) {
      const { s, joint, claw, face, blades } = m.wings[j]
      const burst = still ? 0 : max(0, fall - 0.11 - j * 0.17)
      joint.position.set(s * (2.65 + burst * 3), 0.46 + burst * (3 - 9 * burst), -1.53 + 2 * burst)
      joint.rotation.set(
        -1.61 * burst,
        s * (0.08 + folded * 1.13 - open * 0.15),
        s * (0.065 * sin(2.2 * t) - stun * 0.41 - burst * 2.18),
      )
      face.position.set(
        s * (0.07 + rage * 0.16 + open * 0.44 + 1.91 * burst),
        open * 0.13 + burst,
        0.05 * sin(t * 2.2),
      )
      face.rotation.z = s * (open * 0.12 + burst * 2)
      claw.rotation.set(
        0.13 + 0.1 * sin(2.4 * t) - 0.34 * open + 0.5 * recoil,
        -s * open * 0.26,
        s * (-0.18 + 0.19 * rage + open * 0.44),
      )
      for (let i = 0; i < blades.length; i++) {
        const n = blades[i]
        const fly = max(0, burst - i * 0.084)
        const flap = sin(2.14 * t - i * 0.51) * 0.073
        const angle = spread[i] * (1 + 0.17 * open + 0.16 * rage) + flap
        n.rotation.set(
          fly * (2 + i),
          s * (0.12 * sin(2 * t - i * 0.67) + fly * 3),
          s * (angle * (1 - folded) + closed[i] * folded + fly * i),
        )
        n.position.x = s * fly * (2 + i)
      }
    }
    m.root.updateWorldMatrix(true, true)
    this.core.set(0, 0, 0.78).applyMatrix4(m.body.matrixWorld)
    for (let j = 0; j < 2; j++) this.nozzles[j].setFromMatrixPosition(m.wings[j].muzzle.matrixWorld)
    const blink = min(0.34, (e.flash || 0) * 2)
    const fire = 0.13 + 0.1 * cos(t * 3) + 0.44 * rage + 0.58 * charge + drop
    for (const level of m.levels) level.set(fire, blink * 0.49, rage)
    m.levels[0].y = blink
    if (!rage) m.levels[m.nodes.indexOf(m.rays)].z = -1
    for (const mine of m.mines) m.levels[m.nodes.indexOf(mine)].z = -1
    m.mesh.visible = fall < 1.38
    this.fx.draw(this, g, t, charge)
  }
  destroy() {
    this.sound.stop()
    if (!this.model) return
    const { root, mesh } = this.model
    root.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.uniforms.dust.value.dispose()
    mesh.material.dispose()
    this.fx.destroy()
    this.fx = this.model = this.release = this.boss = this.enemies = null
  }
}
