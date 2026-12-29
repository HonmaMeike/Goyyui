import { combat, types } from '../arena/catalog.js'
import { sockets } from '../fleetCatalog.js'
import { passengers } from '../fleetCast.js'

export const fusions = [
  {
    id: 'prison',
    name: '极寒雷狱',
    glyph: '霆',
    pair: ['frost', 'arc'],
    text: '冰环内连续落雷 3 次，减速新闯入的敌人，对已减速的敌人造成双倍电伤。',
  },
  {
    id: 'star',
    name: '灭世陨星',
    glyph: '陨',
    pair: ['meteor', 'ignition'],
    text: '天火落点留下火海，接连爆燃 3 次。燃烧的敌人承受双倍爆燃伤害。',
  },
  {
    id: 'bastion',
    name: '不灭堡垒',
    glyph: '垒',
    pair: ['aegis', 'scrap'],
    text: '每击破 20 只额外补盾 2 / 4 / 6%。破盾时反震全场，延缓敌群攻击。',
  },
  {
    id: 'slayer',
    name: '弑神主炮',
    glyph: '弑',
    pair: ['breach', 'hunt'],
    text: '主炮后追加贯穿光束，优先锁定首领和精英，沿途敌人暴露弱点。',
  },
]

export function fusionLevels(p) {
  return Object.fromEntries(fusions.map(({ id, pair: [a, b] }) => [id, Math.min(p[a] || 0, p[b] || 0, 3)]))
}

// A report survives changes of consist, operator and weapon between waves.
// The mount includes its weapon, and the head includes its signature model.
const mounts = new Map([
  ...types.map((_, i) => ['engine-main-' + i, 'engine']),
  ['carrier-aux-swarm', 'carrier'],
  ['silo-aux-barrage', 'silo'],
])
for (const { id, allowed } of combat)
  for (const model of allowed)
    for (let i = 0; i < sockets(Infinity); i++) mounts.set(id + '-' + i + '-' + model, id)
const crew = new Set(passengers.map(({ id }) => String(id)))
const cars = new Set(mounts.values())
const add = (a, b) => Math.min(Number.MAX_SAFE_INTEGER, a + b)
export const emptyDamage = () => ({ total: 0, cars: {}, guns: {}, crew: {}, other: 0 })

function byCar(guns) {
  const values = {}
  for (const [key, amount] of Object.entries(guns)) {
    const id = mounts.get(key)
    values[id] = add(values[id] || 0, amount)
  }
  return values
}

// Only round at checkpoint time. Carry each fraction to the next row so
// twenty small burns can never become twenty points of phantom damage.
function mergeRows(earned, wave, budget) {
  const out = { ...earned }
  let carry = 0
  for (const [id, value] of Object.entries(wave)) {
    const amount = Math.min(budget, Math.round(value + carry))
    carry += value - amount
    if (amount > 0) out[id] = add(out[id] || 0, amount)
    budget -= amount
  }
  return out
}

export function mergeDamage(earned = emptyDamage(), wave = emptyDamage()) {
  const amount = Math.min(Number.MAX_SAFE_INTEGER - earned.total, Math.round(wave.total))
  const guns = mergeRows(earned.guns, wave.guns, amount)
  const total = earned.total + amount
  return {
    total,
    cars: byCar(guns),
    guns,
    crew: mergeRows(earned.crew, wave.crew, amount),
    other: total - Object.values(guns).reduce((a, b) => a + b, 0),
  }
}

const record = (d) => d && typeof d === 'object' && !Array.isArray(d)
const whole = (n) => Number.isSafeInteger(n) && n >= 0
const rows = (d, allowed) =>
  record(d) && Object.entries(d).every(([id, value]) => allowed.has(id) && whole(value))
export function validDamage(d) {
  if (
    !record(d) ||
    Object.keys(d).length !== 5 ||
    !whole(d.total) ||
    !whole(d.other) ||
    !rows(d.cars, cars) ||
    !rows(d.guns, mounts) ||
    !rows(d.crew, crew)
  )
    return false
  const totals = byCar(d.guns)
  return (
    Object.values(d.guns).reduce((a, b) => a + b, d.other) === d.total &&
    Object.values(d.crew).reduce((a, b) => a + b, 0) <= d.total &&
    Object.keys(totals).length === Object.keys(d.cars).length &&
    Object.keys(totals).every((id) => totals[id] === d.cars[id])
  )
}
