import policy from './rewardPolicy.json' with { type: 'json' }

export { policy }
export const stock = policy.supplies
export const supplyNames = { fuel: '燃料', repair: '维修包', alloy: '强化合金', coins: '铆币' }
export const supplyKeys = ['fuel', 'repair', 'alloy']
const add = (n, v) => Math.min(Number.MAX_SAFE_INTEGER, n + v)
export const freightDefaults = () => ({
  fuel: 0,
  repair: 0,
  alloy: 0,
  away: null,
  defeat: 0,
  story: false,
  lastTx: '',
})
const uuid = (id) => typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)

export function validFreight(s, exact, whole) {
  const box = s.freight
  if (!exact(box, Object.keys(freightDefaults()))) return false
  const { away, defeat, lastTx } = box
  return (
    supplyKeys.every((key) => whole(box[key])) &&
    whole(defeat) &&
    defeat <= s.lastAt &&
    typeof box.story === 'boolean' &&
    (box.story ? defeat > 0 : !defeat || !!s.pilot?.loss) &&
    (lastTx === '' || uuid(lastTx)) &&
    (away === null ||
      (exact(away, ['at', 'coins']) && whole(away.at, 1) && away.at <= s.lastAt && whole(away.coins, 1)))
  )
}

export function receiveSupplies(s, grant) {
  // Battle previews share read-only profile branches. Keep their simulated
  // boss loot private even when the preview was made with a shallow copy.
  s.freight = { ...s.freight }
  for (const key of supplyKeys) if (grant[key]) s.freight[key] = add(s.freight[key], grant[key])
}
export const supplyText = (r) =>
  Object.entries(r)
    .map(([k, n]) => supplyNames[k] + ' +' + n)
    .join(' · ')
export const fuelValue = (rate) => Math.min(stock.fuelCoinCap, rate * stock.fuelMinutes)
export function useFuel(s, rate) {
  if (!s.freight.fuel || !Number.isSafeInteger(rate) || rate <= 0) return 0
  const value = Math.min(fuelValue(rate), Number.MAX_SAFE_INTEGER - s.coins)
  if (value) {
    s.freight.fuel--
    s.coins += value
  }
  return value
}
export function useRepair(s, battle) {
  if (!s.freight.repair || battle.result || battle.hp <= 0 || battle.hp >= battle.kit.hp) return false
  battle.hp = Math.min(battle.kit.hp, battle.hp + (battle.kit.hp * stock.repairPercent) / 100)
  s.freight.repair--
  return true
}
export const alloyDiscount = (price) =>
  Math.min(stock.alloyCoinCap, Math.floor((price * stock.alloyDiscount) / 100))

// Record the actual increase in the passive bank, excluding all battle loot.
// It is independent of collecting the free base, which remains available first.
export function rememberAway(s, start, before) {
  if (s.lastAt - start < 60000) return
  const coins = Math.floor(s.bank - before + 1e-8)
  if (coins > 0) s.freight.away = { at: start, coins }
}

export function offerFor(s, spot) {
  if (!policy.enabled || !Object.hasOwn(policy.placements, spot)) return null
  const rule = policy.placements[spot]
  if (!rule.enabled || rule.dailyLimit < 1 || policy.dailyLimit < 1) return null
  const offer = { spot, stamp: 0, basis: 0, reward: rule.reward }
  if (spot === 'workshop' && s.freight.alloy >= stock.alloyCost) return null
  if (spot === 'defeat') {
    if (!s.freight.defeat) return null
    offer.stamp = s.freight.defeat
  }
  if (spot === 'offline') {
    const away = s.freight.away
    if (!away) return null
    const coins = Math.min(rule.coinCap, Math.floor((away.coins * rule.percent) / 100))
    if (coins <= 0) return null
    Object.assign(offer, { stamp: away.at, basis: away.coins, reward: { coins } })
  }
  return offer
}

export function quota(offer, book, now = Date.now()) {
  if (!offer || !book || book.pending) return { reason: 'blocked' }
  const rule = policy.placements[offer.spot]
  const date = new Date(now)
  const day = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  if (day < book.day || now < book.last || now < offer.stamp) return { reason: 'clock' }
  const same = book.day === day
  const remaining = Math.min(
    policy.dailyLimit - (same ? book.total : 0),
    rule.dailyLimit - (same ? book.counts[offer.spot] || 0 : 0),
  )
  if (offer.stamp && (book.seen[offer.spot] || 0) >= offer.stamp) return { reason: 'claimed', remaining }
  if (remaining <= 0) return { reason: 'limit', remaining: 0 }
  const last = book.times[offer.spot]
  const until = Math.max(
    book.last ? book.last + 1000 * policy.cooldownSeconds : 0,
    last ? last + 1000 * rule.cooldownSeconds : 0,
  )
  if (now < until) return { reason: 'cooldown', until, remaining }
  return { reason: '', remaining }
}

export function writable(slot) {
  return !!slot.storage && !slot.protected && !slot.localOnly && slot.status !== 'conflict' && slot.playable
}
export function validReceipt(pending) {
  if (!pending || !uuid(pending.id) || !Object.hasOwn(policy.placements, pending.spot)) return false
  const { stamp, reward } = pending
  if (!Number.isSafeInteger(stamp) || stamp < 0 || !reward || typeof reward !== 'object') return false
  if (['defeat', 'offline'].includes(pending.spot) !== stamp > 0) return false
  // A receipt can predate a balance adjustment. Validate the sealed amounts,
  // never reroll or recalculate an earned reward from the current save.
  return (
    Object.keys(reward).length > 0 &&
    Object.entries(reward).every(
      ([key, amount]) =>
        Object.hasOwn(supplyNames, key) && Number.isSafeInteger(amount) && amount >= 1 && amount <= 1e6,
    )
  )
}

// Do not mutate the playable profile until the exact save can be read back.
// A crash after save and before confirm just retries the acknowledgement.
export function deliverReceipt(slot, s, pending, confirm) {
  if (!writable(slot) || !validReceipt(pending)) return 'blocked'
  const { id, spot, stamp, reward } = pending
  try {
    if (slot.storage.getItem(slot.key) !== slot.raw) return 'blocked'
    const already = s.freight.lastTx === id
    if (!already) {
      const updated = { ...s, freight: { ...s.freight, lastTx: id } }
      receiveSupplies(updated, reward)
      updated.coins = add(updated.coins, reward.coins || 0)
      if (spot === 'offline' && updated.freight.away?.at === stamp) updated.freight.away = null
      if (spot === 'defeat' && updated.freight.defeat === stamp) {
        updated.freight.defeat = 0
        updated.freight.story = false
      }
      const previous = slot.value
      if (!slot.persist(updated) || !writable(slot)) {
        slot.value = previous
        return 'blocked'
      }
      Object.assign(s, updated)
    }
    const raw = slot.storage.getItem(slot.key)
    if (!raw || raw !== slot.raw || JSON.parse(raw)?.run?.data?.freight?.lastTx !== id) return 'blocked'
    confirm(id)
    return already ? 'confirmed' : 'credited'
  } catch {
    return 'blocked'
  }
}
