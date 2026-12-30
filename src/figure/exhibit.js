import { icon } from '../icons.js'
import { portrait } from '../fleetCards.js'

export function compareSwitch() {
  return (
    '<button type="button" data-f="cmTurn" data-id="compare" class="cmCompare" aria-pressed="false" title="立绘对照（C）">' +
    icon('journal', 17) +
    '立绘对照</button>'
  )
}

export function exhibit(m, p, button) {
  const turn = (key, label, symbol) =>
    button('Turn', icon(symbol, 19), key, '', false, 'aria-label="' + label + '" title="' + label + '"')
  return [
    '手办展台',
    `<section class="cmExhibit">
    <div class="cmExhibitName"><small>第 ${String(p.id + 1).padStart(2, '0')} 号 · ${p.job}</small><b>${p.name}</b></div>
    <div class="cmReference" role="img" aria-label="${p.name}的原立绘">${portrait(p.id)}</div>
    <button type="button" class="cmActor" data-f="cmGreet" aria-label="向${p.name}打招呼" aria-describedby="cmTurnHelp">${portrait(p.id)}<span class="cmSparks" aria-hidden="true"></span></button>
    <div class="cmChat" aria-live="polite">${m.speech || ''}</div>
    ${button('Step', icon('back', 21), -1, 'cmPrev', false, 'aria-label="上一位乘客"')}${button('Step', icon('arrow', 21), 1, 'cmNext', false, 'aria-label="下一位乘客"')}
    <div class="cmExhibitFoot">
      <small id="cmTurnHelp">拖动转身 · 双指或滚轮缩放 · 轻触打招呼</small>
      <div role="group" aria-label="展台视角">
        ${turn('out', '缩小', 'minus')}<output aria-label="放大比例">100%</output>${turn('in', '放大', 'plus')}
        ${turn('reset', '回正', 'reset')}
        ${button('Snapshot', icon('photo', 19) + ' 存透明图', '', '', false, 'aria-label="保存手办透明图"')}
      </div>
    </div>
  </section>`,
  ]
}
