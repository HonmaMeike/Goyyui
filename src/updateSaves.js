import { backupFile } from './campaign.js'
import { rushKey } from './railRush.js'
import { readEpoch, writeProgress } from './saves.js'

// A successful SaveSlot.save can mean a valid in-memory copy only. Confirm
// the exact validated checkpoint before leaving the game for Android.
function durable(slot) {
  if (!slot.value.run && !slot.value.lastWin) return true
  if (slot.localOnly || (slot.status && slot.status !== 'recovered')) return false
  if (readEpoch(slot.storage) !== slot.epoch) return false
  const key = slot.status === 'recovered' ? slot.backup : slot.key
  const saved = slot.parse(slot.storage.getItem(key)).value
  return saved && JSON.stringify(saved) === slot.serialize()
}

function retrySlot(slot) {
  // save() skips an unchanged run, including after a failed quota write.
  // commit() still checks the previous raw record and the reset generation.
  if (!slot.localOnly || !slot.storage || (slot.status && slot.status !== 'recovered')) return
  if (slot.value.run || slot.value.lastWin) slot.commit(slot.value)
}

function scoreSaved(rush, storage, retry) {
  if (!rush.best) return true
  if (!storage || readEpoch(storage) !== rush.epoch) return false
  const score = Number(storage.getItem(rushKey))
  if (Number.isSafeInteger(score) && score <= 999999 && score >= rush.best) return true
  if (!retry || !writeProgress(storage, rush.epoch, rushKey, String(rush.best))) return false
  rush.storage = storage
  return true
}

export function updateSaves(story, fleet, rush, capture) {
  return {
    ready(action) {
      try {
        const retry = action === 'retry'
        if (retry) {
          retrySlot(story)
          retrySlot(fleet)
        }
        // A passive render inspects existing errors without advancing gameplay.
        if (!capture(action)) return false
        return !!(durable(story) && durable(fleet) && scoreSaved(rush, story.storage, retry))
      } catch {
        return false
      }
    },
    backup: () => backupFile(story, fleet, rush.read()),
  }
}
