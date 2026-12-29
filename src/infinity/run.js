import { between, routes, extraAlloy, isHorde, rescuePending } from './routes.js'
import { build, recordWave } from './signals.js'
export { build } from './signals.js'
import { earn, plus } from '../fleetState.js'
import { receiveSupplies } from '../fleetSupply.js'
import { emptyRun, mix, perks, marks, reached, wavePrize } from './catalog.js'

// Every sector has a readable silhouette and a counter, not just more HP.
export const packs = [
  ['逆光疾走', 'runner', '狂奔者扑向车头，冰缓能拦住它们。'],
  ['铁雨空袭', 'wingbeast', '飞翼俯冲，防空与连锁弹射擅长清场。'],
  ['引线荒原', 'bomber', '爆裂者贴身后自爆，不计入击破。'],
  ['重甲洪流', 'ironhide', '重甲抵抗轻弹，留好主炮。'],
  ['群巢低语', 'caller', '召唤者在后排增援，点按集火。'],
  ['腐蚀地带', 'spitter', '酸液压低再生效率，抢修可清除。'],
  ['寄生列阵', 'leech', '寄生体拖慢装填，用抢修清除。'],
  ['裂隙突围', 'burrow', '潜行时减伤，爆炸和主炮可破土。'],
]
export function wavePlan(r) {
  const wave = r.cleared + 1,
    gate = wave % 5 === 0
  const seed = mix(r.seed ^ Math.imul(wave, 0x9e3779b1))
  const offset = mix(r.seed) % (packs.length - 1)
  const f = r.fate
  const route = f.route
  const zone = routes[route]
  // Change the leading species as well as scenery. If the tail of the
  // previous route featured the same swarm, use this zone's next counter.
  const offsetInRoute = wave - f.at - 1
  let index = zone
    ? zone.packs[offsetInRoute % 5]
    : wave === 1
      ? 0
      : (1 + offset + (wave - 2) * 3) % packs.length
  if (zone && index === f.front) index = zone.packs[(offsetInRoute + 1) % 5]
  const [title, breed, hint] = packs[index]
  const region =
    zone?.region ||
    (gate ? 'city' : ['rust', 'wind', 'forge', 'lake', 'hive', 'marsh', 'city', 'rust'][index])
  const horde = !!zone && isHorde(wave)
  const rescue = rescuePending(r)
  let count = horde ? Math.min(3200, 2000 + (wave - 7) * 30) : Math.min(1080, 88 + 28 * r.cleared)
  count = Math.round(count * (1 + (route === 'rot' ? 0.25 : 0) + (rescue ? 0.3 : 0)))
  const burst = Math.ceil(count / 4)
  const span = horde ? 36 + Math.min(16, (wave - 7) * 0.4) : 13.8 + Math.min(9, r.cleared * 0.44)
  const name = horde
    ? '巨型怪潮'
    : route === 'storm' && [1, 3].includes(index)
      ? '机械' + (index === 1 ? '飞翼' : '重甲')
      : title
  const tip = horde
    ? count + ' 只分批来袭，范围火力能封住两翼。'
    : route === 'storm'
      ? '击破精英使周围 6 米敌群短路减速。'
      : hint
  return {
    seed,
    wave,
    gate,
    index,
    route,
    boss: f.boss,
    horde,
    rescue,
    name,
    region,
    breed,
    tip,
    count,
    burst,
    span,
    prize: wavePrize(wave),
  }
}
export function beginRun(s) {
  const a = s.infinity
  return (a.run ??= emptyRun(mix(s.network.seed ^ Math.imul(a.runs + 1, 0x719f4a27))))
}
export function choices(r) {
  if (between(r) !== 'draft') return []
  const available = perks.map((_, i) => i).filter((i) => r.picks[i] < perks[i].max)
  const salt = mix(r.seed ^ Math.imul(r.cleared, 233011))
  // Always include one damage option early. Completing a combo is more
  // likely than drawing two disconnected halves in the first ten waves.
  const zone = routes[r.fate.route]
  const weight = (i) => {
    const pair = [1, 0, 7, 6, 0, 8, 3, 2, 5][i]
    return (
      mix(salt + i) / 0x100000000 +
      (zone?.targets.includes(perks[i].id) ? 0.33 : 0) +
      (!r.picks[i] && r.picks[pair] ? 0.32 : 0) +
      (i === 6 && r.hull < 4800 ? 0.4 : 0)
    )
  }
  available.sort((i, j) => weight(j) - weight(i) || i - j)
  if (r.cleared === 1) return [0, 2, 3]
  const order = available.slice(0, 3)
  // Teach fusion on the second hand, while preserving an already-dealt
  // v1.7 hand byte for byte on migration.
  if (r.cleared === 2 && r.fate.origin < 2) {
    const partner = r.picks[0] ? 1 : r.picks[2] ? 7 : 6
    if (!order.includes(partner)) order[1] = partner
    else if (order[2] === partner) [order[1], order[2]] = [order[2], order[1]]
  }
  if (r.cleared < 8 && order.every((i) => [1, 3, 6, 10, 11].includes(i)))
    order[2] = available.find((i) => ![1, 3, 6, 10, 11].includes(i))
  return order
}
export function recommend(r, policy = 'smart') {
  const p = build(r)
  const zone = routes[r.fate.route]
  const gate = (r.cleared + 1) % 5 === 0
  const hand = choices(r)
  const danger = r.hull < 6100
  const rank = [
    9 + 2 * p.frost,
    5 + 2 * p.arc,
    10 + p.ignition,
    4 + p.scrap,
    6 + p.arc,
    gate ? 10 : 7,
    danger ? 17 : 6,
    4 + p.meteor,
    gate ? 10 : 5,
    6.5 / (1 + p.power * 0.07),
    (danger ? 12 : 5) / (1 + p.armor * 0.1),
    (gate ? 6 : 4) / (1 + p.flux * 0.16),
  ]
  for (const [a, b] of [
    [0, 1],
    [2, 7],
    [3, 6],
    [5, 8],
  ]) {
    if (r.picks[a] && !r.picks[b]) rank[b] += 9
    if (r.picks[b] && !r.picks[a]) rank[a] += 9
  }
  const preferred = { safe: [3, 6, 10], frost: [0, 1], fire: [2, 7], loot: [5, 8] }[policy] || []
  for (const i of hand) {
    if (zone?.targets.includes(perks[i].id)) rank[i] += 2
    if (preferred.includes(i)) rank[i] += i < 9 ? 5 : 0.45 / (1 + p.armor * 0.25)
    if (i >= 9) rank[i] *= 0.9 + (0.2 * mix(r.seed + r.cleared * 43 + i)) / 0x100000000
  }
  return hand.sort((i, j) => rank[j] - rank[i])[0]
}
export function choosePerk(s, i) {
  const r = s.infinity.run
  if (!choices(r).includes(i)) return false
  const picks = [...r.picks]
  picks[i]++
  s.infinity.run = { ...r, draft: false, picks }
  return true
}
function totals(r, b) {
  return {
    cleared: r.cleared,
    kills: plus(r.kills, b.tide.kills),
    combo: Math.max(r.combo, b.tide.best),
    elite: plus(r.elite, b.tide.elite),
    horns: plus(r.horns, b.tide.horns),
    elapsed: plus(r.elapsed, Math.round(b.time * 10)),
  }
}
export function checkpoint(s, b) {
  const a = s.infinity,
    r = a.run
  if (!r || r.draft || b?.checkpoint !== r || !b.result?.win) return false
  const { gate, prize } = b.plan
  const loose = r.loose + prize + b.tide.horns * 24
  const hull = Math.min(
    10000,
    Math.ceil((10000 * b.hp) / b.kit.hp) + (gate ? 2500 : 700) + (b.plan.route === 'city' ? 300 : 0),
  )
  a.run = {
    ...r,
    ...totals(r, b),
    fate: { ...recordWave(r, b), front: b.plan.index },
    cleared: r.cleared + 1,
    draft: true,
    hull,
    charge: Math.floor(b.drive.charge),
    bank: gate ? plus(r.bank, loose) : r.bank,
    loose: gate ? 0 : loose,
  }
  return true
}
// This is the sole transfer into the campaign. A repeated click, old battle
// instance or duplicate end animation has no live ticket to redeem twice.
export function settle(s, b = null) {
  const a = s.infinity,
    r = a.run
  if (!r || (b ? b.checkpoint !== r || b.result?.win !== false : !r.draft)) return null
  const score = b ? totals(r, b) : r
  const { cleared, kills, combo, elite, horns, elapsed } = score
  const coins = plus(r.bank, b ? Math.floor(r.loose / 2) : r.loose)
  const unlock = marks.slice(a.claimed, reached(kills))
  const stars = unlock.reduce((n, m) => n + m[1], 0)
  const fate = b ? recordWave(r, b) : r.fate
  const alloy = unlock.reduce((n, m) => n + m[2], Math.floor(cleared / 5) + extraAlloy(fate))
  a.last = {
    fate,
    cleared,
    kills,
    combo,
    elite,
    horns,
    elapsed,
    coins,
    stars,
    alloy,
    first: unlock.length,
    lost: !!b,
  }
  a.bestKills = Math.max(a.bestKills, kills)
  a.bestCombo = Math.max(a.bestCombo, combo)
  a.bestWave = Math.max(a.bestWave, cleared)
  a.claimed = reached(a.bestKills)
  a.runs = plus(a.runs, 1)
  a.run = null
  s.kills = plus(s.kills, kills)
  earn(s, { coins, stars })
  receiveSupplies(s, { alloy })
  return a.last
}
