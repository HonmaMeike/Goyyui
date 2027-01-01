import { icon } from '../icons.js'
import { audio } from '../audio.js'
import { heads, types } from '../arena/catalog.js'
import { chassis } from '../fleetCatalog.js'
import { stats } from '../fleetState.js'
import { passengers } from '../fleetCast.js'
import { fortRole } from './fortress.js'
import { listening } from './heart.js'
import { ledger } from './ledger.js'
import { waitingFor } from './order.js'
import { channels, passage, policies, rescueTarget, rewardFor, seals, seas, shapes } from './catalog.js'

const btn = (id, text, style = '', attr = '') =>
  `<button type="button" data-ui="st-${id}" class="${style}" ${attr}>${text}</button>`
const pressed = (yes) => 'aria-pressed="' + !!yes + '"'
const n = (value) => value.toLocaleString('zh-CN')
export const bellPin = () =>
  btn(
    'bell',
    '<i class="brArt"></i><span>鸣钟归航<small>旧港救援</small></span>' + icon('bell', 22),
    'brPin',
    'aria-keyshortcuts="H" title="鸣钟归航 · H"',
  )
export function syncBellPin(d) {
  const a = d.s.bell
  const pin = d.el.querySelector('.brPin')
  pin.querySelector('small').textContent = a.run
    ? '续航 ' + a.run.leg + '/5'
    : waitingFor(d.s)
      ? '还有人等你'
      : a.saved
        ? '再赴旧港'
        : '旧港救援'
}
export const steps = (leg, route) =>
  `<ol class="brSteps" aria-label="救援路线">${[
    '越过海堤',
    route === 'gun' ? '岸炮' : route === 'light' ? '灯塔' : '送电',
    '驻防',
    '撤离',
    '噬钟者',
  ]
    .map(
      (text, k) =>
        `<li ${k + 1 === leg ? 'aria-current="step"' : ''} class="${k + 1 < leg ? 'sailed' : ''}"><i>${icon(k + 1 < leg ? 'check' : ['train', route === 'gun' ? 'shot' : 'lamp', 'shield', 'flag', 'beast'][k], 24)}</i>${text}</li>`,
    )
    .join('')}</ol>`
export function loot(grant) {
  return `<div class="brLoot">${[
    ['coins', '铆币', 'coins'],
    ['stars', '星晶', 'stars'],
    ['alloy', '强化合金', 'metal'],
  ]
    .map(([key, name, symbol]) =>
      grant[key]
        ? `<b title="${name}">${icon(symbol, 22)}<span>${n(grant[key])}</span><small>${name}</small></b>`
        : '',
    )
    .join('')}</div>`
}
function home(d) {
  const { s, bellOrder: o } = d,
    a = s.bell,
    r = a.run
  const sea = seas[o.level - 1],
    first = !a.clears[o.level - 1]
  const kit = stats(s),
    dps = Math.floor(kit.dps)
  const short = dps < sea.power
  const load = r?.boarded || (o.auto ? rescueTarget(o.policy, o.level, dps) : 60)
  const note =
    dps < sea.power * 0.5
      ? '海况危险 · 建议降低海况或升级炮位'
      : o.auto && o.policy === 'watch'
        ? '应变预计接 ' + load + ' 人 · 可手动接管'
        : '火力偏低 · 建议整备后再接全员'
  const next = r?.leg || 1
  const previous = waitingFor(s)
  const text = r
    ? `${passage[next - 1][1]}　已接 ${r.boarded} 人，耐久 ${Math.ceil(r.hull / 100)}%。`
    : previous
      ? `「上次留下的 ${previous} 人还在等我们。」这趟先接他们。`
      : '「车长……刚才那一声，不是我敲的。」'
  const leg = r ? '继续第 ' + next + ' 程' : '出发救援'
  return `<article class="brMission">
    <div class="brCover brArt">
      <section class="brLead">
        <small>${icon('radio', 20)} 06:04　旧港来电</small>
        <h1>鸣钟归航</h1>
        <p>${text}</p>
        ${r ? '<strong>' + passage[next - 1][0] + '</strong>' : '<strong>沉没十七年的铁路重现海面。去旧港，接 60 人回家。</strong>'}
      </section>
      ${steps(next, r?.route)}
    </div>
    <section class="brTicket">
      <div class="brStock">
        ${btn('bellForm', `<i class="ar-unit" data-skin="${s.arena.owned.head}"></i><span>${heads[s.arena.owned.head].name} · ${s.cars.length} 节 <small>变形展示 ${icon('arrow', 14)}</small></span>`)}
        <div>全列秒伤 <b class="${short ? 'weak' : ''}">${n(dps)}</b><small>满载建议 ${n(sea.power)}</small></div>
      </div>
      <div class="brRisk" role="group" aria-label="选择海况">
        ${seas.map((v, i) => btn('bellLevel' + (i + 1), `<small>${['I', 'II', 'III', 'IV', 'V'][i]}</small>${v.name}${a.clears[i] ? icon('check', 14) : ''}`, '', pressed(i + 1 === o.level) + (r ? ' disabled' : ''))).join('')}
      </div>
      <div class="brBonuses"><span>${first ? '首航' : '本趟'}${load === 60 ? '满载' : ' ' + load + ' 人'}奖励</span>${loot(rewardFor(o.level, load, first))}</div>
      <div class="brOrder">${btn('bellConfig', icon('tune', 18) + (o.auto ? '自动 · ' + policies[o.policy][0] : '手动指挥') + ' · ' + ((r?.route || o.route) === 'gun' ? '岸炮' : '灯塔') + icon('arrow', 16))}</div>
      <div class="brConfirm">
        ${r ? btn('bellCancel', '重新选海况', 'brQuit') : ''}
        ${btn('bellGo', icon('depart', 27) + leg + icon('arrow', 19), 'brAction')}
      </div>
      <small class="brHint">${short && !r?.boarded ? note : '每程存档　·　免费重试　·　回港结算'}</small>
    </section>
  </article>`
}
function settings({ s, bellOrder: o }) {
  const r = s.bell.run
  const policy = (name, label, items, active, skin) => `<section class="brPick"><h3>${name}</h3>
    <div>${Object.entries(items)
      .map(([k, entry], i) =>
        btn(
          'bell' + label + k,
          `${icon(skin[i], 28)}<b>${entry[0]}</b><small>${entry.at(-1)}</small>`,
          '',
          pressed(active === k) + (label === 'Route' && r?.route ? ' disabled' : ''),
        ),
      )
      .join('')}</div></section>`
  return `<article class="brPlan brPaper">
    <div class="brRow"><h2>行车方案</h2>${btn('bellMain', '返回任务 ' + icon('arrow', 17), 'brLink')}</div>
    <div class="brSwitch">${btn('bellAuto', icon('pilot', 23) + '自动指挥 · ' + (o.auto ? '开' : '关'), '', pressed(o.auto))}
      ${btn('bellRepeat', icon('reset', 19) + '连续出航 · ' + (o.repeat ? '开' : '关'), '', pressed(o.repeat))}</div>
    <p>炮塔始终自动开火。自动指挥会接管技能、倒影与救援，可随时接手。连续出航仅在自动指挥胜利后生效。</p>
    ${policy(r?.route ? '已接通 · 本次保留' : '去程送电 · 超时按此方案', 'Route', channels, r?.route || o.route, ['lamp', 'turret'])}
    ${policy('驻防自动指挥', 'Plan', policies, o.policy, ['shield', 'pilot', 'people'])}
    <p>${listening(s) ? '汐月在岗，决战时她会标出真核。' : '让汐月上岗或接通灯塔，决战就能直接看到真核。'}　战斗内按 A 切换指挥。</p>
    <div class="brRow">${btn('bellApply', '保存方案 ' + icon('check', 18), 'brAction')}</div>
  </article>`
}
function gallery({ s, bellOrder: o, failed }) {
  const k = o.head,
    owned = s.arena.engines[k]
  return `<article class="brHangar">
    <aside class="brNames">${heads
      .map((head, i) =>
        btn(
          'bellHead' + i,
          `<i class="ar-unit" data-skin="${i}"></i><span>${head.name}</span>`,
          '',
          pressed(i === k) + ' aria-label="' + head.name + '"',
        ),
      )
      .join('')}</aside>
    <div class="brDisplay"><i class="brClock" hidden></i>
      <div class="brModel"><b>${heads[k].name}</b><small>${types[k].name}　·　${s.arena.owned.head === k ? '当前机车' : owned ? '车库已拥有' : '图鉴预览'}</small></div>
      <div class="brViz" role="img" aria-label="拖动旋转机车，双指或滚轮缩放">${failed ? `<i class="ar-unit" data-skin="${k}"></i>` : ''}</div>
      <footer>${btn('bellRest', o.rest ? '展开机甲' : '收起机甲', 'brToggle', pressed(!o.rest))}
      ${btn('bellReplay', icon('reset', 16) + '重播变形', 'brToggle')}
      ${btn('bellCenter', icon('orbit', 18), 'brToggle', 'aria-label="镜头回正"')}</footer>
    </div>
    <div class="brProfile"><small>觉醒形态　0${k + 1} / 08</small><h2>${shapes[k][0]}</h2>
      <p>${shapes[k][1]}</p><span>鸣钟归航 · 满能量觉醒后持续 10 秒</span>
      ${btn('bellJobs', '驻防岗位 ' + icon('arrow', 17), 'brLink')}</div>
  </article>`
}
function jobs(s) {
  return `<article class="brPaper brPlan">
    <div class="brRow"><h2>车厢驻防</h2>${btn('bellForm', '看变形 ' + icon('arrow', 16), 'brLink')}</div>
    <p>制动完成后，列车放下支脚，开启舱门。每节车厢会按原来的职责支援驻防，不用重新装炮。</p>
    <ul class="brRoles">${s.cars
      .map(
        (c) => `<li>${icon(c.id === 'engine' ? 'train' : 'car', 29)}
      <div><b>${c.id === 'engine' ? heads[s.arena.owned.head].name : chassis[c.id].name} <small>${passengers[c.work]?.name || '无人值守'}</small></b>
      <p>${fortRole(c.id)}</p></div></li>`,
      )
      .join('')}</ul>
    <div class="brRow">${btn('work', '整备编组', 'brLink')}${btn('bellMain', '回到任务', 'brAction')}</div>
  </article>`
}
function diary(s) {
  const { last: l, saved, seals: mask } = s.bell
  return `<article class="brLog brPaper">
    <div class="brMemory ${l ? 'brHome' : 'brArt'}"><span>旧港救援记录</span><h2>${n(saved)} <small>人次平安抵达</small></h2>
    <p>${
      !l
        ? '汐月把黄铜铃放在窗边。时迁听见第十三声沿着铁轨，传到了海边。'
        : `上次带回 ${l.boarded} 人 · ${seas[l.level - 1].name} · ${channels[l.route][0]}`
    }</p></div>
    <section>
      <div class="brRow"><h2>归航纪念章</h2><span>${seals.filter((_, i) => mask & (1 << i)).length} / 3</span></div>
      ${seals
        .map(
          ([title, text], i) => `<div class="brSeal ${mask & (1 << i) ? 'lit' : ''}">
        ${icon(['lamp', 'turret', 'bell'][i], 38)}
        <div><b>${title}</b><p>${mask & (1 << i) ? text : ['接通灯塔并回港', '修好岸炮并回港', '一次救回 60 人'][i]}</p></div></div>`,
        )
        .join('')}
      ${l ? btn('bellLedger', icon('journal', 20) + '查看上一趟战报', 'brLink') : ''}
      <div class="brRow">${btn('bellSynopsis', '第十三声 · 手记', 'brLink')}${btn('bellMain', '回到任务', 'brAction')}</div>
    </section>
  </article>`
}
function history(s) {
  const last = s.bell.last
  if (!last) return diary(s)
  const close = btn('bellBook', '返回日志', 'brLink')
  return `<article class="brPaper brPlan brReview">
    <div class="brRow"><h2>上一趟 · ${seas[last.level - 1].name}</h2>${close}</div>
    ${ledger(last)}
    <div class="brRow">${loot(last)}${close}</div>
  </article>`
}
function story(s) {
  return `<article class="brLetter brPaper">
    <small>汐月的航海日志　·　旧历 06:04</small><h2>迟来的第十三声</h2>
    <p>六点零一分，停了十七年的钟又走了一格。六点零二分，五座大桥接通。六点零三分，我们送走了避难所的最后一班车。</p>
    <p>时迁蹲下去，把耳朵贴在铁轨上。第十三声。他说钟声一直响到海边。</p>
    <p>「车长……刚才那一声，不是我敲的。」</p>
    <p>雾散了。一条锈红色的铁路从海面升起，尽头的旧港站，整整六十盏灯亮了起来。</p>
    <p>${s.bell.saved ? '我曾经以为钟是用来报时的。现在我知道，隔着这样远的海，一声钟也是在叫人回家。' : '我把铃绳重新打了个结。要是那边还有人，就请再响一声吧。'}</p>
    ${btn('bellBook', '合上手记', 'brLink')}
  </article>`
}
export function bellPanel(d) {
  if (d.sheet !== 'bell') return ''
  const o = d.bellOrder
  const pages = {
    main: () => home(d),
    config: () => settings(d),
    form: () => gallery(d),
    book: () => diary(d.s),
    jobs: () => jobs(d.s),
    review: () => history(d.s),
    synopsis: () => story(d.s),
  }
  const active =
    o.page === 'jobs'
      ? 'form'
      : ['synopsis', 'review'].includes(o.page)
        ? 'book'
        : o.page === 'config'
          ? 'main'
          : o.page
  const cancel = `<article class="brPlan brPaper"><h2>结束这次救援？</h2><p>重新选择会放弃本次五程进度。已结算的奖励、纪念章和正常行车进度都会保留。</p><div class="brRow">${btn('bellClear', '放弃本趟', 'brLink')}${btn('bellMain', '保留进度', 'brAction')}</div></article>`
  return `<nav class="brTabs" aria-label="鸣钟归航">
    ${btn('close', icon('back', 21) + '<span>整备站</span>', 'brBack', 'aria-label="回整备站"')}
    ${['main', 'form', 'book'].map((k, i) => btn(['bellMain', 'bellForm', 'bellBook'][i], icon(['flag', 'train', 'journal'][i], 22) + ['旧港救援', '机车展台', '航海日志'][i], '', pressed(k === active))).join('')}
  </nav>
  <section class="ct-body brBody" data-page="${o.page}">${o.page === 'cancel' ? cancel : pages[o.page]()}</section>`
}
export function bellAction(d, id) {
  if (!id.startsWith('bell')) return false
  const s = d.s,
    a = s.bell
  if (id === 'bell') {
    if (d.settleForEdit()) return true
    const { auto, repeat, route, policy, level } = a
    d.bellOrder = { auto, repeat, route, policy, level, head: s.arena.owned.head, rest: false, page: 'main' }
    d.sheet = 'bell'
    d.refresh()
    return true
  }
  if (d.sheet !== 'bell') return true
  const o = d.bellOrder,
    prev = o.page
  const page = {
    bellConfig: 'config',
    bellMain: 'main',
    bellBook: 'book',
    bellForm: 'form',
    bellSynopsis: 'synopsis',
    bellLedger: 'review',
    bellJobs: 'jobs',
    bellCancel: 'cancel',
  }[id]
  if (page) o.page = page
  else if (/^bellLevel[1-5]$/.test(id) && !a.run && o.page === 'main') o.level = Number(id.at(-1))
  else if (/^bellHead[0-7]$/.test(id)) {
    o.head = Number(id.at(-1))
    o.rest = false
  } else if (id === 'bellRest' || id === 'bellReplay') {
    const replay = id === 'bellReplay'
    o.rest = !replay && !o.rest
    if (!o.rest) d.gallery?.replay()
  } else if (id === 'bellCenter' && d.gallery) Object.assign(d.gallery, { pitch: 0.43, yaw: 0.93, zoom: 1 })
  else if (id.startsWith('bellRoute') && !a.run?.route && Object.hasOwn(channels, id.slice(9)))
    o.route = id.slice(9)
  else if (id.startsWith('bellPlan') && Object.hasOwn(policies, id.slice(8))) o.policy = id.slice(8)
  else if (id === 'bellAuto') {
    o.auto = !o.auto
    if (!o.auto) o.repeat = false
  } else if (id === 'bellRepeat') {
    o.repeat = !o.repeat
    if (o.repeat) o.auto = true
  } else if (id === 'bellClear' && o.page === 'cancel') {
    a.run = null
    o.page = 'main'
    d.persist('已保留车队和所有归航记录')
    return true
  } else if (id === 'bellGo' || id === 'bellApply') {
    if (d.settleForEdit()) return true
    const { level, policy, route, auto, repeat } = o
    Object.assign(a, { level, policy, route, auto, repeat })
    o.page = 'main'
    d.persist(id === 'bellApply' ? '已保存行车方案' : '准备驶向旧港')
    if (id === 'bellGo' && d.s === s) d.depart('bell')
    return true
  } else return true
  audio.fx('lock', { gap: 0.14 })
  if (prev !== o.page) {
    d.drawer.querySelector('.brBody').scrollTop = 0
    if (!d.slot.message) d.notice.hidden = true
  }
  d.refresh()
  d.drawer.querySelector('[data-ui="st-' + id + '"]')?.focus({ preventScroll: true })
  return true
}
