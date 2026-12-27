import { audio } from './audio.js'
import { accrue, units, railHonours, goalState, takeGoal } from './fleetState.js'
import { compact } from './fleetCatalog.js'
import { icon } from './icons.js'
import { realms } from './meridian.js'
import { chart } from './itinerary.js'
import { stations, expressNames, shortestPaths, countBits, hasBit, expressRoutes } from './railNetwork.js'
import { tableReady } from './trackTableUI.js'
import {
  hubs,
  depotsRate,
  worksNames,
  stops,
  repaired,
  lights,
  income,
  shiftLength,
  available,
  worksLevel,
  summary,
  collectWorks,
  setPriority,
  project,
  workOrder,
  buildWorks,
  lightHub,
  bridgePlan,
  commission,
  serviceStop,
  bridgePath,
  supportLabel,
} from './railWorks.js'

const symbols = ['lamp', 'chest', 'gear', 'route']
const intro = [
  '停了十七年的大钟，还有一根线接错了。列车长，帮我把灯送到站台吧！',
  '港口的雾又来了。点亮这盏灯，海上的邮差就有了回家的方向。',
  '接通天线，风雪里的列车就能提前听见我们的预报。',
  '镜子都转回来了。只等你拉闸，把阳光送进每一门主炮。',
  '那棵小树把根扎进了玻璃房。我们这次给它留一条通往天空的路吧。',
]
const dispatches = [
  '第一班车进隧道时，我在城里听见它鸣笛。隔了十七年，钟楼下的孩子第一次赶上了早课。',
  '退潮前寄出的信，涨潮前就收到了回信。今夜邮差不用再守在礁石上等天亮了。',
  '山上起了白雾。工务车提早七分钟送到一箱橙子，雪地里全是橙皮剥开的香气。',
  '炉工们把轮班表撕下来，背面画了座桥。今晚能赶回家吃饭的，刚好是一整班人。',
  '工务车最后一箱货里是五把小椅子。我们把它们摆到树下，给十七年前的自己留了座。',
]
const allAboard = '五座桥都通了。六点零二分，时迁在票背写下了明天的发车时间。'
const fmt = (n) => n.toLocaleString('zh-CN')
const money = (n) => icon('coins', 18) + fmt(n)
const action = (cmd, text, klass = '', id, extra = '') =>
  `<button type="button" class="${klass}" data-f="${cmd}" ${id === undefined ? '' : `data-id="${id}"`} ${extra}>${text}</button>`
const tiny = (cmd, shape, label) =>
  action(cmd, icon(shape, 20), 'fCircle', undefined, `aria-label="${label}" title="${label}"`)
const tip = (t) => `<span class="rvTip">${t}</span>`
const primary = (cmd, text, id) => action(cmd, text, 'rvMain', id)
const titleOf = (i, k) => (k === 3 ? expressNames[i] : worksNames[k][i])
const walletAmount = (n) => icon('coins', 18) + compact(n)
function bookButton(s) {
  const ready = railHonours.some((g) => goalState(s, g).ready)
  return action(
    'rrBook',
    icon('journal', 19) + '<span>纪念册</span>',
    'rvBookButton' + (ready ? ' rvBookGlow' : ''),
    undefined,
    `aria-label="通车纪念册${ready ? '，可领奖' : ''}" title="通车纪念册"`,
  )
}
const header = (f, title, withHelp = false) =>
  `<header class="fDialogTop rvHead">${f.stack.length > 1 ? tiny('back', 'back', '返回上页') : icon('lamp', 25)}<strong id="fTitle">${title}</strong>
    <span class="rvMoney" title="铆币 ${fmt(f.s.coins)}">${walletAmount(f.s.coins)}</span>${f.modal.kind === 'rrTown' ? bookButton(f.s) : ''}${withHelp ? tiny('rrHelp', 'help', '复兴指南') : ''}${tiny('close', 'close', '关闭')}</header>`
const toast = '<div class="fToast" role="status" hidden></div>'

function focusSite(s, i) {
  const p = bridgePlan(s, i)
  if (p.part !== -1) return p.part
  if (!p.done) return 3
  return [0, 1, 2].find((k) => !project(s, i, k).reason) ?? 3
}
function markers(s, m) {
  const i = m.realm,
    yard = s.works.yards[i]
  return symbols
    .map((sym, k) => {
      const lv = yard.level[k]
      const active = k === 3 ? repaired(s, i) : lv > 0
      const p = k === 3 ? bridgePlan(s, i) : project(s, i, k)
      const ready = k === 3 ? p.ready && !p.done : !p.reason
      const line =
        k === 3 ? (active ? '通车' : ready ? '接轨' : '待修') : lv ? 'Lv.' + lv : ready ? '复工' : '未开'
      return action(
        'rrSelect',
        `<i>${icon(!active && !ready ? 'lock' : sym, 18)}</i>
      <strong>${titleOf(i, k)}<small>${line}</small></strong>`,
        'rvMark rvPlace' + k + (ready ? ' rvHot' : '') + (active ? ' rvOn' : ''),
        k,
        `aria-pressed="${m.part === k}" aria-label="${titleOf(i, k)}，${line}"`,
      )
    })
    .join('')
}
function illustration(s, m, photo = false) {
  const i = m.realm
  const live = [...s.works.yards[i].level, +repaired(s, i)]
  // The second plate shares the same composition. Reveal only commissioned
  // structures, so the viaduct can stay broken after all three roofs are lit.
  const covered = photo && m.past ? [0, 0, 0, 0] : live
  const fresh = !photo ? (m.fresh ?? []) : []
  const pieces = covered
    .map((level, k) => {
      if (level && !fresh.includes(k)) return ''
      return `<i aria-hidden="true" class="rvOld rvPatch${k} ${level ? 'rvRepair' : ''}"></i>`
    })
    .join('')
  return `<div class="rvScene rvLand${i} ${m.flash ? 'rvOpening' : ''}" data-lit="${covered.map((n) => Number(n > 0)).join('')}">
    <div class="rvAfter" aria-hidden="true"></div>${pieces}
    ${covered[0] ? '<i aria-hidden="true" class="rvLight"></i>' : ''}
    ${covered[2] ? '<i aria-hidden="true" class="rvFire"></i>' : ''}
    ${covered[3] ? '<i aria-hidden="true" class="rvGleam"></i>' : ''}
    ${photo ? '' : markers(s, m) + action('rrView', icon('photo', 19), 'rvCamera', undefined, 'aria-label="欣赏车站全景"')}
    ${fresh.map((k) => `<i class="rvSpark rvPlace${k}" aria-hidden="true"></i>`).join('')}
  </div>`
}
function tabs(s, i) {
  return `<nav class="rvTabs" aria-label="选择要建设的地区">${realms
    .map((r, k) =>
      action(
        'rrLand',
        `${icon(r.glyph, 20)}<span>${r.name}</span>${repaired(s, k) ? '<b>★</b>' : ''}`,
        '',
        k,
        `aria-pressed="${i === k}" aria-label="${r.name}，到访 ${stops(s, k)} 站"`,
      ),
    )
    .join('')}</nav>`
}
function stockBar(s, report = false) {
  const t = summary(s)
  return `<div class="rvDepot">
   ${report ? '' : action('rrReport', icon('formation', 19) + '<span>调度</span>', 'rvMinor')}
   <div class="rvBank"><small>五境仓库</small><div>${icon('coins', 17)}<b data-rv="coins">${fmt(t.coins)}</b>${icon('metal', 18)}<b data-rv="alloy">${fmt(t.alloy)}</b></div></div>
   ${action('rrCollect', '一键收取', 'rvCollect', undefined, !t.coins && !t.alloy ? 'disabled' : '')}
  </div>`
}
function toMap(s, stop, bridge = false) {
  if (s.network.plan) return primary('rrLive', icon('route', 18) + ' 查看在途行程')
  if (bridge) return primary('rrRoute', icon('depart', 18) + ' 规划专线行程')
  if (stop === undefined) return ''
  return primary('rrPlot', icon('route', 17) + ' 规划去' + stations[stop].name, stop)
}
function facilityDetails(s, i, k) {
  const row = project(s, i, k)
  const { now, reason, cost, need, count } = row
  const prior = s.works.priority === i
  const level = reason === 'max' ? now : now + 1
  const scale = prior ? 1.5 : 1
  const upgrade = now > 0 && now < 3
  const amount =
    k === 0
      ? supportLabel(i, level)
      : k === 1
        ? '铆币 ' + fmt(depotsRate[level] * 60 * scale) + ' / 小时'
        : '合金 ' + level * scale + ' / 6 小时'
  const effect = k === 0 ? '本境发车 · ' + amount : amount + (prior ? ' · 已加成' : '')
  let note = tip('已升至最高等级'),
    button = '',
    alt = ''
  if (reason === 'start') {
    note = tip('先接通中央车站的供电线')
    button = primary('rrLand', '前往中央车站', 0)
  } else if (reason === 'max') {
    button = primary('rrSelect', repaired(s, i) ? '查看专线' : '去修专线', 3)
  } else if (reason === 'visit') {
    const to = serviceStop(s, i)
    note = tip('本境已到访 ' + count + ' / ' + need + ' 站')
    button = toMap(s, to)
  } else if (reason === 'hub') {
    note = tip('先将' + hubs[i] + '升至 ' + level + ' 级')
    button = primary('rrSelect', '前往总站', 0)
  } else if (!cost) {
    note = tip(i ? '本站已经收到通电许可' : '转动两块轨道，或请工程队帮忙')
    button = primary(i ? 'rrHub' : 'rrStart', icon('power', 18) + (i ? ' 免费复工' : ' 免费接轨'))
  } else {
    const lack = cost - s.coins
    note = tip(
      lack > 0
        ? '还差 ' + fmt(lack) + ' 铆币，巡航或收取仓库可得'
        : (upgrade ? '本次升至 ' + level + ' 级' : '第一次复工') + ' · 消耗铆币',
    )
    button = action(
      'rrOrder',
      (now ? '升级' : '复工') + ' ' + money(cost),
      'rvMain',
      k,
      lack > 0 ? 'disabled' : '',
    )
    if (lack > 0) alt = action('rrReport', '查仓库', 'rvMinor')
  }
  const batch = workOrder(s, i, 3)
  if (!alt && batch?.rows.length > 1) alt = action('rrOrder', '一键建设', 'rvMinor', 3)
  if (!alt && i === 0 && k === 0 && now) alt = action('rrStart', '再接轨', 'rvMinor')
  return { effect: (upgrade ? '下一级 · ' : '') + effect, note, button, alt }
}
function bridgeDetails(s, i) {
  const p = bridgePlan(s, i)
  const effect = stations[p.ends[0]].name + ' ⇄ ' + stations[p.ends[1]].name
  if (p.done)
    return {
      effect,
      note: tip('护送工务车 · 3 箱物资，精准拦截有加奖'),
      button: toMap(s, null, true),
      alt: action('rrTable', '再接轨', 'rvMinor'),
    }
  if (p.part !== -1)
    return {
      effect,
      note: tip('总站、货场与工坊都要复工'),
      button: primary('rrSelect', '查看' + titleOf(i, p.part), p.part),
      alt: workOrder(s, i, 3)?.rows.length > 1 ? action('rrOrder', '一键建设', 'rvMinor', 3) : '',
    }
  if (p.missing.length)
    return {
      effect,
      note: tip('先到访专线两端 · 已到 ' + (2 - p.missing.length) + ' / 2 站'),
      button: toMap(s, serviceStop(s, i, true)),
    }
  return {
    effect,
    note: tip('两端已到访，工程队准备就绪'),
    button: primary('rrTable', icon('route', 18) + ' 免费接通专线'),
  }
}
function district(s, m) {
  const i = m.realm,
    k = m.part,
    r = realms[i],
    y = s.works.yards[i]
  const { effect, note, button, alt } = k === 3 ? bridgeDetails(s, i) : facilityDetails(s, i, k)
  const letter = repaired(s, i)
    ? dispatches[i]
    : !y.level[0]
      ? intro[i]
      : !y.level[1]
        ? '总站的灯亮了！修好左边的货场，就能把沿线的铆币送进仓库。'
        : !y.level[2]
          ? '货场已经开始收货。右边工坊的炉火一旦点燃，我们就能炼出合金。'
          : bridgePlan(s, i).missing.length
            ? '只差沿线的通行印记了。去专线两端停一次车，工程队就能铺轨。'
            : '铁轨已经运到桥头，最后一个道岔留给你。通车以后，和小黄车一起上桥吧！'
  const level = y.level[k]
  const label = k === 3 ? (repaired(s, i) ? '已通车' : '待修复') : level ? 'Lv.' + level : '待复工'
  const story = action(
    'rrLetter',
    `<span class="rvSignature">${r.host}<em>· ${r.faction}</em> ${icon('arrow', 13)}</span>`,
    'rvPost postArt',
    undefined,
    `data-land="${r.key}" aria-label="读${r.host}的来信"`,
  )
  return `<aside class="rvOffice">
    ${story}
    <div class="rvPaper">
    <div class="rvRegion"><strong>${r.name}</strong> ${stops(s, i)} / 8 站 <span>${icon('star', 16)} 建设 ${worksLevel(y)} / 9</span></div>
    <h2>${titleOf(i, k)} <b>${label}</b></h2>
    <p class="rvWords">${letter}</p>
    <div class="rvEffect">${icon(k === 3 ? 'route' : k === 2 ? 'metal' : k === 1 ? 'coins' : 'shield', 22)} <b>${effect}</b></div>
    ${note}<div class="rvActs">${alt || ''}${button}</div></div></aside>`
}
function homeView(f, m) {
  const { s } = f
  return (
    header(f, '铁道复兴', true) +
    tabs(s, m.realm) +
    `<div class="rvBody"><div class="rvPicture">${illustration(s, m)}</div>${district(s, m)}${stockBar(s)}</div>`
  )
}
function orderView(f, m) {
  const { order } = m
  const all = order.part === 3
  return (
    header(f, all ? '一键建设' : '施工确认') +
    `<div class="rvSheet">
    <div class="rvSeal">${icon('gear', 32)} <strong>${realms[order.i].name} · 施工单</strong></div>
    ${order.rows
      .map(
        (r) => `<div class="rvReceipt">
       <span>${icon(symbols[r.k], 22)} ${titleOf(r.i, r.k)} <small>${r.now ? 'Lv.' + r.now : '未开'} → Lv.${r.now + 1}</small></span> <b>${money(r.cost)}</b>
    </div>`,
      )
      .join('')}
    <p>${all ? '本次让每座符合条件的建筑提升一级。' : ''}${f.s.coins < order.cost ? '铆币不足，可以单独选择建筑。' : '施工后剩余 ' + fmt(f.s.coins - order.cost) + ' 铆币。'}</p>
    <div class="rvActs">${action('back', '取消', 'rvMinor')}${action('rrBuild', '确认建设 ' + money(order.cost), 'rvMain', undefined, order.cost > f.s.coins ? 'disabled' : '')}</div>
    </div>`
  )
}
function stockView(f) {
  const { s } = f,
    { priority, yards } = s.works,
    t = summary(s)
  return (
    header(f, '车站调度', true) +
    `<div class="rvSheet rvSchedule">
    <h3>${lights(s)} / 5 座总站复工 · ${countBits(s.network.bridges)} 条专线</h3>
    <p>工程队驻扎的地区产量提高 50%，可随时免费调动。各站可存 12 小时的产出，到达上限后收取即可继续生产。</p>
    <div class="rvLedger">${yards
      .map((y, i) => {
        const mult = i === priority ? 1.5 : 1
        return `<div class="rvEntry ${priority === i ? 'rvPriority' : ''}">
        ${action('rrReturn', icon(realms[i].glyph, 25) + `<strong>${realms[i].name} ${icon('arrow', 12)}</strong>`, 'rvReturn', i)}
        <span>${
          y.level[0]
            ? `<b>${icon('coins', 16)} ${income(y.level) * 60 * mult}/时 ${icon('metal', 16)} ${y.level[2] * mult}/6时</b>
         <small data-yard="${i}">${storedLabel(y)}</small>`
            : '总站待复工'
        }</span>
        ${action('rrShift', i === priority ? '已驻扎' : '调往', 'rvMinor', i, !y.level[0] || i === priority ? 'disabled' : '')}
      </div>`
      })
      .join('')}</div>
    <p>合计每小时 ${fmt(t.perHour)} 铆币，每 6 小时 ${t.perSix} 合金。未满一份的进度会保留。</p>
    ${stockBar(s, true)}
  </div>`
  )
}
function storedLabel(y) {
  const { coins, alloy } = available(y)
  return (y.elapsed >= shiftLength ? '已满 · ' : '已存 ') + fmt(coins) + ' 铆币 · ' + fmt(alloy) + ' 合金'
}
function letterView(f, m) {
  const { s } = f,
    i = m.realm,
    r = realms[i],
    open = repaired(s, i)
  return (
    header(f, '复兴来信') +
    `<article class="rvSheet rvLetter">
    <div class="postArt" data-land="${r.key}"><h2>${r.host} · ${r.faction}</h2></div>
    <p>${intro[i]}</p>
    <blockquote>${open ? dispatches[i] : '修复' + expressNames[i] + '后，收取通车来信。'}</blockquote>
    ${s.network.bridges === 31 ? `<p>${allAboard}</p>` : ''}
    <div class="rvActs">${action('rrBook', '通车纪念册', 'rvMinor')}${primary('back', '收好来信')}</div></article>`
  )
}
function honours(s) {
  const due = railHonours.filter((g) => goalState(s, g).ready)
  const next = railHonours.find((g) => !goalState(s, g).done)
  const prize = {}
  for (const g of due.length ? due : [next])
    if (g) for (const [id, n] of Object.entries(g.reward)) prize[id] = (prize[id] || 0) + n
  return { due, next, prize }
}
function stampPass(s, i) {
  const pair = expressRoutes[i].slice(0, 2)
  const bronze = repaired(s, i),
    silver = hasBit(s.network.express, i),
    gold = hasBit(s.network.redExpress, i)
  const seals = [bronze, silver, gold]
    .map(
      (on, index) =>
        `<span data-step="${index}" data-on="${on}" class="rvStamp">${icon(on ? ['lamp', 'train', 'star'][index] : 'lock', 18)}<small>${['通车', '首行', '险途'][index]}</small></span>`,
    )
    .join('')
  const label =
    expressNames[i] +
    '，' +
    (gold ? '已完成高风险通行' : silver ? '已跑通，待挑战高风险' : bronze ? '已通车，待首次通行' : '待修复')
  return action(
    'rrPass',
    `<span class="rvStub rvLand${i}"><small>0${i + 1}</small></span>
   <span class="rvInk"><strong>${expressNames[i]}</strong><small>${pair.map((stop) => stations[stop].short).join(' ⇄ ')}</small></span>
   <span class="rvStamps">${seals}</span>${icon('arrow', 15)}`,
    'rvTicket',
    i,
    `data-open="${bronze}" aria-label="${label}，前往${realms[i].name}"`,
  )
}
function bookView(f) {
  const s = f.s,
    { due, next, prize } = honours(s)
  const pay = Object.entries(prize)
    .map(([id, n]) => `<span>${icon(id, 17)} ${n} ${units[id]}</span>`)
    .join('')
  return (
    header(f, '通车纪念册') +
    `<div class="rvAlbum">
 <div class="rvAlbumTop">
  ${action('rrArt', '<span>' + icon('photo', 16) + ' 晨光同行</span>', 'rvAlbumArt', undefined, 'aria-label="欣赏插画 · 晨光同行"')}
  <div class="rvTally">${['bridges', 'express', 'redExpress'].map((k, i) => `<span>${['通车', '首行', '高风险'][i]} <b>${countBits(s.network[k])} / 5</b></span>`).join('')}</div>
 </div>
 <div class="rvPasses">${realms.map((_, i) => stampPass(s, i)).join('')}</div>
 <div class="rvCoupon">
   ${
     next
       ? `<div><b>${due.length > 1 ? due.length + ' 项任务完成' : next.name}</b><small>${due.length ? '奖励可领取' : next.desc + ' · ' + goalState(s, next).value + '/' + next.target}</small></div>
   <p>${pay}</p>`
       : `<div><b>十五枚印章已集齐</b><small>五境的第一班车，都赶上了朝阳。</small></div>`
   }
   ${due.length ? primary('rrClaim', due.length > 1 ? '一键领取' : '领取奖励') : primary('back', '返回')}
 </div></div>`
  )
}
function helpView(f) {
  return (
    header(f, '复兴指南') +
    `<div class="rvSheet rvManual">
    <h3>${icon('lamp', 25)} 从中央车站开始</h3>
    <p>点地图里的总站，接好供电线。点轨道可以旋转，工程队也能免费代接。首次到访其他地区后，可远程让当地总站复工。</p>
    <h3>${icon('chest', 25)} 让五境开工</h3>
    <p>本境到访 1、2、3 站可依次开放总站、货场、工坊。继续走访可用铆币升到三级。货场和工坊等级不能超过总站。</p>
    <p>总站和货场产出铆币，工坊产出合金。主站还会给从该地区出发的列车提供加成，从下一程起生效。调度工程队能多生产 50%。线上和离线共用 12 小时仓库，独立于巡航收益。</p>
    <h3>${icon('route', 25)} 修复专线</h3>
    <p>三处复工后，到访专线两端，再点右上角的桥接轨。第一条连接幸存者都市和火山隧道，通车后可直接在路网选择。五桥通车后再读一封复兴来信。</p>
    <h3>${icon('journal', 25)} 盖上三枚印章</h3>
    <p>每张票都记录本桥的通车、首次到站和高风险通行。点纪念册中的车票可直达该地区。任务奖励和纪念册共用一份，在哪里领都可以。</p>
    <h3>${icon('shield', 25)} 护送工务车</h3>
    <p>进入专线 25 秒后，小黄车带着三箱物资出现。炮弹袭来时点开盾或按 F，绿灯时精准拦截。每保住一箱，到站多拿 10% 基础铆币，精准拦截再加 5%。自动战斗和值守会保住物资，精准奖励留给手动操作。战败不消耗建筑。</p>
    <div class="rvActs">${primary('back', '知道了')}</div>
    </div>`
  )
}
export function revivalView(f, m) {
  if (m.kind === 'rrBook') return bookView(f) + toast
  if (m.kind === 'rrArt')
    return (
      header(f, '晨光同行') +
      `<div class="rvMural" role="img" aria-label="星火号张开蜂窝护盾，护送工务车穿过晨曦中的高架桥"></div><div class="rvActs rvPhotoTools">${primary('back', '返回纪念册')}</div>` +
      toast
    )
  const body =
    m.kind === 'rrTown'
      ? homeView(f, m)
      : m.kind === 'rrOrder'
        ? orderView(f, m)
        : m.kind === 'rrReport'
          ? stockView(f)
          : m.kind === 'rrLetter'
            ? letterView(f, m)
            : m.kind === 'rrPhoto'
              ? header(f, realms[m.realm].name) +
                `<div class="rvPicture">${illustration(f.s, m, true)}</div><div class="rvActs rvPhotoTools">
      ${action('rrPast', '修复前', 'rvMinor', 0, 'aria-pressed="' + !!m.past + '"')}
      ${action('rrPast', '当前车站', 'rvMinor', 1, 'aria-pressed="' + !m.past + '"')}${primary('back', '返回建设')}</div>`
              : helpView(f)
  return body + toast
}
export function refreshYards(f) {
  const totals = summary(f.s)
  for (const tag of f.box.querySelectorAll('[data-rv]')) {
    const text = fmt(totals[tag.dataset.rv])
    if (tag.textContent !== text) tag.textContent = text
  }
  const btn = f.box.querySelector('[data-f="rrCollect"]')
  if (btn) btn.disabled = !totals.coins && !totals.alloy
  for (const tag of f.box.querySelectorAll('[data-yard]')) {
    const text = storedLabel(f.s.works.yards[Number(tag.dataset.yard)])
    if (tag.textContent !== text) tag.textContent = text
  }
}
export function enterYard(f, i = stations[f.s.network.at].realm) {
  if (!realms[i] || f.hunt) return
  const index = f.stack.findIndex((m) => m.kind === 'rrTown')
  const land = { realm: i, part: focusSite(f.s, i) }
  if (index < 0) return f.open('rrTown', land)
  f.stack.length = index + 1
  Object.assign(f.modal, land, { fresh: [] })
  f.drawModal()
}
function repaint(f, sel) {
  f.drawModal()
  if (sel) f.box.querySelector(sel)?.focus({ preventScroll: true })
}
function built(f, parts, message) {
  f.savePoint()
  const parent = f.stack.at(-2)
  if (f.modal.kind !== 'rrTown' && parent?.kind === 'rrTown') f.stack.pop()
  const m = f.modal
  m.fresh = parts
  m.part = parts.includes(3) ? 3 : focusSite(f.s, m.realm)
  repaint(f, '[data-f="rrSelect"][aria-pressed="true"]')
  delete m.fresh
  audio.fx(
    parts.includes(3)
      ? 'depart'
      : parts.length === 1 && parts[0] === 0 && f.s.works.yards[m.realm].level[0] === 1
        ? 'clockBell'
        : 'forge',
  )
  f.toast(f.issue || message)
}
function showPath(f, path) {
  if (f.fromStation) return f.toast('先回巡航，再调度荒原铁路')
  const m = chart(f.s)
  if (!f.s.network.plan && path?.length > 1) {
    m.path = path
    m.step = path.length - 1
    m.crew = true
  }
  f.open('netMap', { ...m, realm: stations[m.path[m.step]].realm })
}
export function revivalAction(f, cmd, id) {
  const s = f.s,
    m = f.modal,
    j = Number(id)
  if (!m || f.hunt) return
  // Settle the previous rate before changing the crew or any facility.
  // This also handles a long frame just after returning from the background.
  if (['rrBuild', 'rrShift', 'rrHub', 'rrLight', 'rrCollect'].includes(cmd))
    accrue(s, Date.now(), f.battle.kit.perMin)
  if (m.kind === 'netWorld' && cmd === 'rrOpen') return enterYard(f, m.realm)
  if (cmd === 'rrBook' && ['rrTown', 'rrLetter', 'goals'].includes(m.kind)) return f.open('rrBook')
  if (m.kind === 'rrBook') {
    if (cmd === 'rrArt') return f.open('rrArt')
    if (cmd === 'rrPass' && realms[j]) {
      f.stack.pop()
      enterYard(f, j)
      if (repaired(s, j) && f.modal.part !== 3) {
        f.modal.part = 3
        repaint(f, '[data-f="rrSelect"][data-id="3"]')
      }
      return
    }
    if (cmd === 'rrClaim') {
      const { due, prize } = honours(s)
      if (!due.length) return
      for (const g of due) takeGoal(s, g.id)
      f.savePoint()
      f.drawModal(true)
      audio.fx('clockBell')
      return f.toast(
        f.issue ||
          Object.entries(prize)
            .map(([k, n]) => units[k] + ' +' + n)
            .join(' · '),
      )
    }
    return
  }
  if (m.kind === 'rrTable') {
    if (cmd !== 'rrLight' || !tableReady(m) || f.stack.at(-2)?.kind !== 'rrTown') return
    if (m.replay) return f.back()
    if (m.route === -1 && lightHub(s, 0)) return built(f, [0], '供电接通 · 货场和工坊可陆续复工')
    if (m.route >= 0 && commission(s, m.route))
      return built(f, [3], expressNames[m.route] + '通车 · 新来信已送达')
    return f.back()
  }
  if (cmd === 'rrHelp') return f.open('rrHelp')
  if (m.kind === 'rrPhoto' && cmd === 'rrPast') {
    m.past = !j
    return repaint(f, `[data-f="rrPast"][data-id="${j}"]`)
  }
  if (m.kind === 'rrOrder') {
    if (cmd === 'rrBuild' && buildWorks(s, m.order))
      return built(
        f,
        m.order.rows.map((r) => r.k),
        '建设完成 · 消耗 ' + fmt(m.order.cost) + ' 铆币',
      )
    return
  }
  if (!['rrTown', 'rrReport'].includes(m.kind)) return
  if (cmd === 'rrCollect') {
    const loot = collectWorks(s)
    if (!loot) return f.toast('暂无可收取的物资，或钱包已满')
    f.savePoint()
    refreshYards(f)
    const wallet = f.box.querySelector('.rvMoney')
    if (wallet) {
      wallet.innerHTML = walletAmount(s.coins)
      wallet.title = '铆币 ' + fmt(s.coins)
    }
    // A collection can make a previously disabled upgrade affordable.
    if (m.kind === 'rrTown') f.drawModal(true)
    audio.fx('ding')
    return f.toast(
      f.issue || '已收取 ' + fmt(loot.coins) + ' 铆币' + (loot.alloy ? ' · ' + loot.alloy + ' 合金' : ''),
    )
  }
  if (m.kind === 'rrReport') {
    if (cmd === 'rrShift' && setPriority(s, j)) {
      f.savePoint()
      f.drawModal(true)
      return f.toast(f.issue || realms[j].name + '产量提高 50%')
    }
    if (cmd === 'rrReturn') return enterYard(f, j)
    return
  }
  const i = m.realm
  switch (cmd) {
    case 'rrReport':
      return f.open('rrReport')
    case 'rrView':
      return f.open('rrPhoto', { realm: i })
    case 'rrLetter':
      return f.open('rrLetter', { realm: i })
    case 'rrLand':
      if (!realms[j]) return
      m.realm = j
      m.part = focusSite(s, j)
      return repaint(f, `[data-f="rrLand"][data-id="${j}"]`)
    case 'rrSelect':
      if (!symbols[j]) return
      m.part = j
      return repaint(f, `[data-f="rrSelect"][data-id="${j}"]`)
    case 'rrOrder': {
      const order = workOrder(s, i, j)
      if (order) f.open('rrOrder', { order })
      return
    }
    case 'rrStart':
      if (!i) f.open('rrTable', { route: -1, replay: !!s.works.yards[0].level[0] })
      return
    case 'rrHub':
      if (i && lightHub(s, i)) built(f, [0], hubs[i] + '已经复工')
      return
    case 'rrTable':
      if (bridgePlan(s, i).ready) f.open('rrTable', { route: i, replay: repaired(s, i) })
      return
    case 'rrLive':
      return showPath(f)
    case 'rrPlot': {
      const n = s.network
      if (!stations[j] || n.at === j) return
      return showPath(f, shortestPaths(n.lines, n.at, n.bridges)[j])
    }
    case 'rrRoute':
      if (repaired(s, i)) return showPath(f, bridgePath(s, i))
  }
}
