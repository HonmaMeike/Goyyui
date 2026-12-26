import { forecast } from './abyss.js'
import { icon } from '../icons.js'
import { chassis } from '../fleetCatalog.js'
import { giants, legTitles, tone, wounded } from './catalog.js'
import { activeLinks, couplers } from './links.js'

// The same cues appear at the station and during a tactical pause. A
// player arriving late can still finish the hunt, with no fictional scar.
function nextStep(id, chapter, scar, aim) {
  const g = giants[id]
  if (chapter === 0) return '选好目标，回站点「出发」。先接应乔禾，第三程见到巨兽。'
  if (chapter === 1) return '冰封湖补盾，赤焰熔炉更容易击破部件。开车后五秒内选路。'
  if (chapter === 2) return '点「' + g.parts[aim] + '」集中火力。击毁后它会撤退，第五程带伤回来。'
  if (chapter === 3) return '救援后提防「' + g.skills[2] + '」。等「变速」变绿再按，免伤并恢复耐久。'
  return scar
    ? '上次已拆掉' + g.parts[scar - 1] + '，这次可以直击核心。'
    : '两处部件都还在。可以先拆' + g.parts[aim] + '，也能直接打核心。'
}
const steps = ['监听', '选路', '拆甲', '变速', '决战']
export function itinerary(d, id, chapter) {
  const t = d.s.tempest
  const pick = d.checkpoint ?? chapter
  const hint =
    pick < chapter
      ? '本轮已通过这里，下一轮可再挑战。'
      : nextStep(id, pick, t.quarry === id ? t.scar : 0, Math.min(1, t.target))
  return `<div class="ct-brief"><ol class="ct-stages" aria-label="查看每程战术">${legTitles
    .map(
      (a, i) =>
        `<li class="${i === chapter ? 'here' : i < chapter ? 'past' : ''}"><button data-ui="st-step${i}" aria-pressed="${pick === i}" ${i === chapter ? 'aria-current="step"' : ''} aria-label="第${i + 1}程 · ${a}"><b>${i + 1}</b>${steps[i]}</button></li>`,
    )
    .join('')}</ol>
    <p aria-live="polite">${icon(pick === 3 ? 'speed' : pick === 2 ? 'shot' : 'route', 16)}<span>${hint}</span></p>
   </div>`
}
export function fieldAdvice(b) {
  const r = b.ride
  if (!r?.storm) return ''
  const { id } = r.storm,
    def = giants[id]
  const g = b.siege,
    e = g?.e
  let note = nextStep(id, r.chapter, r.storm.scar, Math.min(1, b.s.tempest.target))
  let sub = ''
  if (e?.hp > 0) {
    const i = g.attack,
      part = g.aim
    note = (e.mark ? '正在蓄力' : '下一招') + ' · ' + def.skills[i] + '，' + def.action[i] + '。'
    sub = '变速转绿时点按或按 D 免伤。趁蓄力发射主炮可打断。'
    if (g.guard > 0) sub = '偏转护盾会拦下轻型弹药，换主炮或觉醒打穿。'
    if (g.locked) sub = '深渊封锁免疫伤害。主炮截击或完美闪避能破开装甲，使巨兽失衡。'
    if (g.stun > 0) sub = '巨兽失衡。现在发射主炮或觉醒，伤害更高！'
    if (part < 2 && !wounded(g.scar, part)) note += ' 拆掉' + def.parts[part] + '，' + def.effect[part] + '。'
    else if (g.final) note += ' 对准核心结束战斗。'
  } else if (g)
    note = g.final
      ? '巨兽已击破，扫清残敌即可结算。'
      : '已拆除' + def.parts[g.scar - 1] + '。第五程再见，它会少带 20% 耐久。'
  if (r.chapter === 4 && !g && r.depth) {
    const first = forecast(def, r.depth, r.storm.scar)
    sub =
      '深渊第 ' +
      r.depth +
      ' 层 · ' +
      (r.depth > 3 ? '首招「' + first + '」。' : '') +
      '注意两次装甲封锁，留好主炮。'
  }
  if (r.chapter === 3 && b.ambush && !b.ambush.active)
    note = '已穿过封锁。下一程直击核心，击败巨兽后有机会获得传奇组件。'
  return `<section class="ct-tune ct-field" style="--mark:${tone(def.color)}"><i class="ct-beast ct-${def.id}"></i><strong>${def.name} · 第 ${r.chapter + 1} 程</strong><p>${note}</p>${sub ? ' <small>' + sub + '</small>' : ''}</section>`
}
export function couplerGuide(s, car) {
  const links = activeLinks(s.cars)
  const rows = car ? couplers.filter((p) => p.a === car.id || p.b === car.id) : couplers
  if (!rows.length) return ''
  const entries = rows
    .map((p) => {
      const lit = links.some((q) => q.key === p.key)
      const both = [p.a, p.b].every((id) => s.cars.some((c) => c.id === id))
      return `<li style="--mark:${tone(p.color)}">
   <span>${icon(lit ? 'check' : both ? 'formation' : 'lock', 16)}<b>${p.name}</b><small>${lit ? '已连接' : both ? '待相邻' : '缺车厢'}</small></span>
   <div><b>${chassis[p.a].name} × ${chassis[p.b].name}</b><small>${p.text}</small></div>
  </li>`
    })
    .join('')
  return `<details class="ct-pairs" ${car ? 'open' : ''}><summary>${car ? '相邻车厢联动' : '查看全部搭配 · 当前已连接 ' + links.length + ' / ' + couplers.length}</summary><ul>${entries}</ul></details>`
}
