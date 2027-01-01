import { airborne, armored } from './fleetRoutes.js'
// An ability belongs to the passenger, not to the turret. Receiving that
// person's first letter is the unlock, so it travels in existing save files.
// One unique pairing per passenger. Columns are effects, rows are conditions.
const styles = [
  ['heavy', '攻击重甲或首领', (_, e) => armored(e) || e.kind === 'queen' || e.kind === 'titan'],
  ['swarm', '场上至少 3 个敌人', (b) => b.enemies.reduce((n, e) => n + Number(e.hp > 0), 0) >= 3],
  ['air', '攻击飞翼', (_, e) => airborne(e)],
  ['critical', '列车耐久不高于 70%', (b) => b.hp <= b.kit.hp * 0.7],
  ['first', '开战后的前 8 秒', (b) => b.time <= 8],
  ['late', '开战 12 秒后', (b) => b.time >= 12],
  ['lock', '攻击集火或蓄力目标', (b, e) => b.focus === e.id || e.mark],
  ['fresh', '攻击生命不低于 80% 的敌人', (_, e) => e.hp >= e.max * 0.8],
  ['close', '攻击距轨道 5 米内的敌人', (_, e) => Math.abs(e.z) <= 5],
  ['finish', '攻击生命不高于 45% 的敌人', (_, e) => e.hp <= e.max * 0.45],
]
const effects = [
  ['power', '本轮炮击伤害 +65%'],
  ['push', '击退 1.6 米并打断蓄力'],
  ['ice', '让目标减速 2 秒'],
  ['fire', '额外灼烧 2 秒，共 100% 炮击伤害'],
  ['spot', '目标受到的伤害 +18%，持续 3 秒'],
  ['echo', '追击另一敌人，造成 80% 炮击伤害。仅剩单体时追加 40%'],
  ['shield', '获得 2% 耐久的护盾，可叠至 12%'],
  ['rush', '本炮本次装填时间缩短 45%'],
]
const cast = [
  [2, 29, 16, 24, 19, 56, 67, 50],
  [77, 60, 37, 76, 33, 8, 1, 57],
  [46, 10, 73, 70, 45, 18, 40, 9],
  [31, 13, 3, 34, 53, 64, 20, 26],
  [71, 43, 17, 72, 11, 12, 35, 65],
  [55, 58, 75, 6, 5, 62, 39, 25],
  [78, 42, 69, 79, 15, 52, 27, 4],
  [51, 21, 7, 30, 0, 66, 44, 38],
  [14, 61, 49, 54, 36, 74, 22, 41],
  [47, 59, 32, 23, 68, 63, 48, 28],
]
export const talentDelay = 4
export const milestones = [2, 4, 7, 11, 16]
export const bondRank = (copies) => milestones.filter((n) => copies >= n).length
export const talentCooldown = (copies) => (talentDelay * 10 - 2 * bondRank(copies)) / 10
export const talents = cast
  .flatMap((row, r) =>
    row.map((id, c) => {
      const [trigger, when, ready] = styles[r],
        [effect, what] = effects[c]
      return { id, trigger, effect, when, what, ready, detail: when + '，' + what + '。' }
    }),
  )
  .sort((a, b) => a.id - b.id)

// Test both passengers against the same target state before applying effects.
// A repositioned crew member retains their own cooldown until the next stage.
export function activate(b, t, e) {
  const ids =
    t.talents?.filter((id) => b.time >= (b.nextTalent.get(id) || 0) && talents[id].ready(b, e)) || []
  if (!ids.length) return null
  const mods = { ids, factor: 1, reload: 1, echo: 0 }
  for (const id of ids) {
    const { effect } = talents[id]
    b.nextTalent.set(id, b.time + (t.delays?.[id] ?? talentDelay))
    b.lastTalent = { id, at: b.time, car: t.car, slot: t.slot }
    switch (effect) {
      case 'power':
        mods.factor += 0.65
        break
      case 'rush':
        mods.reload *= 0.55
        break
      case 'echo':
        mods.echo++
        break
      case 'push':
        if (e.eclipse) {
          b.interruptEclipse()
          break
        }
        e.z += e.side * 1.6
        e.wait = Math.max(e.wait, 1.8)
        e.mark = false
        break
      case 'ice':
        e.slow = 2
        break
      case 'fire':
        // Independent of the flamethrower's normal on-hit damage.
        e.embers.push({ time: 2, rate: t.hit / 2, ...((b.infinity || b.bell) && { mount: t, person: id }) })
        break
      case 'spot':
        e.exposed = 3
        break
      case 'shield':
        b.shield = Math.max(b.shield, Math.min(0.12 * b.kit.hp, b.shield + 0.02 * b.kit.hp))
        break
    }
  }
  return mods
}
