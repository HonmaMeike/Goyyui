import { audio } from './audio.js'
import { passengers } from './fleetCast.js'
import { nextLeg } from './line.js'
import { applyPlan, keepPlan, previewPlan, comparePlans, doctrines } from './fleetFormations.js'
import { stageHint, stageForecast } from './fleetMap.js'
import { startOf, lastStop, circuit, validStage, parseStage } from './fleetRoutes.js'
import { readBeat, readyStory, ownsTrinket } from './fleetEpisodes.js'
import {
  makeTask,
  playTask,
  cableTick,
  inGreen,
  turnPage,
  shortTrip,
  seekLetter,
  available,
  arrange,
  spendTime,
  swapActivity,
  rooms,
  company,
  visited,
} from './fleetActivities.js'
import { rewardText } from './fleetPanels.js'
import { endTrip } from './fleetState.js'

const setStage = (f, n) => {
  const m = f.modal
  if (m?.kind !== 'route' || !validStage(n)) return
  m.stage = n
  f.drawModal(true)
}
// Keep the real text field mounted so keyboards and caret positions survive
// a forecast change. Invalid input must never launch the previous selection.
export function updateStageInput(f, field) {
  const m = f.modal
  if (m?.kind !== 'route') return
  const n = parseStage(field.value)
  const forecast = f.box.querySelector('.vForecast')
  field.setAttribute('aria-invalid', String(!n))
  f.box.querySelector('#vStageHelp').textContent = n ? stageHint : '请输入 1 至 ' + Number.MAX_SAFE_INTEGER + ' 的整数'
  if (!n) {
    for (const button of forecast.querySelectorAll('[data-f=travel], [data-f=pioneer], [data-f=formations]'))
      button.disabled = true
    return
  }
  m.stage = n
  forecast.innerHTML = stageForecast(f.s, m)
}
function restorePlans(f) {
  const k = f.stack.findIndex((p) => p.kind === 'formations')
  if (k < 0) return f.close()
  f.stack.length = k + 1
  f.modal.scores = null
}
function switchPlan(f, i, allowAway = false) {
  const p = previewPlan(f.s, i)
  if (!p?.changed) return
  if (p.pending.length && !allowAway) return f.open('inspectPlan', { id: i })
  if (!applyPlan(f.s, i, allowAway)) return
  restorePlans(f)
  f.mutated({ message: i === -1 ? '已撤回上一次切换' : '已切换至' + doctrines[i].name + ' · 可撤回' })
}
function startTale(f, id) {
  const s = f.s
  if (!readyStory(s, id)) return
  const scene = readBeat(s, id)
  const task = scene.action ? makeTask(id, f.world.still) : null
  f.open('scene', { id, task }, ['scene', 'epilogue'].includes(f.modal?.kind))
}
function progress(f, action) {
  const m = f.modal
  if (m?.kind !== 'scene') return
  if (action === 'solved') return m.task?.won && startTale(f, m.id)
  if (m.task) return
  const result = turnPage(f.s, m.id, action)
  if (!result) return
  f.savePoint()
  if (result.item) {
    f.open('epilogue', { id: m.id, ...result }, true)
    f.render(true, true)
    audio.fx(result.fresh ? 'rare' : 'arrive')
  } else startTale(f, m.id)
}
function respond(f, key) {
  const task = f.modal?.task
  const prev = task?.misses
  if (!task || !playTask(task, key)) return
  if (task.type === 'signal') audio.fx(task.wrong ? 'miss' : 'lamp' + key)
  else if (task.type === 'cable') audio.fx(task.misses > prev ? 'miss' : task.cool ? 'lock' : 'tap')
  else audio.fx('cog')
  if (task.won) {
    // The animation and the next line are separate views. Store the next
    // line now, so leaving from the celebration won't repeat the exercise.
    turnPage(f.s, f.modal.id, 'solved')
    f.savePoint()
    audio.fx('level')
  }
  f.drawModal(true)
}
export function activityTick(f, dt) {
  const task = f.modal?.task
  if (task?.type !== 'cable' || !task.playing || task.won || task.fail) return
  const inside = inGreen(task)
  cableTick(task, dt)
  if (task.fail) {
    audio.fx('lose')
    f.drawModal(true)
    return
  }
  if (inGreen(task) && !inside) audio.fx('inRange')
  const bar = f.box.querySelector('.vAim')
  if (!bar) return
  bar.style.setProperty('--pos', task.pos * 100 + '%')
  bar.classList.toggle('inside', inGreen(task))
  f.box.querySelector('#vSeconds').textContent = Math.ceil(task.limit - task.time) + ' 秒'
}
export function storyKeys(f, e, code) {
  if (e.target.id === 'fRoute' && (code === 'Enter' || code === 'NumpadEnter')) {
    e.preventDefault()
    if (parseStage(e.target.value)) e.target.blur()
    return true
  }
  if (e.target.matches('input,select,textarea')) return false
  const m = f.modal
  if (!m) {
    if (e.repeat) return false
    if (code === 'KeyB') f.open('formations', { stage: f.battle.stage, leg: nextLeg(f.s) })
    else if (code === 'KeyM' || (code === 'KeyR' && f.page !== 'fight'))
      f.open('route', { stage: f.s.stage, leg: nextLeg(f.s) })
    else if (code === 'KeyJ') f.open('episodes')
    else return false
  } else if (m.kind === 'scene' && code === 'KeyF' && m.task?.type === 'cable' && !m.task.won) {
    if (!e.repeat && !m.task.fail) respond(f, 0)
  } else if (
    m.kind === 'scene' &&
    code === 'KeyF' &&
    !e.repeat &&
    (readBeat(f.s, m.id).next || m.task?.won)
  ) {
    progress(f, m.task?.won ? 'solved' : 'next')
  } else if (m.kind === 'scene' && m.task?.type === 'signal' && /^Digit[123]$/.test(code)) {
    if (!e.repeat) respond(f, Number(code.at(-1)) - 1)
  } else if (m.kind === 'route' && ['ArrowLeft', 'ArrowRight'].includes(code)) {
    setStage(f, m.stage + (code === 'ArrowLeft' ? -1 : 1))
  } else return false
  e.preventDefault()
  return true
}
function enterRoom(f, n) {
  f.room = n
  f.guest = available(f.s, f.s.guests[n]) ? f.s.guests[n] : company(f.s, n)[0]
  f.go('cabin')
}
export function filterGuests(f) {
  const search = f.box.querySelector('#vFindGuest')
  if (!search) return
  const query = search.value.trim()
  let count = 0
  for (const entry of f.box.querySelectorAll('.vGuests button')) {
    const id = Number(entry.dataset.id),
      guest = passengers[id]
    entry.hidden =
      ![guest.name, guest.line, guest.job].some((v) => v.includes(query)) ||
      !!(f.modal.fresh && visited(f.s, f.room, id))
    if (!entry.hidden) count++
  }
  f.box.querySelector('#vGuestCount').textContent = count
    ? '共 ' + count + ' 位 · 此处首次相聚有礼物'
    : '没有符合条件的乘客'
}
export const journeyCommands = {
  locate: (f) => setStage(f, f.s.stage),
  highest: (f) => setStage(f, f.s.best),
  frontier: (f) => setStage(f, lastStop(f.s)),
  upcoming: (f) => setStage(f, f.s.stage + 1),
  station: (f, key) => {
    const start = startOf(f.modal.stage, key)
    setStage(f, Math.max(start, Math.min(start + 4, lastStop(f.s))))
  },
  lap: (f, id) => setStage(f, Math.min(Number.MAX_SAFE_INTEGER, f.modal.stage + circuit * Number(id))),
  pickStop: (f, id) => setStage(f, Number(id)),
  less: (f) => setStage(f, f.modal.stage - 1),
  more: (f) => setStage(f, f.modal.stage + 1),
  formations: (f, id) =>
    f.open('formations', { stage: Number(id) || f.battle.stage, leg: f.modal?.leg || nextLeg(f.s) }),
  inspectPlan: (f, id) => f.open('inspectPlan', { id: Number(id) }),
  drill: (f) => {
    f.modal.scores = comparePlans(f.s, f.modal.stage, f.modal.leg)
    f.drawModal(true)
  },
  applyPlan: (f, id) => switchPlan(f, Number(id)),
  skipAway: (f, id) => switchPlan(f, Number(id), true),
  recordPlan: (f, id) => f.open('writePlan', { id: Number(id), clear: false }),
  clearPlan: (f, id) => f.open('writePlan', { id: Number(id), clear: true }),
  confirmPlan: (f) => {
    const { id, clear } = f.modal
    if (!keepPlan(f.s, id, clear)) return
    f.savePoint()
    restorePlans(f)
    f.drawModal()
    f.toast(doctrines[id].name + (clear ? '已恢复自动搭配' : '已记住当前编组'))
  },
  episodes: (f) => f.revisit('episodes'),
  episodeDetail: (f, id) => f.revisit('episodeDetail', { id: Number(id) }),
  readChapter: (f, id) => startTale(f, Number(id)),
  seekLetter: (f, id) => f.open('seekLetter', { id: Number(id), route: shortTrip(f.s) }),
  sendScout: (f) => {
    const { id, route } = f.modal
    if (!seekLetter(f.s, id, route, true)) return f.toast('外勤状态已更新，请重新选择')
    f.mutated({ action: 'back', message: passengers[id].name + '已出发，接站后可收信' })
  },
  meetScout: (f, id) => {
    const outcome = endTrip(f.s, Number(id))
    if (!outcome) return
    f.mutated({ model: false })
    f.open('letter', { id: Number(id), reward: outcome.reward, story: true })
  },
  pageStory: (f, id) => progress(f, id),
  choice: (f, id) => progress(f, Number(id)),
  taskTap: (f, id) => respond(f, Number(id)),
  retryTask: (f, id) => {
    f.modal.task = makeTask(f.modal.id, id === 'easy' || f.modal.task.easy)
    f.drawModal(true)
  },
  again: (f) => startTale(f, f.modal.id),
  hang: (f, id) => {
    const key = Number(id)
    if (key !== -1 && !ownsTrinket(f.s, key)) return
    f.s.charm = key < 0 ? null : key
    f.mutated({ message: key < 0 ? '挂件已收回' : '挂件已装上车头和车内' })
  },
  cabinet: (f) => f.revisit('cabinet'),
  room: (f, id) => enterRoom(f, Number(id)),
  inside: (f) => enterRoom(f, f.room),
  floor: (f, id, e) => {
    const who = f.world.cabin?.pick(e.clientX, e.clientY)
    if (who !== undefined) journeyCommands.visit(f, who)
  },
  swapSeat: (f) => {
    if (!swapActivity(f.s, f.room, f.guest)) return
    f.render(true)
    f.savePoint()
    f.world.cabin?.attend(f.guest)
    audio.fx('inRange')
  },
  rotateCab: (f, id) => f.world.cabin?.rotate(Number(id)),
  zoomCab: (f) => f.world.cabin?.zoom(),
  visit: (f, id) => {
    const who = Number(id)
    if (!available(f.s, who)) return
    f.guest = who
    f.world.cabin?.greet(who)
    f.cabinUI()
  },
  inviteGuest: (f) => f.open('inviteGuest', { room: f.room }),
  newGuests: (f) => {
    f.modal.fresh = !f.modal.fresh
    f.box.querySelector('[data-f=newGuests]').setAttribute('aria-pressed', String(f.modal.fresh))
    filterGuests(f)
  },
  chat: (f, id) => {
    f.world.cabin?.greet(f.guest)
    f.cabinUI(id === '1')
  },
  favorite: (f, id) => {
    if (!arrange(f.s, f.room, Number(id))) return
    f.guest = Number(id)
    f.mutated({ action: 'close', model: false })
    f.world.cabin?.greet(f.guest)
  },
  hangout: (f) => {
    const outcome = spendTime(f.s, f.room, f.guest)
    if (!outcome) return
    f.world.cabin?.greet(f.guest, true)
    f.savePoint()
    f.cabinUI()
    audio.fx(['ding', 'inRange', 'cog'][f.room])
    f.toast(rooms[f.room].name + ' · ' + passengers[f.guest].name + '  ' + rewardText(outcome))
  },
}
