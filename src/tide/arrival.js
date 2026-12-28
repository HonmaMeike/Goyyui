import { threats, partLabels, hornRates } from './catalog.js'
import { compact } from '../fleetCatalog.js'
import { icon } from '../icons.js'

// The existing arrival receipt keeps its own crew, mail, map and letter
// actions. The rescue premium is itemised separately, without paying twice.
export function tideReceipt(b, regular) {
  const { win, tide: t, timeout, seconds } = b.result
  const v = threats[t.level - 1]
  const g = b.tide.boss
  const lost = g?.failed ? '核心引爆' : timeout ? '行动超时' : '装甲耗尽'
  const tip = g?.failed
    ? '最后 12 秒主炮重新充能，瞄准核心开炮。'
    : g
      ? '蓄力时开主炮打断重击。抓取时瞄准机械臂。'
      : t.horns
        ? '先减少鸣笛次数，主炮留给密集的怪群。'
        : '试试范围武器，车身沾上酸液时及时抢修。'
  const stats = [
    ['击杀', t.kills],
    ['最高连杀', t.best],
    ['精英', t.elite],
    ['部件', partLabels.filter((_, i) => t.parts & (1 << i)).length + '/5'],
  ]
  const note = b.s.line.standby ? '返回整备站' : b.s.tide.level ? '继续迎战' : '恢复普通行程'
  const bonus = [
    '铆币 +' + compact(t.coins),
    t.stars && '星晶 +' + t.stars,
    t.alloy && '强化合金 +' + t.alloy,
  ]
    .filter(Boolean)
    .join(' · ')
  return `<div class="tdReceipt">
    <div class="tdMast tdPainting"><div>
      <small>威胁 ${v.rank}　/　${v.name}　·　${seconds} s</small>
      <strong>${win ? '突破狂潮' : lost}</strong>
      <b>${win ? '断轨巨神 · 击破' : g ? '断轨巨神 · 阶段 ' + g.phase : '撤离中断'}</b>
    </div></div>
    <div class="tdDetails">
      <div class="tdGrade">${stats.map(([name, n]) => `<div><strong>${n}</strong><small>${name}</small></div>`).join('')}</div>
      <div class="tdPrizes"><b>${win ? `${t.stars ? '首胜 · ' : ''}威胁 +${v.coins}%　鸣笛 ×${t.horns} ＋${hornRates[t.horns]}%` : '撤退建议'}</b><span>${win ? bonus : tip}</span></div>
      <div class="tdJourney">${win ? regular : '<button data-f="pilot" data-id="report">受损分析 ' + icon('arrow', 15) + '</button>'}</div>
      <div class="tdDecision">
        <button data-f="tideHome">${icon('train', 18)}整备站</button>
        <button data-f="tideCruise">普通行程</button>
        <button data-f="tideReplay">${win ? '再战一程' : '重新迎战'} ${icon('arrow', 16)}</button>
      </div>
      <small class="tdResume"><time></time> 秒后${note}</small>
    </div></div>`
}
