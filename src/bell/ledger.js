import { passengers } from '../fleetCast.js'
import { portrait } from '../fleetCards.js'
import { heads } from '../arena/catalog.js'
import { channels } from './catalog.js'

export const count = (n) => Math.round(n).toLocaleString('zh-CN')
export const clock = (v) => Math.floor(v / 600) + ' 分 ' + Math.floor((v / 10) % 60) + ' 秒'
export const row = (key, value) => `<span><small>${key}</small><b>${value}</b></span>`

export function ledger(l) {
  const d = l.log
  const scores = Object.entries(d.scores).sort((a, b) => b[1] - a[1])
  return `<p>${heads[l.head].name}　·　${channels[l.route][0]}　·　支援 ${d.calls} 次</p>
    <div class="brStats">${row('造成伤害', count(d.dealt))}${row('承受伤害', count(d.taken))}${row('单击最高', count(d.bestShot))}
      ${row('主炮开火', d.pulses)}${row('机甲觉醒', d.ultimates)}${row('抢修', d.repairs)}
      ${row('完美变速', l.dodges)}${row('误击倒影', l.errors)}${row('营救', l.boarded + ' 人')}</div>
    <b>乘务员 · 直接伤害</b>
    <div class="brScores">${
      scores
        .map(
          ([id, value]) => `<div>${portrait(Number(id))}<b>${passengers[id].name}</b>
      <i><em style="width:${((100 * value) / d.highest).toFixed(1)}%"></em></i><span>${count(value)}</span></div>`,
        )
        .join('') || '本趟由自动炮塔护送。'
    }</div>
    <small>按对敌人造成的实际伤害计，仅统计有人操作的武器、觉醒与支援。</small>`
}
