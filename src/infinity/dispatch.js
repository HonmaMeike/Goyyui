import { icon } from '../icons.js'
import { compact } from '../fleetCatalog.js'
import { stats } from '../fleetState.js'
import { marks } from './catalog.js'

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
  return `<aside class="ixPaint ixPortrait">
    <div><small>∞　 /　蚀日防线</small><h2>万怪<span>无尽</span></h2>
    <p>鸣笛引怪，整备战术。<br>击破一万只后，还能继续挑战。</p></div>
  </aside>
  <article class="ixBrief">
    <div class="ixLoad"><b>${s.cars.length} 节上阵</b>　全车秒伤 ${compact(Math.floor(stats(s).dps))}</div>
    <div class="ixRecords">${record('最高击破', a.bestKills)}${record('最高波次', a.bestWave)}${record('最高连击', a.bestCombo)}</div>
    <div class="ixSteps">
      <p><b>每波三选一</b>　强化仅本局生效，波间可带走全部物资。</p>
      <p><b>每五波遭遇母体</b>　主炮能打断蓄力。击破后锁定铆币，战败仅损失未锁定部分的一半。</p>
    </div>
    <section class="ixPrizes">
      <h3>单局首次达成<span>${next ? '星晶 +' + next[1] + '　合金 +' + next[2] : '万杀达成'}</span></h3>
      <ol>${places}</ol>
    </section>
    <div class="ixLaunch">
      <p>${r ? '第 ' + (r.cleared + 1) + ' 波 · 已击破 ' + count(r.kills) + ' · 耐久 ' + Math.ceil(r.hull / 100) + '%' : a.last ? '上局通过 ' + a.last.cleared + ' 波 · 击破 ' + count(a.last.kills) + ' · 铆币 +' + count(a.last.coins) : '随时可战 · 不消耗门票，不改变巡航路线'}</p>
      <button data-ui="st-tideEndless" class="ixGo">${r ? (r.draft ? '继续选择战术' : '继续第 ' + (r.cleared + 1) + ' 波') : '进入无尽挑战'} ${icon('arrow', 24)}</button>
    </div>
  </article>`
}
