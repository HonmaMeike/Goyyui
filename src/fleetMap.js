import { icon } from './icons.js'
import { passengers } from './fleetCast.js'
import { monsters, wave } from './fleetBattle.js'
import {
  regions,
  sectors,
  stops,
  circuit,
  lastStop,
  lapOf,
  startOf,
  zone,
  isBoss,
  forecast,
} from './fleetRoutes.js'
import { chassis, compact, aims, weapons } from './fleetCatalog.js'
import { episodes, readyStory } from './fleetEpisodes.js'
import { stagePrize } from './fleetState.js'
import { doctrines, previewPlan } from './fleetFormations.js'
import { action, code, labelGun, money } from './fleetPanels.js'
import { shortButton } from './fleetCards.js'

const routeArcs = [
  'M160 790 C140 641 292 602 184 440',
  'M184 440 C183 360 341 360 364 230',
  'M364 230 C484 285 556 142 681 240',
  'M681 240 C752 289 706 448 850 415',
  'M850 415 C1016 519 738 661 839 790',
  'M839 790 C807 874 580 880 494 733',
  'M494 733 C406 634 375 881 160 790',
]
function railMap(s, n, b) {
  const range = lapOf(n),
    current = zone(b.stage),
    picked = zone(n)
  const tracks = routeArcs
    .map((path, i) => {
      const done = s.best >= range * circuit + (i + 1) * stops
      return `<g class="${done ? 'passed' : ''}"><path d="${path}"/><path d="${path}"/></g>`
    })
    .join('')
  return `<div class="vPaper">
    <svg class="vTracks" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${tracks}</svg>
    ${sectors
      .map((key, i) => {
        const r = regions[key],
          start = startOf(n, key),
          locked = start > lastStop(s),
          done = s.best >= start + stops - 1,
          here = current === key && range === lapOf(b.stage)
        return `<button type="button" class="vStop ${here ? 'here' : ''} ${locked ? 'locked' : ''}" data-f="station" ${code(key)}
       style="--x:${r.x}%;--y:${r.y}%;--local:${r.ink}" aria-pressed="${key === picked}" aria-label="${r.name} · 第 ${start} 至 ${start + 4} 关${locked ? '，预览' : ''}">
       <i>${here ? icon('train', 18) : done ? icon('check', 16) : locked ? icon('lock', 15) : i + 1}</i><span>${r.name}</span></button>`
      })
      .join('')}
  </div>`
}
const digits = (n) => String(n).padStart(2, '0')
function stageList(s, n, b) {
  const start = startOf(n)
  return `<div class="vStopList">
  ${Array.from({ length: stops }, (_, i) => {
    const k = start + i
    return `<button type="button" data-f="pickStop" ${code(k)} aria-pressed="${k === n}" aria-label="第 ${k} 关${isBoss(k) ? ' 首领' : ''}">${icon(k === b.stage ? 'train' : k > lastStop(s) ? 'lock' : k <= s.best ? 'check' : 'play', 14)}<span>${digits(k)}</span>${isBoss(k) ? '<i>★</i>' : ''}</button>`
  }).join('')}</div>`
}
export function mapView(s, m, b) {
  const n = m.stage,
    key = zone(n),
    r = regions[key],
    chapter = sectors.indexOf(key) + 1,
    last = lastStop(s),
    open = n <= last,
    advance = last > n,
    first = n > s.best,
    lap = lapOf(n),
    latest = lapOf(last),
    boss = isBoss(n),
    set = wave(n)
  const pack = Object.entries(monsters)
    .filter(([id]) => set.some((e) => e.kind === id))
    .map(
      ([id, a]) =>
        `<span>${id === 'queen' ? '首领' : a.name} <b>${set.filter((e) => e.kind === id).length}</b></span>`,
    )
    .join('')
  const stamp = readyStory(s, chapter) && !s.endings[chapter]
  return `<div class="vMap">
  <div class="vWest">
    ${railMap(s, n, b)}
    <div class="vLineNav">${action('locate', '当前 ' + b.stage, 'train', 'fSmall')}
    <div><button data-f="lap" data-id="-1" aria-label="上一圈" ${lap ? '' : 'disabled'}>${icon('back', 15)}</button>
    <strong>第 ${lap + 1} 圈</strong><button data-f="lap" data-id="1" aria-label="下一圈" ${lap >= latest ? 'disabled' : ''}>${icon('arrow', 15)}</button></div>
    ${action('frontier', '前线 ' + last, 'route', 'fSmall')}</div>
    <label class="vJump"><span>快速选关</span><input aria-label="选择已开放的关卡" id="fRoute" type="range" min="1" max="${last}" step="1" value="${Math.min(last, n)}" ${last === 1 ? 'disabled' : ''}><b>${s.best} 关已通</b></label>
  </div>
  <div class="vEast" style="--local:${r.ink}">
    <div class="vMapHeading">${shortButton('less', 'back', '上一关', n <= 1)}<div><small>第 ${n} 关 · ${open ? (first ? '前线' : '已通关') : '未抵达'}</small><h2>${r.name}</h2></div>${shortButton('more', 'arrow', '下一关', n >= (latest + 1) * circuit)}</div>
    ${stageList(s, n, b)}
    <div class="vWeather"><span>${icon(r.icon, 21)}<b>${r.weather}</b></span><p>${r.climate}${key !== 'rust' ? '<small>第 4 秒起，生效 4 秒、间隔 4 秒。</small>' : ''}</p></div>
    <div class="vPack">${pack}</div>
    <div class="vBoss"><b>${icon(boss ? 'shield' : 'cannon', 16)}${boss ? '首领 · ' + r.boss : r.danger}</b><p>${boss ? r.trick : r.advice}</p></div>
    <div class="vTwin">
      ${action('formations', doctrines[forecast(n)].name + ' · 演练', 'formation', 'fSmall', code(n))}
      ${action('episodeDetail', episodes[chapter].title, 'journal', 'fSmall' + (stamp ? ' fDot' : ''), code(chapter))}
    </div>
    <div class="fRow vPrizes"><b>${first ? '首通' : '巡航'}奖励</b><div class="fRewards">${money(stagePrize(s, n))}</div></div>
    <div class="vTwin">
      ${action('travel', open ? '巡航第 ' + n + ' 关' : '先过第 ' + (n - 1) + ' 关', open ? 'reset' : 'lock', '', code(n), !open)}
      ${action('pioneer', '挑战第 ' + last + ' 关', 'play', 'fGold')}
    </div>
    <small>${advance ? '巡航将留在所选关卡。挑战从前线出发。' : '挑战胜利后自动前进，战败退一关巡航。'}</small>
  </div></div>`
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
    <div class="vStaff">${p.guns} 炮位 · ${p.staff} 人在岗</div>
    ${p.pending.length ? `<span class="vDanger">${p.pending.map((id) => passengers[id].name).join('、')}外勤中</span>` : ''}
    ${p.extra ? `<small>保留 ${p.extra} 个新炮位</small>` : ''}`
}
export function formationView(s, m) {
  const n = m.stage,
    rec = forecast(n),
    undo = previewPlan(s, -1)
  const times = m.scores
    ? [m.scores.current, ...m.scores.plans].filter((r) => r?.win).map((r) => r.seconds)
    : []
  const fastest = Math.min(...times)
  const note = !m.scores
    ? '自动搭配只用已获得的炮塔，免费填炮、选目标和调岗。点「配置」可保存当前列车。'
    : (times.length ? '同关满耐久试打，标出最快通关的编组。' : '均未通关，试试升级车厢、增加炮位。') +
      '演练不用主动技能，不发放奖励。'
  return `<div class="vFleetTrial">
  <div class="vTestTop">
    <div><small>第 ${n} 关 · ${regions[zone(n)].name}</small>
    <b>${isBoss(n) ? regions[zone(n)].boss : regions[zone(n)].danger}</b></div>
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
  return `<p class="fNote">${d ? d.tip : '撤回只还原炮塔、乘客与索敌。等级、研究和新炮位保留。'}</p>
    ${planFacts(p)}
    <div class="vPlansDetail">${
      p.cars
        ?.map(
          (
            c,
          ) => `<section><div><b>${chassis[c.id].name}</b><span>${passengers[c.work]?.name || '空岗'}</span></div>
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
