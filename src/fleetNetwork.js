import { realms } from './meridian.js'
import { chart, intercept } from './itinerary.js'
import { beginLine, nextLeg } from './line.js'
import { audio } from './audio.js'
import { validStage } from './fleetRoutes.js'
import { travel } from './fleetState.js'
import { depart } from './fleetHunt.js'
import {
  stations,
  hasBit,
  shortestPaths,
  explored,
  pathsBetween,
  lineId,
  accessible,
  setItinerary,
  cancelItinerary,
  forecastLeg,
} from './railNetwork.js'

export function railMap(f, id) {
  if (f.fromStation) return f.toast('先回巡航，再调度荒原铁路')
  if (f.hunt) return
  if (f.modal?.kind === 'route' && f.stack.at(-2)?.kind === 'netMap') return f.back()
  const target = { region1: 1, region2: 2, region3: 3, region4: 4 }[id]
  const plan = chart(f.s, id)
  const realm = target ?? stations[f.s.network.at].realm
  if (id === 'eclipse') return f.open('netMap', { ...plan, realm: 0 }, f.modal?.kind === 'route')
  f.open('netWorld', { realm, draft: plan }, f.modal?.kind === 'route')
}
function go(f) {
  beginLine(f.s)
  f.s.line.standby = false
  if (f.stationDoor === 'network') {
    f.savePoint()
    return f.host.takeTrain()
  }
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
    else if (accessible(n.lines, lineId(m.path.at(-1), to), n.bridges)) m.path.push(to)
    else return f.toast('请点相邻站，联络线需到访两端，专线还需修复')
    m.step = Math.max(1, m.path.length - 1)
  } else if (n.at === to) return f.open('netBook', { id: n.at })
  else {
    m.path = pathsBetween(n.lines, n.at, to, n.bridges)[0]
    m.step = m.path.length - 1
  }
  f.drawModal(true)
}
// Preserve a route draft when crossing a region boundary, and never create
// a modal cycle between the book, atlas, and regional station picker.
function openRegion(f, realm, to) {
  if (!realms[realm]) return
  const index = f.stack.findIndex((m) => m.kind === 'netMap' || m.kind === 'netWorld')
  let m = f.stack[index]
  if (index >= 0) f.stack.length = index + 1
  if (m?.kind === 'netWorld') {
    m.realm = realm
    const next = { kind: 'netMap', ...m.draft, realm, path: m.draft.path.slice() }
    f.stack.push(next)
    m = next
  } else if (m?.kind !== 'netMap') {
    f.stack.pop()
    m = { kind: 'netMap', ...chart(f.s), realm }
    f.stack.push(m)
  }
  m.realm = realm
  const n = f.s.network
  // Entering another region must not leave a prominent Depart button
  // pointing at a station invisible on the map. Never change a live plan.
  if (!n.plan && !m.edit && to === undefined && stations[m.path.at(-1)].realm !== realm) {
    const routes = shortestPaths(n.lines, n.at, n.bridges)
    to = routes
      .filter((path) => path.length > 1 && stations[path.at(-1)].realm === realm)
      .sort((a, b) => a.length - b.length)[0]
      ?.at(-1)
  }
  if (stations[to] && !n.plan && !m.edit && to !== n.at) return reroute(f, m, to)
  f.drawModal()
}
export function lineCommand(f, cmd, id) {
  const { s, battle: b, modal: m } = f,
    p = s.network.plan,
    i = Number(id)
  if (f.hunt) return
  switch (cmd) {
    case 'netMap':
      return railMap(f, id)
    case 'netWorld': {
      if (m?.kind !== 'netMap') return
      // Return to the world board without committing or losing any choices.
      const old = f.stack.at(-2)
      const draft = { ...m }
      delete draft.kind
      delete draft.at
      if (old?.kind === 'netWorld') {
        old.realm = m.realm
        old.draft = draft
        return f.back()
      }
      return f.open('netWorld', { realm: m.realm, draft }, true)
    }
    case 'netLand':
      if (m?.kind === 'netWorld' && realms[i]) {
        m.realm = i
        f.drawModal()
      }
      return
    case 'netRealm':
      return openRegion(f, i)
    case 'netLocate':
      if (stations[i]) return openRegion(f, stations[i].realm, i)
      return
    case 'netAtlas': {
      const draft = m?.kind === 'netWorld' ? m.draft : m
      return f.open('netAtlas', { id: s.network.at, draft })
    }
    case 'netPlot':
      if (m?.kind !== 'netAtlas') return
      if (p || m.draft?.edit) return f.back()
      return openRegion(f, stations[m.id].realm, m.id)
    case 'netChapter': {
      if (m?.kind !== 'netBook' || !realms[i]) return
      m.realm = i
      m.id = stations.findIndex((a, k) => a.realm === i && hasBit(explored(s.network.lines), k))
      if (m.id === -1) m.id = 8 * i
      f.drawModal(true)
      return
    }
    case 'netSeven': {
      // Keep an uncommitted map behind the picker, even when arriving via
      // the world view. Choosing a stage must not dispatch a draft train.
      if (!p && m?.kind === 'netWorld') {
        const draft = m.draft
        f.open('netMap', { ...draft, path: draft.path.slice(), realm: stations[draft.path.at(-1)].realm })
      }
      const draft = f.modal
      const leg =
        draft?.kind === 'netMap' && !p && draft.path.length > 1
          ? forecastLeg(s.network, draft.path[0], draft.path[1], draft.risk)
          : nextLeg(s)
      return f.open('route', { stage: draft?.difficulty ?? s.stage, leg, draft: draft?.kind === 'netMap' && !p })
    }
    case 'netBook': {
      const realm = m?.realm ?? stations[s.network.at].realm
      const stop =
        Number.isInteger(i) && stations[i]
          ? i
          : stations[s.network.at].realm === realm
            ? s.network.at
            : realm * 8
      return f.open('netBook', { id: stop, realm: stations[stop].realm })
    }
    case 'netPage':
      if (m?.kind === 'netBook' && stations[i]) {
        m.id = i
        m.realm = stations[i].realm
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
      if (m?.kind !== 'netCancel' || !p) return
      if (m.stage !== undefined) {
        if (!travel(s, m.stage, m.advance)) return
        return go(f)
      }
      cancelItinerary(s)
      s.line.standby = true
      f.stationDoor = 'network'
      f.battle.start()
      f.savePoint()
      f.close()
      return railMap(f)
    case 'netContinue':
      if (f.stationDoor === 'network') return f.host.takeTrain()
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
      if (duel) {
        if (b.ride) {
          s.line.duel = { id: duel.id, level: duel.level, state: 'active' }
          b.ride.incoming = { id: duel.id, name: duel.name, engaged: true, left: 0 }
        }
        return depart(f, duel.id, duel.level, true)
      }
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
        m.realm = stations[m.path[i]].realm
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
        m.realm = stations[m.path[step]].realm
        f.drawModal(true)
      } else if (hasBit(explored(s.network.lines), i)) f.open('netBook', { id: i })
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
      const paths = pathsBetween(s.network.lines, s.network.at, m.path.at(-1), s.network.bridges)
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
      if (!validStage(m.difficulty ?? s.stage) || typeof m.advance !== 'boolean') return f.toast('请重新选择难度')
      if (!setItinerary(s, m.path, m.risk, m.crew, m.loop)) return f.toast('请先选一条连通的线路')
      travel(s, m.difficulty ?? s.stage, m.advance)
      s.pilot.retryIn = 0
      return go(f)
    default:
      return
  }
  f.drawModal(true)
}
