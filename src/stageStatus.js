import { lastStop } from './fleetRoutes.js'
import { compact } from './fleetCatalog.js'

// A journey is a physical trip between stations. Its combat level can repeat,
// jump or be lowered while the train keeps moving along the railway.
export function march(s) {
  const n = s.pilot.retryIn
  return n ? '再胜 ' + n + ' 场' : s.auto ? '自动推关' : '固定难度'
}
export function stageLabel(s) {
  const n = s.pilot.retryIn
  return (
    '自由选关 · 第 ' +
    s.stage +
    ' 关 · 最高通关 ' +
    s.best +
    ' · ' +
    march(s) +
    (n ? '挑战第 ' + lastStop(s) + ' 关' : '')
  )
}
export const shortLevel = (n) => (n > 99999 ? compact(n) : String(n))
export function arrivalStamp(b) {
  const s = b.s,
    stage = shortLevel(b.result.stage)
  const progress = s.pilot.retryIn
    ? '整备 · ' + march(s)
    : s.auto
      ? '下一关 ' + shortLevel(s.stage)
      : '固定难度'
  return `<i class="stageStamp">${b.result.first ? '首通' : '通过'} ${stage} 关　${progress}</i>`
}
export function stagePin(s) {
  return `<button type="button" data-ui="stages" aria-label="${stageLabel(s)}" class="st-stages" title="${stageLabel(s)}">
  <span>第 ${shortLevel(s.stage)} 关 <i aria-hidden="true">›</i></span><small>${s.pilot.retryIn ? march(s) : s.auto ? '推关' : '固定'} · 最高 ${shortLevel(s.best)}</small></button>`
}
