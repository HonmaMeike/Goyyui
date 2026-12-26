import { effectKeys, upgradeSteps } from './records.js'
import { castStyles, awakenings } from './catalog.js'
import { stepName, toggleStep } from './duty.js'
import { icon } from '../icons.js'
import { compact } from '../fleetCatalog.js'

const names = { cinema: '觉醒演出', shake: '屏幕震动', numbers: '伤害数字', sparks: '粒子特效' }
export function effectOptions(s) {
  const rows = effectKeys
    .map(
      (k) =>
        `<button class="fBtn" data-f="motion" data-id="${k}" aria-pressed="${s.tempest.fx[k]}">${names[k]}<b>${s.tempest.fx[k] ? '开' : '关'}</b></button>`,
    )
    .join('')
  return `<section class="ct-tune"><strong>战斗表现</strong><div>${rows}</div></section>`
}
export function autoOptions(s) {
  const a = s.tempest.auto
  const name = awakenings[s.arena.owned.head]
  const detail = ['充满后点「觉醒」或按 S', '遇首领或敌车时释放', '只要有敌人就释放'][a]
  return `<section class="ct-tune"><strong>车头觉醒 · ${name[0]}</strong><small>${name[1]}</small>
    <div class="ct-casting">${castStyles.map((style, i) => `<button class="fBtn" data-f="autoCast" data-id="${i}" aria-pressed="${a === i}">${style}</button>`).join('')}</div>
    <small>${a ? '开启自动驾驶后，' : ''}${detail}。可随时手动释放。</small></section>`
}
export function upgradeList(s) {
  const q = s.tempest.order
  const steps = upgradeSteps
    .map((key) => {
      const i = q.indexOf(key)
      return `<button data-f="taskOrder" data-id="${key}" aria-pressed="${i >= 0}"><b>${i >= 0 ? i + 1 : '＋'}</b>${stepName[key]}</button>`
    })
    .join('')
  return `<section class="pSelect"><div><b>自定义升级顺序</b><small>依次点选，再点移除</small></div>
    <div class="pOptions ct-order">${steps}</div>
    <small class="ct-seq">${q.length ? q.map((key) => stepName[key]).join(' → ') + ' · 条件不足自动跳过' : '点上方预设可清空顺序。装备升星会消耗同名卡。'}</small></section>`
}
export function fieldReport(s) {
  if (!s.pilot.away) return ''
  const a = s.tempest.report
  if (!Object.values(a).some((n) => n > 0)) return ''
  const values = [
    ['击退', a.kills],
    ['首领', a.bosses],
    ['机械巨兽', a.giants],
    ['传奇掉落', a.relics],
    ['完美闪避', a.dodges],
    ['车头觉醒', a.ultimates],
  ]
  return `<section class="pTotals ct-report"><b>${icon('journal', 17)} 本次离线战斗</b>
    <div>${values.map(([name, n]) => `<span>${name}<b>${compact(n)}</b></span>`).join('')}</div></section>`
}

function commit(f) {
  f.savePoint()
  f.refresh()
  f.drawModal(true)
}
export const preferenceCommands = {
  motion(f, key) {
    if (f.modal?.kind !== 'settings' || !effectKeys.includes(key)) return
    const fx = f.s.tempest.fx
    fx[key] = !fx[key]
    commit(f)
  },
  autoCast(f, id) {
    if (!['tactics', 'pilot'].includes(f.modal?.kind) || !/^[012]$/.test(id)) return
    f.s.tempest.auto = Number(id)
    commit(f)
  },
  taskOrder(f, key) {
    if (f.modal?.kind === 'pilot' && f.modal.tab === 'supply' && toggleStep(f.s, key)) commit(f)
  },
}
