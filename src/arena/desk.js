import { icon } from '../icons.js'
import { portrait } from '../fleetCards.js'
import { passengers } from '../fleetCast.js'
import { heads, types, combat, support, combos } from './catalog.js'
import {
  modes,
  titles,
  freeRolls,
  tierAt,
  daysLeft,
  badgeFor,
  supportFor,
  coachFor,
  nameOf,
  growthOf,
  rankOfHead,
  goalForHead,
  lineOf,
  linkage,
  honors,
  bossHit,
  bossPay,
} from './league.js'
import { supportLabels, coreBonus, boostWindow } from './match.js'
import { policies, rival } from './opponent.js'

export const count = (n) => Math.round(n).toLocaleString('zh-CN')
export const plus = (n) => (n === 0 ? '0' : (n > 0 ? '+' : '') + count(n))
export const outcomeName = { time: '完成', draw: '平局', retreat: '撤离', win: '胜利', loss: '落败' }
export const primary = (key, text, sym = 'arrow', disabled = false) =>
  `<button class="ar-go" data-ar="${key}" ${disabled ? 'disabled' : ''}>${text} ${icon(sym, 22)}</button>`
export const btn = (key, label, sym, attrs = '') =>
  `<button class="ar-btn" data-ar="${key}" ${attrs}>${sym ? icon(sym, 18) : ''}${label ? `<span>${label}</span>` : ''}</button>`
export const tool = (key, label, sym) => btn(key, '', sym, `aria-label="${label}" title="${label}"`)
export const visual = (id) => `<i class="ar-unit" data-skin="${id}" aria-hidden="true"></i>`
export const stripTitle = (label, hint = '') =>
  `<div class="ar-strip"><strong>${label}</strong><span>${hint}</span></div>`
const flags = { fair: 'award', peak: 'star', boss: 'flame' }
const gradeLabel = (a, id) => (a.engines[id] ? `进阶 ${rankOfHead(a.engines[id])}` : '未获得')
const arms = (id) => `<strong>${heads[id].name}</strong><span>${types[id].name}</span>`
const perk = (p) => [p.first, p.second].filter((g) => badgeFor(p.captain, g))
export function coachSlot(c) {
  const data = c.gun ? coachFor(c.gun) : supportFor(c.id)
  return {
    ...data,
    skin: c.gun ? combat.indexOf(data) + 8 : support.indexOf(data) + 16,
    label: c.gun ? nameOf(c.gun) : data.module,
  }
}
function carCard(skin, name, tag, index, role, extra = '') {
  return `<button class="ar-card" data-ar="pick:${index}" ${extra}><i>${role}</i>${visual(skin)}<strong>${name}</strong><span>${tag}</span></button>`
}
export function coachCards(p, lock = false) {
  const cars = lineOf(p)
  const start = carCard(
    p.head,
    heads[p.head].name,
    types[p.head].name,
    'head',
    '主炮',
    lock ? 'disabled' : '',
  )
  const list = cars
    .map((c, i) => {
      const t = coachSlot(c)
      return carCard(
        t.skin,
        t.name,
        t.label,
        c.gun ? (p.first === c.gun ? 'first' : 'second') : 'coach',
        `0${i + 1} · ${c.gun ? '战斗' : '辅助'}`,
        lock ? 'disabled' : `data-index="${i}"`,
      )
    })
    .join('')
  return start + list
}
export function linkHint(p) {
  const pair = linkage(lineOf(p))
  return pair ? `${pair.name} <b>+${pair.bonus}%</b>` : '未联动'
}
function portraitCard(a, p, lock = false) {
  return `<button data-ar="pick:captain" class="ar-card ar-chief ${a.decor && tierAt(a.record) >= 3 ? 'ar-gilded' : ''}" ${lock ? 'disabled' : ''}>
 ${portrait(p.captain)}<i>车长</i><strong>${passengers[p.captain].name}</strong><span>${perk(p).length ? '专精 +12%' : '换车长'}</span></button>`
}
const playerTitle = (a, p) =>
  a.decor && tierAt(a.record) >= 5 ? '末日列王 · ' + passengers[p.captain].name : '我的编组'
function medal(a, mode) {
  const { score, win, loss, draw } = a[mode],
    level = tierAt(score)
  return `<div class="ar-rank" data-grade="${level}">${icon('award', 52)}<div><small>${mode === 'fair' ? '本赛季' : '本周'} · ${daysLeft(a, mode)} 天后重置</small>
 <h2>${titles[level]}</h2></div></div>
 <div class="ar-bar"><i style="width:${level < 5 ? score % 100 : 100}%"></i></div>
 <p class="ar-score"><b>${score}${level < 5 ? ' / ' + (level + 1) * 100 : ''} 分</b> ${win} 胜　${loss} 负　${draw} 平</p>`
}
function metrics(a) {
  return `<div class="ar-rank"><div><small>第七铸区　/　环形战场</small><h2>熔炉巨像</h2></div></div><div class="ar-records"><div><small>今日最高伤害</small><b>${count(a.daily)}</b></div><div><small>历史最高伤害</small><b>${count(a.best)}</b></div></div>`
}
const modeLabels = { fair: '全图鉴试用 · 数值统一', boss: '60 秒 · 无限耐久', peak: '自有编组 · 养成生效' }
export function lobby({ s, a, mode, p, issue }) {
  const fair = mode === 'fair',
    boss = mode === 'boss',
    pending = a.pending,
    rolls = freeRolls(a)
  const scale = !fair && (pending || growthOf(s, p))
  const tip = boss ? '躲开红区，趁炉心敞开时反击。' : '先拆战斗车厢，再击毁对方车头。'
  const start = pending ? '继续对局' : boss ? '挑战巨像' : '匹配 AI'
  return `<div class="ar-lobby ar-${mode}">
 <div class="ar-shot"></div>
 <div class="ar-head">
 ${tool('home', '返回主菜单', 'back')}
 <nav aria-label="竞技场玩法">${['fair', 'boss', 'peak'].map((k) => `<button data-ar="mode:${k}" aria-pressed="${mode === k}" ${pending && k !== mode ? 'disabled' : ''}>${icon(flags[k], 19)}${modes[k]}</button>`).join('')}</nav>
 <div>${btn('history', '战绩', 'journal', 'aria-label="战绩与荣誉"')}${tool('rules', '玩法说明', 'help')}</div></div>
 <div class="ar-feature">
 <aside>
 <div class="ar-chip">${icon(boss ? 'timer' : 'pilot', 16)}${boss ? '单人挑战' : '本地 AI'} · ${modeLabels[mode]}</div>
 ${boss ? metrics(a) : medal(a, mode)}
 <p class="ar-tip">${pending ? `剩余 ${Math.ceil(60 - pending.tick / 30)} 秒 · 阵容已锁定` : tip}</p>
 </aside></div>
 <div class="ar-deck">
 ${issue ? `<p class="ar-issue" role="alert">${issue}</p>` : ''}
 <div class="ar-row"><div class="ar-title"><b>${playerTitle(a, p)}</b><span>${fair ? '自由搭配' : `Lv.${scale.level}　火力 +${scale.bonus}%`}</span></div>
 <div class="ar-group">
 ${btn('arrange', linkHint(p), 'formation', `aria-label="调整车厢顺序与联动" ${pending ? 'disabled' : ''}`)}
 ${btn('hangar', `车头库${rolls ? `<em>${rolls}</em>` : ''}`, 'ticket', pending ? 'disabled' : '')}
 </div></div>
 <div class="ar-roster"><div class="ar-tiles">${coachCards(p, !!pending)}${portraitCard(a, p, !!pending)}</div>
 <div class="ar-action">${primary('start', start, boss ? 'flame' : 'play')}<small>${pending ? '已保留进度' : boss ? '刷新日纪录可领铆币' : '单场 60 秒 · 离线可玩'}</small></div>
 </div></div></div>`
}
export const panel = (
  title,
  body,
  foot = '',
  kind = '',
  close = 'close',
) => `<div class="ar-mask"><section class="ar-pane ${kind}" role="dialog" aria-modal="true" aria-labelledby="ar-title">
<header><h2 id="ar-title">${title}</h2>${close ? tool(close, '关闭', 'close') : ''}</header>
<div class="ar-scroll">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</section></div>`
function choice(key, id, status, selected, locked, content) {
  return `<button class="ar-choice" data-ar="equip:${key}:${id}" aria-pressed="${selected}" ${locked ? 'disabled' : ''}>
 ${content}<em>${selected ? icon('check', 15) + ' 已选' : locked ? icon('lock', 13) + status : status}</em></button>`
}
const grid = (body, cls = '') => `<div class="ar-grid ${cls}">${body}</div>`
export function picker({ s, a, mode, p }, key) {
  const fair = mode === 'fair',
    active = p[key]
  const head = key === 'head',
    person = key === 'captain',
    aux = key === 'coach'
  const title = head
    ? '选择车头与专属主炮'
    : person
      ? '选择车长'
      : aux
        ? '选择辅助车厢'
        : '选择战斗车厢与炮塔'
  let text, html
  if (head) {
    text = fair ? '排位可试用全部车头，主炮随车头更换。' : '在车头库抽取图纸，进阶可提升火力和耐久。'
    html = heads
      .map((h, i) =>
        choice(
          key,
          i,
          fair ? h.tag : gradeLabel(a, i),
          active === i,
          !fair && !a.engines[i],
          `${visual(i)}${arms(i)}<small>${types[i].tip}</small>`,
        ),
      )
      .join('')
  } else if (person) {
    text = '选择擅长当前武器的车长，对应炮塔伤害提高 12%。'
    const match = (id) => [p.first, p.second].find((g) => badgeFor(id, g))
    const weight = (id) => Number(!!match(id)) + (fair || s.copies[id] ? 2 : 0)
    html = passengers
      .slice()
      .sort((x, y) => weight(y.id) - weight(x.id))
      .map(({ id, name, gun }) =>
        choice(
          key,
          id,
          !fair && !s.copies[id] ? '未招募' : match(id) ? '专精 +12%' : '',
          active === id,
          !fair && !s.copies[id],
          `${portrait(id)}<strong>${name}</strong><small>${nameOf(match(id) || gun)}</small>`,
        ),
      )
      .join('')
  } else if (aux) {
    text =
      '辅助车厢没有炮位。' +
      (fair ? '试试把护盾车排在两节战斗车之间。' : '自有编组可选巡航中已建造的辅助车厢。')
    html = support
      .map((c, i) => {
        const locked = !fair && !s.cars.some((v) => v.id === c.id)
        return choice(
          key,
          c.id,
          locked ? '未建造' : c.special,
          active === c.id,
          locked,
          `${visual(i + 16)}<strong>${c.name}</strong><small>${supportLabels[c.id]}</small>`,
        )
      })
      .join('')
  } else {
    const other = p[key === 'first' ? 'second' : 'first']
    text = '两节战斗车需使用不同底盘。' + (fair ? '搭配指定武器可触发联动。' : '通过工坊获取武器后即可装车。')
    html = combat
      .flatMap((c, i) =>
        c.allowed.map((gun) => {
          const pair = combos.find((c) => [c.source, c.gun].includes(gun))
          const required = pair.source === gun ? pair.gun : pair.source
          const locked = c === coachFor(other) ? '同底盘' : !fair && !s.lab[gun] ? '未获得' : ''
          return choice(
            key,
            gun,
            locked || (other === required ? pair.name + '联动' : c.special),
            active === gun,
            !!locked,
            `${visual(i + 8)}<strong>${nameOf(gun)}</strong><span>${c.name}</span><small>搭配${nameOf(required)}</small>`,
          )
        }),
      )
      .join('')
  }
  return panel(
    title,
    `<p>${text}</p>${grid(html, person ? 'ar-people' : '')}`,
    head && !fair ? btn('hangar', '去车头库', 'ticket') : '',
    'ar-wide',
  )
}

export function swapSlots(p, i, j) {
  if (i === j || ![i, j].every((k) => Number.isInteger(k) && k >= 0 && k < 3)) return null
  const slots = lineOf(p)
  ;[slots[i], slots[j]] = [slots[j], slots[i]]
  const [first, second] = slots.filter((c) => c.gun).map((c) => c.gun)
  return { ...p, first, second, position: slots.findIndex((c) => !c.gun) }
}
export function arrangement({ p }) {
  const options = []
  for (let j = 0; j < 6; j++) {
    const next = { ...p, position: j % 3 }
    if (j >= 3) {
      next.first = p.second
      next.second = p.first
    }
    options.push(
      `<button data-ar="order:${j}" aria-pressed="${j === p.position}"><div>${lineOf(next)
        .map((c) => {
          const t = coachSlot(c)
          return `<span>${visual(t.skin)}${c.gun ? t.label : '辅助'}</span>`
        })
        .join('')}</div><b>${j === p.position ? '当前 · ' : ''}${linkHint(next)}</b></button>`,
    )
  }
  return panel(
    '编排车厢',
    `<p>车头在左，点选一种顺序。也可以在备战界面拖动两节车厢互换。联动车相邻发挥全部加成，隔一节保留 60%。</p>
 <div class="ar-orders">${options.join('')}</div>${stripTitle('联动配方', '同一目标 · 1.56 秒内')}
 <div class="ar-recipes">${combos.map((r) => `<p>${nameOf(r.source)} → ${nameOf(r.gun)}<b>${r.name} +${r.boost}%</b></p>`).join('')}</div>`,
  )
}
export function hangar({ a }, card) {
  const full = a.target < 0
  const pulls = freeRolls(a)
  let text = full
    ? '八款车头均已进阶完毕。'
    : `目标　${heads[a.target].name}　·　最多再抽 ${5 - a.miss} 次必得`
  const choiceList = heads
    .map((h, i) => {
      const n = a.engines[i]
      return `<button class="ar-choice" data-ar="focus:${i}" aria-pressed="${a.target === i}" ${n === 8 ? 'disabled' : ''}>
  ${visual(i)}${arms(i)}<em>${a.target === i ? '★ ' : ''}${gradeLabel(a, i)}　${n === 8 ? '满阶' : n + '/' + goalForHead(n)}</em></button>`
    })
    .join('')
  const receipt = card
    ? `<div class="ar-new" role="status">${visual(card.id)}<div><small>${card.first ? '新车头入库' : card.promoted ? '车头进阶成功' : '图纸 +1'}</small>
 <h3>${heads[card.id].name} · ${types[card.id].name}</h3><span>${types[card.id].tip}</span>
 ${card.id === a.owned.head ? '<strong>已在车站装配</strong>' : btn('fit:' + card.id, '装到我的列车', 'formation')}</div></div>`
    : ''
  return panel(
    '车头库',
    `${receipt}<p>点击车头指定保底目标。未满阶车型等概率出现，累计 1 / 2 / 4 / 8 张图纸自动解锁和进阶。巅峰与巨像挑战共享车头，公平排位可免费试驾。</p>
 ${grid(choiceList)}
 <p>最初两场各赠一次，此后每周前 3 场各赠一次，任意模式完赛即可。撤离不计入场次。每周额度已领 ${a.weekly} / 3。</p>`,
    `<p>${text}</p>${primary('recruit', '免费抽取 · ' + pulls, 'ticket', !pulls || full)}`,
    'ar-wide',
  )
}
const settlement = (r) => (r.mode === 'boss' ? plus(r.coins) + ' 铆币' : plus(r.delta) + ' 分')
export function history({ a }) {
  const medals = honors.map(
    (x, i) =>
      `<p>${icon(tierAt(a.record) > i ? 'award' : 'lock', 16)} ${(i + 1) * 100} 分 · ${titles[i + 1]} <b>${x}</b></p>`,
  )
  const rows = a.logs.map(
    (x) => `<div class="ar-entry">
 <span>${outcomeName[x.outcome]}</span><span>${modes[x.mode]}<small>${x.mode === 'boss' ? '熔炉巨像' : 'AI · ' + rival(x.seed).name}</small></span>
 <span>${count(x.damage)} 伤害</span><b>${settlement(x)}</b></div>`,
  )
  return panel(
    '战绩与荣誉',
    `${stripTitle('永久荣誉', '历史最高 ' + count(a.record) + ' 分')}
 <div class="ar-medals">${medals.join('')}</div>
 ${stripTitle('最近对局', '仅本机 · 最多 12 场')}${rows.join('') || '<p>完成一场对局后会在这里留下记录。</p>'}`,
    btn('decor', a.decor ? '已展示荣誉' : '展示荣誉', 'award', `aria-pressed="${a.decor}"`) +
      btn('close', '完成', 'check'),
  )
}
export function rules({ mode, s, p }) {
  const fair = mode === 'fair',
    boss = mode === 'boss'
  const level = s.cars[0].lv
  const tips = boss
    ? [
        ['timer', '60 秒无限耐久', '熔炉巨像会不断出招，击中炉心就能累积伤害。没有击杀门槛。'],
        [
          'speed',
          '抓住闪避时机',
          `红区倒计时进入最后 ${boostWindow} 秒时点加速。躲开攻势还会缩短装填。追踪弹雨、重锤震荡和熔炉射线轮番来袭。`,
        ],
        [
          'flame',
          '留一发主炮',
          `巨像出招后炉心会敞开约 2.7 秒，命中造成 ${coreBonus} 倍伤害。车头耐久耗尽会停火抢修 3 秒，计时仍继续。`,
        ],
        [
          'shield',
          '巨像随列车成长',
          `当前 Lv.${level}，三种攻击分别造成 ${[0, 1, 2].map((x) => bossHit(level, x)).join('、')} 点伤害。车头等级越高，攻击和报酬越高。`,
        ],
        [
          'metal',
          '每日最高报酬',
          `当前每 1000 点伤害约得 ${bossPay(1000, level)} 铆币。同日重赛只补超过已领报酬的部分，次日零点重置。中途撤离没有奖励。`,
        ],
      ]
    : [
        [
          'shot',
          '先打炮塔，再打车头',
          '点击敌车或上方目标栏锁定集火。每节存活的战斗车厢替车头减伤 35%。击毁车头立即获胜。',
        ],
        [
          'timer',
          '超时怎么算',
          '60 秒到时，先比车头剩余耐久比例，再比存活车厢数，都相同则平局。双方同时失去车头也是平局。',
        ],
        [
          'pilot',
          '模拟车长',
          '对手由本机生成，不连接真人或全球排行榜。段位越高，AI 越会判断护盾、残血与联动威胁。',
        ],
        [
          'award',
          fair ? '公平赛季 · 28 天' : '巅峰赛 · 每周',
          fair
            ? '双方所有车型、炮塔和车长均可试用，等级与养成加成统一。'
            : '使用自己的车头进阶、车厢等级、武器与乘客培养。AI 根据我方等级匹配相近强度。',
        ],
        [
          'star',
          '晋级与荣誉',
          '获胜 +30，落败或撤离扣 12 至 22 分，最低 0 分。平局不变。每 100 分晋级，赛季与每周积分独立，解锁的荣誉永久保留。',
        ],
      ]
  return panel(
    modes[mode] + ' · 玩法说明',
    `<div class="ar-tips">${tips.map(([ic, h, b]) => `<div>${icon(ic, 24)}<div><b>${h}</b><p>${b}</p></div></div>`).join('')}
 <div>${icon('formation', 24)}<div><b>编组和联动</b><p>车头固定一门专属主炮，两节战斗车按车型安装武器，一节辅助车只提供支援。${supportFor(p.coach).name}的效果为${supportLabels[p.coach]}。点击编排按钮查看全部联动。</p></div></div>
 <div>${icon('pad', 24)}<div><b>镜头和键盘</b><p>拖动战场转向，双指或滚轮缩放。H 切换俯瞰全景，Z 回正，空格开炮，A 切换自动，${boss ? 'F 加速' : '数字 1 至 4 选目标'}，Esc 暂停。所有重置均按北京时间计算。</p></div></div></div>`,
    primary('close', '知道了', 'check'),
  )
}
