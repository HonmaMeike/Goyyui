import { audio } from './audio.js'
import { deliverReceipt, offerFor, policy, quota, supplyText, writable } from './fleetSupply.js'

// An SDK-free update may still owe a previously earned receipt.
const bridge = typeof window !== 'undefined' && (window.RailRewards || window.RailCargo)
export const hasLedger =
  !!bridge && typeof bridge.status === 'function' && typeof bridge.confirm === 'function'
export const hasRewards = hasLedger && typeof bridge.perform === 'function'
export function adState() {
  if (hasLedger) {
    try {
      const current = JSON.parse(bridge.status())
      if (current.v === 1 && typeof current.state === 'string') return current
    } catch {
      /* Continue without the optional native service. */
    }
  }
  return { state: 'disabled', allowed: false }
}
// A legacy port advertised one shared video. New ports list placement
// names only. Never infer readiness for a different unit from global state.
export function placementState(ad, spot) {
  if (
    !policy.enabled ||
    policy.dailyLimit < 1 ||
    !Object.hasOwn(policy.placements, spot) ||
    !policy.placements[spot].enabled ||
    policy.placements[spot].dailyLimit < 1 ||
    (ad.placements !== undefined && !(Array.isArray(ad.placements) && ad.placements.includes(spot)))
  )
    return { ...ad, state: 'disabled', allowed: false }
  const routed = ad.placements !== undefined || ad.readyFor !== undefined
  const ready = !routed || (Array.isArray(ad.readyFor) && ad.readyFor.includes(spot))
  return {
    ...ad,
    state: ad.state === 'ready' && !ready ? 'idle' : ad.state,
    outcome: ad.outcomeSpot && ad.outcomeSpot !== spot ? '' : ad.outcome,
  }
}
export function activePlacement(spot) {
  return hasRewards && placementState(adState(), spot).state !== 'disabled'
}
let serial = 0

// Advance only the time anchor. Do not earn bank interest, run dispatch,
// tick the battle or catch up on a second visibility event during the video.
export function skipAdTime(s, now) {
  const gap = Math.max(0, now - s.lastAt)
  if (!gap) return
  s.lastAt = now
  for (const trip of s.trips) trip.at += gap
}
// A process may have been killed after the SDK earned a receipt but before
// the WebView returned. Preserve regular offline time after that callback.
export function resumePendingClock(s, book, now = Date.now()) {
  const pending = book?.pending
  if (!pending || pending.id === s.freight.lastTx) return
  const start = pending.started
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(book.last) || start <= 0 || book.last < start)
    return
  // Only the session saved immediately before the one-use request is eligible.
  if (s.lastAt < start - 5000 || s.lastAt > book.last) return
  skipAdTime(s, Math.min(now, book.last))
}

export class RewardSession {
  constructor(fleet) {
    this.f = fleet
    if (!hasLedger) return
    if (hasRewards)
      window.railRewardIntent = () => {
        const command = this.intent
        this.intent = null
        if (!command || document.hidden || !this.locked || fleet.closed) return null
        return command
      }
    window.railRewardChanged = () => this.sync()
    // Restore an earned, unacknowledged receipt on the first writable session.
    queueMicrotask(() => this.sync())
  }
  request(e, kind) {
    const f = this.f
    const m = f.modal
    if (
      !hasRewards ||
      !e.isTrusted ||
      this.locked ||
      f.suspended ||
      document.hidden ||
      f.closed ||
      !m ||
      !f.box.open ||
      !f.box.contains(e.target) ||
      !['privacy', 'supply'].includes(m.kind)
    )
      return
    const state = adState()
    const command = { seq: ++serial, kind }
    if (kind === 'watch' || kind === 'prepare') {
      if (m.kind !== 'supply') return
      const ad = placementState(state, m.spot)
      if (!ad.allowed || ad.state === 'disabled' || ad.hold) return
      const offer = offerFor(f.s, m.spot)
      if (!offer || quota(offer, ad.book).reason) return f.drawModal(true)
      command.spot = offer.spot
      if (kind === 'watch') {
        if (ad.state !== 'ready') return f.drawModal(true)
        Object.assign(command, { basis: offer.basis, stamp: offer.stamp })
      } else if (['ready', 'loading', 'initializing'].includes(ad.state)) return
    } else {
      if (m.kind !== 'privacy' || !['authorize', 'revoke', 'privacy'].includes(kind)) return
      const parent = f.stack.at(-2)
      if (kind === 'authorize' && parent?.kind === 'supply') {
        if (placementState(state, parent.spot).state === 'disabled') return
        command.spot = parent.spot
      }
    }
    f.savePoint()
    if (kind === 'watch' && !writable(f.slot)) return f.toast('请先恢复本机存档，免费功能照常使用')
    this.locked = true
    this.intent = command
    this.seq = command.seq
    f.release()
    f.box.dataset.waiting = 'true'
    f.box.setAttribute('aria-busy', 'true')
    for (const button of f.box.querySelectorAll('button:enabled'))
      button.setAttribute('aria-disabled', 'true')
    const status = f.box.querySelector('.spStatus')
    if (status) {
      status.dataset.ready = 'false'
      status.textContent = {
        watch: '正在打开视频…',
        prepare: '正在准备视频…',
        privacy: '正在查询隐私选项…',
        authorize: '正在确认授权…',
        revoke: '正在关闭广告…',
      }[kind]
    }
    audio.hold(true)
    this.started = performance.now()
    try {
      bridge.perform()
      // Polling is a recovery path if WebView discarded a lifecycle callback.
      this.timer = setInterval(() => this.sync(true), 500)
    } catch {
      this.unlock()
      f.drawModal(true)
      f.toast('暂时无法连接，游戏照常运行')
    }
  }
  unlock() {
    clearInterval(this.timer)
    if (!this.locked) return
    this.locked = false
    this.intent = null
    const f = this.f
    delete f.box.dataset.waiting
    f.box.removeAttribute('aria-busy')
    for (const button of f.box.querySelectorAll('button:enabled')) button.removeAttribute('aria-disabled')
    skipAdTime(f.s, Date.now())
    audio.hold(false)
    f.host.resumeClock()
    f.savePoint()
  }
  sync(polling = false, retry = false) {
    const f = this.f
    if (!hasLedger || f.closed || document.hidden) return
    const state = adState()
    let message = ''
    if (this.locked) {
      if (state.hold) return
      if (state.reply !== this.seq && performance.now() - this.started < 4500) return
      this.unlock()
      if (state.reply !== this.seq)
        message = f.modal?.kind === 'privacy' ? '授权请求已取消，请查看当前状态' : '请求已取消，未播放广告'
    } else if (polling || f.suspended || state.hold) return
    const pending = state.book?.pending
    // A failed native acknowledgement remains durable. Retry it only from a
    // fresh session or an explicit tap, never in a tight callback loop.
    if (pending && (retry || state.state !== 'storage')) {
      const result = deliverReceipt(f.slot, f.s, pending, (id) => bridge.confirm(id))
      if (result === 'credited') {
        message = '已到账 · ' + supplyText(pending.reward)
        if (f.modal?.kind === 'supply') f.modal.received = pending.reward
        f.refresh()
      } else if (result === 'blocked') message = '补给已保留，请恢复本机存档后重新领取'
    }
    if (['settings', 'supply', 'privacy'].includes(f.modal?.kind)) f.drawModal(true)
    if (message) f.toast(message)
  }
  close() {
    if (!hasLedger) return
    this.unlock()
    delete window.railRewardChanged
    delete window.railRewardIntent
  }
}
