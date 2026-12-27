import { carArt, carName } from './equipmentArt.js'
import { types as cannonTypes } from './arena/catalog.js'
import { fitLabel, ownedCars, trainLimit, availableGun, capacityOf } from './loadout.js'
import { createCar } from './fleetGear.js'
import { upgradeLink } from './quickUpgradeUI.js'
import { recordOf, levelOf } from './companions.js'
import { supportButton } from './supportUI.js'
import { powerKey, partHud, hazardHud, pursuitTip } from './cataclysm/hud.js'
import { lineRadio } from './lineHud.js'
import { arrivalRibbon, travelTip } from './networkUI.js'
import { rigAt, routeNames, partUsed, partLimit } from './fleetArsenal.js'
import { stock, alloyDiscount } from './fleetSupply.js'
import { activePlacement } from './gameRewards.js'
import { gearTickets, partCost, slotLevel } from './fleetGear.js'
import { icon } from './icons.js'
import { cameraTools } from './trainCamera.js'
import { passengers } from './fleetCast.js'
import { portrait, shortButton, filters, options, matchesPerson, tile } from './fleetCards.js'
import {
  chassis,
  weapons,
  carIds,
  gunIds,
  links,
  bodyForm,
  tint,
  compact,
  lineIndex,
} from './fleetCatalog.js'
import {
  units,
  posts,
  countCrew,
  lineCounts,
  carOf,
  efficiency,
  carPrice,
  slotPrice,
  benefits,
  bundles,
  bought,
  charges,
  packReward,
  pending,
  goals,
  goalState,
  capacity,
  tripOf,
  remaining,
} from './fleetState.js'
import { isBoss } from './fleetBattle.js'
import { quickFitPlan } from './fleetFormations.js'
import { combinations, readyPair } from './fleetCombos.js'
import {
  ranks,
  rankOf,
  experience,
  carLimit,
  ceiling,
  carGate,
  carRank,
  upgradeRank,
  packRanks,
  lockInfo,
  workshops,
  designList,
} from './fleetProgress.js'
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
  if (k === 'vouchers')
    return `<span class="fCash" data-unit="vouchers">${icon('gear', size)}补给券 ×${n}</span>`
  return `<span class="fCash" data-unit="${k}" title="${units[k]}"><svg viewBox="0 0 24 24" width="${size}" height="${size}" role="img" aria-label="${units[k]}">${emblems[k]}</svg><b>${n === '' ? '' : compact(n)}</b></span>`
}
export const rewardText = (r) =>
  Object.entries(r)
    .filter(([, n]) => n)
    .map(([k, n]) => (k === 'vouchers' ? '装备补给券' : units[k]) + ' +' + compact(n))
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
  ['fight', 'train', '巡航'],
  ['garage', 'gear', '车库'],
  ['crew', 'people', '乘务'],
  ['draw', 'ticket', '招募'],
  ['market', 'shop', '商城'],
  ['cabin', 'cup', '车内'],
]
export function shell() {
  return `<div class="fShell">
 <header class="fTop">
 <button class="fHome" data-f="home" aria-label="返回车站"></button>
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
// A long consist can project several cars onto the same few pixels.
// Keep their controls in train order even with a head-on camera.
function dutyBoard(s, visible) {
  const strip = s.cars.length > 5
  const badges = s.cars
    .map((c, i) => {
      const person = passengers[c.work],
        name = chassis[c.id].name,
        duty = person?.name || '空岗',
        count = c.mounts.filter((a) => a.op !== null).length + '/' + c.mounts.filter((a) => a.gun).length
      return `<button data-f="inspectCar" ${code(c.id)} class="fBadge" title="${name} · ${duty}" aria-label="整备${name} · ${duty}值班，${count} 炮手" style="--hue:${tint(chassis[c.id].paint)}">
        ${person ? portrait(person.id) : icon('plus', 18)}
        <span>${strip ? `<b>${String(i + 1).padStart(2, '0')}</b> ${name}` : duty}<small>${strip ? duty + ' · ' : ''}${count} 炮手</small></span></button>`
    })
    .join('')
  if (!strip) return `<div class="fBadges" ${visible ? '' : 'hidden'}>${badges}</div>`
  return `<div class="fBadges fDutyStrip" role="group" aria-label="全列值班 · ${s.cars.length} 节" ${visible ? '' : 'hidden'}>
    <button data-f="dutyPage" data-id="-1" aria-label="向车头翻页">${icon('back', 19)}</button>
    <div class="fDutyList">${badges}</div>
    <button data-f="dutyPage" data-id="1" aria-label="向车尾翻页">${icon('arrow', 19)}</button>
  </div>`
}

export function arena(s, showDuty) {
  return `<div class="fArena">
  <div class="fBattleTop">
   <div class="fHealth fGlass"><span class="fLoc">${icon('train', 22)}</span><span class="fGauge"><span><strong id="fLv"></strong><small id="fHP"></small></span><span class="fBar"><i id="fHPbar"></i><i id="fShield"></i></span></span></div>
   <button class="fArea fGlass" data-f="routes" id="vWeatherPin" aria-label="铁路地图与行程">
     <span id="fWeather"></span><span class="fGauge"><span><strong id="fLocation"></strong><small id="fCount"></small></span><span class="fBar"><i id="fProgress"></i></span></span>${icon('arrow', 16)}
   </button>
   <div class="fToggles vWayTools">
     <button class="fGlass storyJump" data-f="ride" data-id="auto" title="列车长自动使用主炮和抢修 · A"></button>
     <button data-f="tactics" class="fGlass" aria-label="战术、编组与值班">${icon('formation', 18)}战术</button>
     <button class="fGlass" id="pilotPin" data-f="pilot" title="挂机值守 · I">${icon('timer', 18)}挂机<i></i></button>
     <button data-f="speed" class="fGlass" aria-label="切换战斗速度"></button>
     <button class="fGlass" data-f="pause" aria-label="暂停战斗"></button>
   </div>
  </div>
  <div class="fFocus" aria-hidden="true"></div>
  <div class="fSceneInput" data-f="aimEnemy"></div>
  <div class="fFieldTools">
    ${partHud()}
    <div class="fDestinations">
      <button class="fGlass" data-f="netMap" id="nwEntry" aria-label="荒原铁路"></button>
      <button data-f="routes" id="fChallenge" hidden class="fGold"></button>
    </div>
    <button class="fGlass htEntry" data-f="ride" data-id="park" aria-label="到站停车"></button>
    ${cameraTools()}
  </div>
  ${lineRadio()}
  ${hazardHud()}
  ${dutyBoard(s, showDuty)}
  <div id="fResult" hidden></div>
  <div class="fBattleBar">
    <div class="fLive fGlass"></div>
    <div class="fSpeedTip"><span id="fClock"></span><small id="fTip"></small></div>
    <div class="fSkills">${supportButton()}${powerKey(s.arena.owned.head)}${skill('pulse', 'Q', 'pulse', '主炮')}${skill('repair', 'E', 'shield', '抢修')}</div>
    <button class="fReceive fGlass" data-f="idle">${icon('chest', 26)}<span><small>巡航收益</small><strong id="fBank"></strong></span></button>
  </div>
 </div>`
}
export function resultRibbon(b) {
  if (b.result.arrival) return arrivalRibbon(b)
  const { win, first, reward, stage, timeout } = b.result
  return `<strong>${win ? `第 ${stage} 关${first ? ' · 首通' : ' · 胜利'} · 工程 +${first ? 5 : 1}` : timeout ? '作战超时' : '装甲耗尽'}</strong>
 <span>${win ? money(reward) + (b.result.duty?.people ? ` · ${b.result.duty.levels.length ? b.result.duty.levels.length + ' 人升级' : '值班经验 +' + b.result.duty.earned}` : '') : `<button data-f="pilot" data-id="report">${b.s.pilot.retryIn ? '巡航 3 胜再战' : '难度降至 ' + b.s.stage} · 查看分析 ${icon('arrow', 15)}</button>`}</span>`
}
export function liveRow(t, ability) {
  if (ability) {
    const who = passengers[ability.id]
    return `${portrait(who.id)}<span class="fSpark"><b>${who.name} <small>天赋发动</small></b><small>${icon('star', 13)} ${who.talent}</small></span>`
  }
  const p = passengers[t.person]
  return `${p ? portrait(p.id) : `<span class="fLoc">${icon('cannon', 22)}</span>`}<span><b>${p?.name || '机械托管'}<small>${weapons[t.gun].name}</small></b><small>${chassis[t.car].name} · ${t.aux ? '机组支援' : t.slot + 1 + ' 号炮'}</small></span>`
}
export function currentTip(s, b) {
  if (b.result) return b.result.win ? '全列整备中' : '提高火力，准备再战'
  if (b.ride?.storm) return pursuitTip(b)
  if (b.enemies.some((e) => e.mark)) return '首领蓄力 · 按主炮打断'
  if (b.leg) return travelTip(b)
  if (b.focus !== -1) return '集火中 · 伤害 +22%'
  if (isBoss(b.stage)) return regionAt(b.stage).boss + ' · 主炮打断'
  if (!s.best) return '自动开火中 · 点敌人集火'
  if (s.best < 5 && !s.cars.some((c) => c.mounts.filter((a) => a.gun).length > 1))
    return s.cars.some((c) => c.mounts.some((a) => !a.gun))
      ? '车库有空炮位 · 可免费装炮'
      : '去车库把车头升至 Lv.3，加装第二炮'
  if (b.region !== 'rust' && weatherHigh(b.time)) return regionAt(b.stage).weather + '生效中 · 点地图看对策'
  return s.auto ? '胜利后提升难度' : '保持难度继续行驶'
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
    case 'maglev':
    case 'sprayer':
    case 'arcCar':
    case 'zenith':
      return '本车炮塔伤害 +' + numberLabel(n)
    case 'guard':
      return '耐久 +' + Math.round(n)
    case 'cargo':
      return '巡航 +' + Math.round(n) + '/分'
    case 'silo':
    case 'carrier':
      return '支援攻击 ' + Math.round(n)
    case 'aegis':
      return '相邻护盾 +' + Math.round(n)
    case 'reactor':
      return '火力与供能 +' + numberLabel(n)
    case 'biolab':
      return '变异增伤 +' + numberLabel(n)
    case 'radar':
      return '提前锁敌 ' + Math.min(0.5, n).toFixed(2) + ' 秒'
    case 'hauler':
      return '铆币收益 +' + numberLabel(n)
    case 'medic':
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
  const c = ownedCars(s).find((x) => x.id === id)
  if (!c) return createCar(id, null, null, availableGun(s, id))
  if (!next) return c
  const lv = bodyForm(c.lv).next
  return {
    ...c,
    lv,
    mounts: Array.from({ length: capacityOf(id, lv) }, (_, i) => c.mounts[i] || { gun: null, op: null }),
  }
}
function bench(t) {
  const p = passengers[t.person]
  return `<button class="fPost" data-f="pick" ${code(t.slot)} aria-label="${t.name} · ${p?.name || '分配乘客'}">${p ? portrait(p.id) : icon('plus', 17)}
 <span>${p?.name || '分配'}<small>${t.slot === -1 ? '工作岗' : '炮手'}</small></span></button>`
}
function fitRow(s, id) {
  const { staff, guns, changed } = quickFitPlan(s, id)

  const detail = [guns && '装 ' + guns + ' 炮', staff && staff + ' 人上岗'].filter(Boolean).join(' · ')
  return changed
    ? `<div class="fFitRow">
    <button data-f="quickFit">${icon('gear', 20)}<span>免费整备 <small>只补全列空位</small></span><b>${detail} ${icon('arrow', 15)}</b></button></div>`
    : ''
}

function comboBadge(car, cars) {
  const active = combinations.filter((p) => readyPair(car, p, cars))
  const hint = active.length ? active.map((p) => p.name).join(' · ') : '相邻搭配 · 一节达 ★6'
  return `<button data-f="combos" class="fComboLink" data-ready="${active.length > 0}">
    ${icon(!active.length ? 'lock' : 'power', 18)}<b>相邻联动</b><span>${hint}</span>${icon('arrow', 15)}
  </button>`
}
function blockedUpgrade(s, car, target, extra = '') {
  const gate = carGate(s, car, target)
  if (!gate) return ''
  const power = gate === 'traction'
  const label = power
    ? `先升车头 Lv.${target}`
    : `工程 ${ranks[upgradeRank('car', target)].name}${extra ? ' · ' + grade(car.id, target) : ''}`
  return action(
    gate,
    label + (extra || (power ? '' : ' 继续升级')),
    power ? 'train' : 'lock',
    (extra ? 'fOpenRank fGhost' : 'fCap') + (power ? ' fTraction' : ''),
    power ? code(target) : '',
  )
}
const grade = (id, v) => (id === 'engine' ? 'Lv.' : '★') + v
export function slotPanel(s, id, index, batch = false) {
  const level = slotLevel(s, id, index),
    head = s.cars[0]
  const n = Math.min(10, head.lv - level)
  const info = code(index) + ' data-car="' + id + '"'
  const step = (count) =>
    action(
      'slotUpgrade',
      '+' + count + ' ' + currency('coins', slotPrice(level, count), 15),
      '',
      'fSmall ' + (count === 1 ? 'fMint' : ''),
      info + ' data-count="' + count + '"',
    )
  let extra = ''
  if (batch) {
    const enough = s.freight.alloy >= stock.alloyCost
    const price = slotPrice(level)
    const discount = price - alloyDiscount(price)
    const use =
      enough && n > 0
        ? action(
            'slotUpgrade',
            '用合金 +1 · ' + currency('coins', discount, 15),
            '',
            'fSmall fMint',
            info + ' data-count="1" data-pay="alloy"',
          )
        : ''
    extra = `<div class="spAlloy"><span>合金 ${s.freight.alloy} / ${stock.alloyCost}<small>单级可省 ${price - discount} 铆币</small></span>${use}${action('supply', enough ? '物资仓' : '工坊补给', 'chest', 'fSmall', code('workshop'))}</div>`
  }
  const rig = rigAt(s, id, index)
  return `<div class="geSlot"><span>${index + 1} 号炮位 <b>Lv.${compact(level)}</b><small>伤害 +${compact((level - 1) * 7)}%</small></span>${n > 0 ? step(1) : head.lv >= ceiling(s, 'car', head.lv) ? action('engineering', '工程 ' + ranks[upgradeRank('car', level + 1)].name, 'lock', 'fSmall') : action('slotRaise', '升车头 Lv.' + (head.lv + 1), 'train', 'fSmall', info)}
  ${batch && n > 1 ? step(n) : ''}${n > 1 ? upgradeLink('slot', '升满', id, index) : ''}</div>${extra}
 <button class="rigAccess" data-f="rigOpen" ${info}>${icon('tune', 16)} 武器进化 · ${routeNames[rig.route]}<span>组件 ${partUsed(rig.parts)} / ${partLimit(level)} ${icon('arrow', 15)}</span></button>`
}
function starControl(s, c) {
  const count = s.gear.car.parts[c.id],
    need = partCost(c.lv)
  const info = code(c.id) + ' data-pool="car"'
  return `<div class="geParts"><span>同名卡 <b>${compact(count)} / ${need}</b></span>${action('gearGo', '定向补给 · ' + compact(gearTickets(s)) + ' 券', 'ticket', 'fSmall fGhost', info)}</div>`
}
function starButton(s, c, n = 1, expand = false) {
  const next = c.lv + n,
    info = code(c.id) + ' data-pool="car"'
  const need = partCost(c.lv, n),
    count = s.gear.car.parts[c.id]
  if (count < need)
    return expand
      ? `<span>★${next} 开 ${c.mounts.length + 1} 炮位</span>`
      : action('gearGo', '还差 ' + (need - count) + ' 张 · 补给', 'ticket', 'fGold', info)
  return action(
    'gearRise',
    '升至 ★' + next + ' · ' + need + ' 张卡',
    'star',
    expand ? 'fExpand' : 'fGold',
    info + ' data-n="' + n + '"',
  )
}
function requirement(s, id) {
  return rankOf(s) < carRank(id) ? '工程 ' + ranks[carRank(id)].name : '前往补给'
}

// A jump list, not a second inventory. Use the same order, tier and selected
// locomotive as the model viewer, including cars waiting in reserve.
export function carIndex(s, selected) {
  const collected = new Set(ownedCars(s).map((c) => c.id))
  const missing = carIds.filter((id) => !collected.has(id))
  const group = (title, cars) =>
    cars.length
      ? `<section><h3>${title}<small>${cars.length} 节</small></h3><div class="rhCars">${cars
          .map(
            ({ id, lv }) => `<button data-f="chooseCar" ${code(id)} aria-pressed="${selected === id}"
            style="--hue:${tint(chassis[id].paint)}">
            ${carArt(s, id)}<span>${carName(s, id)}<small>${lv ? grade(id, lv) : requirement(s, id)}</small></span>
          </button>`,
          )
          .join('')}</div></section>`
      : ''
  return `<div class="rhBook"><div class="rhLog"><small>已收集 ${carIds.length - missing.length} / ${carIds.length}</small>
  <b>出战 ${s.cars.length} / ${trainLimit} 节</b><span>点选车辆查看模型和配置</span></div>
  ${group('出战中', s.cars)}${group('待命', s.reserve)}${group(
    '尚未获得',
    missing.map((id) => ({ id })),
  )}</div>`
}
export function garage(s, id, look, undo = false, fromStation = false) {
  const rank = rankOf(s),
    xp = experience(s),
    next = ranks[rank + 1]
  const all = ownedCars(s),
    parked = s.reserve.find((x) => x.id === id)
  const list = [...all.map((c) => c.id), ...carIds.filter((k) => !all.some((c) => c.id === k))]
    .map((k) => {
      const a = chassis[k],
        owned = all.find((c) => c.id === k)
      return `<button data-f="car" data-id="${k}" style="--hue:${tint(a.paint)}" aria-pressed="${id === k}">
    ${carArt(s, k)}<span>${carName(s, k)}<small>${owned ? (carOf(s, k) ? '' : '待命 ') + grade(k, owned.lv) : requirement(s, k)}</small></span></button>`
    })
    .join('')
  const item = chassis[id],
    c = carOf(s, id),
    d = demoCar(s, id, look),
    form = bodyForm(d.lv)
  const crew = c ? posts(s).filter((t) => t.car === id) : []
  const top = `<div class="rhIntro"><div class="fCarHead"><div><small>${c ? '出战 ' + s.cars.length + '/' + trainLimit + ' · 待命 ' + s.reserve.length : parked ? '待命 ★' + parked.lv : '待抽取'} · ${item.role}</small>
 <h2>${carName(s, id)} ${c ? `<i>${grade(id, c.lv)}</i>` : ''}</h2></div>
 ${action('report', '属性', 'pulse', 'fSmall fGhost')}</div>
 <div class="fCarBrief"><p class="fNote">${item.text}</p></div>
 <button class="fEngineering" data-f="engineering"><span>工程 ${ranks[rank].name} ${icon('arrow', 14)}</span><small>${next ? xp + ' / ' + next.xp + ' 经验' : '全阶段解锁'}</small>
 <i style="width:${next ? (xp / next.xp) * 100 : 100}%"></i></button></div>
 <div class="rigDock">${s.reserve.length && !parked ? action('car', '待命 ' + s.reserve.length, 'switch', 'fSmall', code(s.reserve[0].id)) : ''}${action('rigOrder', '编排车厢', 'formation', 'fSmall')}${
   c?.mounts.length
     ? action(
         'rigOpen',
         '武器进化',
         'tune',
         'fSmall',
         code(
           Math.max(
             0,
             c.mounts.findIndex((m) => m.gun),
           ),
         ) +
           ' data-car="' +
           c.id +
           '"',
       )
     : ''
 }${c && id !== 'engine' && s.cars.length > 3 ? action('switchCar', '转待命', 'back', 'fSmall', 'data-car="' + id + '"') : ''}${fromStation ? '' : action('htBoard', '追猎', 'shot', 'fSmall')}</div>`
  let body
  if (parked) {
    const swap = s.cars
      .slice(1)
      .map((a) =>
        action(
          'switchCar',
          '替换 ' + chassis[a.id].name + ' ★' + a.lv,
          'switch',
          'fSmall',
          code(id) + ' data-car="' + a.id + '"',
        ),
      )
      .join('')
    body = `<div class="fNewCar"><div class="fSpec"><b>${fitLabel(id)}</b><span>出战 ${s.cars.length}/${trainLimit} · 待命 ${s.reserve.length} · 换下车辆保留养成，乘客返回名单。</span></div>
    ${s.cars.length < trainLimit ? action('switchCar', '加入编组', 'plus', 'fGold', code(id)) : '<b>编组已满，选择要换下的车厢</b>'}
    <div class="fSwap">${swap}</div></div>`
  } else if (c) {
    const engine = id === 'engine',
      f = bodyForm(c.lv),
      cap = carLimit(s, c),
      head = s.cars[0].lv,
      refit = s.engineering.refits[id],
      batch = engine ? Math.max(0, Math.min(10, cap - c.lv)) : 0,
      workshop = action(
        'refit',
        c.lv < 3 ? grade(id, 3) + ' 选改装' : refit ? workshops[refit].name + ' · 改装' : '选择车体改装',
        c.lv < 3 ? 'lock' : workshops[refit].icon,
        'fRefit ' + (c.lv >= 3 && !refit ? 'fReady' : ''),
      ),
      empty = c.mounts.findIndex((o) => !o.gun)
    body = `<div class="rhActions">${upgradeLink()}${action('bestFit', '一键最佳配装', 'gear', 'fGold')}${undo ? action('undoFit', '撤销', 'back', 'fSmall') : ''}</div>
   <div class="quTray">${engine ? upgradeLink('engine', '车头升满') : upgradeLink('car', '本节升星', id)}${c.mounts.length ? upgradeLink('rack', '本车炮位', id) : ''}</div>
   <div class="fGrow">
   <div class="fPowerLine">${icon('train', 17)}<b>车头 Lv.${head}</b><span>${c.lv > head ? '保留原星级 · 再升需车头 Lv.' + (c.lv + 1) : id === 'engine' ? '牵引上限 · 车厢 ★' + head + ' / 炮位 Lv.' + head : '本车可升至 ★' + cap}</span></div>
   <div class="fRow"><b>${carBonus(s, c)}</b><small>${engine ? '下级' : '下星'} ${carBonus(s, { ...c, lv: c.lv + 1 })}</small></div>
   ${engine ? '' : starControl(s, c)}
   <div class="fRow fTrainBtns">
    ${blockedUpgrade(s, c, c.lv + 1) || (engine ? action('upgrade', '升 1 级 ' + currency('coins', carPrice(c)), '', 'fGold', code(1)) : starButton(s, c))}
    ${batch >= 2 && (c.lv >= 10 || batch === 10) ? action('upgrade', '升 ' + batch + ' 级 ' + currency('coins', carPrice(c, batch)), '', '', code(batch)) : workshop}
   </div>
   <div class="fRow fNeeded">${
     !c.mounts.length
       ? `<span>${engine ? '专属主炮 · ' + cannonTypes[s.arena.owned.head].name : fitLabel(id)}</span>`
       : empty >= 0
         ? `<button data-f="gun" data-id="${empty}" class="fFastFit">${icon('plus', 16)} 手选第 ${empty + 1} 门炮</button>`
         : f.count < 4
           ? !engine && f.next === c.lv + 1
             ? `<span>★${f.next} 开 ${f.count + 1} 炮位</span>`
             : blockedUpgrade(s, c, f.next, ` · 开 ${f.count + 1} 炮位`) ||
               starButton(s, c, f.next - c.lv, true)
           : `<span>${grade(id, f.next)} 切换涂装和翼片</span>`
   }
   </div>
    ${batch >= 2 && (c.lv >= 10 || batch === 10) ? workshop : ''}</div>
   ${fitRow(s, id)}
   ${c.mounts.length ? `<p class="fNote">${fitLabel(id)}</p>` + comboBadge(c, s.cars) : ''}
   <div class="fRow fPlace">
    <div><b>${item.role}</b><small>${item.trait} · 效能 ${efficiency(s, crew[0])}%</small></div>${bench(crew[0])}
   </div>
   <div class="fRow fPlaceHead"><b>${c.mounts.length ? `炮塔 ${c.mounts.filter((a) => a.gun).length} / ${c.mounts.length}` : '列车整备'}</b>${action('formations', '编组', 'formation', 'fSmall')}${action('staff', '补齐空岗', 'people', 'fGhost fSmall')}</div>
   <div class="fMounts">${c.mounts
     .map((a, i) => {
       const t = crew.find((t) => t.slot === i)
       if (!t)
         return `<div class="geHardpoint"><button class="fOpen" data-f="gun" data-id="${i}">${icon('plus', 21)} ${i + 1} 号位 · 安装炮塔</button>${slotPanel(s, id, i)}</div>`
       return `<div class="geHardpoint"><div class="fMount"><button data-f="gun" data-id="${i}" aria-label="配置 ${i + 1} 号炮塔">${labelGun(a.gun)}
      <small>${i + 1} 号 · ★${s.lab[a.gun]} · ${efficiency(s, t)}% 改装 ›</small></button>
      ${bench(t)}</div>${slotPanel(s, id, i)}</div>`
     })
     .join('')}</div>
    ${c.mounts.length && c.mounts.length < 4 ? `<p class="fNote">${icon('lock', 14)} 战斗车升星至 3、6、10 开新炮位。换炮保留等级。</p>` : ''}`
  } else {
    body = `<div class="fNewCar">
    <div class="fSpec"><b>${icon(item.icon)} ${item.trait}</b><span>${carBonus(s, { id, lv: 1, work: null })} · 1 个工作岗</span></div>
    <div class="fSpec"><b>安装规则</b><span>${fitLabel(id)}</span></div>
    ${rank < carRank(id) ? action('engineering', lockInfo(s, carRank(id)), 'lock', 'fCap') : action('gearGo', '前往车厢定向补给', 'ticket', 'fGold', code(id) + ' data-pool="car"')}
    <small>最多 1 车头 + 7 车厢，满编后新车自动待命。重复获得同名卡，用于升星。车厢星级上限由车头决定。</small></div>`
  }
  return `<div class="fGarage">
 <div class="rhStrip"><button data-f="carIndex" aria-label="车辆一览" aria-haspopup="dialog">${icon('formation', 20)}全部</button>
 <div class="fRailTabs">${list}</div></div>
 <div class="fBay"><div class="fPreview">
 <div class="fFocus" data-orbit></div>
 <div class="fPreviewTitle"><span>${look ? '形态预览' : '整备车库'}</span><b>${grade(id, d.lv)} · ${form.name}</b></div>
 ${c ? `<button class="rhLook" data-f="look" aria-pressed="${look}">${icon('switch', 16)}${look ? '查看当前' : '预览形态'}</button>` : ''}
 ${action('range', '试射场', 'shot', 'fRangeGo')}
 <div class="fOrbit">${shortButton('rotateL', 'back', '向左转')}<span>拖动旋转</span>${shortButton('rotateR', 'arrow', '向右转')}</div>
 </div>
 <div class="fCarBody fScroll"><div class="fCarInner">${top}${body}</div></div></div>
 </div>`
}

export function rangePage(gun, mod, slow) {
  const g = weapons[gun],
    designs = designList(gun)
  return `<section class="fRange" style="--hue:${tint(g.paint)}">
  <div class="fRangeTop"><div><b>${icon('shot', 19)} 炮塔试射场</b><span>免费试射 · 巡航暂停</span></div>
  <div class="fRangeActions"><span class="fRangeStats"><span id="fRangeHits"></span><strong id="fRangeDamage"></strong></span>${action('slowMo', slow ? '慢放 0.4×' : '常速 1×', '', 'fSmall', `aria-pressed="${slow}"`)}</div>
  <div class="fRangeMode" role="group" aria-label="试射专精，不改变装备">
    ${designs.map(([name], i) => action('trialMod', name, '', 'fSmall', code(i) + ` aria-pressed="${i === mod}"`)).join('')}
  </div></div>
  <div class="fFocus"></div>
  <div class="fRangeBottom">
    <div class="fRangeNote"><strong>${icon(g.icon, 22)} ${g.name}</strong><b>${g.cd} 秒 / 轮</b><span>${mod === 0 ? g.text : designs[mod][1]}</span></div>
    <div class="fRangePick">${gunIds
      .map((id) => {
        const def = weapons[id]
        return `<button type="button" data-f="range" data-id="${id}" aria-pressed="${id === gun}" style="--hue:${tint(def.paint)}">${icon(def.icon, 25)}${def.name.slice(-2)}</button>`
      })
      .join('')}</div>
  </div></section>`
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
   ${upgradeLink('crew', '一键突破')}<button class="cmAll" data-f="cmIndex">${icon('heart', 16)} 手记</button><span id="fShowing"></span></div>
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
        const status =
          (s.home.lead === p.id ? '⚡ ' : s.mail.includes(p.id) ? '★ ' : '') +
          (badge ? 'Lv.' + levelOf(recordOf(s, p.id)) + ' ' + badge : '')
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
  const { wish, guaranteed } = s.engineering
  const target = passengers[wish]
  const sides = [70, 64, 76].filter((i) => i !== wish)
  const showcase = [sides[0], wish ?? 79, sides[1]]
  const ready = s.tickets
  return `<section class="rrRecruit fScroll">
  <div class="rrPlatform">
   <header class="rrHeading"><span>${icon('radio', 19)} 常驻招募　·　全线 80 人</span>
    <h2>下一站，<em>相遇</em></h2></header>
   <div class="rrGuests">
    ${showcase.map((id) => `<button data-f="person" ${code(id)} aria-label="查看${passengers[id].name}" class="${id === wish ? 'rrChosen' : ''}">${portrait(id)}<span>${passengers[id].name}</span></button>`).join('')}
   </div>
   <div class="rrCounter">
  <button class="fWishlist" data-f="wishlist">${target ? portrait(target.id) : icon('star', 21)}
  <span><b>${target ? '心愿 · ' + target.name : '选择 SSR 心愿乘客'}</b><small>${guaranteed ? '下一个 SSR 必得心愿乘客' : target ? '抽到 SSR 时有 50% 概率遇见，未中则下个 SSR 必得' : '20 位任选一位，SSR 基础概率仍为 5%'}</small></span>${icon('arrow', 18)}</button>
  <div class="fPity">
   <div><small>至多</small><b>${10 - s.sinceSR}</b> 抽获 <strong>SR 或以上</strong><i style="width:${s.sinceSR * 10}%"></i></div>
   <div><small>至多</small><b>${40 - s.sinceSSR}</b> 抽获 <strong>SSR</strong><i style="width:${s.sinceSSR * 2.5}%"></i></div>
  </div>
  <div class="rrTools">${action('rates', '概率说明', 'help', 'fSmall')}${action('history', '招募记录', 'journal', 'fSmall')}${action('inviteBook', '定向邀请', 'user', 'fSmall')}</div>
  <div class="rrDrawButtons">${[1, 10].map((n) => action('recruit', `<span>${n === 10 ? '招募十次' : '招募一次'}<small>${ready >= n ? '消耗' : '去换券'} ${currency('tickets', n, 17)}</small></span>`, '', n === 10 ? 'fGold' : 'fMint', code(n))).join('')}</div>
  <p class="rrNote">每次必得信章 · 重复乘客提升默契 · 仅消耗游戏券</p>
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
   <h3>${item.name}</h3><div class="fRewards">${money(item.reward)}${item.id === 'morning' ? '<small>含燃料、合金与维修包</small>' : ''}</div>
   ${action('offer', taken ? '已领取' : free ? '免费领取' : money(item.cost), taken ? 'check' : free ? 'gift' : '', free ? 'fMint' : 'fGold', code(item.id), taken)}
   </article>`
    })
    .join('')
  const packs = charges
    .map(
      (n, i) => `<article class="fOffer tone${i}"><span class="fOfferTag">每档限领 1 次</span>
 <div class="fPrize">${currency('stars', '', 56)}</div>
 <h3>${['晨星袋', '星光箱', '银河箱'][i]}</h3><div class="fRewards">${money(packReward(i))}</div>
 ${s.engineering.packs[i] ? action('charge', '已领取', 'check', '', code(i), true) : rankOf(s) < packRanks[i] ? action('engineering', '工程 ' + ranks[packRanks[i]].name + ' 解锁', 'lock', 'fCap') : action('charge', '模拟领取 · 免费', '', 'fMint', code(i))}</article>`,
    )
    .join('')
  return `<div class="fPage fScroll fMarket">
 ${blockTitle('列车商城', 'shop', action('wallet', '货币说明', 'help', 'fSmall'))}
 <div class="fSegments">${marketTabs.map((name, i) => `<button data-f="market" ${code(i)} aria-pressed="${i === tab}">${name}${i === 1 && hasGift(s) ? '<i></i>' : ''}</button>`).join('')}</div>
 <div class="fStation"><div><small>中央车站　/　后勤处</small><h2>${['整备补给站', '乘务专列礼包', '模拟充值体验'][tab]}</h2><p>${['装备补给券 ' + gearTickets(s) + ' 张 · 同池最多 5 抽必得定向。', '免费补给每天按本机日期刷新。', '仅限本机试玩，不扣费，无真实订单。'][tab]}</p></div></div>
 ${tab === 2 ? '' : `<button type="button" class="spEntry" data-f="supply" data-id="daily">${icon('chest', 26)}<span><b>每日补给箱</b><small>免费礼包 · 物资仓${activePlacement('daily') ? ' · 可选视频奖励' : ''}</small></span>${icon('arrow', 20)}</button>`}
 <div class="fOffers">${tab === 2 ? packs : offers}</div>
 ${tab === 2 ? `<p class="fNote fSim">星晶也可以通过战斗、每日礼包和任务获得。${s.orders ? `已模拟 ${s.orders} 次，最近一次获得 ${s.lastPack} 星晶。` : ''}</p>` : ''}</div>`
}
