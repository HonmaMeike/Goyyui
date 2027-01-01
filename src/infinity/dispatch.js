import { icon } from '../icons.js'
import { compact } from '../fleetCatalog.js'
import { stats } from '../fleetState.js'
import { marks } from './catalog.js'
import { between, routes } from './routes.js'

export const count = (n) => n.toLocaleString('zh-CN')
export function manifest(s) {
  const a = s.infinity,
    r = a.run,
    next = marks[a.claimed]
  const record = (label, n) => '<span>' + label + '<b>' + count(n) + '</b></span>'
  const places = marks
    .map(
      ([k, stars, alloy], i) =>
        `<li class="${i < a.claimed ? 'ixEarned' : i === a.claimed ? 'ixNext' : ''}" title="单局击破 ${count(k)} 只 · 星晶 +${stars} · 合金 +${alloy}"><i>${i < a.claimed ? icon('check', 14) : ''}</i><b>${count(k)}</b></li>`,
    )
    .join('')
  const phase = between(r)
  const action = r
    ? { junction: '继续选择路线', incident: '继续处理信号', draft: '继续选择战术' }[phase] ||
      '继续第 ' + (r.cleared + 1) + ' 波'
    : '进入无尽挑战'
  return `<aside class="ixPaint ixPortrait">
    <div><small>∞　 /　万怪无尽</small><h2>命运<span>岔道</span></h2>
    <p>六条铁路，七位首领。<br>先稳住五波，再冲单局万杀。</p></div>
  </aside>
  <article class="ixBrief">
    <div class="ixLoad"><b>${s.cars.length} 节上阵</b>　全车秒伤 ${compact(Math.floor(stats(s).dps))}</div>
    <div class="ixRecords">${record('最高击破', a.bestKills)}${record('最高波次', a.bestWave)}${record('最高连击', a.bestCombo)}</div>
    <div class="ixSteps">
      <p><b>每波三选一</b>　配对战术自动融合。第 3 波后选路，局内改装在结算时回收。</p>
      <p><b>每五波迎战首领</b>　主炮打断，久战要留意追击。击破锁定铆币，战败损失未锁定部分的一半。</p>
    </div>
    <section class="ixPrizes">
      <h3>单局首次达成<span>${next ? '星晶 +' + next[1] + '　合金 +' + next[2] : '万杀达成'}</span></h3>
      <ol>${places}</ol>
    </section>
    <div class="ixLaunch">
      <p>${r ? (routes[r.fate.route]?.name || '起始线') + ' · 第 ' + (r.cleared + 1) + ' 波 · 已击破 ' + count(r.kills) + ' · 耐久 ' + Math.ceil(r.hull / 100) + '%' : a.last ? '上局通过 ' + a.last.cleared + ' 波 · 击破 ' + count(a.last.kills) + ' · 铆币 +' + count(a.last.coins) : '随时可战 · 不消耗门票，不改变巡航路线'}</p>
      <button data-ui="st-tideEndless" class="ixGo">${action} ${icon('arrow', 24)}</button>
    </div>
  </article>`
}
