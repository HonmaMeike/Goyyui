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
  const index = wave === 1 ? 0 : (1 + offset + (wave - 2) * 3) % packs.length
  const [name, breed, tip] = packs[index]
  const region = gate ? 'city' : ['rust', 'wind', 'forge', 'lake', 'hive', 'marsh', 'city', 'rust'][index]
  const count = Math.min(1080, 88 + 28 * r.cleared)
  const burst = Math.ceil(count / 4)
  const span = 13.8 + Math.min(9, r.cleared * 0.44)
  return {
    seed,
    wave,
    gate,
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
export const build = (r) => Object.fromEntries(perks.map(({ id }, i) => [id, r.picks[i]]))
export function choices(r) {
  if (!r?.draft) return []
  const available = perks.map((_, i) => i).filter((i) => r.picks[i] < perks[i].max)
  const salt = mix(r.seed ^ Math.imul(r.cleared, 233011))
  // Always include one damage option early. Completing a combo is more
  // likely than drawing two disconnected halves in the first ten waves.
  const weight = (i) => {
    const pair = [1, 0, 7, 6, 0, 8, 3, 2, 5][i]
    return (
      mix(salt + i) / 0x100000000 +
      (!r.picks[i] && r.picks[pair] ? 0.32 : 0) +
      (i === 6 && r.hull < 4800 ? 0.4 : 0)
    )
  }
  available.sort((i, j) => weight(j) - weight(i) || i - j)
  if (r.cleared === 1) return [0, 2, 3]
  const order = available.slice(0, 3)
  if (r.cleared < 8 && order.every((i) => [1, 3, 6, 10, 11].includes(i)))
    order[2] = available.find((i) => ![1, 3, 6, 10, 11].includes(i))
  return order
}
export function recommend(r) {
  const p = build(r)
  const rank = [
    9 + 2 * p.frost,
    5 + 2 * p.arc,
    10 + p.ignition,
    4 + p.scrap,
    5 + p.arc,
    7,
    r.hull < 6100 ? 14 : 6,
    4 + p.meteor,
    (r.cleared + 1) % 5 ? 4 : 9,
    6,
    4,
    5,
  ]
  return choices(r).sort((i, j) => rank[j] - rank[i])[0]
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
  const hull = Math.min(10000, Math.ceil((10000 * b.hp) / b.kit.hp) + (gate ? 2500 : 700))
  a.run = {
    ...r,
    ...totals(r, b),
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
  const alloy = unlock.reduce((n, m) => n + m[2], Math.floor(cleared / 5))
  a.last = {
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
