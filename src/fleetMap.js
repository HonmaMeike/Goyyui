import { art } from './equipmentArt.js'
import { heads } from './arena/catalog.js'
import { activeLinks } from './cataclysm/links.js'
import { icon } from './icons.js'
import { stations, weatherTypes } from './railNetwork.js'
import { march } from './stageStatus.js'
import { wardenName } from './roadEvents.js'
import { forecastBattle } from './itinerary.js'
import { nextLeg } from './line.js'
import { journeyWave, leaderTitle } from './lineBattle.js'
import { passengers } from './fleetCast.js'
import { monsters, wave } from './fleetBattle.js'
import { regions, sectors, stops, validStage, lastStop, lapOf, startOf, zone, isBoss } from './fleetRoutes.js'
import { chassis, compact, aims, weapons } from './fleetCatalog.js'
import { episodes, readyStory } from './fleetEpisodes.js'
import { stagePrize } from './fleetState.js'
import { doctrines, previewPlan } from './fleetFormations.js'
import { action, code, labelGun, money } from './fleetPanels.js'
import { shortButton } from './fleetCards.js'

// This is a difficulty scale, independent of the railway destination.
// A record doesn't tell us which lower stops were actually visited.
function difficultyBoard(s, n) {
  const lap = lapOf(n)
  return `<div class="vPaper ${n > 9999999 ? 'vLongRows' : n > 999 ? 'vWideRows' : ''}">
    <div class="vDifficulty"><span>每 5 关遇首领</span>
    <div class="vLineNav"><div><button data-f="lap" data-id="-1" aria-label="上一组" ${lap ? '' : 'disabled'}>${icon('back', 15)}</button>
    <strong>第 ${lap + 1} 组</strong><button data-f="lap" data-id="1" aria-label="下一组" ${lap === lapOf(Number.MAX_SAFE_INTEGER) ? 'disabled' : ''}>${icon('arrow', 15)}</button></div></div></div>
    ${sectors
      .map((key) => {
        const start = startOf(n, key)
        if (!validStage(start)) return ''
        const end = Math.min(start + stops - 1, Number.MAX_SAFE_INTEGER),
          here = s.stage >= start && s.stage <= end,
          record = s.best >= start && s.best <= end
        return `<button type="button" class="vStop ${here ? 'here' : ''}" data-f="station" ${code(key)}
        aria-pressed="${key === zone(n)}" aria-label="难度 ${start} 至 ${end}">
        ${icon(here ? 'train' : record ? 'check' : 'cannon', 17)}
        <b>${digits(start)}${end > start ? ' – ' + digits(end) : ''}</b>
        <i aria-hidden="true">${Array.from({ length: end - start + 1 }, (_, j) => `<em class="${start + j === n ? 'passed' : ''}"></em>`).join('')}</i>
        <span>${here ? '当前' : record ? '最高' : start > s.best ? '挑战' : '巡航'}</span></button>`
      })
      .join('')}
  </div>`
}
function routeIntel(s, stage, leg = nextLeg(s), forecast) {
  const r = regions[leg.region],
    sky = weatherTypes[leg.sky],
    leader = forecast
      ? forecast.find((e) => e.kind === 'queen' && !e.warden)
      : journeyWave(s, wave(stage, leg.region, leg), leg.serial - s.network.legs),
    boss = leaderTitle(leader, leg.region),
    advice =
      leader?.special === 'titan' ? '等它蓄力时发射主炮，中断重击并击穿装甲。' : leader ? r.trick : r.advice
  return {
    r,
    sky,
    boss,
    advice,
    destination: stations[leg.to].name,
    rec: leader && !['lake', 'wind', 'hive'].includes(leg.region) ? 2 : r.preset,
  }
}
const digits = (n) => String(n).padStart(2, '0')
function stageList(s, n) {
  const start = startOf(n)
  return `<div class="vStopList ${n > 9999 ? 'vBigStage' : ''}">
  ${Array.from({ length: stops }, (_, i) => {
    const k = start + i
    if (!validStage(k)) return ''
    return `<button type="button" data-f="pickStop" ${code(k)} aria-pressed="${k === n}" aria-label="难度 ${k}${isBoss(k) ? ' 首领' : ''}">${icon(k === s.stage ? 'train' : k === s.best ? 'check' : 'play', 14)}<span>${digits(k)}</span>${isBoss(k) ? '<i>★</i>' : ''}</button>`
  }).join('')}</div>`
}
export function mapView(s, m) {
  return `<div class="vMap">
    <div class="vStageEntry">
      <div class="vStageMarks">${action('locate', '当前 ' + s.stage, 'train', 'fSmall')}
      ${action('highest', '最高通关 ' + s.best, 'check', 'fSmall', '', !s.best)}
      ${action('frontier', '前线 ' + lastStop(s), 'route', 'fSmall')}
      ${action('upcoming', s.stage < Number.MAX_SAFE_INTEGER ? '下一关 ' + (s.stage + 1) : '已至终点', 'arrow', 'fSmall', '', s.stage === Number.MAX_SAFE_INTEGER)}</div>
      <label class="vJump"><span>自由选关</span><input id="fRoute" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="输入挑战关卡" aria-describedby="vStageHelp" value="${m.stage}"><b>${march(s)}</b></label>
      <small id="vStageHelp" role="status">${stageHint}</small>
    </div>
    <div class="vForecast">${stageForecast(s, m)}</div>
  </div>`
}
export const stageHint = '输入正整数预览。跳关仅领本关奖励，低于纪录按巡航结算。'
export function stageForecast(s, m) {
  const n = m.stage,
    chapter = sectors.indexOf(zone(n)) + 1,
    first = n > s.best,
    leg = m.leg || nextLeg(s),
    { wave: set, won, readout } = forecastBattle(s, leg, n),
    { r, sky, advice, destination, rec, boss } = routeIntel(s, n, leg, set),
    leaders = [boss, set.some((e) => e.warden) && wardenName].filter(Boolean).join('、'),
    risk = won ? (readout < 30 ? '险胜' : '可通过') + ' · 预计余血 ' + readout + '%' : '战败风险高 · 建议先演练'
  const pack = Object.entries(monsters)
    .filter(([id]) => set.some((e) => e.kind === id))
    .map(
      ([id, a]) =>
        `<span>${id === 'queen' ? '首领' : a.name} <b>${set.filter((e) => e.kind === id).length}</b></span>`,
    )
    .join('')
  const stamp = readyStory(s, chapter) && !s.endings[chapter]
  const dispatch = m.fromDepot
    ? '保存本次选择后回车站，点「出发」启程。'
    : s.network.plan
      ? '确认后重开本段，保留路线和电台答复。'
      : m.draft
        ? '选好后返回路线图，点「发车」启程。'
        : '选好后立即出发。'
  return `<div class="vWest">${difficultyBoard(s, n)}</div>
  <div class="vEast" style="--local:${r.ink}">
    <div class="vMapHeading">${shortButton('less', 'back', '降低难度', n <= 1)}<div><small>挑战第 ${n} 关 · ${first ? '冲击纪录' : '巡航'}</small><h2>${destination}</h2></div>${shortButton('more', 'arrow', '提高难度', n === Number.MAX_SAFE_INTEGER)}</div>
    ${stageList(s, n)}
    <div class="vRisk ${won && readout >= 30 ? '' : 'warn'}" role="status">${icon('shield', 18)}满血试算 · ${risk}</div>
    <div class="vWeather"><span>${icon(sky[2], 21)}<b>${sky[0]}</b></span><p>${sky[1]}${sky[2] === 'sun' ? '' : '<small>第 3 至 19 秒生效。</small>'}</p></div>
    <div class="vPack">${pack}</div>
    <div class="vBoss"><b>${icon(leaders ? 'shield' : 'cannon', 16)}${leaders ? '首领 · ' + leaders : r.danger}</b><p>${advice}</p></div>
    <div class="vTwin">
      ${action('formations', doctrines[rec].name + ' · 演练', 'formation', 'fSmall', code(n))}
      ${action('episodeDetail', episodes[chapter].title, 'journal', 'fSmall' + (stamp ? ' fDot' : ''), code(chapter))}
    </div>
    <div class="fRow vPrizes"><b>${first ? '首通' : '巡航'}基础奖励</b><div class="fRewards">${money(stagePrize(s, n))}</div></div>
    <small>第 ${n} 关起，固定难度胜后不变，逐步增难${n === Number.MAX_SAFE_INTEGER ? '已达上限' : '每胜升一关'}。<br>${dispatch}</small>
    <div class="vTwin">
      ${action('travel', '固定难度', 'reset', '', code(n))}
      ${action('pioneer', '逐步增难', 'play', 'fGold', code(n))}
    </div>
  </div>`
}
function score(result) {
  if (!result) return ''
  return `<div class="vTrial ${result.win ? 'good' : ''}"><b>${result.win ? '通关' : '击破 ' + result.defeated + '/' + result.total} · ${result.seconds.toFixed(1)} 秒</b><span>输出 ${compact(result.dealt)} · 承伤 ${compact(result.taken)}</span></div>`
}
function planFacts(p) {
  if (p.locked.length) return `<span class="vDanger">${p.locked.join('、')}</span>`
  const guns = new Map()
  for (const c of p.cars) for (const m of c.mounts) if (m.gun) guns.set(m.gun, (guns.get(m.gun) || 0) + 1)
  return `<div class="vLoadout">${Array.from(guns, ([g, count]) => `<span>${labelGun(g)} ×${count}</span>`).join('')}</div>
    <div class="vStaff">${heads[p.head].name} · ${activeLinks(p.cars).length} 联动 · ${p.guns} 炮位 · ${p.staff} 人在岗</div>
    ${p.pending.length ? `<span class="vDanger">${p.pending.map((id) => passengers[id].name).join('、')}外勤中</span>` : ''}
    ${p.extra ? `<small>保留 ${p.extra} 个新炮位</small>` : ''}`
}
export function formationView(s, m) {
  const n = m.stage,
    { rec, destination, boss, r } = routeIntel(s, n, m.leg),
    undo = previewPlan(s, -1)
  const times = m.scores
    ? [m.scores.current, ...m.scores.plans].filter((r) => r?.win).map((r) => r.seconds)
    : []
  const fastest = Math.min(...times)
  const note = !m.scores
    ? '自动搭配只用已获得的炮塔，免费填炮、选目标和调岗。点「配置」保存车头、车序、炮塔和乘客。'
    : (times.length ? '同路段满耐久试打，标出最快通过的编组。' : '均未通关，试试升级车厢、增加炮位。') +
      '演练不用主动技能，不发放奖励。'
  return `<div class="vFleetTrial">
  <div class="vTestTop rrDispatch">
    <div><small>难度 ${n} · ${destination}</small>
    <b>${boss || r.danger}</b></div>
    ${m.scores ? `<span class="vBefore"><small>当前编组${m.scores.current.win && m.scores.current.seconds === fastest ? ' · 最快' : ''}</small>${score(m.scores.current)}</span>` : action('drill', '试打比较', 'speed', 'fSmall fMint')}
  </div>
  <div class="vPlans">${doctrines
    .map((d, i) => {
      const p = previewPlan(s, i),
        result = m.scores?.plans[i]
      const badge = m.scores
        ? result?.win && result.seconds === fastest
          ? '最快'
          : ''
        : rec === i && !s.plans[i]
          ? '对策'
          : ''
      return `<article class="vPlan" style="--local:${d.ink}">
      <div class="vPlanHead">${icon(d.icon, 24)}<b>${d.name}</b>${badge ? '<em>' + badge + '</em>' : ''}</div>
      <small>${s.plans[i] ? '手动保存' : '自动搭配'} · ${s.plans[i] ? '自定索敌' : aims[d.aim]}</small>
      ${score(result)}${planFacts(p)}
      ${!s.plans[i] && !s.lab[d.order[0]] ? `<small>解锁${weapons[d.order[0]].name}后自动换装</small>` : ''}
      <div class="vPlanActions">
      ${action('inspectPlan', '配置', 'tune', 'fSmall', code(i))}
      ${action('applyPlan', p.locked.length ? '不可用' : p.changed ? '切换' : '使用中', p.changed ? 'switch' : 'check', 'fSmall ' + (badge ? 'fGold' : 'fMint'), code(i), !p.changed)}
      </div>
     </article>`
    })
    .join('')}</div>
  <p class="fNote">${note}</p>
  <div class="vTwin">${action('applyPlan', '撤回切换', 'reset', '', code(-1), !undo?.changed)}${action('toGarage', '车库整备', 'gear')}</div>
  </div>`
}
export function detailPlan(s, i) {
  const p = previewPlan(s, i),
    d = doctrines[i]
  return `<p class="fNote">${d ? d.tip : '撤回还原车头、车序、炮塔、乘客与索敌。等级、研究和新炮位保留。'}</p>
    ${planFacts(p)}
    <div class="vPlansDetail">${
      p.cars
        ?.map(
          (
            c,
          ) => `<section><div class="rrPlanCar">${c.id === 'engine' ? `<i class="ar-unit" data-skin="${p.head}"></i>` : art('car', c.id)}<b>${c.id === 'engine' ? heads[p.head].name : chassis[c.id].name}</b><span>${passengers[c.work]?.name || '空岗'}</span></div>
    ${c.mounts.map((a, j) => `<div><small>${j + 1}</small>${a.gun ? `${labelGun(a.gun)}<small>${aims[a.aim]}</small><b>${passengers[a.op]?.name || '托管'}</b>` : '<small>空炮位</small>'}</div>`).join('')}</section>`,
        )
        .join('') || ''
    }</div>
    ${p.pending.length ? '<p class="vDanger">外勤乘客继续执行委托。本次切换会空出这些岗位，接站后可以重新切换。</p>' : ''}
    <div class="fActions">
    ${d ? action('recordPlan', '保存当前编组', 'save', '', code(i)) : ''}
    ${action(p.pending.length ? 'skipAway' : 'applyPlan', p.pending.length ? '留空并切换' : i === -1 ? '撤回切换' : '使用此队', 'switch', 'fGold', code(i), !p.changed)}</div>
    ${d && s.plans[i] ? action('clearPlan', '恢复自动搭配', 'reset', 'fGhost fSmall', code(i)) : ''}`
}
export function writePlan(s, m) {
  const d = doctrines[m.id]
  return `<div class="fSpec"><b>${d.name}</b><span>${m.clear ? '移除此队的手动配置，以后根据已获得的炮塔自动选炮和排班。' : '将当前全列的炮塔、索敌、乘客及空岗保存到这支队伍。' + (s.plans[m.id] ? '原来保存的搭配会被覆盖。' : '')}</span></div><div class="vTwin">${action('back', '取消')}${action('confirmPlan', m.clear ? '恢复自动' : '确认保存', 'check', 'fGold')}</div>`
}
