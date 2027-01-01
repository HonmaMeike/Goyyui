import { fireLine } from './cataclysm/catalog.js'
import { leadOf } from './companions.js'
import { memories } from './personalLines.js'

// One named move per passenger. The family's strength grows with their story,
// while the extra effect is intrinsic. Each (style, flourish) pair is unique.
export const styles = [
  ['蜂群齐射', '锁定前三个目标，各受 90% 火力伤害', '#ffc763'],
  ['守护屏障', '增加 9% 耐久的护盾，最多叠至 12%', '#81ceff'],
  ['巡回检修', '在役车厢各恢复 14% 耐久，解除冻结', '#82e69c'],
  ['寒流', '全场减速 6 秒，各受 35% 火力伤害', '#80f5fe'],
  ['连锁雷鸣', '雷电连跳至多六个目标，各受 55% 火力伤害', '#cbabff'],
  ['超频', '全车炮塔装填速度提高 38%，持续 5 秒', '#ff926b'],
  ['破绽', '单体受 135% 火力伤害，之后 8 秒易伤 18%', '#ff8aa4'],
  ['震荡', '全场推迟攻击 2 秒，各受 42% 火力伤害', '#f9dc89'],
]
const grants = [
  '主效果增强 20%',
  '追加 3% 护盾',
  '追加 4% 维修',
  '首个目标减速 4 秒',
  '首个目标灼烧 2 秒',
  '本轮装填提前 0.4 秒',
  '首个目标易伤 4 秒',
  '首个目标延迟攻击 1.5 秒',
  '追击残血目标两次',
  '追加 2% 护盾和 2% 维修',
  '乘客天赋冷却缩短 2 秒',
  '追加一枚穿甲弹',
]
const families = [
  [2, 14, 30, 46, 25, 60, 0, 68, 76, 70],
  [19, 67, 13, 17, 27, 34, 39, 22, 61, 74, 1],
  [3, 20, 72, 49, 26, 6, 36, 44, 48, 32, 64],
  [7, 37, 75, 55, 47, 63, 23, 59, 66, 73],
  [8, 5, 71, 52, 79, 31, 53, 43, 18, 69],
  [4, 35, 38, 28, 54, 65, 58, 40, 9, 21, 62, 42],
  [45, 41, 33, 78, 50, 11, 15, 56],
  [77, 29, 51, 16, 24, 10, 57, 12],
]
export const flourish = (id) => families[memories[id].style].indexOf(id)
export function moveText(id) {
  const [, core] = styles[memories[id].style]
  return core + '。' + grants[flourish(id)] + '。'
}
export function readyLead(b) {
  return b.usedSupport || leadOf(b.s)
}
export const rapidRate = (b) => (b.hasteUntil > b.time ? 1.38 : 1)
export function autoSupport(b) {
  if (!b.usedSupport && b.s.home?.auto && b.s.home.lead !== null) return callSupport(b)
  return false
}
function disorient(b, e, delay) {
  if (b.game) {
    if (e.windup > 0) b.game.cancelHeavy(e)
    e.attack = (e.attack || 0) + delay
  } else if (e.bellHeart) {
    const g = b.bell.boss
    if (g.attack) {
      g.attack.left += delay
      g.attack.duration += delay
    } else g.next += delay
  } else if (e.eclipse) {
    const g=b.eclipse
    if (g.attack) {
      g.attack.left+=delay
      g.attack.duration+=delay
    } else g.next+=delay
  } else {
    e.wait += delay
    if (!b.hull) e.mark = false
  }
}
function repair(b, fraction, thaw = false) {
  if (b.hull) {
    for (const c of b.hull)
      if (c.hp > 0) {
        c.hp = Math.min(c.max, c.hp + c.max * fraction)
        if (thaw) c.freeze = 0
      }
  } else if (b.game) b.game.heal(Math.round(b.kit.hp * fraction))
  else b.hp = Math.min(b.kit.hp, b.hp + b.kit.hp * fraction)
}
function guard(b, fraction) {
  b.shield = Math.max(b.shield, Math.min(b.kit.hp * 0.12, b.shield + b.kit.hp * fraction))
}
const priority = (b, e) =>
  e.id === b.focus
    ? 10
    : e.mark || e.windup > 0
      ? 5
      : e.section === 'shield' && b.barrier > 0
        ? 4
        : e.kind === 'queen' || e.kind === 'titan'
          ? 3
          : 1
export function callSupport(b) {
  if (b.usedSupport || b.waiting || b.result || b.hp <= 0) return false
  const info = leadOf(b.s)
  if (!info || b.time < info.ready) return false
  const { id, style, scale } = info
  if (style === 1 && b.shield >= b.kit.hp * 0.12) return false
  if (style === 2 && (b.hull ? !b.hull.some((c) => c.hp && (c.hp < c.max || c.freeze)) : b.hp >= b.kit.hp))
    return false
  const list = fireLine(b).filter((e) => e.hp > 0 && e.section !== 'cargo')
  if (!list.length && style !== 2) return false
  list.sort((a, c) => priority(b, c) - priority(b, a) || c.hp - a.hp)
  const count = [3, 0, 0, list.length, 6, 0, 1, list.length][style]
  const targets = list.slice(0, count)
  const first = list[0]
  const extra = flourish(id)
  const power = scale * (extra === 0 ? 1.2 : 1)
  const hit = b.kit.dps * power
  const start = b.dealt || 0,
    health = b.hp,
    shield = b.shield
  // Claim the one cast before a hit can dispatch another gameplay callback.
  b.usedSupport = { ...info, at: b.time }
  if (style === 1) guard(b, 0.09 * power)
  if (style === 2) repair(b, 0.14 * power, true)
  if (style === 5) b.hasteUntil = b.time + 5 * power
  for (const e of targets) {
    if (e.hp <= 0) continue
    if (style === 3) e.slow = Math.max(e.slow, 6 * power)
    if (style === 7) disorient(b, e, 2 * power)
    b.hurt(e, hit * [0.9, 0, 0, 0.35, 0.55, 0, 1.35, 0.42][style], 'support')
    if (style === 6) e.exposed = Math.max(e.exposed, 8 * power)
  }
  const main = first?.hp > 0 ? first : list.find((e) => e.hp > 0)
  if (extra === 1 || extra === 9) guard(b, extra === 1 ? 0.03 : 0.02)
  if (extra === 2 || extra === 9) repair(b, extra === 2 ? 0.04 : 0.02)
  if (extra === 5) for (const c of b.cannons.values()) c.reload = Math.max(0, c.reload - 0.4)
  if (extra === 10)
    for (const [member, time] of b.nextTalent) b.nextTalent.set(member, Math.max(b.time, time - 2))
  if (main) {
    if (extra === 3) main.slow = Math.max(main.slow, 4)
    if (extra === 4)
      main.embers.push({ time: 2, rate: b.kit.dps * 0.22, ...((b.infinity || b.bell) && { person: id }) })
    if (extra === 6) main.exposed = Math.max(main.exposed, 4)
    if (extra === 7) disorient(b, main, 1.5)
    if (extra === 8)
      for (let n = 0; n < 2; n++) {
        const weak = list.filter((e) => e.hp > 0).sort((a, c) => a.hp - c.hp)[0]
        if (weak) b.hurt(weak, b.kit.dps * 0.21, 'support')
      }
    if (extra === 11) b.hurt(main, b.kit.dps * 0.45, 'rail')
  }
  Object.assign(b.usedSupport, {
    damage: Math.round((b.dealt || 0) - start),
    heal: Math.round(b.hp - health),
    shield: Math.round(b.shield - shield),
  })
  b.notify('support', { ...b.usedSupport, targets })
  return true
}
