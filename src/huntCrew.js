import { fits } from './loadout.js'
import { passengers } from './fleetCast.js'
import { efficiency, posts, tripOf } from './fleetState.js'
import { talents } from './fleetTalents.js'

// Prefer counters the player has actually drawn. A recommendation is a
// preview. It neither recalls a passenger nor changes a shift or a loadout.
const tactics = [
  [['laser', 'burst', 'rail'], ['lock', 'first'], '速射', '连续锁定动力车，压制掠夺钩'],
  [['gauss', 'rail', 'plasma', 'burst'], ['heavy', 'lock'], '穿甲', '集火同一节，尽快剥掉外甲'],
  [['flak', 'swarm', 'arc', 'rocket', 'burst'], ['air', 'swarm'], '速射', '先拦截飞行器，再摧毁机库'],
  [['orbit', 'ember', 'acid', 'burst'], ['heavy', 'first'], '速射', '对准冷凝车，留脉冲解冻'],
  [['gauss', 'plasma', 'rail', 'laser', 'burst'], ['lock', 'heavy'], '穿甲', '集中打击轨道炮，留脉冲打断'],
  [['plasma', 'gauss', 'rail', 'laser', 'burst'], ['heavy', 'late'], '穿甲', '尽早拆掉两节护盾车'],
]
export function advise(s, index) {
  const [loadout, triggers, route, why] = tactics[index]
  const gun = [...loadout, ...Object.keys(s.lab)].find(
    (id) => s.lab[id] && s.cars.some((c) => fits(c.id, id)),
  )
  if (!gun) return null
  const current = posts(s),
    candidates = []
  for (const p of passengers) {
    if (!s.copies[p.id] || tripOf(s, p.id)) continue
    const post = current.find((t) => t.person === p.id)
    const matched = s.mail.includes(p.id) && triggers.includes(talents[p.id].trigger)
    const rate = efficiency(s, { gun, slot: 0 }, p.id)
    const score = rate + (matched ? 12 : 0) + (post?.gun === gun ? 5 : post ? -4 : 0)
    candidates.push({ p, post, rate, score, matched })
  }
  candidates.sort((a, b) => b.score - a.score)
  return { gun, route, why, installed: current.some((t) => t.gun === gun), candidate: candidates[0] }
}

export function dutyReport(b) {
  const { s } = b
  return posts(s)
    .filter((t) => t.person !== null)
    .map((t) => {
      const support = t.slot === -1
      const hull = b.hull.find((v) => v.id === t.car)
      const key = t.car + '-' + (support ? 'aux' : t.slot)
      return {
        ...t,
        support,
        seconds: Math.round(hull.activeTime * 10) / 10,
        efficiency: efficiency(s, t),
        volleys: b.cannons.get(key)?.volleys || 0,
        damage: b.damage.get(key) || 0,
        repairs: support ? b.aid[t.car] || 0 : 0,
        talents: b.activations.get(t.person) || 0,
      }
    })
}
