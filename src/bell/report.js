import { icon } from '../icons.js'
import { passengers } from '../fleetCast.js'
import { portrait } from '../fleetCards.js'
import { heads } from '../arena/catalog.js'
import { button } from './hud.js'
import { loot, steps } from './dispatch.js'
import { seas, shapes, seals, passage, channels } from './catalog.js'

import { ledger, count, clock, row } from './ledger.js'

const back = () => button('station', icon('back', 18) + '整备站', 'brMinor')
const next = (key, title) => button(key, icon('depart', 24) + title, 'brAction')
const actions = (first, last) => `<div class="brRow">${first}${last}</div>`

export function arrival(b) {
  const g = b.bell
  const line = [
    '灯站收到信号，现在能给旧港送电了。',
    g.route === 'gun' ? '老炮手说，等你们回来，他会打第一炮。' : '灯塔重新亮起，雾里有人挥动提灯。',
    g.boarded === 60
      ? '站台已经空了，车里挤满了亮闪闪的灯。'
      : `我们带上了 ${g.boarded} 人。下趟先接留下的 ${60 - g.boarded} 人。`,
    '水下的钟楼追上来了。汐月听见了它的心跳。',
  ][g.leg - 1]
  return `<div class="brPassing" role="status"><small>第 ${g.leg} 程已保存</small>
    <h2>${passage[g.leg][0]}</h2><p>${line}</p>
    <div>${button('hold', '暂停', 'brMinor')}${button('next', '继续 ' + icon('arrow', 18), 'brMinor')}</div></div>`
}
export function pausePage(b, wait = false) {
  const { leg, route } = b.bell
  const k = b.s.arena.owned.head
  return `<section class="brSheet" role="dialog" aria-label="行车暂停">
    <small>${seas[b.checkpoint.level - 1].name} · 第 ${leg} 程</small>
    <h2>${wait ? '下一程已保存' : '行车暂停'}</h2>
    ${steps(leg + (wait ? 1 : 0), route)}
    <p>${wait ? passage[leg][1] : passage[leg - 1][1]}　回整备站后可从${wait ? '下一程' : '本程起点'}继续。</p>
    <div class="brBrief"><b>${heads[k].name} · ${shapes[k][0]}</b><p>${shapes[k][1]}</p></div>
    ${button('guide', icon('help', 20) + '操作与首领攻略', 'brLink')}
    ${actions(back(), next(wait ? 'next' : 'resume', wait ? '下一程' : '继续'))}
  </section>`
}
export function guidePage() {
  return `<section class="brSheet"><h2>海上行车手册</h2>
    <p>点怪物集火，伤害提高 22%。按 A 切换自动，T 切换倍速，P 暂停。单次出航遇到限时选择和预警时会恢复常速。拖动旋转，双指或滚轮缩放，Z 回正。</p>
    <p>Q 主炮，E 抢修，S 满能量觉醒，F 领队支援。觉醒展开机甲 10 秒。驻防时装填加快，辅助车厢继续工作。</p>
    <p>用 1 或 2 选送电线路。20 人登车后 R 撤离，满 40 人可用 V 鸣笛再接 20 人，增援更耐打。下次优先接回未上车的人。</p>
    <p>应变指挥会在 20 和 40 人时判断。秒伤不足满载建议的 70% 或耐久低于 45%，接 20 人就走。秒伤达标且耐久高于 60%，才会鸣笛。</p>
    <div class="brBrief"><b>噬钟者 · 四道钟壳</b><p>突刺与海啸亮金时按 D 变速。钟鸣蓄力时按 Q 打断。镜海涟漪中点金光真核，或按 1 至 3 选。钟壳闭合时先等它出招。</p></div>
    ${button('back', icon('back', 17) + '返回', 'brMinor')}
  </section>`
}
export function defeat(b, out) {
  const g = b.bell
  const tips = [
    '先给战斗车厢配满炮塔，指派乘客操炮。也可试试更平静的海况。',
    '主炮留给密集的飞翼兽。' + (g.route ? '送电选择已记录。' : '抵达灯站后接通一条线路。'),
    '先接 20 人就能撤离。升炮位、加装群攻炮塔后再鸣笛接最后一批。',
    '等灯塔照亮怪群后开主炮。见到寄生体，抢修能立即清除它们。',
    '留意亮金变速、主炮打断和镜海中的金色双圈。汐月在岗时会指出真核。',
  ]
  const tip = b.result.timeout ? '超过 160 秒。回站加强火力，或确认巨钟已被集火。' : tips[g.leg - 1]
  return `<section class="brSheet" role="dialog" aria-label="重整车队">
    <small>第 ${g.leg} 程 · ${passage[g.leg - 1][0]}</small>
    <h2>${b.result.timeout ? '潮水封住了航道' : '列车退回安全点'}</h2>
    <div class="brStats">${row('本程击破', count(b.defeated))}${row('本程伤害', count(b.dealt))}${row('本程承伤', count(b.taken))}</div>
    <p>${tip}</p>
    <p>已完成的航段都会保留。重试从本程起点开始，不消耗物资。</p>
    ${button('guide', icon('help', 19) + '查看攻略', 'brLink')}
    ${actions(back(), next('retry', '免费重试'))}
  </section>`
}
export function receipt({ last: l, unlocked, duty }, again) {
  const { level, boarded, route, log } = l
  const award = seals.map(([name], i) => (unlocked & (1 << i) ? name : '')).filter(Boolean)
  const name = log.champion === null ? '' : passengers[log.champion].name
  const text = boarded === 60 ? '「车长，最后一盏灯也到家了。」' : '「车长，再去一趟吧。港口还有人等我们。」'
  return `<article class="brReceipt" role="dialog" aria-label="旧港归航战报">
    <div class="brMemory brHome"><span>06:05　·　${seas[level - 1].name}　${l.first ? '首次归航' : '平安归航'}</span>
      <h2>${boarded} <small>人平安抵达</small></h2><p>${text}</p>
      ${l.rescued ? `<small>其中 ${l.rescued} 人在上次留守的站台上等你</small>` : ''}
    </div>
    <section>
      <div class="brRow"><h2>归航战报</h2>${button('report', '详细战报 ' + icon('arrow', 16), 'brLink')}</div>
      <div class="brStats">${row('全程击破', count(log.kills))}${row('最高连击', count(log.combo))}${row('航行用时', clock(log.elapsed))}</div>
      ${
        name
          ? `<div class="brHero">${portrait(log.champion)}<div><small>首席火力</small><b>${name}</b></div>
        <b>${count(log.highest)} <small>伤害</small></b></div>`
          : ''
      }
      <div class="brThanks">${icon('award', 24)}<span>${award.length ? '新纪念章 · ' + award.join('、') : channels[route][0] + ' · 支援 ' + log.calls + ' 次'}</span></div>
      <div class="brRewards">${loot(l)}
      ${duty?.people ? `<small>在岗 ${duty.people} 人 · 每人经验 +${duty.earned}</small>` : ''}</div>
      ${again ? `<div class="brTimer">${button('stop', '停止连续出航', 'brLink')}<span data-br-time></span></div>` : ''}
      ${actions(back(), next('again', '再出发'))}
    </section>
  </article>`
}
export function details(l) {
  return `<section class="brSheet brDetails">
    <div class="brRow"><h2>五程总览</h2>${button('back', icon('back', 16) + '返回结算', 'brMinor')}</div>
    ${ledger(l)}
    ${button('back', '返回结算', 'brMinor')}
  </section>`
}
