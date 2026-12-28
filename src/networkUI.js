import { departureAid, supportLabel } from './railWorks.js'
import { realms } from './meridian.js'
import { worldPanel, journalHead, tripDistance } from './meridianUI.js'
import { atlasView, expressSign } from './railAtlas.js'
import { railDistance } from './voyage.js'
import { stormLoot } from './cataclysm/hud.js'
import { nextCaption, suggestion } from './line.js'
import { specialists } from './railRescue.js'
import { icon } from './icons.js'
import {
  stations,
  tracks,
  allTracks,
  expressNames,
  isExpress,
  traversed,
  hasBit,
  siding,
  stampsFor,
  accessible,
  pathsBetween,
  explored,
  countBits,
  entryAt,
  visited,
  clockAt,
  clockText,
  night,
  forecastLeg,
  weatherTypes,
} from './railNetwork.js'
import { signals, canRespond, signalTitle, roadLoot, weatherAt } from './roadEvents.js'
import { estimate, intercept } from './itinerary.js'
import { regions, isBoss } from './fleetRoutes.js'
import { compact } from './fleetCatalog.js'
import { supplyNames } from './fleetSupply.js'
import { units } from './fleetState.js'

const button = (name, title, sym = '', css = '', id) =>
  `<button type="button" class="nwBtn ${css}" data-f="${name}" ${id === undefined ? '' : `data-id="${id}"`}>${sym ? icon(sym, 17) : ''}${title}</button>`
const lootText = (r) =>
  Object.entries(r)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `<span class="nwAmount">+${compact(n)} ${units[k] || supplyNames[k]}</span>`)
    .join(' ')
const edge = (path, a, b) =>
  path.some((v, i) => i > 0 && ((v === a && path[i - 1] === b) || (v === b && path[i - 1] === a)))
const tablet = (to, px = 15) =>
  `<i class="nwIcon" style="--stamp:${stations[to].ink}">${icon(stations[to].icon, px)}</i>`
const arrow = icon('arrow', 15)
const stampText = (hour) => icon(night(hour) ? 'moon' : 'sun', 16) + ' ' + clockText(hour)
function mapSheet(f, m) {
  const { s } = f,
    n = s.network,
    { path } = m,
    here = n.at,
    end = path.at(-1),
    seen = explored(n.lines)
  const hour = clockAt(s.wins)
  const tracksUI = allTracks
    .map(([a, b, curve], i) => {
      if (stations[a].realm !== m.realm || stations[b].realm !== m.realm) return ''
      const u = stations[a],
        v = stations[b],
        lit = edge(path, a, b),
        built = traversed(n, i),
        type = isExpress(i) ? 'expressRail' : siding(i) ? 'side' : ''
      const d = `M${u.x} ${u.y}${curve} ${v.x} ${v.y}`
      if (!accessible(n.lines, i, n.bridges)) return `<path class="nwGap ${type}" d="${d}"/>`
      return `<g class="nwEdge ${lit ? 'lit' : built ? 'built' : ''} ${type}"><path d="${d}"/><path d="${d}"/><path d="${d}"/>${lit ? `<path d="${d}" class="nwSweep ${path.indexOf(a) > path.indexOf(b) ? 'nwReverse' : ''}"/>` : ''}</g>`
    })
    .join('')
  const pins = stations
    .map(({ name, x, y, icon: sym, ink }, i) => {
      if (stations[i].realm !== m.realm) return ''
      const order = path.indexOf(i),
        isHere = i === here,
        known = hasBit(seen, i),
        active = order > 0
      const cls = [
        isHere ? 'here' : '',
        active ? 'lit' : '',
        known ? 'known' : '',
        end === i && !isHere ? 'end' : '',
        path[m.step] === i ? 'focus' : '',
      ].join(' ')
      return `<button type="button" class="nwPin ${cls}" data-f="netStation" data-id="${i}" style="--ink:${ink};left:${x}%;top:${y}%" aria-pressed="${end === i && !isHere}" aria-label="${name}${isHere ? '，当前车站' : active ? '，第 ' + order + ' 站' : known ? '，已到访' : ''}">
       <i>${isHere ? icon('train', 18) : active ? order : icon(sym, 16)}</i><b>${name}${known && !isHere ? icon('check', 12) : ''}</b></button>`
    })
    .join('')
  return `<section class="nwAtlas" data-land="${realms[m.realm].key}">
     <div class="nwPaper ${night(hour) ? 'dusk' : ''}">
       <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${tracksUI}</svg>${expressSign(n, m.realm)}${pins}
       <div class="nwTime">${stampText(hour)}</div>
       <div class="nwCount">${icon('flag', 14)} ${countBits(stampsFor(n.lines, m.realm))} / 8</div>
       <div class="nwLegend">${icon('train', 15)}<span>${stations[here].name} · </span>${m.edit ? '点相邻车站' : n.plan ? '行驶中' : '点选终点'}</div>
       <div class="nwLines">${icon('route', 14)} ${countBits(n.lines)} / ${tracks.length}</div>
     </div>
    </section>`
}
const segments = (s, m) =>
  `<div class="nwSegments">${m.path
    .slice(1)
    .map((to, i) => {
      const leg = forecastLeg(s.network, m.path[i], to, m.risk, i)
      return `<button data-f="netSwitch" data-id="${i + 1}" aria-pressed="${m.step === i + 1}">${icon(weatherTypes[leg.sky][2], 16)}${i + 1} · ${isExpress(leg.line) ? '专线 ' : ''}${stations[to].short}</button>`
    })
    .join(arrow)}</div>`
function strip(opts, key, val) {
  return `<div class="nwChoice">${opts.map(([text, sym], i) => `<button data-f="${key}" data-id="${i}" aria-pressed="${Boolean(i) === val}" >${icon(sym, 16)}${text}</button>`).join('')}</div>`
}
function timetable(f, m) {
  const { s } = f,
    n = s.network,
    active = !!n.plan
  const to = m.path.at(-1),
    here = n.at,
    route = m.path.length > 1,
    offers = pathsBetween(n.lines, here, to, n.bridges),
    alt = offers.findIndex((a) => String(a) === String(m.path))
  const place = stations[to]
  const e = route ? estimate(s, m) : null
  const aid = departureAid(s, e?.leg)
  const dest = e && stations[e.leg.to],
    sky = e && weatherTypes[e.leg.sky]
  const hazard =
    e && (e.leg.event >= 6 || e.radar || n.signals & (1 << e.leg.event))
      ? signals[e.leg.event].kind
      : '未知信号'
  const step =
    e && n.plan && m.step === 1 && n.plan.pick >= 0 ? signalTitle({ ...e.leg, pick: n.plan.pick }) : hazard
  const offline = s.pilot.on && s.pilot.offline
  const pending = active && f.battle.waiting
  const guide = active
    ? m.crew
      ? '列车长托管' + (m.loop ? ' · 往返' : '')
      : '手动应答'
    : m.edit
      ? '按顺序点相邻站，点已选站可回退。'
      : '点地图选终点'
  return `<section class="nwPlan">
    <div class="nwDetails fScroll" id="nwDetails">
    <div class="nwNames"><h2>${stations[here].short}${arrow}${route ? place.name : '选择下一站'}</h2>
      ${active ? `<span>${m.risk ? '高风险' : '安全线'} · ${n.plan.index}/${n.plan.path.length - 1}</span>` : button('netEdit', m.edit ? '完成' : '自选经停', m.edit ? 'check' : 'route', m.edit ? 'on' : '')}</div>
    ${
      route
        ? `<div class="nwItinerary">${segments(s, m)}
       ${!active && !m.edit && offers.length > 1 ? button('netAlt', `换线 ${alt + 1}/${offers.length}`, 'switch', 'plain') : ''}</div>
     <div class="mdMileage"><span>${m.path.length - 1} 段 · ${tripDistance(n, m.path)} km</span><span>第 ${m.step} 段 · ${railDistance(e.leg)} km · ${railDistance(e.leg) / 6} 波</span></div>
     <article class="nwForecast" style="--ink:${dest.ink}">
       <div><b>${icon(sky[2], 19)}${dest.name} · ${sky[0]}</b><span>${stampText(clockAt(s.wins + m.step - 1))}</span></div>
       <p>${isExpress(e.leg.line) ? `<strong>${expressNames[e.leg.line - tracks.length]}专线</strong> · ` : ''}${sky[1]}</p>
       <p class="nwBoon">${icon(dest.icon, 15)} ${dest.boon}</p>
       ${aid ? `<p class="nwBoon">${icon('lamp', 15)} ${realms[aid.realm].name} · ${supportLabel(aid.realm, aid.level)}</p>` : ''}
       ${isExpress(e.leg.line) ? `<p class="rvForecast">${icon('shield', 16)} 护送工务车 · 25 秒后开盾，铆币最高 +45%</p>` : ''}
       <div class="nwRisk"><span>难度 ${e.stage} · ${e.boss || step}</span><b class="${e.won && e.readout >= 30 ? '' : 'warn'}">${e.won ? '预计余血 ' + e.readout + '%' : '有战败风险'}</b></div>
     </article>`
        : `<p class="nwHint">点选一座与始发站连通的车站。联络线需到访两端，专线还要先修复。点「完成」切回自动寻路。</p>`
    }
   ${
     active
       ? `<div class="nwStatus">${icon(m.crew ? 'pilot' : 'radio', 21)}<b>${guide}</b>· ${s.auto ? '逐步增难' : '固定难度'}</div>`
       : `<div class="nwRules">
     ${strip(
       [
         ['安全巡航', 'shield'],
         ['高风险', 'flame'],
       ],
       'netRisk',
       m.risk,
     )}
     <p>${m.risk ? '敌人耐久 +28% · 攻击 +20% · 铆币 +105%' : '常规敌群 · 铆币 +68% · 首次到站送招募券'}</p>
     ${strip(
       [
         ['手动应答', 'radio'],
         ['列车长托管', 'pilot'],
       ],
       'netCrew',
       m.crew,
     )}
     <div class="nwChecks"><button data-f="netAdvance" aria-pressed="${m.advance}">${icon(m.advance ? 'check' : 'reset', 15)}${m.advance ? '逐步增难' : '固定'} ${m.difficulty ?? s.stage}</button>
     ${m.crew ? `<button data-f="netLoop" aria-pressed="${m.loop}">${icon(m.loop ? 'check' : 'switch', 15)}往返运行</button>` : `<span>来电时暂停</span>`}</div>
     </div>`
   }
    ${m.crew ? `<p class="nwHint">只用免费方案。${offline ? '离线每 5 分钟值守一战。' : '离线行驶需开启值守和离线战斗。<button data-f="pilot" class="nwDuty">设置</button>'}</p>` : ''}
    ${m.edit ? `<p class="nwHint">${guide}</p>` : ''}
    <div class="lr-hunt"><span>${icon('radio', 17)} ${nextCaption(s, m.step - 1)}</span>${button('htBoard', '追踪敌车', 'shot')}</div>
    </div>
    <div class="nwFooter">
     ${!active ? `<button class="nwSetup" data-f="netSetup" aria-controls="nwDetails" aria-label="在预报和行车设置间切换">${icon('tune', 18)}<span>${m.risk ? '高风险' : '安全'} · ${m.crew ? '托管' : '手动'}</span></button>` : ''}
     ${
       active
         ? button('netCancel', '回站改线', 'back') +
           button(
             'netContinue',
             pending ? '接听电台' : f.stationDoor === 'network' ? '按计划出发' : '继续行驶',
             pending ? 'radio' : 'play',
             'primary',
           )
         : `<button class="nwBtn primary" data-f="netGo" ${route ? '' : 'disabled'}>${icon('train', 21)}${route ? '发车 · ' + (m.path.length - 1) + ' 站' + (m.loop ? '往返' : '') : '请先选择车站'} ${arrow}</button>`
     }
    </div>
    </section>`
}
const illustration = (i) =>
  `<div class="nwPainting" aria-hidden="true" style="--cropX:${(i % 2) * 100}%;--cropY:${(Math.floor(i / 2) * 100) / 3}%"></div>`
function radio(f) {
  const { battle: b, s } = f,
    { leg } = b,
    ev = signals[leg.event],
    encounter = leg.event === 6 ? intercept(s, leg) : null
  const detail = encounter
    ? encounter.name + ' · 威胁 ' + encounter.level
    : leg.event === 1
      ? '持有 ' + compact(s.coins) + ' 铆币'
      : leg.event === 4
        ? '持有 ' + s.freight.repair + ' 维修包'
        : stations[leg.to].name + ' · ' + weatherTypes[leg.sky][0]
  return `<div class="nwRadio">
     <div class="nwScene">${illustration(leg.event)}
     <div><span>${icon(ev.icon, 16)}${ev.kind}</span><h2>${ev.name}</h2></div></div>
     <div class="nwScript"><div class="nwSignalInfo">${icon('radio', 17)}${detail}<span>战斗暂停</span></div>
       <p>${ev.story[leg.variant % ev.story.length]}</p>
       <div class="nwOptions">${ev.options
         .map(([name, desc], i) => {
           const ok = canRespond(s, leg, i)
           return `<button data-f="netReply" data-id="${i}" ${ok ? '' : 'disabled'}><span>${name}</span><small>${desc}${!ok ? ' · 不足' : ''}</small>${icon(ok ? 'arrow' : 'lock', 16)}</button>`
         })
         .join('')}</div>
     </div>
  </div>`
}
function journal(s, m) {
  const n = s.network
  return `<div class="nwJournal">
   ${journalHead(s, m)}
   <div class="nwMetrics">${[
     ['抵达车站', visited(s) + '/' + stations.length],
     ['常规线路', countBits(n.lines) + '/' + tracks.length],
     ['常规高风险', countBits(n.danger) + '/' + tracks.length],
     ['行驶区间', compact(n.legs)],
   ]
     .map(([label, value]) => `<span>${label}<b>${value}</b></span>`)
     .join('')}</div>
   <p class="nwHint">专线修复 ${countBits(n.bridges)}/5 · 通行 ${countBits(n.express)}/5 · 高风险 ${countBits(n.redExpress)}/5</p>
   <h3>沿途见闻 <small>${countBits(n.signals)} / 8</small></h3>
   <div class="nwStamps">${signals.map((ev, i) => `<div class="${n.signals & (1 << i) ? '' : 'unseen'}">${illustration(i)}<b>${n.signals & (1 << i) ? ev.name : ev.kind}</b></div>`).join('')}</div>
   <p class="nwHint">牵引救援 ${n.saved} · 反击成功 ${n.victories} · 击落日轮 ${n.guards}</p>
   <h3>最近到站</h3>
   ${
     n.log
       .map((row, i) => {
         const leg = entryAt(n, i)
         return `<div class="nwRecord">${tablet(row.to, 19)}<div><b>${stations[row.from].short} → ${stations[row.to].short} · ${signals[leg.event].name}</b>
      <p>${isExpress(leg.line) ? expressNames[leg.line - tracks.length] + ' · ' : ''}${row.crew ? '托管 · ' : ''}${signalTitle(leg)} · ${lootText(roadLoot(leg))}</p></div><small>${row.first ? '首达' : row.risk ? '高风险' : weatherTypes[leg.sky][0]}</small></div>`
       })
       .join('') || '<p class="nwHint">从中央车站出发，第一封站台来信已经寄到。</p>'
   }
   ${button('back', '返回铁路图', 'back', 'primary')}
  </div>`
}
function manual() {
  const rules = [
    [
      'route',
      '选路与联络线',
      '每段行程结算一次。点地图换终点，点「换线」浏览备选，或用「自选经停」逐站连接。灰色联络线在到访两端后开放。带锁的专线还需在「铁道复兴」修复，通车后可直达另一端。',
    ],
    [
      'train',
      '难度跟随你的列车',
      '在「调整难度」输入关卡，选固定难度或逐步增难。逐步增难从该关起每胜升一关。跳关只领本关首通奖励，推关失利回到已通过的难度整备，未通关则从第 1 关整备。固定难度胜败不变。',
    ],
    [
      'radio',
      '沿途电台',
      '手动应答会暂停，关闭电台可稍后再接。列车长托管只用免费方案，自动接应小队和迎击并轨敌车。启用智能值守与离线战斗后，托管线路也能离线运行。',
    ],
    [
      'cannon',
      '出发前的演练',
      '点经停站查看预报。预计余血按当前装备、值守技能与免费首选方案实战估算，不含换队、手动技能和额外挑战。雷达车可提前识别未知信号。',
    ],
    [
      'chart',
      '五境远行',
      '从世界地图进入地区路网或全线图。拖动全线图看沿线，双指或滚轮缩放。每段 66 到 90 公里，共 11 到 15 波敌人。每一境集齐 8 封站台来信后，在手记查看回信和增益。',
    ],
    [
      'radio',
      '途中支援',
      '抢修回复 22% 耐久并补至至少 18% 护盾。超载使主炮就绪，18 秒内增伤 25%。未选择时，耐久不足 72% 则自动抢修，其他情况自动超载。',
    ],
    [
      'journal',
      '沿线夺邮',
      '进站前 6 秒内击破三个金标追兵，胜利多拿 25% 基础铆币。未抢到邮袋也能正常到站收信。',
    ],
    [
      'gift',
      '抵达后入仓',
      '每条线路首次通行送 1 合金，每座新车站送 1 招募券和站台来信。安全线额外获得 68% 铆币，高风险额外获得 105%。结束行程会放弃当前路段的到站奖励，已完成的交易保留。',
    ],
    [
      'flame',
      '特别警报',
      '高风险驶向荒原要塞可遇敌车，反击进入并轨追猎。高风险驶向终焉之城能找到归零日轮。关闭游戏后，未完成的战斗从本段开头恢复，已经回复的电台不会再次扣费。',
    ],
    [
      'sun',
      '日夜与气象',
      '每次胜利推进 3 小时。气象效果在第 3 至 19 秒生效，阵雨利于电弧和电磁武器，暴雪拖慢敌我，沙尘会遮挡远射。',
    ],
  ]
  return `<div class="nwGuide">${rules.map(([sym, name, desc]) => `<h3>${icon(sym, 18)}${name}</h3><p>${desc}</p>`).join('')}${button('back', '返回铁路图', 'back', 'primary')}</div>`
}
export function netTools(kind) {
  if (kind === 'route') return button('netMap', '世界地图', 'route', 'nwTool')
  if (kind === 'netWorld')
    return (
      button('netSeven', '调整难度', 'formation', 'nwTool') +
      button('netBook', '手记', 'journal', 'nwTool') +
      '<button class="nwHelp" aria-label="行车指南" data-f="netGuide">' +
      icon('help', 20) +
      '</button>'
    )
  if (kind !== 'netMap') return ''
  return (
    '<button type="button" class="nwBtn nwTool mdSwitch" data-f="netWorld" aria-label="切换地区">' +
    icon('chart', 18) +
    '<span>切换地区</span></button>' +
    button('netSeven', '调整难度', 'formation', 'nwTool') +
    button('netBook', '手记', 'journal', 'nwTool') +
    '<button class="nwHelp" aria-label="行车指南" data-f="netGuide">' +
    icon('help', 20) +
    '</button>'
  )
}
export function networkDialog(f, m) {
  switch (m.kind) {
    case 'netWorld':
      return ['世界地图', worldPanel(f.s, m)]
    case 'netAtlas':
      return ['全线图 · 40 站', atlasView(f.s, m)]
    case 'netMap':
      return [realms[m.realm].name, `<div class="nwBoard">${mapSheet(f, m)}${timetable(f, m)}</div>`]
    case 'netBook':
      return ['行车手记', journal(f.s, m)]
    case 'netGuide':
      return ['行车指南', manual()]
    case 'netSignal':
      return ['沿途电台', radio(f)]
    case 'netCancel':
      return [
        m.stage ? '调整行驶难度？' : '结束本次行程？',
        `<p class="fNote">${m.stage ? '从第 ' + m.stage + ' 关重新开始本段，' + (m.advance ? '每胜升一关。' : '胜后难度不变。') + '保留已选路线和电台答复。' : '回到' + stations[f.s.network.at].name + '重新选路。'}本段暂不结算，已获得的奖励和已完成的交易保留。</p><div class="nwFooter">${button('back', '再想想') + button('netStop', m.stage ? '确认调整' : '回站改线', m.stage ? 'check' : 'back', 'primary')}</div>`,
      ]
  }
}

export function networkPin(b) {
  if (b.waiting) return icon('radio', 18) + '<span>接听电台</span>'
  const hour = clockAt(b.departWins, b.time)
  return b.leg
    ? stampText(hour) + '<span>' + (b.leg.crew ? '托管' : '行程') + '</span>'
    : icon('route', 18) + '<span>铁路图</span>'
}
export function travelTip(b) {
  if (b.waiting) return '电台等待应答'
  if (b.enemies.some((e) => e.warden)) {
    if (b.enemies.some((e) => e.wing)) return '先打翼卫 · 解除日轮护盾'
    return '归零日轮 · 注意重击'
  }
  if (b.enemies.some((e) => e.special === 'titan')) return '铁脊巨兽 · 主炮打断蓄力'
  if (b.enemies.some((e) => e.special === 'hive')) return '荒原母巢 · 点按集火'
  if (b.focus !== -1) return '集火中 · 伤害 +22%'
  if (isBoss(b.stage)) return regions[b.region].boss + ' · 主炮打断'
  if (b.answered) return signalTitle(b.leg) + ' · ' + weatherTypes[weatherAt(b.leg, b.time)][0]
  return b.leg.crew ? '电台托管 · 不消耗物资' : '留意沿途电台'
}
export function arrivalRibbon(b) {
  const { arrival, reward } = b.result,
    { row, loot } = arrival,
    sum = { ...loot }
  for (const [k, v] of Object.entries(reward)) sum[k] = (sum[k] || 0) + v
  const p = b.s.network.plan
  const read = row.first
    ? `<button class="mdRead" data-f="netBook" data-id="${row.to}">${icon('journal', 16)}读信</button>`
    : ''
  const bonus =
    (arrival.mail ? ' · 夺邮 +25%' : '') +
    (arrival.escort?.extra ? ' · 护航 +' + arrival.escort.extra + '%' : '')
  const story = arrival.story
  if (story) {
    const crew = specialists.find((_, i) => story.collected & (1 << i))
    const note = crew
      ? crew.name + '小队归队'
      : story.marks.length
        ? '新车票 · ' + story.marks.join(' / ')
        : story.light
          ? '火种送达'
          : story.finale
            ? '护送完成'
            : row.first
              ? '首次抵达'
              : '抵达'
    const next = b.s.line.standby ? '到站停车' : stations[suggestion(b.s)].short + ' · ' + nextCaption(b.s)
    return `${story.storm ? stormLoot(story.storm) : `<strong>${note} · ${stations[row.to].short}</strong>`}<span>${lootText(sum)}${bonus}</span>${read}
      <button data-f="netMap">${icon('route', 15)}${next}${arrow}</button>`
  }
  return `<strong>${row.first ? '首达' : '抵达'}${stations[row.to].name} · ${p ? '下一站 ' + stations[p.path[p.index]].short : '行程完成'}</strong>
 <span>${lootText(sum)}${bonus}</span>${read}
 <button data-f="netMap">${icon('route', 15)}${p ? '查看行程' : '规划下一程'}${arrow}</button>`
}
