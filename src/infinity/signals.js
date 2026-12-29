import { between, routes, pairAt, incidentAt, rescuePending, upgrades, mix } from './routes.js'
import { perks } from './catalog.js'
import { fusionLevels, mergeDamage } from './fusion.js'

export const build = (r) => Object.fromEntries(perks.map(({ id }, i) => [id, r.picks[i]]))
export const levels = (r) => fusionLevels(build(r))
export const fusionCount = (r) => Object.values(levels(r)).filter(Boolean).length

// Snapshot the guardian before the next hand. Completing the second fusion on
// the approach to a gate cannot change a duel the player already agreed to.
export function destinations(r) {
  if (between(r) !== 'junction') return []
  const p = build(r)
  return pairAt(r.seed, r.cleared).map((id, i) => {
    const route = routes[id]
    const night = id === 'abyss' && r.fate.wins.whale > 0 && fusionCount(r) >= 2
    const boss = night ? 'night' : route.boss
    return {
      ...route,
      id,
      boss,
      side: i === 0 ? -1 : 1,
      benefit: night ? '隐藏首领额外掉落 3 合金' : route.benefit,
      affinity: route.targets.reduce((a, key) => a + p[key], 0),
      visits: r.fate.wins[boss],
    }
  })
}
function rank(place, r, policy) {
  const { id, visits, affinity, boss } = place
  const danger = id === 'abyss' ? 2 : id === 'rot' ? 1 : 0
  const priority =
    {
      safe: Number(id === 'city') * 16 - danger * 8 + Number(id === 'ice') * 3,
      loot: danger * 8,
      frost: Number(id === 'ice' || id === 'storm') * 14,
      fire: Number(id === 'lava') * 14,
    }[policy] || 0
  return (
    priority +
    (!visits ? 3 : 0) -
    Math.min(2, visits * 0.3) +
    (boss === 'night' ? 2 : 0) +
    (r.hull < 5400 && policy !== 'loot' ? (id === 'city' ? 14 : -danger * 5) : 0) +
    affinity * 0.5
  )
}
export function bestSide(r, policy = 'smart') {
  const options = destinations(r)
  if (!options.length) return 0
  const delta = rank(options[0], r, policy) - rank(options[1], r, policy)
  return delta ? (delta > 0 ? -1 : 1) : mix(r.seed + r.cleared * 17) & 1 ? 1 : -1
}
export function steer(s, side) {
  const r = s.infinity.run
  const route = destinations(r).find((p) => p.side === side)
  if (!route) return false
  const fate = { ...r.fate, at: r.cleared, route: route.id, side, boss: route.boss }
  const hull = route.id === 'city' ? Math.min(10000, r.hull + 2000) : r.hull
  s.infinity.run = { ...r, fate, hull }
  return true
}
const findMod = (f, order) => order.find((id) => f.mods[id] < 3)
const upgrade = (f, id) =>
  id ? { ...f, fitting: id, mods: { ...f.mods, [id]: f.mods[id] + 1 } } : { ...f, fitting: '' }
const enhance = (f, id) =>
  id && {
    title: upgrades[id][0] + ' Lv.' + (f.mods[id] + 1),
    text: upgrades[id][1],
    mod: id,
    heal: 0,
    charge: 0,
  }
function supply(title, heal, charge) {
  return {
    title,
    heal,
    charge,
    text: [heal && '修复 ' + heal + '%', charge && '觉醒 +' + charge].filter(Boolean).join(' · '),
  }
}
const rescueMod = (f) => findMod(f, ['drive', 'armor', 'coil'])
const cases = {
  shells: { title: '高爆弹箱', text: '未来 5 波炮塔伤害 +20%', kit: 'shells', charge: 0, heal: 0 },
  guard: { title: '应急缓冲', text: '未来 5 波开波护盾 +20%', kit: 'guard', charge: 0, heal: 0 },
}
export function discovery(r) {
  const f = r.fate,
    id = f.fitting
  if (!f.visit) return ''
  const event = incidentAt(r.seed, f.visit)
  if (event === 'rescue' && f.answer === 1) {
    if (r.cleared === f.visit) return '幸存者登车 · 守住下一波获得奖励'
    if (r.cleared !== f.visit + 1) return ''
    return '救援成功 · 合金 +1' + (id ? ' · ' + upgrades[id][0] + ' Lv.' + f.mods[id] : '')
  }
  if (cases[id]) return cases[id].title + ' · 剩余 ' + (5 - r.cleared + f.visit) + ' 波'
  if (r.cleared !== f.visit) return ''
  return id ? '改装完成 · ' + upgrades[id][0] + ' Lv.' + f.mods[id] : '补给已装车 · 觉醒 ' + r.charge + '%'
}
export function encounter(r) {
  if (between(r) !== 'incident') return null
  const f = r.fate
  const id = incidentAt(r.seed, r.cleared)
  if (id === 'merchant') {
    const goods = enhance(f, findMod(f, ['coil', 'drive', 'armor'])) || cases.shells
    return {
      id,
      art: 6,
      title: '神秘商人',
      quote: '“拿一块侧甲来换？我能让你们的炮再快一点。”',
      options: [
        { ...goods, heal: -12, disabled: r.hull <= 1200, text: '耐久 −12% · ' + goods.text },
        supply('搭她一程', 12, 24),
      ],
    }
  }
  if (id === 'arsenal') {
    const first = findMod(f, ['armor', 'coil', 'drive'])
    const second = findMod(
      f,
      ['drive', 'coil', 'armor'].filter((k) => k !== first),
    )
    return {
      id,
      art: 7,
      title: '废弃军火库',
      quote: '库门只撑得住半分钟，挑一箱最合用的带走。',
      options: [
        enhance(f, first) || cases.guard,
        enhance(f, second) || (first ? supply('装载电池', 15, 100) : cases.shells),
      ],
    }
  }
  const mod = rescueMod(f)
  return {
    id,
    art: 8,
    title: '幸存者求援',
    quote: '“我们在断桥旁！靠过来会把它们也引来……”',
    options: [
      {
        title: '靠站接人',
        text: '下波敌群 +30% · 通过得 1 合金' + (mod ? '和' + upgrades[mod][0] : ''),
        heal: 0,
        charge: 0,
      },
      supply('空投路标', 5, 35),
    ],
  }
}
export function bestAnswer(r, policy = 'smart') {
  const event = encounter(r)
  if (!event) return 0
  const item = event.options[0]
  if (item.disabled) return 2
  if (event.id === 'merchant') return item.mod && r.hull >= (policy === 'safe' ? 9000 : 6100) ? 1 : 2
  if (event.id === 'rescue') return policy === 'loot' || (r.hull >= 7000 && policy !== 'safe') ? 1 : 2
  if (r.hull < 5000 || policy === 'safe') return 1
  return event.options[1].mod || !item.mod ? 2 : 1
}
export function answer(s, n) {
  const r = s.infinity.run
  if (n !== 1 && n !== 2) return false
  const option = encounter(r)?.options[n - 1]
  if (!option || option.disabled) return false
  const fate = { ...upgrade(r.fate, option.mod), visit: r.cleared, answer: n }
  if (option.kit) fate.fitting = option.kit
  const hull = Math.min(10000, r.hull + option.heal * 100)
  const charge = Math.min(100, r.charge + option.charge)
  s.infinity.run = { ...r, fate, hull, charge }
  return true
}
// Headless simulations and the actual timed choices use the same two actions.
// A missing user choice is never silently accepted by the draft function.
export function resolveSignal(s) {
  const { run, policy } = s.infinity
  switch (between(run)) {
    case 'junction':
      return steer(s, bestSide(run, policy))
    case 'incident':
      return answer(s, bestAnswer(run, policy))
    default:
      return false
  }
}
export function recordWave(r, b) {
  let f = { ...r.fate, damage: mergeDamage(r.fate.damage, b.damage) }
  if (!b.result.win) return f
  if (b.plan.gate) {
    const id = b.plan.boss
    f.wins = { ...f.wins, [id]: f.wins[id] + 1 }
  }
  if (rescuePending(r)) {
    f = upgrade(f, rescueMod(f))
    f.saved++
  }
  return f
}
