import { icon } from './icons.js'
import { passengers } from './fleetCast.js'
import { portrait, shortButton, filters, options, matchesPerson, tile } from './fleetCards.js'
import {
  chassis,
  weapons,
  carIds,
  links,
  bodyForm,
  tint,
  compact,
  lineIndex,
  idLabel,
} from './fleetCatalog.js'
import {
  units,
  posts,
  countCrew,
  lineCounts,
  carOf,
  efficiency,
  carPrice,
  benefits,
  bundles,
  bought,
  charges,
  pending,
  goals,
  goalState,
  capacity,
  tripOf,
  remaining,
} from './fleetState.js'
import { isBoss } from './fleetBattle.js'
import { regionAt, weatherHigh } from './fleetRoutes.js'

const emblems = {
  coins:
    '<path fill="#d87922" d="M12 1 22 7v11l-10 5-10-5V7z"/><path fill="#ffdd70" d="m12 0 10 6v10l-10 5-10-5V6z"/><path fill="#f3a332" stroke="#fff1a8" stroke-width="1.25" d="m12 3 7 4v7l-7 4-7-4V7z"/><path fill="#ffe59a" d="m12 6 4 5-4 4-4-4z"/>',
  stars:
    '<path fill="#68d9fd" d="m2 9 5-6h10l5 6-10 13z"/><path fill="#b8f9ff" d="m2 9 5-6h10l-2 6z"/><path fill="#4a8ee9" d="M22 9h-7l-3 13Z"/><path fill="#eaffff" d="M7 3h10l-5 5zM2 9h6l4 13z"/><path fill="#fff" d="m19 0 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  tickets:
    '<g transform="rotate(-20 12 12)"><path fill="#d5acff" stroke="#faf2ff" stroke-width="1.25" d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4z"/><path fill="#8643ca" d="m9 7 2 3 3 2-3 1-2 4-1-4-4-1 4-2zM16 6h1v3h-1zm0 5h1v2h-1zm0 4h1v3h-1z"/></g>',
  medals:
    '<path fill="#5ed5ca" d="M4 3h16l-2 11-6 8-6-8z"/><path fill="#c5fff3" d="m2 3 10 2 10-2-2 4-8 3-8-3z"/><path fill="#106268" d="m12 8 4 6-4 5-4-5z"/><path fill="#c5fff3" d="m12 10 2 4-2 3-2-3z"/>',
}
export function currency(k, n = '', size = 19) {
  return `<span class="fCash" data-unit="${k}" title="${units[k]}"><svg viewBox="0 0 24 24" width="${size}" height="${size}" role="img" aria-label="${units[k]}">${emblems[k]}</svg><b>${n === '' ? '' : compact(n)}</b></span>`
}
export const rewardText = (r) =>
  Object.entries(r)
    .filter(([, n]) => n)
    .map(([k, n]) => units[k] + ' +' + compact(n))
    .join(' ')
export const money = (r) =>
  Object.entries(r)
    .filter(([, n]) => n)
    .map(([k, n]) => currency(k, n))
    .join(' ')
export const duration = (ms) =>
  [ms / 3600000, (ms / 60000) % 60, (ms / 1000) % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join('∶')
export const numberLabel = (v) => Math.round(v * 100) + '%'
export const action = (cmd, title, sym = '', css = '', data = '', disabled = false) =>
  `<button type="button" class="fBtn ${css}" data-f="${cmd}" ${data} ${disabled ? 'disabled' : ''}>${sym ? icon(sym, 18) : ''}${title}</button>`
export const code = (value) => `data-id="${value}"`
export const blockTitle = (title, symbol, detail = '') =>
  `<div class="fHeading"><span>${icon(symbol, 22)} ${title}</span>${detail}</div>`
export const infoRow = (k, val) => `<span class="fMetric"><small>${k}</small><b>${val}</b></span>`
export const labelCar = (id) =>
  `<span class="fColor" style="--hue:${tint(chassis[id].paint)}">${icon(chassis[id].icon, 19)} ${chassis[id].name}</span>`
export const labelGun = (id) =>
  `<span class="fColor" style="--hue:${tint(weapons[id].paint)}">${icon(weapons[id].icon, 18)} ${weapons[id].name}</span>`
export const navItems = [
  ['fight', 'train', '远征'],
  ['garage', 'gear', '车库'],
  ['crew', 'people', '乘务'],
  ['draw', 'ticket', '招募'],
  ['market', 'shop', '商城'],
  ['cabin', 'cup', '车内'],
]
export function shell() {
  return `<div class="fShell">
 <header class="fTop">
 <button class="fHome" data-f="home" aria-label="返回主菜单">${icon('back', 20)}<span>星火远征</span></button>
 <button class="fWallet" data-f="wallet" aria-label="查看货币和获取方式">${Object.keys(units)
   .map((k) => currency(k))
   .join('')}</button>
 <div class="fTopTools">${shortButton('goals', 'award', '远征任务')}${shortButton('settings', 'tune', '设置与存档')}</div>
 </header>
 <section class="fMain"></section>
 <div class="fDock"><nav class="fNav" aria-label="远征导航">${navItems.map(([id, sym, name]) => `<button data-f="tab" data-id="${id}">${icon(sym, 25)}<span>${name}</span></button>`).join('')}</nav></div>
 <div class="fToast" role="status" hidden></div></div>
 <dialog id="fModal" class="fDialog" aria-labelledby="fTitle"></dialog>
 <input id="fImport" hidden type="file" accept=".json,application/json">`
}
export const hasGift = (s) => bundles.some((item) => !Object.keys(item.cost).length && !bought(s, item))
export function hasGoal(s, r) {
  return goals.some((g) => goalState(s, g, r).ready)
}
export const stageName = (n) => regionAt(n).name
function skill(key, bind, symbol, label) {
  return `<button data-f="skill" data-id="${key}" class="fSkill"><i></i><span>${icon(symbol, 26)}<em></em></span><b>${label}</b><kbd>${bind}</kbd></button>`
}
export function arena(s, showDuty) {
  return `<div class="fArena">
  <div class="fBattleTop">
   <button class="fHealth fGlass" data-f="report"><span class="fLoc">${icon('train', 22)}</span><span class="fGauge"><span><strong id="fLv"></strong><small id="fHP"></small></span><span class="fBar"><i id="fHPbar"></i><i id="fShield"></i></span></span></button>
   <button class="fArea fGlass" data-f="routes" aria-label="世界地图与选关">${icon('route', 22)}<span class="fGauge"><span><strong id="fLocation"></strong><small id="fCount"></small></span><span class="fBar"><i id="fProgress"></i></span></span>${icon('arrow', 16)}</button>
   <div class="fToggles"><button data-f="duty" aria-label="车厢值班牌" aria-pressed="${showDuty}" class="fGlass">${icon('people', 18)}<span>值班</span></button><button data-f="push" class="fGlass"></button><button data-f="speed" class="fGlass"></button><button class="fGlass" data-f="pause" aria-label="暂停战斗"></button></div>
  </div>
  <div class="fFocus" aria-hidden="true"></div>
  <div class="vWayTools">
    <button class="fGlass" data-f="routes" aria-label="世界地图" id="vWeatherPin"></button>
    <button class="fGlass" data-f="formations">${icon('formation', 16)}编组</button>
    <button class="fGlass" id="pilotPin" data-f="pilot" title="智能值守 · A">${icon('pilot', 18)}值守<i></i></button>
  </div>
  <div class="fSceneInput" data-f="aimEnemy"></div>
  <div class="fBadges" ${showDuty ? '' : 'hidden'}>${s.cars
    .map((c) => {
      const person = passengers[c.work],
        name = chassis[c.id].name,
        duty = person?.name || '空岗'
      return `<button data-f="inspectCar" ${code(c.id)} class="fBadge" title="${name} · ${duty}" aria-label="整备${name} · ${duty}值班" style="--hue:${tint(chassis[c.id].paint)}">
      ${person ? portrait(person.id) : icon('plus', 18)}<span>${duty}<small>${c.mounts.filter((a) => a.op !== null).length} / ${c.mounts.filter((a) => a.gun).length} 炮手</small></span></button>`
    })
    .join('')}</div>
  <div id="fResult" hidden></div>
  <button data-f="routes" id="fChallenge" hidden class="fGold"></button>
  <div class="fBattleBar">
    <button class="fLive fGlass" data-f="live"></button>
    <div class="fSpeedTip"><span id="fClock"></span><small id="fTip"></small></div>
    <div class="fSkills">${skill('pulse', 'Q', 'pulse', '脉冲')}${skill('repair', 'E', 'shield', '抢修')}</div>
    <button class="fReceive fGlass" data-f="idle">${icon('chest', 26)}<span><small>巡航收益</small><strong id="fBank"></strong></span></button>
  </div>
 </div>`
}
export function resultRibbon(b) {
  const { win, first, reward, stage, timeout } = b.result
  return `<strong>${win ? `第 ${stage} 关${first ? ' · 首通' : ' · 胜利'}` : timeout ? '作战超时' : '装甲耗尽'}</strong>
 <span>${win ? money(reward) : `<button data-f="pilot" data-id="report">${b.s.pilot.retryIn ? '巡航 3 胜再战' : '转至第 ' + b.s.stage + ' 关巡航'} · 查看分析 ${icon('arrow', 15)}</button>`}</span>`
}
export function liveRow(t, ability) {
  if (ability) {
    const who = passengers[ability.id]
    return `${portrait(who.id)}<span class="fSpark"><b>${who.name} <small>天赋发动</small></b><small>${icon('star', 13)} ${who.talent}</small></span>`
  }
  const p = passengers[t.person]
  return `${p ? portrait(p.id) : `<span class="fLoc">${icon('cannon', 22)}</span>`}<span><b>${p?.name || '机械托管'}<small>${weapons[t.gun].name}</small></b><small>${chassis[t.car].name} · ${t.slot + 1} 号炮</small></span>`
}
export function currentTip(s, b) {
  if (b.result) return b.result.win ? '全列整备中' : '提高火力，准备再战'
  if (b.enemies.some((e) => e.mark)) return '首领蓄力 · 按脉冲打断'
  if (b.focus !== -1) return '集火中 · 伤害 +22%'
  if (isBoss(b.stage)) return regionAt(b.stage).boss + ' · 脉冲打断'
  if (!s.best) return '自动开火中 · 点敌人集火'
  if (s.best < 5 && !s.cars.some((c) => c.mounts.filter((a) => a.gun).length > 1))
    return s.cars.some((c) => c.mounts.some((a) => !a.gun))
      ? '车库有空炮位 · 可免费装炮'
      : '去车库升至 Lv.3，加装第二炮'
  if (b.region !== 'rust' && weatherHigh(b.time)) return regionAt(b.stage).weather + '生效中 · 点地图看对策'
  return s.auto ? '胜利后自动前进' : '留在本关重复作战'
}
export function activeHint(s) {
  if (s.idleMs >= capacity) return '已满'
  const prize = pending(s)
  return prize.coins || prize.tickets
    ? compact(prize.coins) + (prize.tickets ? ' + ' + prize.tickets + ' 券' : '')
    : '积累中'
}
export function carBonus(s, c) {
  const n = benefits(s, c)
  switch (c.id) {
    case 'guard':
      return '耐久 +' + Math.round(n)
    case 'cargo':
      return '巡航 +' + Math.round(n) + '/分'
    case 'forge':
      return '修复 +' + n.toFixed(1) + '/秒'
    case 'engine':
      return '全列伤害 +' + numberLabel(n)
    case 'volt':
      return '装填 +' + numberLabel(n)
    case 'sky':
      return '飞翼与首领伤害 +' + numberLabel(n)
    default:
      return '碎冰伤害 +' + numberLabel(n)
  }
}
export function demoCar(s, id, next = false) {
  const c = carOf(s, id),
    item = chassis[id]
  if (!c) return { id, lv: 1, mounts: [{ gun: item.start, op: null }] }
  if (!next) return c
  const lv = bodyForm(c.lv).next
  return {
    ...c,
    lv,
    mounts: Array.from({ length: bodyForm(lv).count }, (_, i) => c.mounts[i] || { gun: null, op: null }),
  }
}
function bench(t) {
  const p = passengers[t.person]
  return `<button class="fPost" data-f="pick" ${code(t.slot)} aria-label="${t.name} · ${p?.name || '分配乘客'}">${p ? portrait(p.id) : icon('plus', 17)}
 <span>${p?.name || '分配'}<small>${t.slot === -1 ? '工作岗' : '炮手'}</small></span></button>`
}
export function garage(s, id, look) {
  const list = carIds
    .map((k) => {
      const a = chassis[k],
        owned = carOf(s, k)
      return `<button data-f="car" data-id="${k}" style="--hue:${tint(a.paint)}" aria-pressed="${id === k}">
    ${icon(a.icon, 25)}<span>${a.name}<small>${owned ? 'Lv.' + owned.lv : '＋ 加挂'}</small></span></button>`
    })
    .join('')
  const item = chassis[id],
    c = carOf(s, id),
    d = demoCar(s, id, look),
    form = bodyForm(d.lv)
  const crew = c ? posts(s).filter((t) => t.car === id) : []
  const top = `<div class="fCarHead"><div><small>${c ? '列车编组 ' + idLabel(s.cars.indexOf(c)) : '待加挂'} / ${item.role}</small>
 <h2>${item.name} ${c ? `<i>Lv.${c.lv}</i>` : ''}</h2></div>
 ${c ? action('report', '全列属性', 'pulse', 'fSmall') : ''}</div><p class="fNote">${item.text}</p>`
  let body
  if (c) {
    const f = bodyForm(c.lv),
      empty = c.mounts.findIndex((o) => !o.gun)
    body = `<div class="fGrow">
   <div class="fRow"><b>${carBonus(s, c)}</b><small>下级 ${carBonus(s, { ...c, lv: c.lv + 1 })}</small></div>
   <div class="fRow fTrainBtns">
    ${action('upgrade', '升 1 级 ' + currency('coins', carPrice(c)), '', 'fGold', code(1))}
    ${action('upgrade', '升 10 级 ' + currency('coins', carPrice(c, 10)), '', '', code(10))}
   </div>
   <div class="fRow fNeeded">${
     empty < 0
       ? `<span>Lv.${f.next} ${f.count < 4 ? '解锁第 ' + (f.count + 1) + ' 炮位' : '切换涂装和翼片'}</span>`
       : `<button data-f="gun" data-id="${empty}" class="fFastFit">${icon('plus', 16)} 安装第 ${empty + 1} 座炮塔</button>`
   }
   <button data-f="look">${look ? '查看当前' : empty >= 0 ? '预览 Lv.' + f.next : '预览形态'} ${icon('switch', 16)}</button></div></div>
   <div class="fRow fPlace">
    <div><b>${item.role}</b><small>${item.trait} · 效能 ${efficiency(s, crew[0])}%</small></div>${bench(crew[0])}
   </div>
   <div class="fRow fPlaceHead"><b>炮塔 ${c.mounts.filter((a) => a.gun).length} / ${c.mounts.length}</b>${action('formations', '编组', 'formation', 'fSmall')}${action('staff', '补齐空岗', 'people', 'fGhost fSmall')}</div>
   <div class="fMounts">${c.mounts
     .map((a, i) => {
       const t = crew.find((t) => t.slot === i)
       if (!t)
         return `<button class="fOpen" data-f="gun" data-id="${i}">${icon('plus', 21)} ${i + 1} 号位 · 安装炮塔</button>`
       return `<div class="fMount"><button data-f="gun" data-id="${i}" aria-label="配置 ${i + 1} 号炮塔">${labelGun(a.gun)}
      <small>${i + 1} 号 · Lv.${s.lab[a.gun]} · ${efficiency(s, t)}% 改装 ›</small></button>
      ${bench(t)}</div>`
     })
     .join('')}</div>
    ${c.mounts.length < 4 ? `<p class="fNote">${icon('lock', 14)} 炮位在 3、6、10 级解锁，单车最多四座。</p>` : ''}`
  } else {
    body = `<div class="fNewCar">
    <div class="fSpec"><b>${icon(item.icon)} ${item.trait}</b><span>${carBonus(s, { id, lv: 1, work: null })} · 1 个工作岗</span></div>
    <div class="fSpec"><b>随车附赠</b>${labelGun(item.start)}<span>${weapons[item.start].text} 图纸全列通用。</span></div>
    ${action('build', '加挂车厢 ' + currency('coins', item.price), 'plus', 'fGold')}
    <small>每款车厢可挂一节，升级不限次数。</small></div>`
  }
  return `<div class="fGarage">
 <div class="fRailTabs">${list}</div>
 <div class="fBay"><div class="fPreview">
 <div class="fPreviewTitle"><span>${look ? '形态预览' : '整备车库'}</span><b>Lv.${d.lv} · ${form.name}</b></div>
 <div class="fFocus" data-orbit></div>
 <div class="fOrbit">${shortButton('rotateL', 'back', '向左转')}<span>拖动旋转</span>${shortButton('rotateR', 'arrow', '向右转')}</div>
 </div>
 <div class="fCarBody fScroll"><div class="fCarInner">${top}${body}</div></div></div>
 </div>`
}

export function filtered(s, f) {
  const active = new Set(posts(s).map((t) => t.person))
  const state = (p) =>
    s.copies[p.id] ? (active.has(p.id) ? '在岗' : tripOf(s, p.id) ? '外勤' : '待命') : '未招募'
  return passengers
    .filter(
      (p) =>
        matchesPerson(p, f) &&
        (!f.status || f.status === state(p) || (f.status === '已招募' && s.copies[p.id])),
    )
    .sort((a, b) => Number(!!s.copies[b.id]) - Number(!!s.copies[a.id]))
}
export function roster(s, f) {
  const tiers = lineCounts(s).reduce((a, c) => a + Math.floor(c / 2), 0)
  return `<div class="fPage fRoster">
  ${blockTitle('乘务图鉴', 'people', `<div class="fInline">${action('pairs', '同乡 ' + tiers, 'people', 'fSmall')}${action('trips', '外勤', 'route', 'fSmall')}${action('staff', '补齐空岗', 'check', 'fSmall fMint')}</div>`)}
  ${filters(
    f,
    `<select aria-label="按岗位状态" data-by="status">${options(['已招募', '在岗', '待命', '外勤', '未招募'], '全部状态', f.status)}</select>
    <button class="fBtn fSmall" data-f="resetFilter" aria-label="重置筛选">${icon('reset', 16)}</button>`,
  )}
  <div class="fRosterCount"><span>已招募 <b>${countCrew(s)} / 80</b></span>
   <span>在岗 ${posts(s).filter((t) => t.person !== null).length} / ${posts(s).length}</span>
   <button data-f="mail">${icon('journal', 15)} 来信 ${s.mail.length}</button>
   <span id="fShowing"></span></div>
  <div class="fScroll fGrid" id="fCrewGrid"></div></div>`
}
export function rosterTiles(s, choices) {
  const jobs = new Map(
    posts(s)
      .filter((t) => t.person !== null)
      .map((t) => [t.person, t]),
  )
  return (
    choices
      .map((p) => {
        const t = jobs.get(p.id)
        const away = tripOf(s, p.id)
        const badge = t
          ? t.slot === -1
            ? chassis[t.car].role
            : '炮手 · ' + (t.slot + 1) + '号'
          : away
            ? remaining(s, away)
              ? '外勤'
              : '已归队'
            : s.copies[p.id]
              ? '待命'
              : ''
        const status = (s.mail.includes(p.id) ? '★ ' : '') + badge
        return tile(p, status, 'person', s.copies[p.id] ? 'fHas' : 'fUnseen')
      })
      .join('') ||
    '<div class="fNothing">没有符合条件的乘客。<button data-f="resetFilter" class="fBtn fSmall">显示全部</button></div>'
  )
}
export function pairList(s) {
  const counts = lineCounts(s)
  return `<p class="fNote">同一地区的乘客每 2 人在岗就生效一次，最多 4 层。工作岗和炮手都计入。</p>
 <div class="fList">${links
   .map((link, i) => {
     const n = counts[i],
       stacks = Math.floor(n / 2)
     return `<button class="fListItem" data-f="district" data-id="${i}">${portrait(passengers.find((p) => lineIndex(p.id) === i).id)}
   <span><b>${link.line} · ${link.name}</b><small>${link.stat} 每层 +${link.buff}%</small></span>
   <strong>${n}/8 ${stacks ? ' · +' + link.buff * stacks + '%' : ''}</strong>${icon('arrow', 15)}</button>`
   })
   .join('')}</div>`
}
export function recruitPage(s) {
  const showcase = [70, 79, 64]
  const ready = s.tickets
  return `<section class="fDraw fPage fScroll">
 <div class="fDrawBanner">
  <div class="fTroupe">
  <div class="fGlint"></div>${showcase.map((id, i) => `<button data-f="person" ${code(id)} style="--slot:${i - 1}" aria-label="查看${passengers[id].name}">${portrait(id)}<span>${passengers[id].grade} · ${passengers[id].name}</span></button>`).join('')}
  </div>
  <div class="fDrawDesc">
  <span class="fKicker">${icon('radio', 18)} 常驻招募 / 全线 80 人</span>
  <h2>下一站<span>，相遇</span></h2>
  <p>给远方发一封邀请，和新伙伴并肩出发。</p>
  <div class="fPity">
   <div><small>至多</small><b>${10 - s.sinceSR}</b> 抽获 <strong>SR 或以上</strong></div>
   <div><small>至多</small><b>${40 - s.sinceSSR}</b> 抽获 <strong>SSR</strong></div>
  </div>
  <div class="fDrawTools">${action('rates', '概率说明', 'help', 'fSmall')}${action('history', '招募记录', 'journal', 'fSmall')}${action('inviteBook', '定向邀请', 'user', 'fSmall')}</div>
  <div class="fDrawBtns">${[1, 10].map((n) => action('recruit', `<span>${n === 10 ? '招募十次' : '招募一次'}<small>${ready >= n ? '消耗' : '去换券'} ${currency('tickets', n, 17)}</small></span>`, '', n === 10 ? 'fGold' : 'fMint', code(n))).join('')}</div>
  <p class="fSubtle">每次必得信章 · 重复乘客提升默契 · 仅消耗游戏券</p>
  </div>
 </div></section>`
}
export const marketTabs = ['补给', '礼包', '模拟充值']
export function storePage(s, tab) {
  const items = bundles.filter((b) => b.tab === ['shop', 'gifts'][tab])
  const offers = items
    .map((item, i) => {
      const taken = bought(s, item)
      const tag = item.daily ? '每日 1 次' : item.once ? '限领 1 次' : '可重复兑换'
      const free = !Object.keys(item.cost).length
      return `<article class="fOffer tone${i}"><span class="fOfferTag">${tag}</span><div class="fPrize">${icon(item.icon, 40)}</div>
   <h3>${item.name}</h3><div class="fRewards">${money(item.reward)}</div>
   ${action('offer', taken ? '已领取' : free ? '免费领取' : money(item.cost), taken ? 'check' : free ? 'gift' : '', free ? 'fMint' : 'fGold', code(item.id), taken)}
   </article>`
    })
    .join('')
  const packs = charges
    .map(
      (n, i) => `<article class="fOffer tone${i}"><span class="fOfferTag">试玩模拟</span>
 <div class="fPrize">${currency('stars', '', 56)}</div>
 <h3>${['晨星袋', '星光箱', '银河箱'][i]}</h3><div class="fRewards">${currency('stars', n)}</div>
 ${action('charge', '模拟领取 · 免费', '', 'fMint', code(i))}</article>`,
    )
    .join('')
  return `<div class="fPage fScroll fMarket">
 ${blockTitle('列车商城', 'shop', action('wallet', '货币说明', 'help', 'fSmall'))}
 <div class="fSegments">${marketTabs.map((name, i) => `<button data-f="market" ${code(i)} aria-pressed="${i === tab}">${name}${i === 1 && hasGift(s) ? '<i></i>' : ''}</button>`).join('')}</div>
 <div class="fStation"><div><h2>${['整备补给站', '乘务专列礼包', '模拟充值体验'][tab]}</h2><p>${['用星晶换券，或用铆币攒信章定向邀请。', '免费补给每天按本机日期刷新。', '仅限本机试玩，不扣费，无真实订单。'][tab]}</p></div>${[72, 76, 74].map((id) => portrait(id)).join('')}</div>
 <div class="fOffers">${tab === 2 ? packs : offers}</div>
 ${tab === 2 ? `<p class="fNote fSim">星晶也可以通过闯关、每日礼包和任务获得。${s.orders ? `已模拟 ${s.orders} 次，最近一次获得 ${s.lastPack} 星晶。` : ''}</p>` : ''}</div>`
}
