import { version } from '../package.json'
import { icon } from './icons.js'
import { portrait } from './fleetCards.js'
import { action, code } from './fleetPanels.js'
import { adState, hasRewards, placementState } from './gameRewards.js'
import {
  supplyNames,
  supplyKeys,
  supplyText,
  stock,
  policy,
  offerFor,
  quota,
  writable,
  fuelValue,
} from './fleetSupply.js'
import { bought, bundles } from './fleetState.js'
import { compact } from './fleetCatalog.js'

const labels = {
  offline: '巡航加餐',
  daily: '每日补给箱',
  workshop: '工坊急件',
  defeat: '战后补给',
  cabin: '车内福利',
}
const states = {
  disabled: '当前版本未开放广告',
  off: '广告已关闭',
  privacy: '正在确认隐私选项',
  privacyError: '暂时无法确认授权',
  noOptions: '当前地区无可用表单，广告已关闭',
  denied: '未获授权，广告已关闭',
  accepted: '授权已确认',
  initializing: '正在启动广告服务',
  loading: '正在准备视频',
  ready: '视频已就绪',
  idle: '尚未准备视频',
  empty: '暂时没有合适的视频',
  offline: '网络暂不可用',
  timeout: '连接超时',
  error: '视频暂不可用',
  expired: '缓存已过期',
  storage: '本机存储暂不可用',
  showing: '正在打开视频',
  watching: '正在播放视频',
}
const detail = {
  skipped: '已关闭，未达到奖励条件。没有扣次数。',
  failed: '视频没有正常打开，未扣次数。',
  limit: '当天次数或领取间隔已达限制。',
  storage: '无法写入本机记录，请检查剩余空间。',
}
const illustrations = {
  fuel: '<path fill="#f3a448" d="M8 16 21 5h18l3 5v30l-4 4H9l-3-4V19z"/><path fill="#283d4f" d="M21 11 25 8h11v5H20z"/><path fill="#ffd89a" d="m6 11 8-7 5 5-9 7zM11 21h26v18H11z"/><path fill="#d87939" d="M13 23h22v14H13z"/><path fill="#fff3c1" d="M25 19 17 31h6l-2 8 10-13h-7z"/>',
  repair:
    '<path stroke="#bce3eb" stroke-width="4" fill="none" d="M17 15V8h14v7"/><rect x="4" y="12" width="40" height="31" rx="6" fill="#b14b47"/><rect x="4" y="11" width="40" height="27" rx="6" fill="#f47b60"/><path stroke="#933f42" stroke-width="2" d="M4 23h40"/><path fill="#fff0d6" d="M21 16h6v6h6v6h-6v6h-6v-6h-6v-6h6z"/>',
  alloy:
    '<path fill="#6ba2bf" d="m6 24 20-9 15 3 3 12-21 12L3 38z"/><path fill="#3c6488" d="m23 42-3-15 21-9 3 12z"/><path fill="#bde5f4" d="m6 24 14 3 21-9-15-3z"/><path fill="#a5d6e8" d="m9 12 18-7 12 3 3 9-17 9-19-4z"/><path fill="#5483ae" d="m22 15 17-7 3 9-17 9z"/><path fill="#eefaff" d="m9 12 13 3 17-7-12-3z"/><path fill="#ffbe58" d="m14 13 4 1 4 11-5-1z"/>',
  coins:
    '<path fill="#be7733" d="m5 17 17-11 20 9v20L23 45 5 35z"/><path fill="#ffcc5e" d="M5 13 23 3l19 10v19L23 42 5 32z"/><path fill="#d48032" d="M10 16 23 9l14 7v13l-14 7-13-7z"/><path fill="#ffe0a2" d="M15 19 24 14l8 5v8l-8 5-9-5z"/><path fill="#b96833" d="M20 21h8v5h-8z"/>',
}
const cargo = (key) =>
  `<svg class="spCargo" aria-hidden="true" viewBox="0 0 48 48">${illustrations[key]}</svg>`
const stateLabel = (ad) => states[ad.state] || states.disabled
const nativeButton = (kind, label, symbol = '', css = '') =>
  action('adAction', label, symbol, css, code(kind))
const close = () => action('back', '返回', 'back')
const buttons = (...links) => '<div class="spActions">' + links.join('') + '</div>'
const testLabel = (ad) => (ad.test ? '测试广告' : '激励广告')
function boxList(reward, delta = true) {
  return `<div class="spStock">${Object.entries(reward)
    .map(
      ([k, n]) =>
        `<span>${cargo(k)}<span><small>${supplyNames[k]}</small><b>${delta ? '+' : ''}${compact(n)}</b></span></span>`,
    )
    .join('')}</div>`
}
const warning = (ad) => (ad.test ? '仅用 Google 测试广告，不产生真实收益。' : '视频由 Google AdMob 提供。')
const statusLine = (ad) =>
  `<span class="spStatus" role="status" data-ready="${ad.state === 'ready'}">${stateLabel(ad)}</span>`
const brand = '© 2026 HonmaMeike Studio'
export function settingsEntry() {
  const ad = adState()
  return `<button class="spPrivacyEntry" data-f="privacy">${icon('shield', 24)}<span><b>广告与隐私</b><small>${hasRewards ? stateLabel(ad) : '离线版 · 无广告服务'}</small></span>${icon('arrow', 18)}</button>`
}
function privacySheet() {
  const ad = adState()
  const enabled = hasRewards && ad.state !== 'disabled'
  const controls = !enabled
    ? ''
    : ad.allowed
      ? buttons(
          nativeButton('revoke', '关闭并撤回授权', 'close'),
          ad.options ? nativeButton('privacy', 'Google 隐私选项', 'tune') : '',
        )
      : buttons(nativeButton('revoke', '保持关闭'), nativeButton('authorize', '同意并启用本次广告', 'shield'))
  const service = enabled
    ? `<section class="spAd">
  <div class="spLine"><b>${testLabel(ad)} · 自愿观看</b>${statusLine(ad)}</div>
  <p>${warning(ad)}只有你点「观看」并达到视频奖励条件，才会发放物资。可保持关闭，免费收益、重试和强化照常使用。</p>
  <p>${ad.allowed ? '本次启用在退出进程后失效。撤回会停止新的广告请求并清空缓存。地区授权可在 Google 隐私选项中修改。' : '仅在达到当地独立同意年龄、已了解隐私说明后启用。启用会联网向 Google 确认地区与选择，再准备非个性化广告。未同意可直接返回。'}</p>
  ${controls}
  ${!ad.allowed ? buttons(nativeButton('privacy', ad.options ? 'Google 隐私选项' : '联网查询 Google 隐私选项', 'tune', 'fSmall')) : ''}
  </section>`
    : '<p class="spIntro">本版本未启用广告服务。免费补给、升级和离线收益都可正常使用。</p>'
  return `<div class="spPanel"><header class="cxHero cxSignal"><small>${icon('shield', 18)} 隐私与服务</small><strong>${enabled ? stateLabel(ad) : '离线版'}</strong><span>末日列车　v${version}</span></header>${service}
    <article class="spNote"><h3>隐私说明</h3>
    <p>列车、乘客、物资和设置保存在本机。检查更新只连接 GitHub，不上传存档。导出的文件由你选择保存位置。</p>
    ${enabled ? '<p>Google 可能处理网络地址、粗略位置、设备或应用标识、广告互动和诊断信息，用于授权、展示、防欺诈与衡量。游戏不向广告传递姓名或存档。授权和本机限额不随存档导出。</p>' : ''}
    ${buttons(action('notice', '隐私政策与许可', 'journal', 'fSmall'), close())}</article>
    <p class="spStudio">${brand}</p></div>`
}
export function noticeSheet() {
  return `<article class="spPanel spNote">
  <header class="cxHero cxSignal"><small>${brand}</small><strong>末日列车</strong><span>v${version}</span></header>
  <h3>本机游戏与主动联网</h3><p>无需账号。存档、设置和图鉴仅在设备上处理。商城的充值仅用于模拟。可在车站备份列车进度和旧线回忆。卸载、清除应用数据或浏览器存储会删除进度。</p>
  <p>GitHub 发行版的手动更新及你开启的启动检查会向 GitHub 发送常规连接信息，例如 IP 地址和应用版本。可在更新页关闭自动检查。</p>
  <h3>可选的 Google 服务</h3>
  <p>仅含广告模块的安卓版本可请求广告。主动启用后通过 Google UMP 确认授权，再请求非个性化激励广告。Google 可能处理 IP 地址、粗略位置、应用或设备标识、互动与诊断数据，用于隐私选择、广告投放与衡量、排错和防欺诈。游戏不读取广告标识符，不向广告发送存档或联系方式。</p>
  <p>在「设置与存档 → 广告与隐私」关闭并撤回。可单独联网查询 Google 隐私选项，无需启用广告。关闭不会收回已得物资。未达到当地独立同意年龄请保持关闭。</p>
  <p>为避免重复发奖，本机还保存最近一次交易标识、限额及待入账奖励，直至确认或清除应用数据。奖励限游戏内使用，不能兑换现金或转让。Google 的保留期限和数据权利见 policies.google.com/privacy。</p>
  <h3>关于与开源许可</h3><p>${brand}。Three.js 使用 MIT 许可，Noto 字体使用 SIL 开源字体许可。原许可全文保留在游戏文件。AndroidX、Kotlin 和 Gradle 遵循 Apache 2.0，Google 移动广告与 UMP SDK 适用各自条款。含广告模块的 APK 在 assets/notices 中附有依赖清单和许可。</p>
  <p>反馈与联系 · github.com/HonmaMeike/Goyyui/issues<br>请勿在公开反馈中提交个人信息或存档。</p>${buttons(close())}</article>`
}
function adPanel(f, m) {
  const ad = placementState(adState(), m.spot)
  if (!hasRewards && !ad.book?.pending) return ''
  if (m.received && ad.state !== 'storage')
    return `<section class="spAd spReceived"><b>补给已入仓</b>${boxList(m.received)}<p>已存入本机进度，不会重复发放。</p></section>`
  if (ad.book?.pending)
    return `<section class="spAd"><b>有一份补给等待确认</b><p>请在储存空间充足后重试，已入仓的物资不会重复发放。确认前暂时不能导入其他存档。</p>${buttons(action('retryCredit', '重新入账', 'check'))}</section>`
  const offer = offerFor(f.s, m.spot)
  if (!offer || ad.state === 'disabled') return ''
  const limit = quota(offer, ad.book)
  // Refresh once when a real deadline passes, without a countdown or autoplay.
  const midnight = new Date()
  midnight.setHours(24, 0, 0, 0)
  m.refreshAt = Math.min(midnight.getTime(), limit.until || Infinity)
  const times = {
    claimed: '本次已领过',
    clock: '请检查设备时间',
    limit: '今日次数已用完',
    blocked: '暂不可用',
    cooldown: limit.until
      ? '可再次领取时间 ' + new Date(limit.until).toLocaleTimeString('zh-CN', { hour12: false })
      : '',
  }
  const offline =
    m.spot === 'offline'
      ? `按离线新增 ${compact(offer.basis)} 铆币的 ${policy.placements.offline.percent}% 计算，最高 ${policy.placements.offline.coinCap}。基础收益随时可免费领取。`
      : ''
  const coins = (offer.reward.coins || 0) + (offer.reward.fuel || 0) * fuelValue(f.battle.kit.perMin)
  const minutes = Math.floor(coins / Math.max(1, f.battle.kit.perMin))
  const value =
    m.spot === 'workshop'
      ? '合金可抵扣 ' +
        Math.floor(offer.reward.alloy / stock.alloyCost) +
        ' 次单级强化，每次省 ' +
        stock.alloyDiscount +
        '%，最多省 ' +
        stock.alloyCoinCap +
        ' 铆币。'
      : minutes
        ? '铆币和燃料合计约抵 ' + minutes + ' 分钟巡航收入。'
        : ''
  const actionText = ad.test ? '观看测试广告' : '观看激励广告'
  const watch = !writable(f.slot)
    ? '<small>本机无法可靠写入存档，广告领取已关闭。</small>'
    : limit.reason
      ? `<small>${times[limit.reason]}</small>`
      : ad.allowed && ad.state === 'ready'
        ? nativeButton('watch', actionText, 'play', 'fMint')
        : ad.allowed && !['loading', 'initializing'].includes(ad.state)
          ? nativeButton('prepare', ad.state === 'idle' ? '准备视频' : '重新准备视频', 'reset')
          : ''
  return `<section class="spAd">
  <div class="spLine"><b>${labels[m.spot]} · ${testLabel(ad)}</b><small>今日可领 ${limit.remaining || 0} 次</small></div>
  ${boxList(offer.reward)}<p>${offline}${value}自愿观看并达到条件后领取，提前关闭不消耗次数。仅限游戏内使用。</p>
  <div class="spLine">${statusLine(ad)}<small>全站每天最多 ${policy.dailyLimit} 次</small></div>
  ${detail[ad.outcome] ? `<p role="status">${detail[ad.outcome]}</p>` : ''}
  ${buttons(action('privacy', ad.allowed ? '隐私选项' : '广告与隐私', 'shield', 'fSmall'), watch)}
  </section>`
}
function supplyDesk(f, m) {
  const { s, battle: b } = f
  const morning = bundles.find((item) => item.id === 'morning')
  const taken = bought(s, morning)
  const reward = { ...morning.reward, ...stock.morning }
  const rate = fuelValue(b.kit.perMin)
  const space = b.kit.hp - b.hp
  const stocked = Object.fromEntries(supplyKeys.map((k) => [k, s.freight[k]]))
  return `<div class="spPanel">
    <article class="spHero"><div><small>列车物资仓 · ${labels[m.spot]}</small><h2>沿线补给站</h2><p>每日礼包和首领首通都有物资。</p></div>${portrait(72)}</article>
    ${m.retry ? buttons(action('retryStory', '从本段免费重试', 'reset', 'fGold')) : ''}
    <div class="spFree"><span><b>每日免费礼包</b><small>${taken ? '今天已领取，明天再来' : '星晶、招募券、铆币和三种物资'}</small></span>
       ${action('morning', taken ? '已领取' : '免费领取', taken ? 'check' : 'gift', taken ? 'fSmall' : 'fSmall fGold', '', taken)}</div>
    ${adPanel(f, m)}
    <div class="spLine"><b>车上库存</b><small>${compact(s.coins)} 铆币</small></div>${boxList(stocked, false)}
    <div class="spUsage">
      <div><span><b>燃料换铆币</b><small>每桶折合 ${stock.fuelMinutes} 分钟巡航，最多 ${stock.fuelCoinCap} 铆币</small></span>${action('fuel', '消耗 1 · +' + rate, '', 'fSmall', '', !s.freight.fuel)}</div>
      <div><span><b>维修车体</b><small>${b.result ? '下一场战斗中可用' : space <= 0 ? '车体完好，无需维修' : '回复 ' + stock.repairPercent + '% 最大耐久'}</small></span>${action('repairPack', '使用 1 包', '', 'fSmall', '', !s.freight.repair || !!b.result || space <= 0 || b.hp <= 0)}</div>
      <div><span><b>强化合金</b><small>炮塔工坊用 ${stock.alloyCost} 份抵 ${stock.alloyDiscount}% 单级费用，最多省 ${stock.alloyCoinCap} 铆币</small></span>${action('toGarage', '去车库', 'gear', 'fSmall')}</div>
    </div>
    <p class="spIntro">免费礼包每日一份，和商城共用。${supplyText(stock.morning)}，另有星晶 +${reward.stars}、招募券 +${reward.tickets}、铆币 +${reward.coins}。</p>
    ${buttons(close())}</div>`
}
export function supplyDialog(f, m) {
  if (m.kind === 'privacy') return ['广告与隐私', privacySheet()]
  if (m.kind === 'notice') return ['隐私政策与许可', noticeSheet()]
  return ['列车补给', supplyDesk(f, m)]
}
