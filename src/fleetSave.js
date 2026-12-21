import { SaveSlot, MAX_SAVE_SIZE, browserStorage } from './saves.js'
import { newFleet, capacity, hour, bundles, goals, charges, errands } from './fleetState.js'
import { passengers } from './fleetCast.js'
import { carIds, gunIds, aims, sockets, chassis } from './fleetCatalog.js'
const whole = (v, min = 0) => Number.isSafeInteger(v) && v >= min
const exact = (v, keys) =>
  !!v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k))
const keys = Object.keys(newFleet(1))
const claimIds = new Set([...goals, ...bundles.filter((b) => b.once)].map((b) => b.id))
export function validFleet(s) {
  if (!exact(s, keys) || s.format !== 1 || typeof s.auto !== 'boolean' || ![1, 2].includes(s.speed))
    return false
  if (
    ![
      'coins',
      'stars',
      'tickets',
      'medals',
      'best',
      'wins',
      'kills',
      'draws',
      'sinceSR',
      'sinceSSR',
      'orders',
      'daily',
      'ticketMs',
      'idleMs',
    ].every((k) => whole(s[k]))
  )
    return false
  if (
    !whole(s.stage, 1) ||
    s.stage > s.best + 1 ||
    s.best > s.wins ||
    s.sinceSR > 9 ||
    s.sinceSSR > 39 ||
    s.sinceSR > s.sinceSSR ||
    s.sinceSSR > s.draws
  )
    return false
  if (
    !whole(s.lastAt, 1) ||
    s.idleMs > capacity ||
    s.ticketMs >= capacity + hour ||
    s.ticketMs < s.idleMs ||
    s.ticketMs - s.idleMs >= hour ||
    !Number.isFinite(s.bank) ||
    s.bank < 0 ||
    s.bank > Number.MAX_SAFE_INTEGER
  )
    return false
  if (s.daily > 99991231 || (s.orders ? !charges.includes(s.lastPack) : s.lastPack !== 0)) return false
  if (
    !Array.isArray(s.claimed) ||
    s.claimed.length !== new Set(s.claimed).size ||
    !s.claimed.every((k) => claimIds.has(k))
  )
    return false
  if (
    !Array.isArray(s.copies) ||
    s.copies.length !== passengers.length ||
    !s.copies.every((n) => whole(n)) ||
    ![0, 1, 2, 3, 4, 12].every((i) => s.copies[i])
  )
    return false
  if (
    !Array.isArray(s.log) ||
    s.log.length !== Math.min(40, s.draws) ||
    !s.log.every(
      (r) =>
        exact(r, ['id', 'first', 'medals']) &&
        whole(r.id) &&
        s.copies[r.id] &&
        typeof r.first === 'boolean' &&
        r.medals === (r.first ? 1 : [2, 4, 8][passengers[r.id].rank]),
    )
  )
    return false
  if (!exact(s.lab, gunIds) || !gunIds.every((id) => whole(s.lab[id]))) return false
  if (!Array.isArray(s.cars) || s.cars.length < 3 || s.cars.length > carIds.length) return false
  const seen = new Set(),
    staff = new Set()
  function unique(id) {
    if (id === null) return true
    if (!whole(id) || !s.copies[id] || staff.has(id)) return false
    staff.add(id)
    return true
  }
  if (
    !Array.isArray(s.trips) ||
    s.trips.length > 3 ||
    !Array.isArray(s.mail) ||
    s.mail.length > passengers.length
  )
    return false
  if (!s.mail.every((v) => whole(v) && s.copies[v]) || new Set(s.mail).size !== s.mail.length) return false
  const routes = new Set()
  for (const t of s.trips) {
    if (
      !exact(t, ['id', 'route', 'at']) ||
      !whole(t.route) ||
      !errands[t.route] ||
      routes.has(t.route) ||
      !whole(t.at, 1) ||
      t.at > s.lastAt ||
      !whole(t.id) ||
      !unique(t.id)
    )
      return false
    routes.add(t.route)
  }
  let armed = false
  for (const [i, c] of s.cars.entries()) {
    if (
      !exact(c, ['id', 'lv', 'work', 'mounts']) ||
      !carIds.includes(c.id) ||
      seen.has(c.id) ||
      (i < 3 && c.id !== carIds[i]) ||
      !s.lab[chassis[c.id].start]
    )
      return false
    seen.add(c.id)
    if (!whole(c.lv, 1) || !unique(c.work) || !Array.isArray(c.mounts) || c.mounts.length !== sockets(c.lv))
      return false
    for (const a of c.mounts) {
      if (
        !exact(a, ['gun', 'op', 'aim']) ||
        typeof a.aim !== 'string' ||
        !Object.hasOwn(aims, a.aim) ||
        !unique(a.op)
      )
        return false
      if (a.gun === null) {
        if (a.op !== null || a.aim !== 'close') return false
      } else {
        if (!gunIds.includes(a.gun) || !s.lab[a.gun]) return false
        armed = true
      }
    }
  }
  return armed
}
export function archive(s) {
  const total = s.copies.filter(Boolean).length
  return {
    label: `星火机车 Lv.${s.cars[0].lv} · 第 ${s.stage} 关`,
    detail: `${s.cars.length} 节车厢 · ${total} 位乘客`,
    data: s,
  }
}
// Reuse transactional writes, backup recovery, key isolation, conflict detection
// and the in-memory fallback used by the story, with a different payload schema.
export class FleetSlot extends SaveSlot {
  constructor(storage = browserStorage()) {
    super('rail.fleet', validFleet, storage)
  }
  get protected() {
    return this.status === 'bad' || this.status === 'newer'
  }
  get message() {
    if (this.status === 'bad')
      return '本机存档损坏，原文件已保留。本次进度仅暂存，请导出后再导入有效的远征存档。'
    if (this.status === 'newer') return '本机存档需要更新版本才能读取。本次进度仅暂存，关闭前请导出。'
    return super.message
  }
  parse(raw) {
    const result = super.parse(raw)
    if (result.value && (!result.value.run || result.value.wins !== 0)) return { problem: 'bad' }
    if (!result.value && typeof raw === 'string' && raw.length <= MAX_SAVE_SIZE) {
      try {
        const x = JSON.parse(raw)
        if (x?.game === 'rail.fleet' && x?.run?.data?.format > 1) return { problem: 'newer' }
      } catch {
        /* Handled by the shared decoder. */
      }
    }
    return result
  }
  snapshot(now = Date.now()) {
    const source = this.value.run?.data
    return source ? JSON.parse(JSON.stringify(source)) : newFleet(now)
  }
  persist(s) {
    if (this.protected) {
      // Keep a valid exportable session without ever replacing unreadable data.
      const parsed = this.parse(JSON.stringify({ ...this.value, at: Date.now(), run: archive(s) }))
      if (parsed.value) this.value = parsed.value
      return false
    }
    return this.save(archive(s))
  }
}
