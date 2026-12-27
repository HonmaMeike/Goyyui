// A single portable file still goes through both existing validators. A
// missing chapter means "leave that slot alone", never "delete the slot".
import { MAX_SAVE_SIZE, readEpoch, writeProgress } from './saves.js'
import { rushKey } from './railRush.js'

export const MAX_BACKUP_SIZE = 2 * MAX_SAVE_SIZE + 1024
const journalKey = 'goyyui.rail.restore'
const kind = 'rail.backup'
const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max
const hasData = (slot) => !!(slot.value.run || slot.value.lastWin)
const size = (raw) => new TextEncoder().encode(raw).length
export function backupFile(story, fleet, best = 0) {
  const payload = {
    game: kind,
    version: 1,
    at: Date.now(),
    best,
    story: hasData(story) ? story.value : null,
    fleet: hasData(fleet) ? fleet.value : null,
  }
  const raw = JSON.stringify(payload)
  return readBackup(raw, story, fleet).value ? raw : null
}
export function readBackup(raw, story, fleet) {
  const bad = { problem: 'bad' }
  if (typeof raw !== 'string' || raw.length > MAX_BACKUP_SIZE || size(raw) > MAX_BACKUP_SIZE) return bad
  try {
    const pack = JSON.parse(raw)
    if (pack?.game !== kind) return { problem: 'different' }
    if (pack.version > 1) return { problem: 'newer' }
    if (
      pack.version !== 1 ||
      !integer(pack.at, Number.MAX_SAFE_INTEGER) ||
      !pack.at ||
      !integer(pack.best, 999999) ||
      Object.keys(pack).length !== 6 ||
      (!pack.story && !pack.fleet && !pack.best)
    )
      return bad
    for (const [key, slot] of [
      ['story', story],
      ['fleet', fleet],
    ]) {
      if (pack[key] === null) continue
      const { value, problem } = slot.parse(JSON.stringify(pack[key]))
      if (!value) return { problem: problem === 'newer' ? 'newer' : 'bad' }
      pack[key] = value
    }
    return { value: pack }
  } catch {
    return bad
  }
}

// The station file picker accepts both full exports and individual trains.
// Keep the on-disk backup format strict. A validated train becomes a partial
// backup so confirmation, receipt checks and durable restore all stay shared.
export function stationBackup(raw, story, fleet) {
  const pack = readBackup(raw, story, fleet)
  if (pack.problem !== 'different') return { ...pack, raw }
  if (size(raw) > MAX_SAVE_SIZE) return { problem: 'bad' }
  const { value, problem } = fleet.parse(raw)
  if (!value) return { problem }
  const partial = JSON.stringify({
    game: kind,
    version: 1,
    at: value.at,
    best: 0,
    story: null,
    fleet: value,
  })
  return { ...readBackup(partial, story, fleet), raw: partial, trainOnly: true }
}

// A temporary, same-origin journal protects the gap between the two
// localStorage writes. Never take a storage key from an imported file.
function recover(storage, slots) {
  const raw = storage.getItem(journalKey)
  if (raw === null) return true
  const rows = JSON.parse(raw)
  if (!Array.isArray(rows) || rows.length !== 2) return false
  for (const [i, r] of rows.entries()) {
    if (r === null) continue
    if (
      !r ||
      !slots[i].parse(r.next).value ||
      (r.previous !== null && (typeof r.previous !== 'string' || r.previous.length > MAX_SAVE_SIZE))
    )
      return false
  }
  const committed = rows.every((r, i) => !r || storage.getItem(slots[i].key) === r.next)
  if (!committed) {
    for (const [i, r] of rows.entries()) {
      const slot = slots[i]
      // Leave an independent tab's newer write untouched.
      if (!r || storage.getItem(slot.key) !== r.next) continue
      if (r.previous === null) storage.removeItem(slot.key)
      else storage.setItem(slot.key, r.previous)
    }
  }
  storage.removeItem(journalKey)
  return committed
}
export function recoverBackup(story, fleet) {
  const storage = story.storage
  if (!storage || storage !== fleet.storage) return
  try {
    if (storage.getItem(journalKey) === null) return
    recover(storage, [story, fleet])
    story.load()
    fleet.load()
  } catch {
    /* An unavailable store already triggers each slot's local-only warning. */
  }
}

export function restoreBackup(raw, story, fleet, rush, pending = false) {
  const { value: pack, problem } = readBackup(raw, story, fleet)
  if (!pack) return problem
  if (pending && pack.fleet) return 'pending'
  const slots = [story, fleet],
    storage = story.storage
  const contents = [pack.story, pack.fleet]
  if (contents.some((v, i) => v && (!slots[i].playable || slots[i].status === 'conflict'))) return 'conflict'
  if (storage !== fleet.storage) return 'storage'
  if (!storage) {
    contents.forEach((v, i) => {
      if (v) slots[i].commit(v)
    })
    rush.best = Math.max(rush.best, pack.best)
    return 'memory'
  }
  const rows = contents.map((v, i) =>
    v ? { previous: slots[i].raw, next: JSON.stringify({ ...v, version: 2, at: Date.now() }) } : null,
  )
  try {
    if (storage.getItem(journalKey) !== null) return 'storage'
    const epoch = readEpoch(storage)
    if (slots.some((slot) => slot.epoch !== epoch) || rush.epoch !== epoch) return 'conflict'
    for (const [i, r] of rows.entries()) {
      if (!r) continue
      const slot = slots[i]
      if (storage.getItem(slot.key) !== r.previous) return 'conflict'
      if (!slot.parse(r.next).value || r.previous?.length > MAX_SAVE_SIZE) return 'bad'
    }
    // Publish intent before rotating any .bak file. A reset may have
    // won while we were validating the payload, including for empty slots.
    const staged = JSON.stringify(rows)
    storage.setItem(journalKey, staged)
    if (storage.getItem(journalKey) !== staged) return 'storage'
    try {
      if (readEpoch(storage) !== epoch) {
        storage.removeItem(journalKey)
        return 'conflict'
      }
      for (const [i, r] of rows.entries()) {
        const slot = slots[i]
        if (r?.previous && slot.parse(r.previous).value) storage.setItem(slot.backup, r.previous)
      }
      for (const [i, r] of rows.entries()) {
        if (!r) continue
        const slot = slots[i]
        if (storage.getItem(slot.key) !== r.previous) break
        storage.setItem(slot.key, r.next)
      }
    } catch {
      recover(storage, slots)
      return 'storage'
    }
    if (!recover(storage, slots)) return 'storage'
    slots.forEach((slot, i) => {
      if (rows[i]) {
        slot.load()
        slot.localOnly = false
      }
    })
    if (pack.best > rush.read()) {
      try {
        if (!writeProgress(storage, epoch, rushKey, String(pack.best))) return 'conflict'
      } catch {
        rush.best = pack.best
        return 'score'
      }
      rush.best = pack.best
    }
    return 'ok'
  } catch {
    return 'storage'
  }
}
