import { fitLabel, gunCar, fits, allowedGuns } from './loadout.js'
import { upgradeLink } from './quickUpgradeUI.js'
import { art } from './equipmentArt.js'
export { art }
import { icon } from './icons.js'
import { chassis, weapons, starPerks, tint, compact, gunAppearance, gunStage } from './fleetCatalog.js'
import {
  pools,
  supplyPity,
  supplyXP,
  gearTickets,
  gearOdds,
  gearStars,
  availableGear,
  partCost,
  focusGear,
  supply,
  promote,
} from './fleetGear.js'
import { ranks, experience, ceiling, carLimit, upgradeRank } from './fleetProgress.js'
import { carOf, install } from './fleetState.js'
import { action, code, recruitPage } from './fleetPanels.js'

const data = (kind, id) => code(id) + ` data-pool="${kind}"`
const ticket = (n) => `<span class="geTicket">${icon('ticket', 18)} ${compact(n)}</span>`
function starTag(s, kind, id) {
  const stars = gearStars(s, kind, id)
  if (!stars) return '未获得'
  return `★${compact(stars)} · ${compact(s.gear[kind].parts[id])}/${partCost(stars)}`
}
const progress = (s) => `再得 ${supplyXP - (experience(s) % supplyXP)} 经验领 1 券`
function rate(odds, id) {
  if (!odds.ids.includes(id)) return '0%'
  return Number((100 / odds.ids.length).toFixed(2)) + '%'
}
function ruleText(odds) {
  if (odds.rule === 'focus') return '本抽必得定向'
  if (odds.rule === 'new') return '首抽必得新装备'
  return '已开放装备等概率'
}
function getActions(s, kind, id) {
  const stars = gearStars(s, kind, id)
  if (!stars)
    return `<small>${kind === 'gun' ? '仅限' + chassis[gunCar(id)].name + ' · 可重复安装' : fitLabel(id)}</small>`
  if (kind === 'car' && !carOf(s, id))
    return action('gearUse', '待命 · 进入车库换车', 'formation', 'fSmall', data(kind, id))
  const cost = partCost(stars),
    have = s.gear[kind].parts[id]
  const cap = kind === 'gun' ? ceiling(s, 'gun', stars) : carLimit(s, carOf(s, id))
  const ready = have >= cost && stars < cap
  const title = ready
    ? '升至 ★' + (stars + 1)
    : have < cost
      ? '还差 ' + (cost - have) + ' 张'
      : kind === 'car' && s.cars[0].lv <= stars
        ? '先升车头'
        : '工程 ' + ranks[upgradeRank(kind, stars + 1)].name
  return `<div class="geFast">${ready ? action('gearRise', title, 'star', 'fMint fSmall', data(kind, id)) : `<small>${title}</small>`}
  ${ready && have >= partCost(stars, 2) && stars + 2 <= cap ? upgradeLink(kind, '升满', id) : ''}${action('gearUse', kind === 'gun' ? '选择炮位' : '管理车厢', 'arrow', 'fSmall', data(kind, id))}</div>`
}
function equipmentPage(s, kind) {
  const { title, catalog, ids, rank } = pools[kind]
  const { misses, focus: id } = s.gear[kind]
  const available = gearTickets(s)
  const item = catalog[id],
    left = supplyPity - misses
  const odds = gearOdds(s, kind)
  return `<section class="geStore fScroll fPage">
    <article class="geHero" style="--metal:${tint(item.paint)}">
      <div class="geSpecimen">
        <div class="geOrbit"></div>${art(kind, id)}
        <strong>${icon('star', 18)} ${starTag(s, kind, id)}</strong>
      </div>
      <div class="geLead">
        <div class="geTarget"><span>${icon('shot', 18)} 定向${title}</span>${action('gearInfo', '概率与规则', 'help', 'fSmall fGhost')}</div>
        <h2>${item.name}</h2><p>${item.text}${kind === 'gun' ? ' ★2、5、8 各' + starPerks[id] : allowedGuns(id).length ? ' ★3 / 6 / 10 增加炮位。' : ' 辅助车无炮位。'}</p>
        ${getActions(s, kind, id)}
        <div class="gePity"><span>${ruleText(odds)}</span><b>${rate(odds, id) === '100%' ? '本抽必得 ' + item.name : '最多 ' + left + ' 抽必得定向'}</b></div>
        <div class="geSteps">${Array.from({ length: supplyPity }, (_, i) => `<i class="${i < misses ? 'filled' : ''}"></i>`).join('')}</div>
        <div class="gePulls">${[1, 5, 10].map((n) => action('gearPull', `${n} 抽 ${ticket(n)}`, '', n === 5 ? 'fGold' : '', data(kind, n), available < n)).join('')}</div>
        <div class="geHint"><span>${progress(s)} · 自动到账</span>${action('gearStore', '星晶换券', 'ticket', 'fSmall fGhost')}</div>
      </div>
    </article>
    <div class="geHeading"><div><b>选择定向</b> <small>更换保留进度</small></div>${upgradeLink(kind + 's', '一键升星')}${action('gearLog', '补给记录', 'journal', 'fSmall')}</div>
    <div class="geCatalog" data-pool="${kind}">${ids
      .map((k) => {
        const locked = !availableGear(s, kind, k)
        const current = k === id,
          card = catalog[k]
        const ready = gearStars(s, kind, k) && s.gear[kind].parts[k] >= partCost(gearStars(s, kind, k))
        return `<button type="button" class="geTile ${locked ? 'geLocked' : ''}" data-f="${locked ? 'engineering' : 'gearFocus'}" ${data(kind, k)} aria-pressed="${current}" style="--metal:${tint(card.paint)}">
       <span>${locked ? icon('lock', 14) + ' 工程 ' + ranks[rank(k)].name : current ? icon('check', 16) + ' ' + rate(odds, k) : '下抽 ' + rate(odds, k)}</span>
       ${art(kind, k)}<b>${card.name}</b><small class="${ready ? 'geReady' : ''}">${locked ? '尚未入池' : starTag(s, kind, k)}</small>
      </button>`
      })
      .join('')}</div>
    <p class="fNote">同名卡可升星，★ 后的数字是当前星级，分数是持有卡数和下次所需。车头用铆币升级，不参与抽取。</p>
  </section>`
}
export function supplyHub(s, kind) {
  return `<div class="geHub">
  <div class="geBar"><div class="geTabs">${[
    ['crew', '乘客', 'people'],
    ['gun', '炮塔', 'cannon'],
    ['car', '车厢', 'train'],
  ]
    .map(
      ([key, title, sym]) =>
        `<button data-f="gearTab" ${code(key)} aria-pressed="${key === kind}">${icon(sym, 18)}${title}</button>`,
    )
    .join('')}</div>
   <button data-f="gearInfo" class="geBalance" aria-label="补给券 ${gearTickets(s)} 张，查看获取方式">补给券 ${ticket(gearTickets(s))} ${icon('help', 16)}</button></div>
   ${kind === 'crew' ? recruitPage(s) : equipmentPage(s, kind)}
  </div>`
}
function gearInfo(s, kind) {
  const odds = gearOdds(s, kind)
  const pool = pools[kind]
  return `<p class="fNote">初始 10 张补给券，每累计 ${supplyXP} 点工程经验自动再得 1 张。以往经验也算。持有 ${ticket(gearTickets(s))}，${progress(s)}。</p>
  <p class="fNote">巡航每胜 +1，最高纪录每提高一关另 +4，离线值守同样有效。沿途接应小队、护送火种也能完成任务。</p>
  <div class="geRules"><b>${pool.title} · 下一抽</b><span>${ruleText(odds)}</span></div>
  <div class="geRates">${pool.ids.map((id) => `<div>${pool.catalog[id].name}<b>${availableGear(s, kind, id) ? rate(odds, id) : '工程 ' + ranks[pool.rank(id)].name}</b></div>`).join('')}</div>
  <p class="fNote">每池首抽从本池已开放且未获得的装备中等概率抽取。没有新品时正常抽。平时已入池的 ${pool.title} 等概率，连续 ${supplyPity - 1} 次未中定向，下次必得。抽中后重计。切换定向保留次数，多抽逐次结算，概率显示四舍五入。</p>
  <p class="fNote">车厢和炮塔共用补给券，保底分开算。乘客只用招募券，心愿和保底独立。获得同款转为 1 张同名卡，当前 ★1–2 / 3–5 / 6–9 / 10 以上每升一星需 1 / 2 / 3 / 4 张。炮塔在 ★2、5、8 各强化一次特性。</p>
  ${action('goals', '查看任务', 'journal', 'fMint')}`
}
function delivery(s, rows, log) {
  if (!rows.length) return '<p class="fNothing">还没有补给记录。选择一件定向装备再出发吧。</p>'
  return `<div class="geManifest ${log ? 'geHistory' : ''} ${rows.length === 1 ? 'geSingle' : ''}">${rows
    .map(({ kind, id, first, targeted }, i) => {
      const item = pools[kind].catalog[id]
      return `<button type="button" data-f="gearUse" ${data(kind, id)} style="--metal:${tint(item.paint)};--n:${i}">
      ${art(kind, id)}<span><b>${item.name}</b><small>${first ? (kind === 'gun' ? '新炮塔' : carOf(s, id) ? '新车厢' : '新车厢 · 待命') : '同名卡 +1'}${targeted ? ' · ★' : ''}</small></span>
      ${first ? `<em>${log ? '首次' : '新'}</em>` : ''}
    </button>`
    })
    .join('')}</div>
  <p class="fNote">${log ? '按最近获得的顺序保留 40 条。' : '奖励已入库。'}★ 表示命中定向。点炮塔选安装位置，点车厢进入车库。</p>`
}
function locations(s, gun, from) {
  const rows = s.cars
    .filter((c) => fits(c.id, gun))
    .flatMap((c) =>
      c.mounts.map((t, index) => ({
        id: c.id,
        index,
        current: t.gun,
        priority: from?.car === c.id && from.index === index ? 2 : Number(!t.gun),
      })),
    )
    .sort((a, b) => b.priority - a.priority)
  if (!rows.length)
    return `<p class="fNote">${weapons[gun].name}仅限${chassis[gunCar(gun)].name}。请先将该车编入列车。</p>${action('gearChassis', '查看适配车厢', 'formation', 'fGold', 'data-id="' + gunCar(gun) + '"')}`
  return `<p class="fNote">选择安装${weapons[gun].name}的位置。换炮会保留炮手和炮位等级，原炮塔仍可使用。</p>
  <div class="geLocations">${rows
    .map(
      ({
        id,
        index,
        current,
        priority,
      }) => `<button data-f="gearInstall" data-car="${id}" ${code(index)} ${current === gun ? 'disabled' : ''}>
    <span><b>${chassis[id].name} · ${index + 1} 号</b><small>炮位 Lv.${s.gear.levels[id][index]}${priority === 2 ? ' · 刚才的位置' : ''}</small></span>
    <strong>${!current ? '空位 · 安装' : gun === current ? '已安装' : '替换' + weapons[current].name}</strong>
  </button>`,
    )
    .join('')}</div>`
}
export function gearDialog(f, m) {
  const s = f.s
  if (m.kind === 'gearInfo') return ['补给券与概率', gearInfo(s, f.pool === 'crew' ? 'gun' : f.pool)]
  if (m.kind === 'gearLog') return ['装备补给记录', delivery(s, s.gear.log, true)]
  if (m.kind === 'gearEquip') return ['安装' + weapons[m.id].name, locations(s, m.id, f.gearFrom)]
  const fresh = m.rows.filter((r) => r.first).length
  return [
    `${pools[m.pool].title}补给 · ${fresh ? '获得 ' + fresh + ' 件新品' : '同名卡已收好'}`,
    delivery(s, m.rows, false) +
      `<div class="fActions">${action('close', '返回补给', 'back')}${action('gearPull', `再抽 ${m.rows.length} 次 ${ticket(m.rows.length)}`, '', 'fGold', data(m.pool, m.rows.length), gearTickets(s) < m.rows.length)}</div>`,
  ]
}

export function gearCommand(f, button) {
  const s = f.s,
    { f: cmd, id, pool: kind, car, n } = button.dataset
  const m = f.modal
  switch (cmd) {
    case 'gearStore':
      f.market = 0
      f.go('market')
      return
    case 'gearTab':
      f.pool = id
      f.render()
      return
    case 'gearGo':
      if (!availableGear(s, kind, id)) return f.open('engineering')
      if (m?.kind === 'gun') f.gearFrom = { car: m.car, index: m.index }
      f.pool = kind
      if (focusGear(s, kind, id)) f.savePoint()
      f.go('draw')
      f.main.querySelector('.geStore').scrollTop = 0
      return
    case 'gearFocus':
      if (focusGear(s, kind, id)) f.mutated({ model: false, song: null })
      f.main.querySelector('.geStore').scrollTop = 0
      return
    case 'gearInfo':
    case 'gearLog':
      return f.open(cmd)
    case 'gearPull': {
      if (f.page !== 'draw' || kind !== f.pool || (m && m.kind !== 'gearResults')) return
      const rows = supply(s, kind, Number(id))
      if (!rows) return f.toast('补给券不足 · ' + progress(s))
      f.mutated({ song: rows.some((r) => r.first) ? 'rare' : 'arrive', action: 'close' })
      return f.open('gearResults', { rows, pool: kind })
    }
    case 'gearChassis':
      f.car = id
      f.go('garage')
      return
    case 'gearUse':
      if (!gearStars(s, kind, id)) return
      if (kind === 'gun') return f.open('gearEquip', { id })
      f.car = id
      f.go('garage')
      return
    case 'gearInstall': {
      if (m?.kind !== 'gearEquip' || !install(s, car, Number(id), m.id)) return
      f.car = car
      f.gearFrom = null
      f.go('garage')
      f.mutated({ message: `${weapons[m.id].name} · 已装至 ${Number(id) + 1} 号位`, song: 'load' })
      f.open('gun', { car, index: Number(id) })
      return
    }
    case 'gearRise': {
      const steps = Number(n || 1)
      if (!promote(s, kind, id, steps)) return
      const stars = gearStars(s, kind, id)
      const changed = kind === 'gun' && gunStage(stars) !== gunStage(stars - steps)
      f.look = false
      const tip = changed
        ? ' · ' + gunAppearance(stars)
        : kind === 'car' && allowedGuns(id).length && [3, 6, 10].includes(stars)
          ? ' · 新炮位已开放'
          : ''
      f.mutated({ message: `${pools[kind].catalog[id].name} ★${stars}${tip}`, song: 'level' })
      if (f.page === 'garage') f.world.animateBuild()
      return
    }
  }
}
