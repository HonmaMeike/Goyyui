import { gainCharge } from '../cataclysm/overdrive.js'
import { clearAcid } from '../tide/raid.js'
import { sealedHeart } from './heart.js'
import { seas } from './catalog.js'

export const formAge = (b) => {
  const age = b.time - b.drive?.formAt
  return age >= 0 && age < 10 ? age : -1
}
export const roles = {
  engine: '领航 · 加快觉醒充能',
  cargo: '临时客座 · 加快登车',
  hauler: '装甲通道 · 加快登车',
  radar: '预报风浪 · 延长完美变速窗口',
  aegis: '能量护罩 · 驻防时持续补盾',
  medic: '急救站 · 驻防时持续维修',
  reactor: '供电站 · 额外充能',
  forge: '军需站 · 主炮快速装填',
  biolab: '疫病防护 · 加速清除酸蚀',
}
export const fortRole = (id) => roles[id] || '火力点 · 驻防时炮塔加速装填'
export function defend(b, dt) {
  const g = b.bell
  const { cars } = g
  const shield = b.kit.hp * (cars.has('aegis') ? 0.13 : 0.06)
  if (b.shield < shield) b.shield = Math.min(shield, b.shield + (dt * shield) / 7)
  if (cars.has('medic')) b.hp = Math.min(b.kit.hp, b.hp + dt * b.kit.hp * 0.014)
  if (cars.has('biolab')) b.tide.acid = Math.max(0, b.tide.acid - dt * 2)
  if (cars.has('forge')) b.cool.pulse = Math.max(0, b.cool.pulse - dt * 0.42)
  gainCharge(b, dt * (cars.has('reactor') ? 4.3 : 1.9))
  for (const t of b.kit.turrets) {
    const c = b.cannons.get(t.key)
    if (c.reload > 0) c.reload = Math.max(0, c.reload - dt * 0.25)
  }
}
const first = (e, f) => f.hp - e.hp
const live = []
const picked = []
function gather(enemies, extra) {
  live.length = 0
  for (const e of enemies) if (e.hp > 0 && (!extra || extra(e))) live.push(e)
  return live
}
function take(list, n) {
  picked.length = 0
  const end = Math.min(n, list.length)
  for (let i = 0; i < end; i++) picked.push(list[i])
  return picked
}
// Transformations reuse the existing awakening, its single capacitor and
// signature strike. Combat effects after the strike are exclusive to this sea.
export function stepForm(b) {
  const age = formAge(b)
  if (age < 0) return
  const g = b.bell,
    d = b.drive
  const k = b.s.arena.owned.head
  if (k === 0) d.rapid = Math.max(d.rapid, 0.16)
  if (k === 1) d.mirror = Math.max(d.mirror, 0.16)
  if (age < 0.9 || age < g.formNext || sealedHeart(g.boss)) return
  const pack = gather(b.enemies)
  const hit = (e, p, kind = 'awaken') => b.hurt(e, b.kit.dps * p, kind, { person: b.s.cars[0].work })
  let targets = picked
  picked.length = 0
  if (!pack.length && k !== 6) return
  g.formNext = age + (k === 5 ? 1.25 : 2.2)
  switch (k) {
    case 0:
      for (const c of b.cannons.values()) c.reload = 0
      break
    case 1:
      b.shield = Math.max(b.shield, b.kit.hp * 0.12)
      break
    case 2:
      targets = take(pack.sort(first), 4)
      for (const e of targets) {
        e.exposed = 2.4
        hit(e, 0.39, 'rail')
      }
      break
    case 3:
      targets = take(pack, 14)
      for (const e of targets) {
        const shatter = e.slow > 0
        e.slow = 2.7
        hit(e, shatter ? 0.41 : 0.12, 'frost')
      }
      break
    case 4:
      targets = take(pack, 18)
      for (const e of targets) e.embers.push({ time: 2, rate: b.kit.dps * 0.16, person: b.s.cars[0].work })
      break
    case 5:
      targets = take(
        pack.sort((e, f) => Number(f.kind === 'wingbeast') - Number(e.kind === 'wingbeast')),
        6,
      )
      for (const e of targets) hit(e, 0.22, 'swarm')
      break
    case 6:
      clearAcid(b)
      b.hp = Math.min(b.kit.hp, b.hp + b.kit.hp * 0.054)
      break
    case 7:
      targets = take(pack.sort(first), 1)
      targets[0].exposed = 2.8
      hit(targets[0], 0.84, 'orbit')
      break
  }
  b.notify('bellForm', { k, targets: targets.slice() })
}
export function shore(b, dt) {
  const g = b.bell
  g.gunFlash = Math.max(0, g.gunFlash - dt * 1.5)
  if (g.leg < 4 || b.time < g.shoreAt || sealedHeart(g.boss)) return
  live.length = 0
  for (const foe of b.enemies) if (foe.hp > 0 && foe.age > 0.25) live.push(foe)
  const targets = live.sort(first)
  if (!targets.length) return
  const gun = g.route === 'gun'
  const e = targets[0]
  g.gunFlash = 1
  g.gunX = e.x
  g.gunY = e.y
  g.gunZ = e.z
  g.shoreAt = b.time + (gun ? 6.5 : 7.5)
  g.calls++
  const power = seas[b.checkpoint.level - 1].shore
  for (const v of targets) {
    if (gun) {
      const dist = Math.hypot(v.x - e.x, v.z - e.z)
      if (dist < 9) {
        v.exposed = Math.max(v.exposed, 2)
        b.hurt(v, power * (v.bellHeart ? 1.05 : 0.86), 'shore')
      }
    } else {
      v.slow = Math.max(v.slow, 4)
      v.exposed = Math.max(v.exposed, 4)
    }
  }
  b.notify('bellShore', { e, gun, targets: targets.slice() })
}
