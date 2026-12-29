// Mechanics exclusive to the six branch encounters. Everything here runs
// on battle time, including hazards that outlive their original attack.
import { extraRate } from '../cataclysm/overdrive.js'
import { rapidRate } from '../crewSupport.js'
import { carX } from '../fleetBattle.js'

export const branchAttacks = {
  lava: ['熔岩喷流', '持续灼烧轨道，抢修可灭火', 3.05, 53],
  rupture: ['裂轨重炮', '炸断轨枕，抢修延后 3 秒', 3.45, 110],
  freeze: ['极寒吐息', '冻结一节车厢，暂停装填', 3.1, 67],
  wall: ['冰墙突刺', '立起冰墙，主炮与火焰可速破', 3.3, 69],
  storm: ['万钧雷暴', '雷击车顶，炮塔装填减速', 3.2, 85],
  emp: ['磁极倒转', '解除集火，打断连续射击', 2.85, 74],
  devour: ['群巢吞噬', '吞噬存活的飞翼恢复生命', 3.6, 48],
  blight: ['腐毒孢潮', '酸液削弱再生，抢修可清除', 2.9, 91],
  gravity: ['引力场', '未集火时攻击减弱，主炮可穿透', 3.05, 68],
  rift: ['空间裂隙', '撕裂车体，吸收觉醒能量', 3.45, 104],
  sabre: ['残月斩', '横斩装甲，削去一半护盾', 2.95, 80],
  eclipseWing: ['黑翼裁决', '暗羽封锁全车，炮塔暂缓装填', 3.45, 99],
  midnight: ['终夜降临', '重创全车，优先用主炮打断', 3.8, 149],
}
const cycle = {
  furnace: ['lava', 'rupture'],
  leviathan: ['freeze', 'wall'],
  thunder: ['storm', 'emp'],
  decay: ['devour', 'blight'],
  whale: ['gravity', 'rift'],
  night: ['sabre', 'eclipseWing', 'midnight'],
}

// Never create more killable enemies than the wave's ordinary split budget.
// Swallowed or recalled fliers leave the tally without a kill or a detonation.
function brood(b) {
  const { tide: t, enemies } = b
  const count = enemies.filter((e) => e.brood && e.hp > 0).length
  for (let i = count; i < 4 && t.extra < t.extraLimit; i++) {
    const hp = Math.ceil(Math.max(16 * t.pressure, b.kit.dps * 0.37))
    const x = (i % 2 ? -1 : 1) * (i < 2 ? 2 : 5)
    enemies.push({
      brood: true,
      tide: true,
      id: ++b.index,
      kind: 'wingbeast',
      region: 'rust',
      x,
      y: 2.8,
      z: -6.8,
      side: -1,
      goal: x,
      size: 1.04,
      hp,
      max: hp,
      traits: [],
      age: 0,
      wait: 2.8,
      variance: 1,
      mark: false,
      flash: 0,
      slow: 0,
      exposed: 0,
      embers: [],
      burn: 0,
      flame: 0,
      rage: 0,
    })
    t.spawned++
    t.total++
    t.extra++
  }
}
function recall(b, origins) {
  for (const e of b.enemies) {
    if (!e.brood || e.hp <= 0) continue
    if (b.focus === e.id) b.focus = -1
    origins?.push({ x: e.x, y: e.y, z: e.z })
    e.hp = 0
    b.tide.total--
    b.tide.spawned--
    b.tide.extra--
  }
}

export function branchAim(b) {
  const g = b.eclipse
  const moves = cycle[g.boss]
  const type = moves[g.boss === 'night' ? g.phase - 1 : g.turn % moves.length]
  if (type === 'devour') brood(b)
  if (type === 'freeze') {
    // Use a real staffed carriage nearest the centre of the boss camera.
    const cars = b.s.cars
    let distance = Infinity
    g.frozenKeys = []
    for (const t of b.kit.turrets) {
      const i = cars.findIndex((c) => c.id === t.car)
      const x = carX(cars.length, i)
      if (Math.abs(x) < distance) {
        distance = Math.abs(x)
        g.iceX = x
        g.frozenKeys = []
      }
      if (x === g.iceX) g.frozenKeys.push(t.key)
    }
  }
  return type
}
export function branchFire(b, type, damage) {
  const g = b.eclipse
  switch (type) {
    case 'lava':
      g.heat = 3
      g.nextBurn = g.age + 0.75
      g.burnHit = damage * 0.21
      break
    case 'rupture':
      b.cool.repair += 3
      break
    case 'freeze':
      g.frozen = 2.65
      break
    case 'wall':
      g.wall = g.wallMax = Math.ceil(Math.min(g.e.max * 0.06, b.kit.dps * 1.75))
      g.thaw = g.age + 4.5
      break
    case 'storm':
      g.jam = 4.5
      b.tide.jammed = 1
      for (const c of b.cannons.values()) c.reload += 0.47
      break
    case 'emp':
      b.focus = -1
      for (const c of b.cannons.values()) {
        c.last = -1
        c.streak = 0
        c.reload += 0.73
      }
      break
    case 'devour':
      g.feast = []
      recall(b, g.feast)
      g.fed = g.feast.length
      g.fedAt = g.age
      g.e.hp = Math.min(g.e.max, g.e.hp + g.e.max * 0.018 * g.fed)
      break
    case 'blight':
      b.tide.acid = 5.2
      break
    case 'gravity':
      g.gravity = 4.2
      break
    case 'rift':
      b.drive.charge = Math.max(0, b.drive.charge - 16)
      break
    case 'sabre':
      b.shield *= 0.5
      break
    case 'eclipseWing':
      for (const c of b.cannons.values()) c.reload += 0.94
      break
  }
}
export function stepHazards(b, dt) {
  const g = b.eclipse
  if (g.heat > 0 && g.age >= g.nextBurn) {
    g.heat--
    g.nextBurn += 0.75
    b.suffer(g.e, g.burnHit, 'lava')
  }
  if (g.wall > 0 && g.age >= g.thaw) {
    g.wall = 0
    b.notify('eclipseBreak', g.e)
  }
  if (g.frozen > 0) {
    // Offset exactly the time that combatTick will remove, keeping the
    // original reload and every other carriage's buffs intact.
    const delay = Math.min(dt, g.frozen) * rapidRate(b) * extraRate(b)
    for (const key of g.frozenKeys) {
      const c = b.cannons.get(key)
      c.reload = Math.max(0.001, c.reload) + delay
    }
    g.frozen = Math.max(0, g.frozen - dt)
  }
  if (g.jam > 0) {
    g.jam = Math.max(0, g.jam - dt)
    if (!g.jam) b.tide.jammed = 0
  }
  if (g.gravity > 0) g.gravity = Math.max(0, g.gravity - dt)
}

export function endHazards(b) {
  if (b.eclipse.boss === 'decay') recall(b)
  if (b.eclipse.jam > 0) b.tide.jammed = 0
  const g = b.eclipse
  g.heat = g.frozen = g.jam = g.wall = g.gravity = 0
}
