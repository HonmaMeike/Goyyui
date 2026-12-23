import { audio } from './audio.js'
import { assist } from './fleetPilot.js'
import { travel } from './fleetState.js'
import { Expedition } from './fleetBattle.js'
import { depart } from './fleetHunt.js'
import { recommendedThreat } from './huntBattle.js'
import { unlockedRivals, rivals } from './huntData.js'
import {
  stations,
  explored,
  pathsBetween,
  lineId,
  accessible,
  setItinerary,
  cancelItinerary,
  copyNetwork,
  forecastLeg,
} from './railNetwork.js'

export function intercept(s, leg) {
  const id = leg.variant % unlockedRivals(s)
  return { id, name: rivals[id].name, level: recommendedThreat(s, id) }
}
export function chart(s, id) {
  const n = s.network,
    p = n.plan
  if (p)
    return {
      path: p.path.slice(p.index - 1),
      crew: p.crew,
      loop: p.loop,
      risk: p.risk,
      advance: s.auto,
      edit: false,
      step: 1,
    }
  // Suggest a nearby unvisited station. This never auto-starts a route.
  const bits = explored(n.lines)
  const paths = stations.map((_, to) => pathsBetween(n.lines, n.at, to)[0]).filter(Boolean)
  const cost = (path) => path.length + (bits & (1 << path.at(-1)) ? 10 : 0)
  paths.sort((a, b) => cost(a) - cost(b))
  const eclipse = id === 'eclipse' && n.at !== 7
  const path = eclipse ? pathsBetween(n.lines, n.at, 7)[0] : paths[0]
  return {
    path,
    risk: eclipse,
    crew: false,
    loop: false,
    advance: s.auto,
    edit: false,
    step: eclipse ? path.length - 1 : 1,
  }
}
// Do a real dry run of the selected leg. This is intentionally a projection:
// same gear and crew, no optional purchases, detours or manual shots.
export function estimate(s, m) {
  const { path, risk, advance, step } = m
  const p = s.network.plan
  const from = path[step - 1],
    to = path[step],
    offset = step - 1
  const key = [
    from,
    to,
    offset,
    risk,
    advance,
    s.stage,
    s.wins,
    s.network.legs,
    s.pilot.on,
    s.pilot.pulse,
    s.pilot.repair,
    p?.pick,
  ].join(',')
  if (m.check?.key === key) return m.check
  const stage =
    advance && offset
      ? Math.min(Number.MAX_SAFE_INTEGER, s.best + offset + Number(s.stage > s.best))
      : s.stage
  const sample = { ...s, stage, auto: false, network: copyNetwork(s.network) }
  const n = sample.network
  n.plan = null
  n.legs += offset
  n.at = from
  setItinerary(sample, [from, to], risk, true)
  if (p && step === 1 && p.pick >= 0) {
    n.plan.pick = p.pick
    n.plan.crew = p.crew
  }
  const b = new Expedition(sample)
  b.preview = true
  const counters = { repairs: 0, pulses: 0 }
  for (let i = 0; i < 60 * (b.limit + 1) && !b.result; i++) {
    assist(b, s.pilot, counters)
    b.tick(1 / 60)
  }
  const leg = forecastLeg(s.network, from, to, risk, offset)
  const readout = b.result?.win ? Math.ceil((100 * b.hp) / b.kit.hp) : 0
  m.check = {
    key,
    leg,
    stage,
    readout,
    won: b.result?.win,
    dps: Math.round(b.kit.dps),
    radar: b.kit.values.radar > 0,
  }
  return m.check
}

export function railMap(f, id) {
  if (f.fromStation) return f.toast('先回巡航，再调度荒原铁路')
  if (f.hunt) return
  f.open('netMap', chart(f.s, id), f.modal?.kind === 'route')
}
function go(f) {
  f.stopped = false
  f.battle.start()
  f.go('fight')
  f.savePoint()
  f.host.resumeClock()
  audio.fx('go')
}
function reroute(f, m, to) {
  const n = f.s.network
  if (!stations[to]) return
  const i = m.path.indexOf(to)
  if (m.edit) {
    if (i === 0 && m.path.length === 1) return
    if (i >= 0) m.path = m.path.slice(0, i + 1)
    else if (accessible(n.lines, lineId(m.path.at(-1), to))) m.path.push(to)
    else return f.toast('请点相邻车站，灰色联络线需先到达两端')
    m.step = Math.max(1, m.path.length - 1)
  } else if (n.at === to) return f.open('netBook', { id: n.at })
  else {
    m.path = pathsBetween(n.lines, n.at, to)[0]
    m.step = m.path.length - 1
  }
  f.drawModal(true)
}
export function lineCommand(f, cmd, id) {
  const { s, battle: b, modal: m } = f,
    p = s.network.plan,
    i = Number(id)
  if (f.hunt) return
  switch (cmd) {
    case 'netMap':
      return railMap(f, id)
    case 'netSeven':
      return f.open('route', { stage: b.stage }, true)
    case 'netBook':
      return f.open('netBook', { id: s.network.at })
    case 'netPage':
      if (m?.kind === 'netBook' && stations[i] && explored(s.network.lines) & (1 << i)) {
        m.id = i
        f.drawModal(true)
      }
      return
    case 'netGuide':
      return f.open('netGuide')
    case 'netSignal':
      if (b.waiting && f.page === 'fight') return f.open('netSignal')
      return f.toast('当前没有待接听的信号')
    case 'netCancel':
      if (p) return f.open('netCancel')
      return
    case 'netStop':
      if (m?.kind !== 'netCancel' || !cancelItinerary(s)) return
      if (m.stage) travel(s, m.stage, m.advance)
      go(f)
      return f.toast('行程结束 · 已保留 ' + stations[s.network.at].name + ' 的到站记录')
    case 'netContinue':
      f.stopped = false
      f.go('fight')
      if (b.waiting) f.open('netSignal')
      return
    case 'netReply': {
      if (m?.kind !== 'netSignal' || !b.waiting || !p) return
      const duel = b.leg.event === 6 && i === 1 ? intercept(s, b.leg) : null
      if (!b.choose(i)) return f.toast('当前物资不足，请换一种方案')
      f.close()
      f.stopped = false
      f.savePoint()
      if (duel) return depart(f, duel.id, duel.level, true)
      f.refresh()
      f.host.resumeClock()
      return audio.fx('ding')
    }
    case 'netSetup': {
      const panel = f.box.querySelector('.nwDetails')
      if (!panel) return
      const rules = panel.querySelector('.nwRules')
      const top = rules.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop
      const limit = Math.min(top - 6, panel.scrollHeight - panel.clientHeight)
      panel.scrollTo({
        top: panel.scrollTop < limit - 2 ? limit : 0,
        behavior: f.world.still ? 'instant' : 'smooth',
      })
      return
    }
    case 'netSwitch':
      if (m?.kind !== 'netMap' || !Number.isInteger(i)) return
      if (i >= 1 && i < m.path.length) {
        m.step = i
        f.drawModal(true)
      }
      return
  }
  if (m?.kind !== 'netMap') return
  if (p) {
    if (cmd === 'netStation') {
      const step = m.path.indexOf(i)
      if (step > 0) {
        m.step = step
        f.drawModal(true)
      } else if (explored(s.network.lines) & (1 << i)) f.open('netBook', { id: i })
      else f.toast('正在行驶，结束本次行程后可重新选路')
    }
    return
  }
  switch (cmd) {
    case 'netStation':
      return reroute(f, m, i)
    case 'netEdit':
      m.edit = !m.edit
      if (m.edit) {
        m.path = [s.network.at]
        m.step = 1
      } else if (m.path.length < 2) Object.assign(m, { path: chart(s).path, step: 1 })
      break
    case 'netAlt': {
      const paths = pathsBetween(s.network.lines, s.network.at, m.path.at(-1))
      if (!paths.length) return
      const old = paths.findIndex((path) => String(path) === String(m.path))
      m.path = paths[(old + 1) % paths.length]
      m.step = m.path.length - 1
      break
    }
    case 'netRisk':
      m.risk = !!i
      break
    case 'netCrew':
      m.crew = !!i
      if (!m.crew) m.loop = false
      break
    case 'netLoop':
      if (m.crew) m.loop = !m.loop
      break
    case 'netAdvance':
      m.advance = !m.advance
      break
    case 'netGo':
      if (!setItinerary(s, m.path, m.risk, m.crew, m.loop)) return f.toast('请先选一条连通的线路')
      s.auto = m.advance
      s.pilot.retryIn = 0
      return go(f)
    default:
      return
  }
  f.drawModal(true)
}
