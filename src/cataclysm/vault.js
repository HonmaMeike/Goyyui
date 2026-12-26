import { audio } from '../audio.js'
import { icon } from '../icons.js'
import { chapterAt } from '../line.js'
import { giants, relics } from './catalog.js'
import { equipRelic, ownsRelic } from './records.js'
import { compareRelics, ownedSlots, trialModes } from './trial.js'

const relicIcon = (i) => `<i class="ct-gem gem${i}" aria-hidden="true"></i>`
const status = (row) => (row.win ? '余 ' + row.remaining + '%' : row.timeout ? '超时' : '未过')

function card(d, name, i) {
  const t = d.s.tempest
  const owned = ownsRelic(t, i)
  const row = d.trial?.rows?.find((v) => v.index === i)
  const best = d.trial?.best === i
  const caption = row ? status(row) : i === t.socket ? '使用中' : owned ? '已获得' : '尚未获得'
  const meter = row
    ? `<span class="ct-remainder" aria-hidden="true"><i style="width:${row.remaining}%"></i></span>`
    : ''
  return `<button data-ui="st-item${i}" class="${owned ? '' : 'absent'}${best ? ' ct-choice' : ''}" aria-pressed="${i === d.relic}" ${d.trial?.busy ? 'disabled' : ''}>
   ${relicIcon(i)}<b>${name}</b>${meter}<small>${caption}</small>${best ? '<span class="ct-corner">推荐</span>' : ''}</button>`
}
function estimate(d, cmd) {
  const a = d.trial,
    s = d.s,
    t = s.tempest
  const modes = trialModes(s)
  const names = {
    normal: '普通',
    beacon: '火种',
    abyss: '深渊 ' + Math.min(Number.MAX_SAFE_INTEGER, (t.depth[t.quarry] || 0) + 1),
  }
  const tabs =
    modes.length > 1
      ? `<div class="ct-modes">${modes.map((key) => cmd('try' + key, names[key], '', '', false, 'aria-pressed="' + (a.mode === key) + '"')).join('')}</div>`
      : ''
  const now = a.rows?.find((v) => v.index === t.socket)
  const next = a.rows?.find((v) => v.index === d.relic)
  const hint = a.busy
    ? '比较中…'
    : a.best === null
      ? '全部未过，先调整编组'
      : a.best < 0
        ? '建议保留空槽'
        : !next
          ? '仅比较已获得的组件'
          : next === now
            ? '当前装备 · ' + status(now)
            : '当前' + status(now) + ' → ' + status(next)
  const route = '第' + (chapterAt(s) + 1) + '程' + (s.line.beacon ? ' · 火种' : '')
  return `<section class="ct-trial" aria-live="polite" aria-busy="${a.busy}">
    ${tabs}
    <div><b>${route} · ${a.busy ? '正在试配' : '预估耐久'}</b><span class="ct-score">${hint}</span></div>
    <small>托管试跑，觉醒优先打首领。${modes.length > 1 ? '出发后再选难度。' : '不消耗物资。'}</small>
   </section>`
}
export function vault(d, cmd) {
  const s = d.s,
    t = s.tempest,
    k = d.relic,
    q = t.socket
  const locked = t.lock,
    owned = ownsRelic(t, k),
    ids = ownedSlots(t)
  const test = d.trial
  const multiple = ids.length > 1
  const label = q < 0 ? '未装备' : relics[q][0]
  const primary = locked
    ? '请先解锁'
    : !owned
      ? '尚未获得'
      : test?.busy
        ? '正在试配'
        : q === k
          ? test
            ? '已装备'
            : '卸下组件'
          : test?.best === k
            ? '装上推荐'
            : '装上组件'
  const secondary = test ? '退出试配' : multiple ? '本程试配' : '快速装备'
  const info = `<p class="ct-helper">首次决战胜利必得，之后每胜 35% 掉落，连续两次未掉落则下次必得。优先补齐收藏，重复件转化为 8 份强化合金。${multiple ? '试配不消耗资源。' : ''}</p>`
  return `<div class="ct-vault">
    <div class="ct-casket">${q < 0 ? icon('hex', 38) : relicIcon(q)}
    <span><small>${test && giants[t.quarry] ? '追踪 · ' + giants[t.quarry].name : '巡航与追猎 · 单槽'}</small><b>${label}</b></span>${cmd('protect', locked ? '已锁定' : '锁定', 'lock', '', q < 0, 'aria-pressed="' + locked + '"')}</div>
    <div class="ct-collection">${relics.map(([name], i) => card(d, name, i)).join('')}</div>
    <div class="ct-title"><b>${relics[k][0]}</b><small>${owned ? '已获得' : '首选追踪 · ' + giants[k].name}</small></div>
    <p class="ct-perk">${relics[k][1]}</p>
    ${test ? estimate(d, cmd) : info}
    <div class="ct-actions">${cmd('smart', secondary, 'gear', '', locked || !ids.length || (!multiple && ids[0] === q))}${cmd('equip', primary, 'hex', 'ct-gold', locked || !owned || test?.busy || (test && q === k))}</div>
  </div>`
}

// This transient state belongs to one open drawer. Switching modes, leaving
// the station or applying a watch report invalidates even a half-finished run.
function startTrial(d, mode) {
  const s = d.s
  if (!mode) return d.notify('正在并轨，回站后再试配')
  const trial = (d.trial = { busy: true, mode })
  const steps = compareRelics(s, mode)
  d.refresh()
  const step = () => {
    if (d.trial !== trial || d.abort.signal.aborted || d.sheet !== 'vault' || d.s !== s) return
    if (document.hidden) return requestAnimationFrame(step)
    const deadline = performance.now() + 5
    let n = 0
    do {
      const { value, done } = steps.next()
      if (done) {
        if (!value) {
          d.trial = null
          d.refresh()
          return d.notify('本程暂时无法试配，可直接选择组件')
        }
        d.trial = { ...value, busy: false }
        if (value.best >= 0 && value.best !== null) d.relic = value.best
        else if (s.tempest.socket >= 0) d.relic = s.tempest.socket
        d.refresh()
        return
      }
      if (value) {
        const label = d.drawer.querySelector('.ct-score')
        if (label) label.textContent = '已试配 ' + value.done + ' / ' + value.total
      }
    } while (++n < 32 && performance.now() < deadline)
    // Yield to input between batches without tying calculation speed to
    // the station's frame rate. No pending batch can survive closing this drawer.
    setTimeout(step, 0)
  }
  requestAnimationFrame(step)
}

export function vaultAction(d, id) {
  const t = d.s.tempest
  if (/^item[0-5]$/.test(id)) {
    if (!d.trial?.busy) d.relic = Number(id.at(-1))
    d.refresh()
  } else if (id === 'protect' && t.socket >= 0) {
    d.trial = null
    t.lock = !t.lock
    d.persist(t.lock ? '传奇组件已锁定' : '已解锁')
  } else if (id.startsWith('try') && d.trial) {
    const mode = id.slice(3)
    if (!t.lock && mode !== d.trial.mode && trialModes(d.s).includes(mode)) startTrial(d, mode)
  } else if (id === 'equip' || id === 'smart') {
    if (t.lock) return true
    if (id === 'smart' && d.trial) {
      d.trial = null
      d.refresh()
      return true
    }
    const slots = ownedSlots(t)
    if (id === 'smart' && slots.length > 1) {
      startTrial(d, trialModes(d.s)[0])
      return true
    }
    if (d.trial?.busy || (d.trial && d.relic === t.socket) || d.settleForEdit()) return true
    const i = id === 'smart' ? slots[0] : t.socket === d.relic ? -1 : d.relic
    if (!equipRelic(d.s, i)) return true
    d.trial = null
    if (i >= 0) d.relic = i
    audio.fx('fit')
    d.persist(i < 0 ? '已卸下组件' : '已装上 · ' + relics[i][0])
  } else return false
  return true
}
