import { forecast } from './abyss.js'
import { itinerary, couplerGuide } from './briefing.js'
import { icon } from '../icons.js'
import { audio } from '../audio.js'
import { chapterAt } from '../line.js'
import { chassis, compact } from '../fleetCatalog.js'
import { heads } from '../arena/catalog.js'
import { art } from '../equipmentArt.js'
import { stats } from '../fleetState.js'
import { supplyText } from '../fleetSupply.js'
import { applyLinks, linkPlan, applyPlan, previewPlan } from '../fleetFormations.js'
import { activeLinks, routes } from './links.js'
import { canHunt, selectGiant, ownsRelic, equipRelic, suggestedRelic } from './records.js'
import { readyCount, collectReady } from './duty.js'
import { aimStyles, giants, legTitles, relics, surprise, tone, awakenings, castStyles } from './catalog.js'

const figure = (i) => `<i class="ct-beast ct-${giants[i].id}" aria-hidden="true"></i>`
const cmd = (key, label, glyph, style = '', disabled = false, extra = '') =>
  `<button data-ui="st-${key}" class="ct-btn ${style}" ${disabled ? 'disabled' : ''} ${extra}>${glyph ? icon(glyph, 18) : ''}${label}</button>`
export const stationPins = () =>
  `<button class="ct-signal" data-ui="st-storm"></button><button class="ct-haul" data-ui="st-haul" title="一键领取免费补给"></button>`
export function syncPins(d) {
  const s = d.s,
    t = s.tempest,
    i = t.quarry
  const el = d.el.querySelector('.ct-signal')
  const id =
    i >= 0
      ? i
      : Math.max(
          0,
          t.wins.findIndex((n) => !n),
        )
  const name = i < 0 ? '机械天灾' : giants[i].name
  const caption = i < 0 ? '追踪巨兽' : chapterAt(s) + 1 + '/5 · ' + legTitles[chapterAt(s)]
  el.classList.toggle('engaged', i >= 0)
  el.style.setProperty('--mark', tone(giants[id].color))
  el.innerHTML = figure(id) + `<span><b>${name}</b><small>${caption}</small></span>${icon('arrow', 16)}`
  el.setAttribute('aria-label', name + ' · ' + caption)
  const n = readyCount(s, d.records)
  const free = d.el.querySelector('.ct-haul')
  free.innerHTML = icon('gift', 19) + '<b>一键领取</b>' + (n ? '<em>' + n + '</em>' : '')
  free.setAttribute('aria-label', '一键领取 · 免费奖励 ' + n + ' 项')
  free.classList.toggle('ready', !!n)
  d.el.querySelector('.st-line small').textContent = i < 0 ? d.caption : legTitles[chapterAt(s)]
}
const navs = [
  ['storm', '追踪', 'shot'],
  ['links', '联动', 'formation'],
  ['vault', '传奇', 'hex'],
]
const rankNames = ['I', 'II', 'III', 'IV', 'V', 'VI']
function quarry(d) {
  const s = d.s,
    t = s.tempest
  const id = d.beast
  const g = giants[id],
    available = canHunt(t, id),
    active = id === t.quarry
  const chapter = chapterAt(s)
  const target = Math.min(t.target, 1)
  const startLabel = !available ? '先击破' + giants[id - 1].name : active ? '返回车站' : '追踪这只巨兽'
  const detail =
    chapter >= 3 && (!t.scar || !active)
      ? '本轮决战 · 完整装甲'
      : chapter > 2 && t.scar && active
        ? '已拆除' + g.parts[t.scar - 1]
        : '第三程拆部件，第五程再战'
  const choices = giants
    .map(
      (
        m,
        i,
      ) => `<button class="ct-chip" data-ui="st-giant${i}" title="${m.name}" aria-label="${m.name}" aria-pressed="${i === id}" style="--mark:${tone(m.color)}">
    ${figure(i)}<b>${rankNames[i]}</b>${canHunt(t, i) ? (t.wins[i] ? icon('check', 14) : '') : icon('lock', 14)}</button>`,
    )
    .join('')
  const track = itinerary(d, id, chapter)
  const depth = t.depth[id]
  const clue = !t.wins[id]
    ? g.trace
    : depth >= 3
      ? '深渊纪录 ' +
        compact(depth) +
        ' 层。下层首招「' +
        forecast(g, depth + 1, active ? t.scar : 0) +
        '」。'
      : (depth ? '深渊纪录 ' + compact(depth) + ' 层。' : '已解锁深渊。') +
        '第五程可挑战第 ' +
        compact(depth + 1) +
        ' 层。'
  return `<div class="ct-quest" style="--mark:${tone(g.color)}">
    <div class="ct-hero"><div class="ct-emblem"></div><button class="ct-model" data-ui="showroom-giant${id}" title="旋转模型、预览招式" aria-label="检阅${g.name}">${figure(id)}<span>${icon('orbit', 15)} 看招式</span></button>
      <section><small>目标 ${rankNames[id]}　${t.wins[id] ? '击破 ' + compact(t.wins[id]) + ' 次' : active ? '追踪中' : available ? '可追踪' : '未解锁'}</small>
      <h2>${g.name}</h2><b>${g.class}</b><p>${clue}</p></section></div>
    <div class="ct-choose">${choices}</div>
    ${track}
    <div class="ct-title"><b>自动集火优先</b><small>${detail}</small></div>
    <div class="ct-picks">${g.parts.map((p, i) => `<button data-ui="st-aim${i}" aria-pressed="${target === i}" title="${aimStyles[i]}">${icon(i ? 'gear' : 'cannon', 21)}<span><b>${p}</b><small>${g.effect[i]}</small></span></button>`).join('')}</div>
    <div class="ct-options">${cmd('repeat', t.loop ? '连续追踪' : '仅追一次', t.loop ? 'reset' : 'route', '', false, 'aria-pressed="' + t.loop + '"')}
      <small>${t.artifacts ? '再战至多 ' + (3 - t.dry) + ' 次必得传奇' : '首次击破必得传奇组件'} · ${t.loop ? '胜后追下一只' : '胜后回归巡航'}</small></div>
    ${d.confirm && t.quarry >= 0 && t.scar ? `<div class="ct-warn">更换或取消追踪，会放弃这次对${giants[t.quarry].name}造成的部件损伤。</div>` : ''}
    <div class="ct-actions">${t.quarry >= 0 ? cmd('cancel', d.confirm === 'cancel' ? '确认取消' : '取消追踪', 'close', 'ct-muted') : cmd('close', '普通巡航', 'train')}${cmd('track' + id, d.confirm === 'track' + id ? '确认更换' : startLabel, active ? 'check' : 'shot', 'ct-gold', !available)}</div>
    ${id === 0 && t.seen & 1 ? `<small class="ct-secret">${icon('award', 16)} ${surprise}</small>` : ''}
  </div>`
}
function tags(pairs) {
  return (
    pairs.map((p) => `<i style="--mark:${tone(p.color)}">${p.name}</i>`).join('') ||
    '<small>暂无相邻联动</small>'
  )
}
export function linkBadge(s, c) {
  const list = activeLinks(s.cars).filter((p) => p.a === c.id || p.b === c.id)
  return list.length ? `<span class="ct-tags">${tags(list)}</span>` : ''
}
function engineer(d) {
  const s = d.s,
    style = d.style
  const p = linkPlan(s, style)
  const k = stats(s),
    next = stats({ ...s, cars: p.cars })
  const undo = previewPlan(s, -1)
  const locked = s.arena.pending && s.arena.pending.mode !== 'fair'
  return `<div class="ct-engineer">
    <div class="ct-choose ct-builds">${routes.map((r, i) => cmd('style' + i, r.name, r.icon, '', false, 'aria-pressed="' + (style === i) + '"')).join('')}</div>
    <div class="ct-title"><b>${routes[style].hint}</b><small>仅使用已拥有装备</small></div>
    <div class="ct-consist">${p.cars
      .map((c, i) => {
        const left = p.links.find((link) => link.from === i - 1)
        return `<div class="ct-car ${left ? 'live' : ''}" style="--mark:${left ? tone(left.color) : '#45677f'}">${!i ? `<i class="ar-unit" data-skin="${p.head}"></i>` : art('car', c.id)}<b>${i ? chassis[c.id].name : heads[p.head].name}</b></div>`
      })
      .join('')}</div>
    <dl class="ct-metrics">${[
      ['火力', k.dps, next.dps],
      ['耐久', k.hp, next.hp],
      ['每分钟铆币', k.perMin, next.perMin],
    ]
      .map(
        ([title, x, y]) =>
          `<div><dt>${title}</dt><dd>${compact(Math.round(x))} → <b>${compact(Math.round(y))}</b></dd></div>`,
      )
      .join('')}</dl>
    <div class="ct-title"><b>联动 ${activeLinks(s.cars).length} → ${p.links.length}</b><small>拖动车厢也能改变联动</small></div>
    <div class="ct-links">${p.links.map((pair) => `<div style="--mark:${tone(pair.color)}"><b>${pair.name}</b><span>${chassis[pair.a].name} × ${chassis[pair.b].name}<small>${pair.text}</small></span></div>`).join('') || '<p>让铁壁战车与拾荒货仓相邻，就能激活应急牵引。</p>'}</div>
    <p class="ct-helper">调整车序、车头和索敌，空位自动装炮并安排待命乘客。保留原有炮塔和在岗乘客。</p>
    <div class="ct-actions">${cmd('undo', '撤回', 'reset', '', locked || !undo?.changed)}${cmd('apply', locked ? '对局结束后可换' : p.changed ? '应用编组' : '使用中', 'formation', 'ct-gold', locked || !p.changed)}</div>
    ${couplerGuide(s)}
    </div>`
}

const relicIcon = (i) => `<i class="ct-gem gem${i}" aria-hidden="true"></i>`
function vault(d) {
  const s = d.s,
    t = s.tempest,
    k = d.relic,
    q = t.socket
  const locked = t.lock,
    owned = ownsRelic(t, k)
  const pick = suggestedRelic(s)
  const label = q < 0 ? '未装备' : relics[q][0]
  return `<div class="ct-vault">
    <div class="ct-casket">${q < 0 ? icon('hex', 38) : relicIcon(q)}
    <span><small>巡航与追猎 · 单槽</small><b>${label}</b></span>${cmd('protect', locked ? '已锁定' : '锁定', 'lock', '', q < 0, 'aria-pressed="' + locked + '"')}</div>
    <div class="ct-collection">${relics.map(([name], i) => `<button data-ui="st-item${i}" class="${ownsRelic(t, i) ? '' : 'absent'}" aria-pressed="${i === k}">${relicIcon(i)}<b>${name}</b><small>${i === q ? '使用中' : ownsRelic(t, i) ? '已获得' : '尚未获得'}</small></button>`).join('')}</div>
    <div class="ct-title"><b>${relics[k][0]}</b><small>${owned ? '已获得' : '首选追踪 · ' + giants[k].name}</small></div>
    <p class="ct-perk">${relics[k][1]}</p>
    <p class="ct-helper">首次决战胜利必得。之后每次有 35% 机会，连续两次未掉落则下次必得。优先补齐收藏，集齐后的重复件转化为 8 份强化合金。</p>
    <div class="ct-actions">${cmd('smart', '推荐装备', 'gear', '', locked || pick < 0 || pick === q)}${cmd('equip', locked ? '请先解锁' : q === k ? '卸下组件' : owned ? '装上组件' : '尚未获得', 'hex', 'ct-gold', locked || !owned)}</div>
  </div>`
}
export function desk(d) {
  const page = d.sheet
  if (!navs.some((v) => v[0] === page)) return ''
  return `<nav class="ct-nav" aria-label="机械天灾">${navs.map(([id, label, shape]) => cmd(id, label, shape, '', false, 'aria-pressed="' + (id === page) + '"')).join('')}${cmd('close', '关闭', 'close', 'ct-exit')}</nav><div class="ct-body">${page === 'storm' ? quarry(d) : page === 'links' ? engineer(d) : vault(d)}</div>`
}
export function crewAwakening(s) {
  const k = s.arena.owned.head
  return `<div class="ct-main"><b>${awakenings[k][0]}</b><span>${awakenings[k][1]}</span>${cmd('cast', castStyles[s.tempest.auto], 'pulse')}</div>`
}

export function atDesk(d, id) {
  const { s } = d,
    t = s.tempest
  if (id !== 'cancel' && !id.startsWith('track')) d.confirm = null
  const page = navs.find((v) => v[0] === id)
  if (page) {
    if (d.settleForEdit()) return true
    d.style ??= 0
    d.relic = t.socket < 0 ? 0 : t.socket
    d.beast =
      t.quarry >= 0
        ? t.quarry
        : Math.max(
            0,
            t.wins.findIndex((n) => !n),
          )
    d.checkpoint = null
    d.sheet = id
    d.refresh()
    return true
  }
  if (id === 'haul') {
    if (d.settleForEdit()) return true
    const r = collectReady(s, d.records)
    if (r) {
      const names = { coins: '铆币', tickets: '招募券', stars: '星晶', medals: '信章' }
      const items = Object.entries(r.pay).map(([k, x]) => compact(x) + names[k])
      const supply = supplyText(r.supplies)
      if (supply) items.push(supply)
      audio.fx('ding')
      d.persist('已领 ' + r.rows.length + ' 项 · ' + items.join('　'))
    } else d.notify('免费补给已领完 · 巡航收益会继续累积')
    return true
  }
  if (id === 'cast' && d.sheet === 'heads') {
    t.auto = (t.auto + 1) % castStyles.length
    d.persist('觉醒 · ' + castStyles[t.auto])
    return true
  }
  if (!navs.some((v) => v[0] === d.sheet)) return false
  const pick = Number(id.at(-1))
  if (/^step[0-4]$/.test(id)) d.checkpoint = pick
  else if (/^giant[0-5]$/.test(id)) d.beast = pick
  else if (/^style[0-3]$/.test(id)) d.style = pick
  else if (/^item[0-5]$/.test(id)) d.relic = pick
  else if (/^aim[01]$/.test(id)) {
    t.target = pick
    d.persist(aimStyles[pick])
    return true
  } else if (id === 'repeat') {
    t.loop = !t.loop
    d.persist(t.loop ? '胜利后自动追踪下一只' : '本次击破后恢复普通巡航')
    return true
  } else if (id === 'cancel' || /^track[0-5]$/.test(id)) {
    const next = id === 'cancel' ? -1 : pick
    if (d.settleForEdit()) return true
    if (t.scar && t.quarry !== next && d.confirm !== id) {
      d.confirm = id
      d.refresh()
      d.drawer.querySelector('.ct-warn')?.scrollIntoView({ block: 'nearest' })
      return true
    }
    if (!selectGiant(s, next)) return true
    d.sheet = ''
    d.confirm = null
    audio.fx('lock')
    d.persist(next < 0 ? '恢复普通巡航' : '已锁定' + giants[next].name + ' · 点「出发」追踪')
    return true
  } else if (id === 'protect' && t.socket >= 0) {
    t.lock = !t.lock
    d.persist(t.lock ? '传奇组件已锁定' : '已解锁')
    return true
  } else if (id === 'equip' || id === 'smart') {
    if (d.settleForEdit()) return true
    const i = id === 'smart' ? suggestedRelic(s) : t.socket === d.relic ? -1 : d.relic
    if (!equipRelic(s, i)) return true
    if (i >= 0) d.relic = i
    audio.fx('fit')
    d.persist(i < 0 ? '已卸下组件' : '已装上 · ' + relics[i][0])
    return true
  } else if (id === 'apply' || id === 'undo') {
    if ((s.arena.pending && s.arena.pending.mode !== 'fair') || d.settleForEdit()) return true
    const focus = d.car.id
    if (!(id === 'undo' ? applyPlan(s, -1) : applyLinks(s, d.style))) return true
    d.focus = s.cars.findIndex((c) => c.id === focus)
    audio.fx('fit')
    d.persist(id === 'undo' ? '已恢复上次编组' : '已应用 · ' + routes[d.style].name, true)
    return true
  } else return false
  d.refresh()
  return true
}
