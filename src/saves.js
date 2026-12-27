import { validMarks } from './mementos.js'
import { device } from './device.js'
// Each title owns its own versioned slot. The browser can disable storage for
// file URLs, so the in-memory copy and export always work independently.
// Version 1 archives from 0.2 are read as-is. On the first new write, mark
// the record as version 2 so older builds will leave the newer file alone.
const VERSION = 2
export const MAX_SAVE_SIZE = 96 * 1024
const record = (o) => !!o && typeof o === 'object' && !Array.isArray(o)
const cleanText = (s, max) => typeof s === 'string' && s.length <= max && !/[<>\p{Cc}]/u.test(s)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function safeTree(value, depth = 0, replay) {
  if (depth > 12) return false
  if (value == null || typeof value === 'boolean') return true
  if (typeof value === 'number') return Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER
  if (typeof value === 'string') return cleanText(value, 256)
  // Only the arena's chronological command log can have one row for every
  // tick of a 60 s match. The fleet validator checks each tick and bit mask.
  if (Array.isArray(value))
    return (
      value.length <= (value === replay ? 1800 : 512) && value.every((x) => safeTree(x, depth + 1, replay))
    )
  return (
    record(value) &&
    Object.entries(value).every(
      ([k, x]) =>
        !['__proto__', 'constructor', 'prototype'].includes(k) &&
        cleanText(k, 100) &&
        safeTree(x, depth + 1, replay),
    )
  )
}
function validWin(w) {
  return (
    w === null ||
    (record(w) &&
      cleanText(w.title, 48) &&
      Number.isSafeInteger(w.at) &&
      Array.isArray(w.stats) &&
      w.stats.length <= 8 &&
      w.stats.every(
        (pair) =>
          Array.isArray(pair) &&
          pair.length === 2 &&
          cleanText(pair[0], 32) &&
          (cleanText(pair[1], 48) || Number.isFinite(pair[1])),
      ))
  )
}
function empty(game) {
  return { version: VERSION, game, at: 0, run: null, wins: 0, lastWin: null, marks: [] }
}

export function decodeSave(raw, game, valid) {
  if (typeof raw !== 'string' || raw.length > MAX_SAVE_SIZE) return { problem: 'bad' }
  try {
    const x = JSON.parse(raw)
    const replay = game === 'rail.fleet' ? x?.run?.data?.arena?.pending?.inputs : undefined
    if (!record(x) || !safeTree(x, 0, replay)) return { problem: 'bad' }
    if (x.game !== game) return { problem: 'different' }
    if (x.version > VERSION) return { problem: 'newer' }
    if (
      ![1, VERSION].includes(x.version) ||
      !Number.isSafeInteger(x.at) ||
      x.at < 1 ||
      !Number.isSafeInteger(x.wins) ||
      x.wins < 0 ||
      !validWin(x.lastWin) ||
      (x.wins === 0) !== (x.lastWin === null)
    )
      return { problem: 'bad' }
    if (x.marks === undefined) x.marks = []
    if (!validMarks(game, x.marks) || (!x.wins && x.marks.length)) return { problem: 'bad' }
    const r = x.run
    if (
      r !== null &&
      !(record(r) && cleanText(r.label, 64) && cleanText(r.detail, 128) && record(r.data) && valid(r.data))
    )
      return { problem: 'bad' }
    if (!r && !x.lastWin) return { problem: 'bad' }
    return { value: x }
  } catch {
    return { problem: 'bad' }
  }
}

export function browserStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// A missing primary may mean a brand new run OR a recovered .bak file.
// Compare a device-local generation as well as the raw data so an old
// tab cannot repopulate a deliberately cleared slot. Never export this key.
export const epochKey = 'goyyui.rail.epoch'
export const resetJournal = 'goyyui.rail.reset'
export function readEpoch(storage) {
  if (storage.getItem(resetJournal) !== null) throw Error('reset in progress')
  return storage.getItem(epochKey)
}

// localStorage has no compare-and-swap. If a reset completes while
// setItem is running, clean up only a matching late write.
export function writeProgress(storage, epoch, key, value) {
  if (readEpoch(storage) !== epoch) return false
  storage.setItem(key, value)
  if (storage.getItem(epochKey) === epoch) {
    if (storage.getItem(key) !== value) throw Error('progress write failed')
    return true
  }
  if (storage.getItem(key) === value) storage.removeItem(key)
  return false
}

export class SaveSlot {
  constructor(game, validate, storage = browserStorage()) {
    this.key = 'goyyui.' + game + '.progress'
    this.backup = this.key + '.bak'
    this.game = game
    this.validate = validate
    this.storage = storage
    this.localOnly = !storage
    this.value = empty(game)
    this.status = ''
    this.raw = null
    this.load()
  }
  parse(raw) {
    return decodeSave(raw, this.game, this.validate)
  }
  load() {
    if (!this.storage) return
    let back
    try {
      const epoch = readEpoch(this.storage)
      const raw = this.storage.getItem(this.key)
      back = this.storage.getItem(this.backup)
      this.epoch = epoch
      this.raw = raw
    } catch {
      this.localOnly = true
      return
    }
    this.status = ''
    this.value = empty(this.game)
    const primary = this.parse(this.raw)
    if (primary.value) this.value = primary.value
    else if (primary.problem === 'newer') this.status = 'newer'
    else if (back !== null || this.raw !== null) {
      const prior = this.parse(back)
      if (prior.value) {
        this.value = prior.value
        this.status = 'recovered'
      } else this.status = prior.problem === 'newer' ? 'newer' : 'bad'
    }
  }
  // Called only after a verified reset. Don't re-read a stale fallback.
  forgetProgress(epoch) {
    this.epoch = epoch
    this.value = empty(this.game)
    this.status = ''
    this.raw = null
    this.localOnly = !this.storage
  }
  get playable() {
    return this.status !== 'newer'
  }
  get message() {
    if (this.status === 'newer') return '该存档来自更新版本，需用新版游戏读取。'
    if (this.status === 'conflict') return '其他窗口更新了存档。本局仅暂存，可先导出，再刷新页面。'
    if (this.status === 'bad') return '本地存档损坏。可以导入备份，或开启新局。'
    if (this.status === 'recovered') return '已从上一次备份恢复进度。'
    if (this.localOnly) return '浏览器无法保存到本机。关闭前请导出存档。'
    return ''
  }
  // Only replace a previous good copy with a fully validated new record.
  commit(next) {
    if (!this.playable) return false
    const raw = JSON.stringify({ ...next, version: VERSION })
    const parsed = this.parse(raw)
    if (!parsed.value) return false
    this.value = parsed.value
    if (!this.storage || this.status === 'conflict') return true
    try {
      // A second tab may own the same game. Never silently replace its run.
      const rotate = this.raw !== null && this.parse(this.raw).value
      if (
        this.storage.getItem(this.key) !== this.raw ||
        (rotate && !writeProgress(this.storage, this.epoch, this.backup, this.raw)) ||
        !writeProgress(this.storage, this.epoch, this.key, raw)
      ) {
        this.status = 'conflict'
        return true
      }
      this.raw = raw
      this.localOnly = false
      this.status = ''
    } catch {
      this.localOnly = true
      if (this.status !== 'recovered') this.status = ''
    }
    return true
  }
  save(run) {
    if (!run || same(this.value.run, run)) return true
    return this.commit({ ...this.value, at: Date.now(), run })
  }
  clearRun(title, stats, earned = []) {
    const at = Date.now()
    const marks = [...new Set([...this.value.marks, ...earned])]
    return this.commit({
      ...empty(this.game),
      at,
      wins: this.value.wins + 1,
      lastWin: { title, stats, at },
      marks,
    })
  }
  serialize() {
    return JSON.stringify(this.value)
  }
  replace(data) {
    // User-confirmed import. Parsing a second time keeps writing and reading symmetric.
    const incoming = this.parse(data)
    if (!incoming.value) return false
    return this.commit({ ...incoming.value, at: Date.now() })
  }
}

export function downloadSave(slot) {
  const name =
    'Goyyui-' +
    slot.game +
    '-' +
    new Date()
      .toISOString()
      .replace(/[^0-9]/g, '')
      .slice(0, 14) +
    '.json'
  if (device) return device.saveFile(name, slot.serialize())
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([slot.serialize()], { type: 'application/json' }))
  link.download = name
  link.href = url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
