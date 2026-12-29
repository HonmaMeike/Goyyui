import { regions } from '../fleetRoutes.js'
import { icon } from '../icons.js'
import { cameraTools } from '../trainCamera.js'
import { perks, marks, reached } from './catalog.js'
import { choices, recommend, wavePlan } from './run.js'
import { count } from './dispatch.js'
import { attacks } from './eclipse.js'
import { setAttr, setField } from '../ui.js'

const button = (cmd, label, style = '') => `<button data-ix="${cmd}" class="${style}">${label}</button>`
const skill = (cmd, key, type, name) =>
  `<button data-ix="${cmd}" title="${name} · ${key}" aria-label="${name}"><kbd>${key}</kbd>${icon(type, 40)}<b>${name}</b><small></small></button>`
const tile = (i) =>
  `<i aria-hidden="true" class="ixTile" style="--x:${((i % 4) * 100) / 3}%;--y:${Math.floor(i / 4) * 50}%"></i>`
const toggle = (cmd, on, label) =>
  `<button data-ix="${cmd}" aria-pressed="${on}">${label}<strong>${on ? '开' : '关'}</strong></button>`
const leave = () => button('station', icon('home', 20) + '保存回站', 'ixGhost')
const pause = () =>
  '<button class="ixPause" aria-label="暂停" title="暂停与战术 · P" data-ix="pause">' +
  icon('pause', 27) +
  '</button>'
const markText = (kills) => {
  const goal = marks[reached(kills)]
  return goal ? '距 ' + count(goal[0]) + ' 击破还差 ' + count(goal[0] - kills) : '已突破万杀　继续刷新纪录'
}
const strength = (p, rank) => p.text.replace(/(\d+) \/ (\d+) \/ (\d+)/g, (_, a, b, c) => [a, b, c][rank - 1])
const formations = [
  ['arc', 'frost', '冰雷共振'],
  ['meteor', 'ignition', '熔火轰炸'],
  ['aegis', 'scrap', '铁壁再生'],
]
function synergy(p, i) {
  const key = perks[i].id
  for (const [a, b, name] of formations) if ((key === a && p[b]) || (key === b && p[a])) return name
  return ''
}
function carousel(r) {
  const tiles = r.picks
    .map((n, i) => (n ? `<span title="${perks[i].name} × ${n}">${tile(i)}<b>${n}</b></span>` : ''))
    .join('')
  return tiles ? '<div class="ixHand">' + tiles + '</div>' : ''
}
export function battleHUD(b, a) {
  return `<div class="ixBattle">
    <div class="fSceneInput"></div><div class="fFocus"></div>
    <header class="ixTop">
      <div class="ixWave"><small>${b.plan.gate ? '首领波' : '万怪无尽'}</small><b>第 ${b.plan.wave} 波</b></div>
      <div class="ixTrack"><div><b>${b.plan.name}</b><span id="ixRemain"></span></div><em><i id="ixMeter"></i></em></div>
      <div class="ixKills"><small>本局击破</small><b id="ixCount">${count(b.checkpoint.kills)}</b></div>
      ${button('speed', a.speed + '×', 'ixSpeed')}${pause()}
    </header>
    <div class="ixRadio" aria-live="polite" hidden></div>
    <button class="ixEnemy" data-ix="aim" hidden>
      <div><b>蚀日母体</b><span></span></div><em><i></i></em>
      <small></small>
    </button>
    <div class="ixStreak" hidden></div>
    <div class="ixOverlay"><span>突破万杀</span><b>10,000</b><small>战斗继续 · 追逐新纪录</small></div>
    <aside class="ixSide">${cameraTools()}${toggle('assist', b.assist, '辅助')}${toggle('auto', a.auto, '续战')}</aside>
    <div class="ixTarget" hidden></div>
    <footer class="ixFoot">
      <div class="ixHealth">
        <div><b>${icon('shield', 21)}<span id="ixHP"></span></b><span id="ixField"></span></div>
        <em><i id="ixLife"></i></em>
        <small id="ixGoal"></small>
      </div>
      <div class="ixSkills">
        ${skill('horn', 'V', 'bell', '鸣笛')}
        ${b.s.home.lead !== null ? skill('support', 'F', 'people', '支援') : ''}
        ${skill('repair', 'E', 'heart', '抢修')}${skill('awaken', 'S', 'power', '觉醒')}${skill('pulse', 'Q', 'pulse', '主炮')}
      </div>
    </footer>
  </div>`
}
function card(c, i, n) {
  const p = perks[i],
    rank = c.a.run.picks[i] + 1
  const label = synergy(c.battle.build, i)
  return `<button data-ix="pick${i}" class="ixCard" aria-label="${n + 1} · ${p.name} 第 ${rank} 级">
    ${tile(i)}<div><aside><kbd>${n + 1}</kbd><b>${i === recommend(c.a.run) ? (label ? '推荐 · ' + label : '推荐') : label || (rank === 1 ? '新战术' : '强化')}</b></aside>
    <h3>${p.name}<small>Lv.${rank}</small></h3><p>${strength(p, rank)}</p></div>
  </button>`
}
export function draftPanel(c) {
  const r = c.a.run,
    plan = wavePlan(r)
  const prize = !r.loose
    ? '首领击破 · 已保全 ' + count(r.bank) + ' 铆币'
    : '撤离可带走 ' + count(r.bank + r.loose) + ' 铆币'
  const next = plan.gate ? '首领波 · 主炮可打断母体蓄力' : plan.name + ' · ' + plan.tip
  return `<section class="ixMenu ixDraft">
    <small>第 ${r.cleared} 波通过　 /　击破 ${count(r.kills)}　 /　耐久 ${Math.ceil(r.hull / 100)}%</small>
    <h2>${r.kills >= 10000 && c.battle.checkpoint.kills < 10000 ? '万杀达成 · ' : ''}选择战术</h2><p>第 ${plan.wave} 波　${next}</p>
    <div class="ixCards">${choices(r)
      .map((i, n) => card(c, i, n))
      .join('')}</div>
    <div class="ixClaim"><span>${prize}</span><b id="ixAutoTime" aria-live="off"></b></div>
    <nav>${leave()}${toggle('auto', c.a.auto, '自动续战')}${button('retreat', icon('chest', 22) + '撤离结算', 'ixGo')}</nav>
  </section>`
}
export function pausePanel(c) {
  const b = c.battle,
    r = c.a.run
  return `<section class="ixMenu ixRest"><small>第 ${b.plan.wave} 波　 /　${b.plan.name}</small>
    <h2>战斗已暂停</h2>
    <p>${b.plan.gate ? '主炮可以打断母体蓄力，打断后核心短暂易伤。' : b.plan.tip}</p>
    ${carousel(r)}
    <div class="ixSwitches">${toggle('assist', b.assist, '技能辅助')}${toggle('auto', c.a.auto, '自动续战')}</div>
    <article><p>辅助会释放主炮、觉醒与抢修。自动续战会在波间选择推荐战术。鸣笛需手动触发。</p>
      <p>回站后可重新编组，从第 ${b.plan.wave} 波起点续战。本波临时击破不会保留，通过后可撤离结算。</p></article>
    <nav>${leave()}${button('resume', icon('play', 20) + '继续战斗', 'ixGo')}</nav></section>`
}
export function receiptPanel(c) {
  const l = c.a.last
  const seconds = Math.floor(l.elapsed / 10)
  const rewards = [
    ['coins', '铆币', l.coins],
    ['stars', '星晶', l.stars],
    ['metal', '合金', l.alloy],
  ]
  const receipt = rewards
    .filter(([, , n]) => n)
    .map(([k, label, n]) => `<span>${icon(k, 23)}${label} +${count(n)}</span>`)
    .join('')
  const headline = l.kills >= 10000 ? '万杀列车长' : l.lost ? '防线失守' : '满载撤离'
  return `<section class="ixMenu ixReceipt">
    <div class="ixPaint ixBanner"><small>${l.lost ? '紧急撤退' : '物资已回收'}　 /　通过 ${l.cleared} 波</small>
      <h2>${headline}</h2><div>${count(l.kills)} <small>击破</small></div>
    </div>
    <div class="ixStats"><b>精英 ${l.elite}</b><b>最高连击 ${count(l.combo)}</b><b>鸣笛 ${l.horns} 次</b><b>${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒</b></div>
    <p>${l.first ? '新达成 ' + l.first + ' 档首破奖励 · ' : l.kills > c.oldBest ? '刷新单局纪录 · ' : ''}${markText(l.kills)}</p>
    <div class="ixRewards">${receipt || '通过第一波可获得铆币'}</div>
    <p>${l.lost ? '已保留锁定铆币和其余铆币的一半。' : '全部物资已存入车站。'} 本局战术已回收。</p>
    <nav>${button('station', icon('home', 21) + '返回车站', 'ixGhost')}${button('again', '再战一局 ' + icon('arrow', 20), 'ixGo')}</nav>
  </section>`
}

export function refreshHUD(c) {
  const b = c.battle,
    t = b.tide,
    g = b.eclipse,
    h = c.hud
  const label = (node, txt) => setField(node, 'textContent', String(txt))
  const bar = (node, k) =>
    setField(node.style, 'transform', 'scaleX(' + Math.min(1, Math.max(0, k)).toFixed(4) + ')')
  const total = b.checkpoint.kills + t.kills
  const remain = t.total - t.kills - t.detonated + Number(g?.dead || false)
  label(h.count, count(total))
  label(h.remain, g ? regions[b.region].name : '剩余 ' + remain)
  bar(h.meter, 1 - remain / t.total)
  label(h.hp, Math.ceil(b.hp) + ' / ' + Math.ceil(b.kit.hp))
  label(h.field, b.shield + b.field >= 1 ? '护盾 ' + Math.ceil(b.shield + b.field) : '')
  label(h.goal, markText(total))
  bar(h.life, b.hp / b.kit.hp)
  h.life.classList.toggle('ixLow', b.hp < b.kit.hp * 0.31)
  const streak = t.combo >= 5 && !g
  setField(h.combo, 'hidden', !streak)
  if (streak) label(h.combo, t.combo + ' 连击')
  setField(h.boss, 'hidden', !g)
  if (g) {
    const { e, attack, phase } = g
    h.boss.classList.toggle('ixAlert', !!attack)
    label(h.bossHP, (phase === 2 ? '狂暴　' : '') + Math.max(0, Math.ceil((e.hp / e.max) * 100)) + '%')
    bar(h.bossBar, e.hp / e.max)
    label(
      h.bossCue,
      g.dead
        ? '母体坠毁'
        : attack
          ? attacks[attack.type][0] + '　' + attack.left.toFixed(1) + ' 秒 · 主炮打断'
          : g.age < 1.35
            ? '机群来袭'
            : g.stun > 0
              ? '打断成功 · 核心易伤'
              : b.focus === e.id
                ? '核心集火 +22%'
                : '点按锁定核心',
    )
    setField(h.boss, 'disabled', g.age < 1.35 || g.dead)
  }
  const pulse = Math.ceil(b.cool.pulse),
    repair = Math.ceil(b.cool.repair)
  const ability = (k, txt, disabled, ready = false) => {
    const node = h[k]
    if (!node) return
    setField(node, 'disabled', !!disabled)
    node.classList.toggle('ixReady', ready)
    label(node.lastElementChild, txt)
  }
  const idle = !b.enemies.length
  ability(
    'pulse',
    pulse ? pulse + 's' : b.mainRound ? '发射' : '就绪',
    idle || pulse || b.mainRound,
    !!g?.attack && !pulse,
  )
  ability(
    'repair',
    repair ? repair + 's' : t.acid || t.blocked ? '净化' : '维修',
    repair || (b.hp >= b.kit.hp && !t.acid && !t.blocked),
  )
  ability(
    'awaken',
    b.drive.cast ? '释放' : Math.floor(b.drive.charge) + '%',
    !!b.drive.cast || b.drive.charge < 100 || idle,
    b.drive.charge >= 100,
  )
  if (g) {
    label(h.horn.querySelector('b'), '集火')
    setAttr(h.horn, 'aria-label', '集火核心')
    setField(h.horn, 'title', '集火核心 · V')
    ability('horn', b.focus === g.e.id ? '已锁定' : '核心', g.age < 1.35 || g.dead, b.focus === g.e.id)
  } else ability('horn', t.horns ? '已鸣笛' : b.canHorn ? '+' + b.plan.burst + ' 只' : '结束', !b.canHorn)
  ability('support', b.usedSupport ? '已使用' : '呼叫', idle || !!b.usedSupport)
  for (const [k, on] of [
    ['assist', b.assist],
    ['auto', c.a.auto],
  ]) {
    setAttr(h[k], 'aria-pressed', String(on))
    label(h[k].lastElementChild, on ? '开' : '关')
  }
  const p = c.world.targetScreen.get(b.focus)
  setField(h.target, 'hidden', !p)
  if (p)
    setField(h.target.style, 'transform', 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)')
}
export function hudElements(root) {
  const find = (sel) => root.querySelector(sel)
  const map = {
    count: '#ixCount',
    remain: '#ixRemain',
    meter: '#ixMeter',
    hp: '#ixHP',
    life: '#ixLife',
    field: '#ixField',
    goal: '#ixGoal',
    combo: '.ixStreak',
    boss: '.ixEnemy',
    bossHP: '.ixEnemy span',
    bossBar: '.ixEnemy i',
    bossCue: '.ixEnemy small',
    target: '.ixTarget',
    radio: '.ixRadio',
    ten: '.ixOverlay',
  }
  for (const id of ['pulse', 'repair', 'awaken', 'horn', 'support', 'assist', 'auto', 'speed'])
    map[id] = '[data-ix="' + id + '"]'
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, find(v)]))
}
