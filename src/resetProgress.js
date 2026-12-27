import { rushKey } from './railRush.js'
import { MAX_SAVE_SIZE, epochKey, resetJournal as journal } from './saves.js'

// Only these five records belong to the reset. Never take a storage key
// from a backup, the DOM or the recovery journal.
const storyKey = 'goyyui.rail.progress'
const fleetKey = 'goyyui.rail.fleet.progress'
const keys = [storyKey + '.bak', fleetKey + '.bak', rushKey, storyKey, fleetKey]

function nextEpoch(previous) {
  const n = Number(previous)
  return Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER ? String(n + 1) : '1'
}

// The journal remains until every removal has been verified. An interrupted
// reset restores absent entries only, preserving independently updated slots.
export function recoverReset(storage, fallback = null) {
  if (!storage) return false
  try {
    const observed = storage.getItem(journal)
    const raw = observed ?? (fallback === null ? null : '+' + fallback)
    if (raw === null) return true
    // Only a journal sealed after the final deletion is allowed to undo
    // an epoch change. An older tab may have staged a stale snapshot and
    // crashed before observing another window's successful reset.
    const sealed = raw.startsWith('+')
    const snapshot = sealed ? raw.slice(1) : raw
    if (fallback !== null && snapshot !== fallback) return false
    const before = JSON.parse(snapshot)
    if (
      !Array.isArray(before) ||
      before.length !== keys.length + 1 ||
      before.some((v) => v !== null && (typeof v !== 'string' || v.length > MAX_SAVE_SIZE))
    )
      return false
    const previous = before[keys.length]
    const epoch = storage.getItem(epochKey)
    // Loading another page can race the original page's final commit. A
    // cached journal no longer authorizes writes once its owner removed it.
    const current = () => storage.getItem(journal) === observed
    if (!current()) return storage.getItem(journal) === null
    if (!sealed && epoch !== previous) {
      storage.removeItem(journal)
      return storage.getItem(journal) === null
    }
    if (epoch !== previous && epoch !== nextEpoch(previous)) return false
    for (const [i, key] of keys.entries()) {
      if (before[i] === null || storage.getItem(key) !== null) continue
      if (!current()) return false
      storage.setItem(key, before[i])
      if (storage.getItem(key) !== before[i]) return false
    }
    if (epoch !== previous) {
      if (!current()) return false
      if (previous === null) storage.removeItem(epochKey)
      else storage.setItem(epochKey, previous)
      if (storage.getItem(epochKey) !== previous) return false
    }
    if (!current()) return false
    if (observed !== null) storage.removeItem(journal)
    return storage.getItem(journal) === null
  } catch {
    return false
  }
}

export function resetProgress(story, fleet, rush, pending) {
  if (pending) return 'pending'
  const storage = story.storage
  if (!storage || fleet.storage !== storage || rush.storage !== storage) return 'storage'
  if (story.status === 'conflict' || fleet.status === 'conflict') return 'conflict'
  let staged = null
  let next
  try {
    if (storage.getItem(journal) !== null || storage.getItem('goyyui.rail.restore') !== null)
      return 'recovery'
    const epoch = storage.getItem(epochKey)
    if ([story, fleet, rush].some((slot) => slot.epoch !== epoch)) return 'conflict'
    next = nextEpoch(epoch)
    const before = [...keys.map((k) => storage.getItem(k)), epoch]
    const [, , score, oldStory, oldFleet] = before
    const best = Number(score)
    const newBest = Number.isSafeInteger(best) && best <= 999999 && best > rush.best
    if (oldStory !== story.raw || oldFleet !== fleet.raw || newBest) return 'conflict'
    if (before.some((v) => v !== null && v.length > MAX_SAVE_SIZE)) return 'storage'
    const raw = JSON.stringify(before)
    storage.setItem(journal, raw)
    if (storage.getItem(journal) !== raw) return 'storage'
    if (storage.getItem(epochKey) !== epoch || storage.getItem('goyyui.rail.restore') !== null) {
      storage.removeItem(journal)
      return 'conflict'
    }
    staged = raw
    for (const [i, key] of keys.entries()) {
      if (storage.getItem(key) !== before[i]) throw Error('progress changed')
      storage.removeItem(key)
    }
    if (keys.some((k) => storage.getItem(k) !== null)) throw Error('incomplete reset')
    if (storage.getItem(epochKey) !== epoch || storage.getItem(journal) !== raw) throw Error('reset changed')
    storage.setItem(journal, '+' + raw)
    if (storage.getItem(journal) !== '+' + raw) throw Error('reset seal')
    storage.setItem(epochKey, next)
    // A concurrent launch could have restored the old slots just before
    // either write above. Check both ownership and emptiness before commit.
    if (
      storage.getItem(epochKey) !== next ||
      storage.getItem(journal) !== '+' + raw ||
      keys.some((k) => storage.getItem(k) !== null)
    )
      throw Error('reset generation')
    storage.removeItem(journal)
    if (storage.getItem(journal) !== null || storage.getItem(epochKey) !== next) throw Error('reset commit')
  } catch {
    // Retain a copy until the last commit check in case that read fails.
    if (staged && !recoverReset(storage, staged)) return 'recovery'
    return 'storage'
  }
  story.forgetProgress(next)
  fleet.forgetProgress(next)
  rush.epoch = next
  rush.best = 0
  return 'ok'
}
