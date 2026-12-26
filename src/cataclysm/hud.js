import { icon } from '../icons.js'
import { portrait } from '../fleetCards.js'
import { passengers } from '../fleetCast.js'
import { heads } from '../arena/catalog.js'
import { awakenings, giants, legTitles, tone, sealed, wounded, relics, surprise } from './catalog.js'
import { perfectWindow, warning } from './siege.js'

// The combat HUD only reads the running fight. Keep control nodes alive
// across every animation frame, including the start of the perfect window.
const put = (el, txt) => {
  if (el.textContent !== txt) el.textContent = txt
}
const fill = (bar, hp, max) => {
  bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, hp / max)) + ')'
}
export const powerKey = (
  head,
  op = 'skill',
) => `<button class="ct-power" title="${awakenings[head][0]} · ${awakenings[head][1]} · S" ${op === 'ring' ? 'data-ar="awaken"' : `data-f="${op}"`} data-id="awaken" aria-label="车头觉醒 · ${awakenings[head][0]}" disabled>
  <i></i><b>0%</b><span>觉醒</span><kbd>S</kbd></button>`
export const castBanner = () => '<div class="ct-cut" hidden></div>'
export const partHud = () => `<div class="ct-aim" hidden role="group" aria-label="指定机械巨兽部位">
 <div class="ct-hitpoint"><b></b><span></span><em></em><i></i></div>
 <div class="ct-grid">${[0, 1, 2]
   .map(
     (i) => `<button data-f="giant" data-id="${i}">
 <span></span><b></b><i></i></button>`,
   )
   .join('')}</div></div>`
export const hazardHud = () => `<div class="ct-transmit" hidden>${portrait(0)}<span></span></div>
<button data-f="skill" data-id="drift" class="ct-drift" hidden>
 <span><b></b><small></small><i></i></span>${icon('speed', 24)}<strong></strong><kbd>D</kbd></button>
${castBanner()}`
export function updatePower(root, head, charge, ready, casting = false) {
  const el = root.querySelector('.ct-power')
  if (!el) return
  const n = Math.floor(charge)
  if (head !== Number(el.dataset.type)) {
    el.dataset.type = head
    el.title = awakenings[head].join(' · ') + ' · S'
    el.setAttribute('aria-label', '车头觉醒 · ' + awakenings[head][0])
  }
  if (n !== Number(el.dataset.energy)) {
    el.dataset.energy = n
    el.querySelector('i').style.transform = 'scaleY(' + n / 100 + ')'
    el.classList.toggle('primed', n === 100)
  }
  if (el.disabled === ready) el.disabled = !ready
  put(el.querySelector('b'), casting ? '释放' : n === 100 ? '就绪' : n + '%')
}
export function showCast(root, k, cast, person = 0, fx = true) {
  const el = root.querySelector('.ct-cut')
  if (!el) return
  const hide = !fx || !cast || cast.age > 1.24
  if (el.hidden !== hide) el.hidden = hide
  if (hide) return
  // Portrait, salutation and time all follow the same simulation as the
  // projectile. A paused fight therefore keeps the exact same frame.
  const who = passengers[person] || passengers[0]
  if (el.dataset.cast !== k + '-' + who.id) {
    el.dataset.cast = k + '-' + who.id
    el.style.setProperty('--shine', tone(heads[k].trim))
    el.innerHTML =
      portrait(who.id) +
      `<span><small>${heads[k].name}　/　${who.name}</small><b>${awakenings[k][0]}</b></span>`
  }
  const t = cast.age
  el.style.opacity = Math.min(1, 0.5 + t * 5, (1.24 - t) * 3.75)
  el.style.transform = `translateX(${-35 * Math.max(0, 1 - t * 6) + 6 * t}%)`
}
export function updateDrive(root, b, paused) {
  const d = b.drive
  if (!d) return
  const k = b.s.arena.owned.head
  const canFire =
    !sealed(b) &&
    !paused &&
    !b.result &&
    !b.waiting &&
    !b.ride?.incoming?.engaged &&
    d.charge >= 100 &&
    !d.cast &&
    b.enemies.some((e) => e.hp > 0 && e.section !== 'cargo')
  updatePower(root, k, d.charge, canFire, !!d.cast)
  showCast(root, k, d.cast, b.s.cars[0].work ?? b.s.home.lead ?? 0, b.s.tempest.fx.cinema && !b.result)
}
// A returning giant has round(max * 0.8) hull. Rounding up a second
// time would display 81%. Reserve 0 and 100 for the true endpoints.
export function targetPercent({ hp, max }) {
  if (hp <= 0) return 0
  if (hp >= max) return 100
  return Math.max(1, Math.min(99, Math.round((hp * 100) / max)))
}
function targets(root, b, g) {
  const strip = root.querySelector('.ct-aim')
  if (!strip) return
  const active = !!g && g.e.hp > 0 && !b.result && !b.waiting
  if (strip.hidden === active) {
    strip.hidden = !active
    root.classList.toggle('ct-combat', active)
  }
  if (!active) return
  const e = g.e,
    def = g.def
  if (strip.dataset.id !== String(g.id)) {
    delete strip.dataset.depth
    delete strip.dataset.gates
    strip.classList.remove('locked')
    strip.dataset.id = g.id
    strip.style.setProperty('--mark', tone(def.color))
    put(strip.querySelector('.ct-hitpoint b'), def.name)
  }
  if (g.depth) {
    if (strip.dataset.depth !== String(g.depth)) {
      strip.dataset.depth = g.depth
      put(strip.querySelector('.ct-hitpoint b'), def.name + ' · ' + g.depth + ' 层')
    }
    strip.classList.toggle('locked', g.locked)
    if (strip.dataset.gates !== String(g.plates)) strip.dataset.gates = g.plates
  } else if (strip.dataset.depth) {
    delete strip.dataset.depth
    delete strip.dataset.gates
    strip.classList.remove('locked')
    put(strip.querySelector('.ct-hitpoint b'), def.name)
  }
  const status = g.locked
    ? '封锁 · 主炮截击'
    : g.intro > 0
      ? '锁定中'
      : g.stun > 0
        ? '失衡 · 破绽'
        : g.guard > 0
          ? '偏转护盾'
          : g.dive > 0
            ? '潜地'
            : g.reflect > 0
              ? '装甲偏转'
              : e.exposed > 0
                ? '弱点暴露'
                : g.phase === 2
                  ? '第二相'
                  : g.final
                    ? '决战'
                    : '拆一处迫退'
  put(strip.querySelector('.ct-hitpoint span'), status)
  put(strip.querySelector('.ct-hitpoint em'), targetPercent(e) + '%')
  fill(strip.querySelector('.ct-hitpoint i'), e.hp, e.max)
  for (const node of strip.querySelectorAll('button')) {
    const i = Number(node.dataset.id)
    const part = i === 2 ? e : g.parts[i]
    if (node.hidden !== (i === 2 && !g.final)) node.hidden = i === 2 && !g.final
    if (node.hidden) continue
    const active = g.aim === i && b.focus === e.id
    const gone = wounded(g.scar, i)
    if (node.disabled !== gone) node.disabled = gone
    if (node.getAttribute('aria-pressed') !== String(active)) node.setAttribute('aria-pressed', active)
    const name = i === 2 ? '核心' : def.parts[i]
    const hint = (i === 2 ? '集中打击本体' : def.effect[i]) + ' · ' + (7 + i)
    if (node.title !== hint) node.title = hint
    put(node.querySelector('span'), name)
    put(node.querySelector('b'), gone ? '已毁' : (active ? '◎ ' : '') + targetPercent(part) + '%')
    fill(node.querySelector('i'), part.hp, part.max)
  }
}
export function battleInstruments(f) {
  if (f.hunt || f.page !== 'fight') return
  const root = f.main.querySelector('.fArena')
  if (!root) return
  const b = f.battle,
    g = b.siege
  updateDrive(root, b, f.stopped)
  const active = root.classList.contains('ct-combat')
  targets(root, b, g)
  if (active !== root.classList.contains('ct-combat')) f.world.resize()
  const status = root.querySelector('.ct-transmit')
  const drift = root.querySelector('.ct-drift')
  const a = b.result || b.waiting ? null : warning(b)
  const visible = !!a && !a.dodge
  if (drift.hidden === visible) {
    drift.hidden = !visible
    f.world.box = null
  }
  if (visible) {
    const t = a.e.wait
    const perfect = t <= perfectWindow(b)
    const disabled = !!f.stopped
    if (drift.disabled !== disabled) drift.disabled = disabled
    drift.classList.toggle('ct-now', perfect)
    put(drift.querySelector('b'), a.def.skills[a.attack])
    put(drift.querySelector('small'), perfect ? '现在按 · 完美闪避' : '转绿全免 · 提前减伤')
    put(drift.querySelector('strong'), perfect ? '闪避！' : '变速')
    fill(drift.querySelector('i'), t, a === b.ambush ? 2.65 : 1.85)
  }
  const msg = g || b.ambush
  const radio = msg?.until > b.time && !b.result && !b.waiting && !visible && !b.drive?.cast
  if (status.hidden === !!radio) status.hidden = !radio
  if (radio) put(status.querySelector(':scope>span:last-child'), msg.voice)
}
export function pursuitTip(b) {
  const r = b.ride,
    a = warning(b),
    g = b.siege
  if (a?.dodge) return a.dodge === 2 ? '完美闪避 · 免伤' : '变速中 · 减伤 65%'
  if (g?.locked) return '主炮截击或变速闪避'
  if (g?.e.hp > 0) return g.final ? '点弱点或核心集火' : '点部位集火 · 破坏后会保留'
  if (g?.fleeing) return '已迫退 · 第五程再战'
  if (g?.final) return '巨兽已击破'
  return legTitles[r.chapter] + ' · ' + giants[r.storm.id].name
}
export function stormLoot(tags) {
  const { id, final, scar, loot } = tags
  const g = giants[id]
  const event = tags.surprise
    ? `<small class="ct-unlock">${icon('award', 15)} 隐藏成就 · ${surprise}</small>`
    : ''
  const text = final
    ? loot
      ? loot.duplicate
        ? '重复组件已转合金'
        : relics[loot.index][0] + (loot.equipped ? ' · 已装备' : ' · 已收藏')
      : '追踪完成'
    : scar
      ? g.parts[scar - 1] + '已毁 · 第五程保留缺口'
      : '遭遇战结束'
  const drop =
    loot && !loot.duplicate
      ? `<div class="ct-treasure"><i class="ct-gem gem${loot.index}" aria-hidden="true"></i><b>传奇组件</b><small>${relics[loot.index][1]}</small></div>`
      : ''
  return `${event}${drop}<strong>${tags.depth ? '深渊 ' + tags.depth + ' 层 · ' : g.name + ' · '}${text}</strong>`
}
