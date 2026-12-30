import { shortLevel, stageLabel, march } from './stageStatus.js'
import { toggleTideHud, toggleTideMenu, updateTideHud } from './tide/hud.js'
import { aimPart } from './tide/breakerBattle.js'
import { tideInfo } from './tide/raid.js'
import { mountAtlas } from './railAtlas.js'
import { playArrival, switchShow, warmShow } from './arrival.js'
import { consolePages } from './railConsole.js'
import { selectLivery } from './livery.js'
import { quickCommand } from './quickUpgradeUI.js'
import { beginLine, carryMemories } from './line.js'
import { rideSummary } from './lineBattle.js'
import { battleInstruments } from './cataclysm/hud.js'
import { aimAt as targetGiant, siegeInfo } from './cataclysm/siege.js'
import { driveInfo } from './cataclysm/overdrive.js'
import { rideCommand, updateRadio, rideEvent } from './lineHud.js'
import { dormCommand, dormDialog, DecorDrag, showDesign } from './dormEditor.js'
import { attachJournal, journalCommand, journalKey } from './companionDesk.js'
import { updateSupport, castFlash } from './supportUI.js'
import { callSupport } from './crewSupport.js'
import { crewPlanCommand } from './crewPlanUI.js'
import { lineCommand, railMap } from './fleetNetwork.js'
import { guardStatus } from './freightRun.js'
import { revivalAction, refreshYards } from './revivalUI.js'
import { tableCommand, tableKey } from './trackTableUI.js'
import { networkPin } from './networkUI.js'
import { stations, weatherTypes, clockAt } from './railNetwork.js'
import { weatherAt, signalTitle } from './roadEvents.js'
import { selectPicture } from './graphics.js'
import { huntCommand, leaveHunt, pursueOrder } from './fleetHunt.js'
import { cockpit, instruments } from './huntUI.js'
import { RewardSession, adState, hasLedger, resumePendingClock } from './gameRewards.js'
import { stock, useFuel, useRepair, supplyText, policy } from './fleetSupply.js'
import { gearTickets, slotLevel } from './fleetGear.js'
import { deckCommand } from './fleetDeck.js'
import { rigCommand, OrderDrag } from './fleetRigUI.js'
import { supplyHub, gearCommand } from './fleetGearUI.js'
import { audio } from './audio.js'
import { chooseFile } from './device.js'
import { $, text, meter, setAttr, setField } from './ui.js'
import { icon } from './icons.js'
import { downloadSave, MAX_SAVE_SIZE } from './saves.js'
import { passengers } from './fleetCast.js'
import { lines, chassis, weapons, compact, bodyForm, exchangeCost } from './fleetCatalog.js'
import { exportPrint, stepPerson, enlarge } from './fleetCards.js'
import {
  accrue,
  travel,
  pending,
  capacity,
  hour,
  collect,
  assign,
  autoStaff,
  carOf,
  upgrade,
  install,
  aimAt,
  postAt,
  dutyOf,
  bundles,
  trade,
  bought,
  simulate,
  goals,
  takeGoal,
  invite,
  recruit,
  canPay,
  carPrice,
  slotPrice,
  upgradeSlot,
} from './fleetState.js'
import { Expedition } from './fleetBattle.js'
import { afterBattle, assist, autoTeam, settleAbsence, dispatch, purchaseTitle } from './fleetPilot.js'
import { pilotCommands } from './fleetPilotUI.js'
import { bestFit, fitResult } from './autoFit.js'
import { switchCar } from './loadout.js'
import { doctrines, quickFit, undoFit, canUndoFit, fitPair } from './fleetFormations.js'
import { combinations } from './fleetCombos.js'
import { remaining, sendTrip, endTrip } from './fleetState.js'
import { FleetWorld } from './fleetWorld.js'
import {
  shell,
  arena,
  garage,
  rangePage,
  roster,
  storePage,
  filtered,
  rosterTiles,
  demoCar,
  hasGift,
  hasGoal,
  stageName,
  currentTip,
  activeHint,
  resultRibbon,
  liveRow,
  duration,
  currency,
  money,
  rewardText,
  navItems,
} from './fleetPanels.js'
import { journeyCommands, storyKeys, activityTick, filterGuests, updateStageInput } from './fleetJourney.js'
import { regionAt, weatherHigh, lastStop, validStage } from './fleetRoutes.js'
import { unread, company } from './fleetActivities.js'
import { cabinPage, guestDetails } from './fleetCabinUI.js'
import { content } from './fleetDialogs.js'
import {
  specialize,
  designList,
  workshops,
  storyCredit,
  carGate,
  rankOf,
  ranks,
  experience,
  packRanks,
  setWish,
} from './fleetProgress.js'

function setHTML(el, value) {
  if (el._last !== value) {
    el.innerHTML = value
    el._last = value
  }
}
function remember(el) {
  const button = el.contains(document.activeElement) ? document.activeElement : null
  return {
    scroll: [...el.querySelectorAll('.fScroll,.fRailTabs')].map((n) => [n.scrollLeft, n.scrollTop]),
    at: el.scrollTop,
    focus: button?.dataset.f,
    ui: button?.dataset.ui,
    id: button?.dataset.id,
    car: button?.dataset.car,
  }
}
function restore(el, old) {
  if (!old) return
  el.scrollTop = old.at
  el.querySelectorAll('.fScroll,.fRailTabs').forEach((n, i) => n.scrollTo(...(old.scroll[i] || [0, 0])))
  if (old.ui)
    [...el.querySelectorAll('[data-ui]')].find((b) => b.dataset.ui === old.ui)?.focus({ preventScroll: true })
  else if (old.focus) {
    const same = [...el.querySelectorAll('[data-f]')].find(
      (n) => n.dataset.f === old.focus && n.dataset.id === old.id && n.dataset.car === old.car,
    )
    same?.focus({ preventScroll: true })
  }
}
export class Fleet {
  id = 'rail'
  fleet = true
  phase = 'run'
  page = 'fight'
  pool = 'crew'
  gearFrom = null
  supplyBalance = 0
  car = 'engine'
  rangeGun = 'rocket'
  rangeMod = 0
  slowMo = false
  filters = {}
  room = 0
  guest = null
  market = 0
  stack = []
  stopped = false
  suspended = false
  showDuty = false
  issue = ''
  poll = 0
  jobPoll = 0
  drawTime = 0
  constructor(slot, host) {
    this.slot = slot
    this.host = host
    this.s = slot.snapshot()
    if (hasLedger) resumePendingClock(this.s, adState().book)
    this.fromStation = host.fromStation
    if (this.fromStation) this.page = 'garage'
    const { gap, report } = settleAbsence(this.s)
    if (!this.fromStation && !slot.message) carryMemories(this.s, host.archive)
    if (host.departure && !slot.message) {
      this.s.line.standby = false
      beginLine(this.s)
    }
    this.battle = new Expedition(this.s, (key, data) => this.event(key, data))
    this.world = new FleetWorld(this.battle, host.camera)
    if (!this.fromStation)
      audio.prepare([
        'gun-burst',
        'wind' + this.s.arena.owned.head,
        'hurt',
        'dodge',
        'roar' + this.s.tempest.quarry,
      ])
    this.view = this.world.view
    this.hud = $('#hud')
    this.hud.innerHTML = shell()
    this.box = $('#fModal')
    this.main = $('.fMain')
    this.events = new AbortController()
    const listen = (el, ev, cb) => el.addEventListener(ev, cb, { signal: this.events.signal })
    this.orderDrag = new OrderDrag(this)
    this.decorDrag = new DecorDrag(this)
    listen(this.hud, 'click', (e) => this.click(e))
    listen(this.hud, 'input', (e) => this.input(e))
    listen(this.hud, 'change', (e) => this.change(e))
    // A plain wheel should also reach the last weapon and the tail cars.
    // Leave horizontal trackpads, browser zoom and vertical lists alone.
    listen(this.hud, 'wheel', (e) => {
      if (e.ctrlKey || e.shiftKey || e.deltaX || !e.deltaY) return
      const strip = e.target.closest('.rgTools,.htTargets,.htVitals,.fDutyList')
      if (!strip || strip.scrollWidth <= strip.clientWidth) return
      e.preventDefault()
      strip.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 22 : e.deltaMode === 2 ? strip.clientWidth : 1)
    })
    listen(this.hud, 'pointerdown', (e) => this.press(e))
    listen(this.hud, 'pointermove', (e) => this.spin(e))
    listen(this.hud, 'pointerup', (e) => {
      this.decorDrag.end(e)
      this.orderDrag.end(e)
      this.orbit = null
    })
    listen(this.hud, 'pointercancel', () => this.release())
    listen(this.box, 'cancel', (e) => {
      e.preventDefault()
      this.back()
    })
    this.rewards = new RewardSession(this)
    this.render()
    if ((gap || host.departure) && !slot.message) this.savePoint()
    if (slot.message) this.open('settings')
    else if (this.fromStation) {
      if (report) this.toast(`值守完成 ${report.wins} 胜 · 巡航收益可随时领取`)
    } else if (gap >= 60000 || this.s.idleMs >= capacity || report) this.open('idle', { report })
  }
  get modal() {
    return this.stack.at(-1)
  }
  get paused() {
    if (this.reel) return true
    if (this.hunt) return !!this.modal || !!this.suspended
    return (
      this.page === 'range' ||
      !!this.stationDoor ||
      this.fromStation ||
      this.stopped ||
      !!this.suspended ||
      (!!this.battle.ride && (this.page !== 'fight' || !!this.modal)) ||
      this.battle.waiting ||
      (this.battle.leg && !this.battle.leg.crew && (this.page !== 'fight' || !!this.modal)) ||
      this.stack.some(
        (m) =>
          m.kind === 'dmEdit' ||
          m.kind.startsWith('net') ||
          m.kind.startsWith('rr') ||
          m.kind.startsWith('cm'),
      ) ||
      this.stack.some((m) =>
        [
          'settings',
          'pilot',
          'tactics',
          'route',
          'supply',
          'privacy',
          'notice',
          'htBoard',
          'htGuide',
          'rigs',
          'order',
        ].includes(m.kind),
      )
    )
  }
  press(e) {
    this.pressed = e.target.closest('[data-f]')
    this.decorDrag.start(e)
    this.orderDrag.start(e)
    const orbit = e.target.closest('[data-orbit]')
    if (!orbit || !e.isPrimary) return
    this.orbit = { start: e.clientX, angle: this.world.angle, id: e.pointerId }
    orbit.setPointerCapture(e.pointerId)
  }
  spin(e) {
    this.decorDrag.move(e)
    this.orderDrag.move(e)
    if (this.orbit?.id !== e.pointerId) return
    this.world.angle = this.orbit.angle + (e.clientX - this.orbit.start) * 0.012
  }
  release() {
    this.decorDrag?.cancel()
    this.orderDrag?.cancel()
    this.pressed = null
    this.orbit = null
  }
  input(e) {
    const n = e.target
    if (n.id === 'fRoute') return updateStageInput(this, n)
    if (n.id === 'vFindGuest') return filterGuests(this)
    if (n.closest('.fFilters')) {
      this.filters[n.dataset.by || 'q'] = n.value
      this.renderRoster()
    }
  }
  change(e) {
    const n = e.target,
      m = this.modal
    if (n.id === 'fAim' && m?.kind === 'gun') {
      aimAt(this.s, m.car, m.index, n.value)
      this.mutated({ message: '索敌策略已更新', model: false })
    }
    if (n.id === 'htThreatPick' && m?.kind === 'htBoard') {
      const level = Number(n.value)
      if (Number.isInteger(level) && level >= 1 && level <= n.options.length) {
        m.level = level
        this.drawModal(true)
        this.box.querySelector('#htThreatPick')?.focus({ preventScroll: true })
      }
      return
    }
    if (n.id === 'fImport' && m?.kind === 'settings') this.readFile(n)
  }
  async readFile(input) {
    const file = input.files[0],
      source = this.modal
    input.value = ''
    if (!file) return
    let raw
    if (file.size <= MAX_SAVE_SIZE)
      try {
        raw = await file.text()
      } catch {
        /* show the same format error */
      }
    if (this.closed || source !== this.modal) return
    const { value, problem, migrated, sourceFormat } = this.slot.parse(raw)
    if (problem)
      return this.toast(problem === 'newer' ? '请用更新版本导入。' : '请选择本游戏导出的远征存档。')
    this.open('import', { data: value.run.data, raw, migrated, sourceFormat })
  }
  render(keep = false, changed = false) {
    const el = this.main,
      old = keep ? remember(el) : null,
      page = this.page,
      s = this.s
    $('.fShell').dataset.page = page
    if (page === 'draw' && this.pool === 'crew') warmShow()
    const back = $('.fHome')
    const label =
      page === 'fight'
        ? '回车站'
        : page === 'range' && this.stationDoor !== 'range'
          ? '回车库'
          : this.stationDoor
            ? this.stationDoor === 'arena'
              ? '回备战'
              : '回车站'
            : this.fromStation
              ? '回旧线'
              : '回巡航'
    back.dataset.f = page === 'fight' ? 'home' : 'returnBattle'
    back.setAttribute('aria-label', page === 'fight' ? '返回车站' : label)
    setHTML(back, icon(page === 'fight' ? 'home' : 'back', 19) + `<span>${label}</span>`)
    this.hud
      .querySelectorAll('.fNav button')
      .forEach((n) =>
        n.setAttribute('aria-pressed', String((page === 'range' ? 'garage' : page) === n.dataset.id)),
      )
    if (page === 'hunt') el.innerHTML = cockpit(this.hunt)
    else if (page === 'fight') el.innerHTML = arena(s, this.showDuty)
    else if (page === 'garage')
      el.innerHTML = garage(s, this.car, this.look, canUndoFit(s, this.fitChange), this.fromStation)
    else if (page === 'range') el.innerHTML = rangePage(this.rangeGun, this.rangeMod, this.slowMo)
    else if (page === 'crew') {
      el.innerHTML = roster(s, this.filters)
      $('.fSearch input').value = this.filters.q || ''
      this.renderRoster()
    } else if (page === 'cabin') {
      const crew = company(s, this.room)
      if (!crew.includes(this.guest))
        this.guest = crew.includes(s.guests[this.room]) ? s.guests[this.room] : crew[0]
      el.innerHTML = cabinPage(s, this.room, this.guest)
    } else if (page === 'draw') {
      this.supplyBalance = gearTickets(s)
      el.innerHTML = supplyHub(s, this.pool)
    } else if (page === 'market') el.innerHTML = storePage(s, this.market)
    restore(el, old)
    if (page === 'garage') {
      const active = $('.fRailTabs button[aria-pressed="true"]')
      active?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    const preview =
      page === 'garage'
        ? demoCar(s, this.car, this.look)
        : page === 'range'
          ? { gun: this.rangeGun, mod: this.rangeMod }
          : null
    this.world.display(page, preview, changed, this.room, this.hunt)
    if (this.hunt) this.hunt.bind()
    this.lastRank = rankOf(s)
    this.host.camera.refresh()
    this.refresh()
  }
  cabinUI(original = false) {
    if (this.page !== 'cabin') return
    const detail = this.main.querySelector('#vMeet')
    const active = detail.contains(document.activeElement)
    detail.innerHTML = guestDetails(this.s, this.room, this.guest, original)
    if (active) detail.querySelector('[data-f="chat"]')?.focus({ preventScroll: true })
    this.world.cabin?.resize()
    this.main.querySelector('.vCorner strong').textContent =
      this.s.visits.filter((v) => v & (1 << this.room)).length + ' / ' + this.s.copies.filter(Boolean).length
    for (const n of this.main.querySelectorAll('[data-f="visit"]'))
      n.setAttribute('aria-pressed', String(Number(n.dataset.id) === this.guest))
  }
  renderRoster() {
    const people = filtered(this.s, this.filters)
    this.choices = people
    text('#fShowing', '显示 ' + people.length + ' 人')
    const grid = $('#fCrewGrid')
    grid.innerHTML = rosterTiles(this.s, people)
    grid.scrollTop = 0
  }
  go(page) {
    this.close()
    this.host.camera.release()
    this.host.camera.free = false
    if (page === 'fight') {
      if (!this.battle.ride && !this.fromStation && !this.slot.message) {
        beginLine(this.s)
        this.battle.start()
        this.savePoint()
      }
      this.fromStation = false
      this.stationDoor = ''
    }
    const old = this.page
    this.page = page
    this.look = false
    this.render(old === page)
  }
  returnToBattle() {
    if (this.hunt) return this.hunt.pause(true)
    if (this.page === 'range' && this.stationDoor !== 'range') return this.go('garage')
    if (this.stationDoor === 'arena') return this.host.returnGarage()
    if (this.stationDoor) return this.host.menu()
    if (!this.fromStation) return this.go('fight')
    this.close()
    this.savePoint()
    return this.host.story()
  }
  toast(msg) {
    const root = this.box.open ? this.box : $('.fShell')
    const el = root?.querySelector('.fToast')
    if (!el) return
    clearTimeout(this.timer)
    for (const e of this.hud.querySelectorAll('.fToast')) e.hidden = true
    el.textContent = msg
    el.hidden = false
    this.timer = setTimeout(() => {
      el.hidden = true
    }, 2600)
  }
  open(kind, data = {}, replace = false) {
    if (replace) this.stack.pop()
    if (this.modal) this.modal.at = remember(this.box)
    this.stack.push({ kind, ...data })
    this.drawModal()
  }
  // Links between collections, requirements and letters form a graph.
  // Reuse the existing view so Back returns to the original scroll position.
  revisit(kind, data = {}) {
    const previous = this.stack.findIndex((m) => m.kind === kind && m.id === data.id)
    if (previous < 0) return this.open(kind, data)
    this.stack.length = previous + 1
    this.drawModal()
  }
  drawModal(keep = false) {
    this.reel?.stop()
    if (!this.modal) return
    const m = this.modal
    const old = keep ? remember(this.box) : m.at
    this.orderDrag.cancel()
    this.decorDrag.cancel()
    this.box.dataset.kind = m.kind
    this.box.classList.toggle('cxSheet', consolePages.has(m.kind))
    this.box.innerHTML = m.kind === 'dmEdit' ? dormDialog(this.s, m.plan) : content(this, m)
    enlarge(this.box, !!m.zoom)
    if (!this.box.open) this.box.showModal()
    else this.box.querySelector('.fDialogTop button')?.focus({ preventScroll: true })
    this.box.scrollTop = 0
    restore(this.box, old)
    showDesign(this, m.kind === 'dmEdit' ? m.plan : null)
    attachJournal(this)
    this.frozenMap = null
    this.fitAtlas = null
    if (m.kind === 'netAtlas') mountAtlas(this, m)
    if (m.kind === 'netMap') {
      this.fitPlan()
    }
    if (m.kind === 'idle') this.idleUI()
    if (m.kind === 'trips') this.tripUI()
  }
  // Native dialogs sit above the web sheet. Keep the settings stack and
  // scroll position while a shared sheet is visible.
  hideSettings() {
    if (this.modal?.kind !== 'settings') return
    this.modal.at = remember(this.box)
    this.settingsStack = this.stack
    this.close()
  }
  restoreSettings() {
    if (!this.settingsStack) return this.open('settings')
    this.stack = this.settingsStack
    this.settingsStack = null
    this.drawModal()
  }
  close() {
    this.reel?.stop()
    this.orderDrag.cancel()
    this.decorDrag.cancel()
    this.fitAtlas = null
    this.stack = []
    if (this.box.open) this.box.close()
    this.box.replaceChildren()
    showDesign(this, null)
  }
  back() {
    if (this.reel) return this.reel.stop()
    if (this.rewards?.locked) return
    if (this.modal?.kind === 'htEnd') return leaveHunt(this)
    if (this.stationDoor === 'network' && this.stack.length === 1) return this.host.menu()
    if (this.stack.length > 1) {
      // Back from the local chart retains a draft until closing the world.
      if (this.modal?.kind === 'netMap' && this.stack.at(-2)?.kind === 'netWorld') {
        const draft = { ...this.modal }
        delete draft.kind
        delete draft.at
        this.stack.at(-2).draft = draft
        this.stack.at(-2).realm = draft.realm
      }
      this.stack.pop()
      this.drawModal()
    } else this.close()
  }
  mutated({ message = '', model = true, action = 'keep', song = 'ding' } = {}) {
    this.battle.refit()
    this.savePoint()
    if (action === 'close') this.close()
    if (action === 'back') this.back()
    this.render(true, model)
    if (this.modal && action === 'keep') this.drawModal(true)
    if (song) audio.fx(song)
    if (message) this.toast(message)
  }
  askMove(car, index, id) {
    const to = postAt(this.s, car, index)
    if (!to || to.person === id) return
    if (to.person !== null || dutyOf(this.s, id)) return this.open('confirmMove', { car, index, id })
    this.move(car, index, id)
  }
  move(car, index, id) {
    const ok = assign(this.s, car, index, id)
    if (!ok) return
    this.mutated({ message: id === null ? '已安排休息' : passengers[id].name + ' · 已上岗', action: 'close' })
  }
  offer(id) {
    const item = bundles.find((v) => v.id === id)
    if (!item || bought(this.s, item)) return
    if (!Object.keys(item.cost).length) return this.buy(id)
    if (!canPay(this.s, item.cost))
      return this.toast(
        item.cost.coins ? '铆币不足，可通过战斗和巡航获得' : '星晶不足，可通过首通、每日补给或任务获得',
      )
    this.open('offer', { id })
  }
  buy(id) {
    const a = bundles.find((v) => v.id === id)
    if (trade(this.s, id))
      this.mutated({
        model: false,
        message: rewardText(a.reward) + (id === 'morning' ? ' · 物资已入仓' : ''),
        action: 'close',
      })
  }
  insufficient(cost) {
    return this.toast('还差 ' + compact(Math.max(0, cost - this.s.coins)) + ' 铆币，可领取巡航收益')
  }
  have(id) {
    const car = carOf(this.s, id)
    if (!car) return false
    this.car = id
    return true
  }
  reveal(only) {
    const m = this.modal
    if (m?.kind !== 'results') return
    const revealed = []
    const rows = this.box.querySelectorAll('.fLetterCard')
    for (const [i, r] of m.drawn.entries()) {
      if ((only !== undefined && only !== i) || m.seen.has(i)) continue
      m.seen.add(i)
      const el = rows[i]
      el.style.setProperty('--order', revealed.length)
      revealed.push(r)
      el.classList.remove('wrapped')
      el.querySelector('.fTicketBack')?.remove()
      if (passengers[r.id].rank === 2) {
        const signal = this.box.querySelector('[data-wave="' + i + '"]')
        signal.style.setProperty('--order', revealed.length - 1)
        signal.hidden = false
      }
    }
    if (!revealed.length) return
    const left = m.drawn.length - m.seen.size
    if (left) {
      this.box.querySelector('[data-f="revealAll"]').innerHTML = icon('ticket', 18) + '全部揭晓 · ' + left
      this.box.querySelector('.fTicketBack')?.focus({ preventScroll: true })
    } else {
      this.box.querySelector('.fOpenTickets').hidden = true
      this.box.querySelector('.fGatherResults').hidden = false
      this.box.querySelector('.fGatherResults [data-f="close"]').focus({ preventScroll: true })
    }
    playArrival(this, revealed)
  }
  click(e) {
    if (this.rewards?.locked || this.reel) return
    const button = e.target.closest('[data-f]')
    if (!button || button.disabled || !this.hud.contains(button)) return
    if (e.detail > 0 && this.pressed !== button) return
    this.pressed = null
    const { f, id, car } = button.dataset,
      n = Number(id)
    const { s, battle: b, host, modal: m } = this
    accrue(s, Date.now(), b.kit.perMin)
    audio.unlock()
    if (f === 'tieTurn' || f === 'tieUndo') audio.fx('switchRail')
    else if (!['aimEnemy', 'skill', 'sound', 'taskTap', 'rrLight', 'rrBuild'].includes(f)) audio.fx('tap')
    if (f === 'close' && m?.kind === 'htEnd') return leaveHunt(this)
    if (f.startsWith('tide') && this.page === 'fight' && !m) {
      if (f === 'tideHide') return toggleTideHud(this)
      if (f === 'tideMenu') return toggleTideMenu(this)
      if (this.paused) return
      if (b.result?.tide && ['tideHome', 'tideCruise', 'tideReplay'].includes(f)) {
        if (f === 'tideHome') {
          s.line.standby = true
          s.tide.level = 0
          this.savePoint()
          return host.menu()
        }
        s.line.standby = false
        s.tide.level = f === 'tideReplay' ? b.result.tide.level : 0
        beginLine(s)
        b.start()
        this.savePoint()
        this.world.box = null
        return this.refresh()
      }
      if (f === 'tideHorn') b.use('horn')
      if (f === 'tidePart' && aimPart(b, n)) audio.fx('inRange')
      return this.refresh()
    }
    if (f === 'rapid') return quickCommand(this, button)
    if (f === 'giant' && !this.paused && this.page === 'fight') {
      if (targetGiant(b, n)) battleInstruments(this)
      return
    }
    if (f === 'ride') return rideCommand(this, id)
    if (f === 'close' && this.stationDoor === 'network') return host.menu()
    if (f.startsWith('dm')) return dormCommand(this, f, id)
    if (f.startsWith('cm')) return journalCommand(this, f, id)
    if (f === 'callCrew') {
      if (this.paused || m || this.hunt?.intro) return
      const battle = this.hunt?.battle || b
      callSupport(battle)
      return this.refresh()
    }
    if (f.startsWith('tie')) return tableCommand(this, f, id, button)
    if (f.startsWith('rr')) return revivalAction(this, f, id, button)
    if (f.startsWith('net')) return lineCommand(this, f, id)
    if (f.startsWith('ht')) return huntCommand(this, button, e)
    if (f.startsWith('deck')) return deckCommand(this, button)
    if (f.startsWith('rig')) return rigCommand(this, button)
    if (f.startsWith('gear')) return gearCommand(this, button)
    if (Object.hasOwn(journeyCommands, f)) return journeyCommands[f](this, id, e)
    if (Object.hasOwn(pilotCommands, f)) return pilotCommands[f](this, id)
    switch (f) {
      case 'adAction':
        return this.rewards.request(e, id)
      case 'retryCredit':
        return this.rewards.sync(false, true)
      case 'privacy':
        return this.open('privacy')
      case 'notice':
        return this.open('notice')
      case 'supply':
        if (!Object.hasOwn(policy.placements, id)) return
        return this.open('supply', { spot: id })
      case 'retryStory':
        if (m?.kind === 'supply' && m.retry) {
          this.savePoint()
          return m.retry()
        }
        return
      case 'fuel': {
        const amount = useFuel(s, b.kit.perMin)
        if (!amount) return
        return this.mutated({ model: false, message: '燃料 −1 · 铆币 +' + amount })
      }
      case 'repairPack':
        if (!useRepair(s, b)) return
        return this.mutated({ model: false, message: '维修包 −1 · 已修复车体' })
      case 'morning':
        if (trade(s, 'morning'))
          return this.mutated({ model: false, message: '每日礼包已领取 · ' + supplyText(stock.morning) })
        return
      case 'tab':
        return this.go(id)
      case 'returnBattle':
        return this.returnToBattle()
      case 'home':
        this.close()
        return host.menu()
      case 'story':
        if (this.fromStation) return this.returnToBattle()
        this.close()
        return this.go('fight')
      case 'sprint':
        this.close()
        this.savePoint()
        return host.sprint()
      case 'livery':
        return selectLivery(id)
      case 'picture':
        selectPicture(this.box, this.view, id)
        return this.resize()
      case 'sound':
        host.sound()
        return this.drawModal(true)
      case 'updates':
        this.savePoint()
        this.hideSettings()
        return host.updates()
      case 'full':
        return host.full()
      case 'close':
        return this.close()
      case 'back':
        return this.back()
      case 'help':
      case 'tactics':
      case 'engineering':
      case 'settings':
      case 'wallet':
      case 'idle':
      case 'goals':
      case 'report':
      case 'history':
      case 'wishlist':
      case 'rates':
      case 'pairs':
        return this.open(f)
      case 'collect': {
        const r = collect(s)
        if (r) this.mutated({ model: false, message: rewardText(r), action: 'close' })
        return
      }
      case 'goal': {
        if (takeGoal(s, id, host.records))
          this.mutated({
            model: false,
            message:
              rewardText(goals.find((g) => g.id === id).reward) +
              (storyCredit[id] ? ' · 工程 +' + storyCredit[id] : ''),
          })
        return
      }
      case 'export': {
        this.savePoint()
        if (!this.slot.value.run || JSON.stringify(this.slot.value.run.data) !== JSON.stringify(s))
          return this.toast('当前进度未通过校验，已保留上次存档。')
        return downloadSave(this.slot)
      }
      case 'import':
        return chooseFile($('#fImport'))
      case 'accept': {
        if (hasLedger && adState().book?.pending)
          return this.toast('请先在补给站领取待入账物资，再导入其他存档')
        if (m.kind !== 'import' || !this.slot.replace(m.raw)) return this.toast('无法导入该存档')
        const data = this.slot.snapshot()
        Object.assign(s, data)
        this.fitChange = null
        this.crewChange = null
        // A portable backup restores its settled battles, never replays the
        // time the file has spent on disk as new unattended combat.
        accrue(s)
        b.start()
        this.jobPoll = 0
        this.stopped = false
        this.car = 'engine'
        this.filters = {}
        this.go('fight')
        this.world.display('fight', null, true)
        this.savePoint()
        return this.toast('已导入远征存档')
      }
      case 'chooseStage':
        return this.open('route', { stage: s.stage })
      case 'routes':
        if (id === undefined) return railMap(this)
        return this.open('route', { stage: id === 'frontier' ? lastStop(s) : s.stage })
      case 'fitNext':
        this.car =
          id === 'second' ? s.cars.find((c) => c.mounts.some((o) => !o.gun))?.id || 'engine' : 'engine'
        return this.go('garage')
      case 'hangNext':
        this.car = Object.keys(chassis).find((id) => !carOf(s, id)) || 'engine'
        return this.go('garage')
      case 'pioneer':
      case 'travel': {
        const push = f === 'pioneer'
        const target = push && id === undefined ? lastStop(s) : n
        if (!validStage(target)) return
        if (m?.fromDepot && this.stationDoor === 'network') {
          if (!travel(s, target, push)) return
          this.savePoint()
          return host.menu()
        }
        if (s.network.plan) return this.open('netCancel', { stage: target, advance: push })
        const plan = this.stack.at(-2)
        if (plan?.kind === 'netMap') {
          plan.difficulty = target
          plan.advance = push
          return this.back()
        }
        if (b.jump(target, push)) {
          beginLine(s)
          b.start()
          this.stopped = false
          this.close()
          this.savePoint()
          this.refresh()
          audio.fx('go')
        }
        return
      }
      case 'speed':
        s.speed = 3 - s.speed
        this.savePoint()
        return this.refresh()
      case 'duty':
        this.close()
        return this.toggleDuty()
      case 'dutyPage': {
        const list = $('.fDutyList')
        const step = list.children[1].offsetLeft - list.children[0].offsetLeft
        const cells = Math.max(1, Math.floor((list.clientWidth + 5) / step))
        list.scrollBy({ left: n * cells * step, behavior: this.world.still ? 'instant' : 'smooth' })
        return
      }
      case 'inspectCar':
        if (this.have(id)) this.go('garage')
        return
      case 'push':
        this.close()
        s.auto = !s.auto
        s.pilot.retryIn = 0
        this.savePoint()
        this.refresh()
        return this.toast(s.auto ? '胜利后逐步增难' : '保持难度继续行驶')
      case 'pause':
        // The dispatch receipt covers the combat pause button. Do not let
        // the keyboard suspend the choices behind an unreachable control.
        if (b.result?.tide) return
        if (b.waiting) return this.open('netSignal')
        this.stopped = !this.stopped
        return this.refresh()
      case 'aimEnemy':
        return this.focusEnemy(e.clientX, e.clientY)
      case 'skill':
        if (!this.paused) b.use(id)
        return this.refresh()
      case 'carIndex':
        return this.open('carIndex')
      case 'chooseCar':
      case 'car':
        if (m?.kind === 'carIndex') this.close()
        this.car = id
        this.look = false
        this.render()
        $('.fRailTabs [aria-pressed="true"]')?.focus({ preventScroll: true })
        return
      case 'look':
        this.look = !this.look
        return this.render(true)
      case 'refit':
        return this.open('refit', { kindKey: 'car', item: this.car })
      case 'combos':
        return this.open('combos', { car: this.car })
      case 'fitPair': {
        if (m?.kind !== 'combos') return
        const change = fitPair(s, m.car, n)
        if (!change) return this.drawModal(true)
        this.fitChange = change
        this.look = false
        this.mutated({ action: 'close', message: combinations[n].name + ' · 联动已启用', song: 'fit' })
        this.world.animateBuild()
        return
      }
      case 'tune':
        return this.open('refit', { kindKey: 'gun', item: id })
      case 'specialize':
        if (m?.kind === 'refit' && specialize(s, m.kindKey, m.item, n)) {
          const title = m.kindKey === 'car' ? workshops[n].name : designList(m.item)[n][0]
          this.mutated({
            message: `已切换 · ${title}`,
            model: m.kindKey === 'car',
            action: 'back',
            song: 'fit',
          })
          this.world.animateBuild()
        }
        return
      case 'range':
        if (id && Object.hasOwn(weapons, id)) this.rangeGun = id
        return this.go('range')
      case 'trialMod':
        if (this.page !== 'range' || ![0, 1, 2].includes(n) || this.rangeMod === n) return
        this.rangeMod = n
        return this.render()
      case 'slowMo':
        this.slowMo = !this.slowMo
        button.setAttribute('aria-pressed', String(this.slowMo))
        button.textContent = this.slowMo ? '慢放 0.4×' : '常速 1×'
        return
      case 'rotateL':
      case 'rotateR':
        this.world.angle += f === 'rotateL' ? -0.7 : 0.7
        return
      case 'slotRaise': {
        const lv = slotLevel(s, car, n)
        if (!lv || lv !== s.cars[0].lv) return this.render(true)
        if (carGate(s, s.cars[0], lv + 1)) return this.open('engineering')
        return this.open('traction', { car, index: n, target: lv + 1 })
      }
      case 'slotUpgrade': {
        const levels = Number(button.dataset.count)
        const lv = slotLevel(s, car, n)
        if (!lv || !Number.isInteger(levels) || levels < 1 || levels > 10 || levels + lv > s.cars[0].lv)
          return
        const alloy = button.dataset.pay === 'alloy'
        if (!upgradeSlot(s, car, n, levels, alloy))
          return alloy ? this.toast('铆币或合金不足，物资未消耗') : this.insufficient(slotPrice(lv, levels))
        return this.mutated({
          message: `${chassis[car].name} · ${n + 1} 号炮位 Lv.${lv + levels}`,
          model: false,
          song: 'reforge',
        })
      }
      case 'traction': {
        const c = carOf(s, this.car)
        if (!c || (n !== c.lv + 1 && n !== bodyForm(c.lv).next)) return
        if (carGate(s, c, n) !== 'traction') return this.render(true)
        return this.open('traction', { car: c.id, target: n })
      }
      case 'raiseEngine': {
        if (m?.kind !== 'traction') return
        const slot = m.index !== undefined
        if (!slot && this.car !== m.car) return
        const c = carOf(s, m.car)
        if (
          !c ||
          (slot
            ? slotLevel(s, m.car, m.index) !== m.target - 1 || s.cars[0].lv !== m.target - 1
            : carGate(s, c, m.target) !== 'traction')
        )
          return this.back()
        if (!upgrade(s, 'engine', m.target - s.cars[0].lv)) return this.drawModal(true)
        this.mutated({
          action: 'back',
          message: `车头 Lv.${m.target} · ${slot ? '可继续升级炮位' : chassis[c.id].name + ' 可继续升星'}`,
          song: 'reforge',
        })
        if (!this.modal)
          this.main
            .querySelector(
              slot
                ? '[data-f="slotUpgrade"][data-id="' + m.index + '"]'
                : '[data-f="gearRise"],[data-f="gearGo"]',
            )
            ?.focus({ preventScroll: true })
        return
      }
      case 'expand':
      case 'upgrade': {
        const c = carOf(s, this.car),
          was = bodyForm(c.lv)
        if (c?.id !== 'engine') return
        if (f === 'expand' && (was.next - c.lv !== n || was.count >= 4)) return this.render(true)
        const gate = carGate(s, c, c.lv + n)
        if (gate) return this.open(gate, { car: c.id, target: c.lv + n })
        if (!upgrade(s, this.car, n)) return this.insufficient(carPrice(c, n))
        this.look = false
        const now = bodyForm(c.lv),
          added = now.count - was.count
        this.mutated({
          message: added
            ? '解锁 ' + added + ' 个炮位 · 可免费整备'
            : was.name !== now.name
              ? '新形态 · ' + now.name
              : chassis[this.car].name + ' Lv.' + c.lv,
          song: 'reforge',
        })
        this.world.animateBuild()
        return
      }
      case 'gun':
        return this.open('gun', { index: n, car: this.car })
      case 'seeGun':
        if (n === -2 && ['silo', 'carrier'].includes(car))
          return this.open('pick', { car, index: -1, free: false })
        if (!carOf(s, car)?.mounts[n]) return
        return this.open('gun', { index: n, car })
      case 'removeGun':
        if (install(s, m.car, m.index, null)) this.mutated({ message: '已卸下炮塔', song: 'scrap' })
        return
      case 'install': {
        if (m?.kind !== 'gun' || !install(s, m.car, m.index, id)) return
        const free = carOf(s, m.car).mounts[m.index].op === null
        this.look = false
        this.mutated({
          action: 'close',
          message: weapons[id].name + ' 已安装' + (free ? ' · 可分配炮手' : ''),
          song: 'fit',
        })
        if (this.page === 'garage' && m.car === this.car) {
          const row = this.main.querySelector(`.fMount [data-f="pick"][data-id="${m.index}"]`)
          row?.closest('.fMount').scrollIntoView({ block: 'nearest' })
        }
        this.world.animateBuild()
        return
      }
      case 'pick':
        return this.open('pick', { car: m?.car || this.car, index: n, free: false })
      case 'free':
        m.free = !m.free
        return this.drawModal()
      case 'assign':
        return this.askMove(m.car, m.index, n)
      case 'place':
        return this.open('place', { id: m.id })
      case 'rest': {
        const duty = m.kind === 'person' ? dutyOf(s, m.id) : postAt(s, m.car, m.index)
        if (duty) this.move(duty.car, duty.slot, null)
        return
      }
      case 'moveTo':
        return this.askMove(car, n, m.id)
      case 'confirmMove':
        return this.move(m.car, m.index, m.id)
      case 'switchCar': {
        if (!switchCar(s, id || null, car || null))
          return this.toast('编组需保留 3 至 8 节，至少有一门已安装的炮塔')
        this.car = id || 'engine'
        this.look = false
        this.fitChange = null
        this.mutated({
          message: id ? chassis[id].name + ' 已入列' : chassis[car].name + ' 已待命',
          song: 'fit',
        })
        return
      }
      case 'bestFit': {
        const change = bestFit(s)
        if (!change) return this.toast(fitResult(null))
        this.fitChange = change
        this.look = false
        this.mutated({ message: fitResult(change), song: 'fit' })
        return
      }
      case 'quickFit': {
        const change = quickFit(s, this.car)
        if (!change) return this.toast('已整备完毕')
        this.fitChange = change
        this.look = false
        this.mutated({ message: `已装 ${change.guns} 门炮 · ${change.staff} 人上岗 · 免费`, song: 'fit' })
        if (change.guns) this.world.animateBuild()
        return
      }
      case 'undoFit':
        if (!undoFit(s, this.fitChange)) return this.toast('配置有变，已保留当前配置')
        this.fitChange = null
        return this.mutated({ message: '已撤销本次整备' })
      case 'staff': {
        const added = autoStaff(s)
        if (!added) return this.toast('没有空岗或待命乘客')
        return this.mutated({ message: `已补齐 ${added} 个岗位` })
      }
      case 'resetFilter':
        this.filters = {}
        return this.render()
      case 'trips':
      case 'mail': {
        const previous = this.stack.findIndex((t) => t.kind === f)
        if (previous < 0) return this.open(f)
        this.stack.length = previous + 1
        return this.drawModal()
      }
      case 'routeJob':
      case 'recall':
      case 'letter':
        return this.open(f, { id: n })
      case 'sendTrip':
        if (sendTrip(s, m.id, n))
          this.mutated({ message: passengers[n].name + ' 出发了', action: 'back', model: false })
        return
      case 'recallNow':
      case 'return': {
        const id = f === 'recallNow' ? m.id : n,
          outcome = endTrip(s, id, f === 'recallNow')
        if (!outcome) return
        this.mutated({ action: 'close', model: false })
        if (outcome.fresh) this.open('letter', { id, reward: outcome.reward })
        else {
          this.open('trips')
          this.toast(outcome.recalled ? '已召回' + passengers[id].name : rewardText(outcome.reward))
        }
        return
      }
      case 'district':
        this.filters = { line: lines[n] }
        return this.go('crew')
      case 'person': {
        const source = this.page === 'crew' && !m ? this.choices : passengers
        return this.open('person', { id: n, source })
      }
      case 'prev':
      case 'next':
        m.id = stepPerson(m.id, m.source, f === 'prev' ? -1 : 1)
        return this.drawModal()
      case 'art':
        return exportPrint(m.id, this.box)
      case 'zoom':
        m.zoom = !m.zoom
        return enlarge(this.box, m.zoom)
      case 'invite':
        if (s.medals < exchangeCost(passengers[m.id])) return this.toast('信章不足，招募、任务和商城可获得')
        return this.open('invite', { id: m.id })
      case 'join':
        if (invite(s, m.id))
          this.mutated({
            message: passengers[m.id].name + ' 加入列车',
            action: 'back',
            model: false,
            song: 'level',
          })
        return
      case 'inviteBook':
        this.filters = { status: '未招募' }
        return this.go('crew')
      case 'toDraw':
        this.pool = 'crew'
        return this.go('draw')
      case 'toMarket':
        this.market = 0
        return this.go('market')
      case 'toGarage':
        if (!this.have(this.car)) this.car = 'engine'
        return this.go('garage')
      case 'crewPlan':
      case 'crewSort':
      case 'crewDeploy':
      case 'crewUndo':
        return crewPlanCommand(this, f)
      case 'toCrew':
        this.filters = { status: '已招募' }
        return this.go('crew')
      case 'wish':
      case 'unwish': {
        const pick = f === 'wish' ? n : null
        if (!setWish(s, pick)) return this.close()
        this.mutated({
          message: pick === null ? '心愿已取消' : '心愿乘客 · ' + passengers[pick].name,
          action: 'close',
          model: false,
        })
        return
      }
      case 'ticketShow':
        return switchShow(button)
      case 'reveal':
        return this.reveal(n)
      case 'revealAll':
        return this.reveal()
      case 'recruit': {
        const drawn = recruit(s, n)
        if (!drawn) {
          this.market = hasGift(s) ? 1 : 0
          this.go('market')
          return this.toast('招募券不足，可以领补给或兑换')
        }
        this.mutated({ model: false, song: null })
        this.open('results', { drawn, seen: new Set(n === 1 ? [0] : []) })
        playArrival(this, drawn, true)
        return
      }
      case 'market':
        this.market = n
        return this.render()
      case 'offer':
        return this.offer(id)
      case 'buy':
        return this.buy(id)
      case 'charge':
        if (s.engineering.packs[n] || rankOf(s) < packRanks[n]) return
        return this.open('charge', { id: n })
      case 'simulate':
        if (m.kind !== 'charge' || !simulate(s, m.id)) return
        this.savePoint()
        this.render(true)
        this.open('receipt', {}, true)
        audio.fx('ding')
        return
    }
  }
  focusEnemy(x, y) {
    if (this.hunt) return this.hunt.pick(x, y)
    if (!this.paused && this.world.tideStage?.pick(this.battle, x, y)) {
      audio.fx('inRange')
      this.refresh()
      return
    }
    if (!this.paused && (this.world.giant?.aim(x, y) || this.battle.target(this.world.pick(x, y))))
      audio.fx('inRange')
  }
  toggleDuty() {
    this.showDuty = !this.showDuty
    $('.fBadges').hidden = !this.showDuty
    this.toast(
      this.showDuty
        ? $('.fDutyList')
          ? '左右翻看值班牌 · 点车厢整备'
          : '点值班牌进入相应车厢'
        : '已隐藏值班牌',
    )
  }
  keyboard(e, code) {
    if (this.reel) return
    if (e.repeat && ['Space', 'Enter', 'KeyF'].includes(code)) {
      e.preventDefault()
      return
    }
    if (this.hunt) return this.hunt.key(e, code)
    if (this.modal?.kind === 'dmEdit') {
      if ((e.ctrlKey || e.metaKey) && code === 'KeyZ') {
        e.preventDefault()
        dormCommand(this, e.shiftKey ? 'dmRedo' : 'dmUndo')
      }
      return
    }
    if (journalKey(this, e, code) || storyKeys(this, e, code)) return
    if (this.modal) {
      if (this.modal.kind === 'rrTable') return tableKey(this, e, code)
      if (this.modal.kind === 'person' && ['ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault()
        this.box.querySelector(code === 'ArrowLeft' ? '[data-f="prev"]' : '[data-f="next"]').click()
      }
      return
    }
    if (e.target.matches('input,select')) {
      if (code === 'Escape') e.target.blur()
      return
    }
    if (e.repeat) return
    if (code === 'KeyN') return railMap(this)
    if (this.battle.waiting && code === 'KeyF') return this.open('netSignal')
    if (code === 'Escape') {
      if (this.page !== 'fight') return this.returnToBattle()
      return this.open('settings')
    }
    if (/^Digit[1-6]$/.test(code)) return this.go(navItems[Number(code.at(-1)) - 1][0])
    if (this.page === 'fight') {
      if (code === 'KeyF')
        return rideCommand(this, guardStatus(this.battle)?.open && !this.battle.ride?.call ? 'guard' : 'tow')
      if (code === 'KeyC') return this.toggleDuty()
      if (code === 'KeyG' && !this.paused) {
        if (!callSupport(this.battle) && this.s.home.lead !== null && !this.battle.usedSupport)
          this.toast('支援就绪并有目标时可释放')
        return this.refresh()
      }
      const button = {
        KeyV: '[data-f="tideHorn"]',
        KeyU: '.tdQuiet .tdRestore, .fArena:not(.tdQuiet) .tdEye',
        KeyP: '[data-f="pause"]',
        KeyQ: '[data-id="pulse"]',
        KeyS: '[data-id="awaken"]',
        KeyD: '[data-id="drift"]',
        Digit7: '[data-f="giant"][data-id="0"]',
        Digit8: '[data-f="giant"][data-id="1"]',
        Digit9: '[data-f="giant"][data-id="2"]',
        Space: '[data-id="pulse"]',
        KeyE: '[data-id="repair"]',
        KeyR: '[data-f="routes"]',
        KeyT: '[data-f="tactics"]',
        KeyA: '[data-id="auto"]',
        KeyI: '#pilotPin',
      }[code]
      if (button) {
        e.preventDefault()
        this.main.querySelector(button)?.click()
      }
    }
  }
  event(key, data) {
    this.world.event(key, data)
    if (key === 'guardTrain') audio.fx('raiseGuard')
    if (key === 'convoyHit') audio.fx(data ? 'deflect' : 'impact')
    if (this.page === 'fight' && this.s.tempest.fx.cinema && !this.world.still && !this.s.pilot.eco) {
      if (key === 'kill' && data.breaker) this.hitStop = 0.68
      if (key === 'kill' && data.giant !== undefined && this.battle.siege?.final) this.hitStop = 0.48
      if (key === 'overload' && !data.index) this.hitStop = 0.18
    }
    rideEvent(this, key, data)
    if (key === 'support' && this.page === 'fight' && !this.modal)
      castFlash(this.view, data, this.world.still, this.world.cars, this.s.cars)
    if (key === 'signal') {
      this.release()
      this.host.camera.release()
      this.savePoint()
      audio.fx('inRange')
      this.open('netSignal')
      this.poll = 0
    }
    if (key === 'responded') {
      this.savePoint()
      this.poll = 0
      if (data.crew && !this.battle.ride && this.page === 'fight' && !this.modal)
        this.toast('电台托管 · ' + signalTitle(data))
    }
    if (key === 'charged' && this.page === 'fight' && !this.modal) this.toast('雷暴蓄能 · 主炮已就绪')
    if (key === 'eclipse' && this.page === 'fight' && !this.modal) this.toast('日轮过载 · 重击加速')
    if (key === 'result') {
      accrue(this.s, Date.now(), this.battle.kit.perMin)
      const purchase = afterBattle(this.battle, !this.modal && this.page === 'fight')
      this.savePoint()
      // Preserve the previous rate up to the exact clear. The next wave uses
      // the new level even while the player is editing another page.
      this.battle.refit()
      if (rankOf(this.s) !== this.lastRank) {
        this.render(true)
        if (this.modal) this.drawModal(true)
        this.toast('工程 ' + ranks[this.lastRank].name + ' 已解锁 · 前往车库查看')
      }
      if (this.page === 'draw' && this.supplyBalance !== gearTickets(this.s)) {
        this.render(true)
        if (['gearInfo', 'gearResults'].includes(this.modal?.kind)) this.drawModal(true)
      }
      if (purchase) {
        this.render(true, true)
        const title = purchaseTitle(purchase)
        this.toast(
          `${this.s.pilot.priority === 'recovery' ? '战败整备' : '值守升级'} · ${title} −${purchase.parts ? purchase.parts + ' 同名卡' : compact(purchase.price) + ' 铆币'}`,
        )
      }
      this.poll = 0
      if (
        data.win &&
        data.first &&
        ['goals', 'route', 'episodes', 'episodeDetail'].includes(this.modal?.kind)
      )
        this.drawModal(true)
      if (this.page !== 'fight' && data.win && data.first && !this.modal)
        this.toast(`第 ${data.stage} 关首通 · ${rewardText(data.reward)}`)
    }
  }
  tripUI() {
    for (const t of this.s.trips) {
      const ms = remaining(this.s, t)
      const el = this.box.querySelector('[data-trip="' + t.id + '"]')
      if (!el) continue
      el.querySelector('div small').textContent = ms ? duration(ms + 999) : '已完成'
      el.querySelector('[data-f="recall"]').hidden = !ms
      el.querySelector('[data-f="return"]').hidden = !!ms
    }
  }
  idleUI() {
    const s = this.s,
      p = pending(s)
    setHTML($('#fIncome'), money(p) || currency('coins', 0))
    text('#fElapsed', duration(s.idleMs) + ' / 12 小时')
    meter('#fStorage', s.idleMs / capacity)
    setHTML($('#fRate'), currency('coins', this.battle.kit.perMin))
    text('#fNextTicket', s.idleMs === capacity ? '已满' : duration(hour - (s.ticketMs % hour)))
    $('[data-f="collect"]').disabled = !p.coins && !p.tickets
  }
  recentTalent() {
    const b = this.battle
    return b.lastTalent && b.time - b.lastTalent.at < 1.6 && !b.result ? b.lastTalent : null
  }
  refresh() {
    if (this.modal?.kind === 'rrTown' || this.modal?.kind === 'rrReport') refreshYards(this)
    if (this.hunt) return instruments(this.hunt)
    if (this.modal?.kind === 'supply' && this.modal.refreshAt <= Date.now()) {
      delete this.modal.refreshAt
      this.drawModal(true)
    }
    const s = this.s,
      b = this.battle
    for (const el of this.hud.querySelectorAll('.fWallet [data-unit]')) {
      const span = el.lastElementChild,
        value = compact(s[el.dataset.unit])
      if (span.textContent !== value) span.textContent = value
    }
    const wallet = $('.fWallet')
    wallet.classList.toggle('dense', wallet.textContent.length >= 15)
    const ready = hasGoal(s, this.host.records)
    $('.fTopTools [data-f="goals"]').classList.toggle('fDot', ready)
    $('.fNav [data-id="market"]').classList.toggle('fDot', hasGift(s))
    $('.fNav [data-id="draw"]').classList.toggle('fDot', s.tickets >= 10 || gearTickets(s) >= 5)
    $('.fNav [data-id="cabin"]').classList.toggle('fDot', unread(s))
    $('.vRoomLinks [data-f="episodes"]')?.classList.toggle('fDot', unread(s))
    const returns = s.trips.filter((t) => !remaining(s, t)).length
    $('.fNav [data-id="crew"]').classList.toggle('fDot', returns > 0)
    if (this.page === 'crew') {
      const status = $('.fRoster [data-f="trips"]')
      status.classList.toggle('fDot', returns > 0)
      if (this.lastReturns !== returns) {
        const grid = $('#fCrewGrid'),
          top = grid.scrollTop
        this.renderRoster()
        grid.scrollTop = top
      }
    }
    if (this.modal?.kind === 'episodeDetail') {
      for (const t of s.trips) {
        const el = this.box.querySelector('.vWant [data-f="trips"][data-id="' + t.id + '"]')
        if (!el || this.pressed === el) continue
        const ms = remaining(s, t)
        if (ms) {
          const label = duration(ms + 999)
          if (el.textContent !== label) el.textContent = label
        } else {
          el.classList.replace('fMint', 'fGold')
          el.dataset.f = 'meetScout'
          el.textContent = '接站'
        }
      }
    }
    this.lastReturns = returns
    $('.fTopTools [data-f="settings"]').classList.toggle('fDot', !!this.issue || !!this.slot.message)
    if (this.modal?.kind === 'idle') this.idleUI()
    if (this.modal?.kind === 'trips') this.tripUI()
    if (this.page === 'garage') {
      const next = ranks[this.lastRank + 1],
        xp = experience(s)
      if (next) {
        text('.fEngineering small', xp + ' / ' + next.xp + ' 经验')
        $('.fEngineering i').style.width = (xp / next.xp) * 100 + '%'
      }
    }
    if (this.page !== 'fight') return
    const leg = b.leg,
      sky = leg && weatherTypes[leg.sky]
    updateSupport(b, this.paused)
    const auto = $('[data-f="ride"][data-id="auto"]'),
      park = this.main.querySelector('[data-f="ride"][data-id="park"]')
    const control = s.line.auto
    setAttr(auto, 'aria-pressed', String(control))
    setHTML(auto, icon('pilot', 18) + (control ? '自动' : '手动'))
    setAttr(park, 'aria-pressed', String(s.line.standby))
    setAttr(park, 'aria-label', s.line.standby ? '恢复连续行驶' : '到站停车')
    setHTML(park, icon(s.line.standby ? 'play' : 'train', 18) + (s.line.standby ? '连续开' : '到站停'))
    updateRadio(this)
    battleInstruments(this)
    const network = $('#nwEntry')
    network.dataset.f = b.waiting ? 'netSignal' : 'netMap'
    network.classList.toggle('nwCall', b.waiting)
    network.classList.toggle('nwOn', !!leg)
    setAttr(network, 'aria-label', b.waiting ? '接听沿途电台' : '荒原铁路 · N')
    setHTML(network, networkPin(b))
    const weather = leg ? { weather: sky[0], icon: sky[2] } : regionAt(b.stage),
      pin = $('#vWeatherPin')
    setHTML(
      $('#fWeather'),
      icon(weather.icon, 17) +
        '<span>' +
        (!leg && b.region === 'rust' ? '地图' : weather.weather) +
        '</span>',
    )
    setField(pin, 'title', '打开巡航地图 · ' + weather.weather)
    pin.classList.toggle(
      'active',
      leg ? weatherAt(leg, b.time) !== 'clear' : b.region !== 'rust' && weatherHigh(b.time),
    )
    const health = $('.fBattleTop .fHealth')
    const level = b.result ? s.stage : b.stage
    const state = s.pilot.retryIn ? '整备' + (3 - s.pilot.retryIn) + '/3' : s.auto ? '推关' : '固定'
    text('#fLv', shortLevel(level) + '关 · ' + state + ' ›')
    text('#fBest', '最高 ' + shortLevel(s.best))
    const hint = stageLabel(s) + ' · 机车 Lv.' + s.cars[0].lv + ' · 耐久 ' + Math.ceil(b.hp) + '/' + b.kit.hp
    setAttr(health, 'aria-label', hint)
    setField(health, 'title', hint)
    setAttr(health, 'data-march', s.pilot.retryIn ? 'retry' : s.auto ? 'on' : 'hold')
    text('#fHP', compact(Math.ceil(b.hp)) + ' / ' + compact(b.kit.hp))
    text('#fCount', b.defeated + (b.tide?.detonated || 0) + '/' + (b.wave.length + (b.tide?.total || 0)))
    const location = leg
      ? `第${leg.serial + 1}程 · ${stations[leg.to].short}`
      : `巡航 ${b.stage} · ${stageName(b.stage)}`
    text('#fLocation', location)
    setAttr(pin, 'aria-label', '铁路地图与行程 · ' + location + ' · ' + weather.weather)
    $('.fArea').classList.toggle(
      'fBoss',
      b.wave.some((e) => e.kind === 'queen'),
    )
    $('.fHealth').classList.toggle('fLow', b.hp / b.kit.hp < 0.35)
    meter('#fHPbar', b.hp / b.kit.hp)
    meter('#fShield', b.shield / b.kit.hp)
    meter('#fProgress', leg ? b.voyage.progress : b.defeated / b.wave.length)
    text(
      '#fClock',
      b.waiting
        ? '等待应答'
        : this.stopped
          ? '战斗已暂停'
          : b.result
            ? b.result.win
              ? '胜利'
              : '整备中'
            : leg && b.voyage.progress < 1
              ? Math.floor(b.voyage.distance * b.voyage.progress) + '/' + b.voyage.distance + ' km'
              : '剩余 ' + Math.max(0, Math.ceil(b.limit - b.time)) + ' 秒',
    )
    text('#fTip', s.pilot.retryIn && !b.tide && !b.waiting && !b.result
      ? march(s) + '再战第 ' + lastStop(s) + ' 关'
      : currentTip(s, b))
    text('#fBank', activeHint(s))
    setHTML($('.fLive'), liveRow(b.lastShot || b.kit.turrets[0], this.recentTalent()))
    const pilot = s.pilot
    $('#pilotPin').classList.toggle('running', pilot.on)
    setAttr($('#pilotPin'), 'aria-label', '智能值守' + (pilot.on ? '已开启' : '已关闭'))
    text('[data-f="speed"]', s.speed + '×')
    setAttr($('[data-f="speed"]'), 'aria-label', '战斗速度 ' + s.speed + ' 倍，点击切换')
    const pause = $('[data-f="pause"]')
    setField(pause, 'disabled', !!b.result?.tide)
    setHTML(pause, icon(this.stopped ? 'play' : 'pause', 18))
    setAttr(pause, 'aria-label', this.stopped ? '继续战斗' : '暂停战斗')
    const result = $('#fResult')
    result.classList.toggle('tdArrival', !!b.result?.tide)
    result.classList.toggle('nwArrival', !!b.result?.arrival)
    result.classList.toggle('rrRain', !!b.result && !b.result.win)
    setField(result, 'hidden', !b.result)
    if (b.result) {
      setHTML(result, resultRibbon(b))
      if (b.result.tide) text('#fResult time', String(Math.max(0, Math.ceil(b.breakTime))))
    }
    const next = $('#fChallenge')
    setField(next, 'hidden', !!leg || s.auto || !!b.result)
    if (!next.hidden) text('#fChallenge', '挑战第 ' + lastStop(s) + ' 关 ›')
    for (const el of this.main.querySelectorAll('.fSkill')) {
      const skill = el.dataset.id,
        t = b.cool[skill]
      setField(
        el,
        'disabled',
        this.stopped ||
          b.waiting ||
          t > 0 ||
          !!b.result ||
          (skill === 'pulse' && b.siege?.intro > 0 && b.focus === b.siege.e.id) ||
          (skill === 'repair'
            ? b.hp >= b.kit.hp && !b.tide?.acid && !b.tide?.blocked
            : !b.enemies.length || !!b.mainRound),
      )
      el.querySelector('i').style.transform = 'scaleY(' + t / (skill === 'repair' ? 16 : b.kit.pulseCd) + ')'
      const remain = t > 0 ? Math.ceil(t) + 's' : ''
      const em = el.querySelector('em')
      if (em.textContent !== remain) em.textContent = remain
    }
    updateTideHud(this)
  }
  update(dt) {
    if (this.hunt) return this.hunt.update(dt)
    const b = this.battle
    if (this.modal?.task) activityTick(this, dt)
    if (!this.paused) {
      if (b.time >= 0.6 && pursueOrder(this)) return
      const live = this.s.pilot.on && !this.modal && this.page === 'fight'
      // Avoid rearranging posts, spending or sending people away under a
      // player's fingers in a management screen or confirmation dialog.
      if (live && this.s.pilot.jobs && (this.jobPoll -= dt) <= 0) {
        this.jobPoll = 1
        accrue(this.s, Date.now(), b.kit.perMin)
        const previous = this.s.mail.length
        if (dispatch(this.s)) {
          b.refit()
          this.savePoint()
          if (previous < this.s.mail.length) this.toast('外勤归来 · 收到新的乘客来信')
        }
      }
      const impact = this.hitStop > 0 && this.page === 'fight'
      if (impact) this.hitStop -= dt
      const step = impact ? dt * 0.37 : dt
      this.world.impact = impact
      for (let i = 0; i < this.s.speed; i++) {
        if (this.page === 'fight') this.view.ordnance.advance(step)
        if (live && b.time === 0 && !b.result && this.s.pilot.team) {
          accrue(this.s, Date.now(), b.kit.perMin)
          const index = autoTeam(this.s)
          if (index >= 0) {
            b.refit()
            this.savePoint()
            this.render(true, true)
            this.toast('值守换队 · ' + doctrines[index].name + '出战')
          }
        }
        if (this.s.pilot.on) assist(b)
        b.tick(step)
        if (b.waiting) break
        if (b.ride && b.result && b.breakTime <= 0 && this.s.line.standby) return this.host.menu()
        if (b.ride?.incoming?.left === 0 && !b.result) return rideCommand(this, 'engage')
      }
    }
    if (b.ride && !this.paused) {
      updateRadio(this)
      if (b.siege || b.ambush || b.drive?.cast) battleInstruments(this)
    }
    this.poll -= dt
    if (this.poll <= 0) {
      accrue(this.s, Date.now(), b.kit.perMin)
      this.refresh()
      this.poll = this.page === 'fight' ? 0.12 : 0.35
    }
  }
  savePoint(now = Date.now()) {
    if (this.closed || this.suspended || this.rewards?.locked) return null
    accrue(this.s, now, this.battle.kit.perMin)
    const ok = this.slot.persist(this.s)
    const msg = ok ? this.slot.message : this.slot.message || '校验失败，请保留上次存档。'
    if (this.issue !== msg) {
      this.issue = msg
      if (msg) this.toast(msg)
    }
    return null
  }
  suspend(now = Date.now()) {
    if (this.rewards?.locked) return
    // Activity and WebView notifications can arrive in either order. The
    // first one closes the earning interval, even if pagehide follows later.
    if (this.suspended) return
    this.reel?.stop()
    this.savePoint(now)
    this.suspended = true
  }
  returned(inUpdates = false) {
    if (!this.suspended) return
    this.suspended = false
    if (this.hunt) {
      this.savePoint()
      if (!this.modal && !this.hunt.battle.result) this.hunt.pause()
      return
    }
    const live = !inUpdates && !this.paused && (!this.modal || this.modal.kind === 'idle')
    const { gap, report } = settleAbsence(this.s, Date.now(), live)
    if (report) {
      if (report.wins || report.losses) {
        if (this.s.line.active && !this.s.line.standby && this.page === 'fight' && !this.stationDoor)
          beginLine(this.s)
        this.battle.start()
      } else this.battle.refit()
      this.render(true, !!(report.swaps || report.upgrades))
    } else this.refresh()
    if (gap) this.savePoint()
    if (!inUpdates && (report || (gap >= 60000 && !this.modal)))
      this.open('idle', { report }, this.modal?.kind === 'idle')
  }
  snapshot() {
    const b = this.battle
    return {
      id: this.id,
      fleet: true,
      tab: this.page,
      hunt: this.hunt?.snapshot(),
      range: this.world.range?.info(),
      dialog: this.modal?.kind || '',
      paused: this.paused,
      profile: this.s,
      ride: rideSummary(b),
      freightRun: b.freighter && { ...b.freighter, ...guardStatus(b) },
      aid: b.aid,
      siege: siegeInfo(b),
      drive: driveInfo(b),
      tide: tideInfo(b),
      breakerPoints: this.world.tideStage?.breaker.points.map((p) => this.view.project(p.x, p.y, p.z)),
      beast: this.world.giant?.projected.map(({ x, y }) => ({ x, y })) || [],
      locomotive: this.world.cars[0]?.main?.index,
      firing: this.world.round?.k,
      activity: this.modal?.task,
      selection: this.modal?.stage,
      room: this.room,
      guest: this.guest,
      residents: this.world.cabin?.people.map((a) => [a.id, a.action]),
      region: b.region,
      weather: b.leg ? weatherAt(b.leg, b.time) !== 'clear' : weatherHigh(b.time),
      leg: b.leg,
      waiting: b.waiting,
      answered: b.answered,
      hour: clockAt(b.departWins, b.time),
      sky: weatherAt(b.leg, b.time),
      car: this.car,
      preview: this.look ? bodyForm(carOf(this.s, this.car)?.lv || 1).next : null,
      garageAngle: this.page === 'garage' ? this.world.angle : null,
      stage: b.stage,
      time: b.time,
      hp: b.hp,
      shield: b.shield,
      talent: b.lastTalent,
      assistCast: b.usedSupport,
      kit: b.kit,
      cool: b.cool,
      focus: b.focus,
      result: b.result,
      targets: b.enemies.map(({ id, kind, mark, warden, wing, phase, hp, max }) => ({
        warden,
        wing,
        phase,
        hp,
        max,
        id,
        kind,
        mark,
        ...this.world.targetScreen.get(id),
      })),
      portrait: this.live?.actor && {
        id: this.live.actor.id,
        exhibit: !!this.modal?.exhibit,
        angle:this.live.angle,
        zoom:this.live.zoom,
        detailed:this.live.actor.detailed,
        ...this.live.renderer.info.memory,
        ...this.live.renderer.info.render,
      },
      resources: { ...this.view.renderer.info.memory },
      storage: this.slot.status,
      warning: this.issue,
      adHold: !!this.rewards?.locked,
      soundHeld: audio.held,
    }
  }
  fitPlan() {
    if (this.modal?.kind !== 'netMap') return
    const panel = this.box.querySelector('.nwDetails')
    const footer = this.box.querySelector('.nwSetup')
    if (footer) footer.hidden = panel.scrollHeight <= panel.clientHeight + 3
    // Each segment is positioned relative to the scrolling row itself.
    const stop = panel.querySelector('.nwSegments [aria-pressed=true]')
    if (stop) {
      const row = stop.parentElement
      row.scrollLeft = stop.offsetLeft + (stop.offsetWidth - row.clientWidth) / 2
    }
  }
  resize() {
    this.frozenMap = null
    this.fitPlan()
    this.fitAtlas?.()
    this.live?.resize()
    this.world.resize()
  }
  draw(dt) {
    if (this.reel) return this.reel.draw()
    // The dispatcher, journal and settings all cover a paused world.
    // resize() clears this cache on each quality or viewport change.
    const book = this.modal?.kind === 'cmBook'
    if (book && !this.modal.art) this.live?.draw(dt)
    const covered = book || this.modal?.kind === 'settings' ||
      (this.modal?.kind?.startsWith('net') && this.page === 'fight')
    const map = covered ? this.modal : null
    if (map && map === this.frozenMap && dt) return
    this.drawTime += dt
    if (dt && this.view.eco && this.drawTime < 1 / 30 - 0.0005) return
    this.frozenMap = map
    this.world.draw(this.drawTime, this.paused, this.modal ? 0 : this.slowMo ? 0.4 : 1)
    if (this.world.range) {
      const { shots, hits, damage } = this.world.range
      text('#fRangeHits', `${shots} 轮 · ${hits} 命中`)
      text('#fRangeDamage', `累计 ${compact(Math.round(damage))} 伤害`)
    }
    this.drawTime = 0
  }
  destroy() {
    this.rewards?.close()
    this.savePoint()
    this.closed = true
    this.events.abort()
    clearTimeout(this.timer)
    this.close()
    this.live?.destroy()
    this.world.destroy()
  }
}
