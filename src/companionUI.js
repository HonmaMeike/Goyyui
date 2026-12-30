import {exhibit} from './figure/exhibit.js'
import { upgradeLink } from './quickUpgradeUI.js'
import { passengers } from './fleetCast.js'
import { chassis, weapons, compact } from './fleetCatalog.js'
import { dutyOf, efficiency } from './fleetState.js'
import { rooms, visited } from './fleetActivities.js'
import { memories, lineAt } from './personalLines.js'
import { greetings } from './fleetGreetings.js'
import { moveText, styles } from './crewSupport.js'
import { icon } from './icons.js'
import { portrait } from './fleetCards.js'
import { finishedNotes } from './dormPlan.js'
import {
  classes,
  gates,
  thresholds,
  top,
  training,
  readyToTrain,
  supportOf,
  levelOf,
  recordOf,
  storyNeed,
  aboard,
  chapter,
  side,
  bond,
  giftHearts,
  giftFee,
  gifts,
  memberBonus,
  kitBonus,
} from './companions.js'

const tabLabels = ['陪伴', '培养', '支援']
const tabIcons = ['heart', 'award', 'power']
const button = (act, body, id = '', cl = '', off = false, extra = '') =>
  `<button type="button" class="cmBtn ${cl}" data-f="cm${act}" data-id="${id}" ${off ? 'disabled' : ''} ${extra}>${body}</button>`
const state = (bool) => `aria-pressed="${bool}"`
export const lootIcon = (n) =>
  `<i class="cmLoot" style="background-position:${(n % 6) * 20}% ${Math.floor(n / 6) * 50}%" aria-hidden="true"></i>`
const gauge = (ratio, kind = '') =>
  `<div class="cmGauge ${kind}"><i style="width:${Math.min(1, ratio) * 100}%"></i></div>`
export const homeLine = (s, id) => {
  const r = recordOf(s, id)
  return `<button class="cmLine" data-f="cmBook" data-id="${id}">${icon('heart', 19)} <b>同乘手记</b> Lv.${levelOf(r)}<span>${readyToTrain(s, id) ? '可突破' : storyNeed(r) && bond(s, id) >= storyNeed(r) ? '新故事' : chapter(r) === 2 ? '已珍藏' : '好感 ' + bond(s, id)}</span>${icon('arrow', 17)}</button>`
}
const personalIndex = (s) => {
  const selected = s.home.lead
  const owned = passengers.filter((p) => s.copies[p.id])
  const badges = owned
    .map((p) => {
      const id = p.id,
        r = recordOf(s, id)
      const tip = !aboard(s, id)
        ? '外勤'
        : readyToTrain(s, id)
          ? '可突破'
          : storyNeed(r) && bond(s, id) >= storyNeed(r)
            ? '新故事'
            : id === selected
              ? '正在支援'
              : chapter(r) === 2
                ? '已珍藏'
                : r.gift < 0
                  ? '首次赠礼'
                  : ''
      return `<button data-f="cmBook" data-id="${id}" ${state(id === selected)}>${portrait(id)}<div><b>${p.name}<small> Lv.${levelOf(r)}</small></b><small>♥ ${bond(s, id)} ${tip}</small></div></button>`
    })
    .join('')
  return [
    '同乘手记 · ' + owned.length + ' 人',
    `<div class="rrAlbum"><b>乘务休息车</b><small>${owned.length} 位同行 · ${owned.filter((p) => readyToTrain(s, p.id)).length} 位经验达标</small></div><div class="cmIndexHead">${upgradeLink('crew', '一键突破')}<span>${icon('journal')} 珍藏 ${finishedNotes(s)} / 80</span><span>支援 · ${passengers[selected]?.name || '未指定'}</span></div><div class="cmIndex">${badges}</div>`,
  ]
}
function together(s, m) {
  const { id, gift } = m,
    r = recordOf(s, id),
    entry = memories[id]
  const price = giftFee(r),
    heart = bond(s, id),
    full = heart === 100
  const need = storyNeed(r),
    locked = heart < need
  const away = !aboard(s, id),
    points = Math.min(giftHearts(id, gift), 100 - heart)
  const tip = full
    ? '好感已满'
    : away
      ? '外勤归来再送'
      : r.gift > 0
        ? `再随车胜利 ${r.gift} 次，或完成 1 次外勤`
        : price > s.coins
          ? '铆币不足'
          : (price ? '送出 · ' + price + ' 铆币' : '免费送出') + ' ♥ +' + points
  return `<section class="cmSide cmTogether">
    <div><div class="cmFlex"><b class="cmPink">${icon('heart', 17)} 好感 ${heart}<small> / 100</small></b><small>值班经验每满 120 点 +1</small></div>${gauge(heart / 100, 'pink')}</div>
    <div class="cmChapter">
      <div>${icon('journal', 25)}<div><small>个人故事 ${chapter(r)} / 2</small><b>${entry.title}</b></div></div>
      ${button('Read', locked && !r.story ? '好感 5' : !r.story ? '赴约' : locked || !need ? '重温' : '读后续', '', locked || !need ? '' : 'gold', !r.story && (locked || away))}
    </div>
    <div class="cmFlex"><b>${icon('gift', 17)} 选一份心意</b><small>${!price ? '每人首份免费' : '持有 ' + compact(s.coins) + ' 铆币'}</small></div>
    <div class="cmGifts">${gifts.map(([label, , tone], i) => button('Gift', `${lootIcon(i)}<span>${label}</span>${i === entry.likes ? '<b>♥ 最爱</b>' : ''}`, i, 'cmGift', false, `style="--tone:${tone}" ${state(gift === i)}`)).join('')}</div>
    ${button('Give', tip, '', 'gold wide', full || away || r.gift > 0 || price > s.coins)}
    <div class="cmRooms"><small>首次小聚 +2</small>${rooms.map((room, i) => button('Visit', icon(visited(s, i) ? 'check' : room.icon, 16) + room.name, i, '', away)).join('')}</div>
    ${chapter(r) === 1 ? '<small class="cmHint">好感 20 解锁后续，专属装备增强。</small>' : ''}
  </section>`
}
function growth(s, id) {
  const p = passengers[id],
    r = recordOf(s, id),
    lv = levelOf(r),
    duty = dutyOf(s, id)
  const ready = readyToTrain(s, id),
    next = training[r.tier],
    fee = next?.[2]
  const label =
    lv === top
      ? '已达最高等级'
      : ready
        ? '经验已保留 ' + r.xp
        : '值班经验 ' + r.xp + ' / ' + thresholds[lv + 1]
  return `<section class="cmSide cmGrowth">
 <div><div class="cmFlex"><b>${classes[r.tier]} · Lv.${lv}</b><small>${label}</small></div>
   ${gauge(ready || lv === top ? 1 : (r.xp - thresholds[lv]) / (thresholds[lv + 1] - thresholds[lv]))}</div>
 <div class="cmEarn"><b>${icon('train', 18)} ${duty ? chassis[duty.car].name + ' · ' + duty.name + ' ' + efficiency(s, duty) + '%' : aboard(s, id) ? '当前待命' : '正在外勤'}</b>
 <span>培养与装备加成 +${memberBonus(s, id, false)}% · 擅长 ${chassis[p.car].name} / ${weapons[p.gun].name}</span>
 <small>值班和支援乘客随车胜利获得经验，巡航每秒 1 点，追猎双倍。完成外勤也有经验。</small></div>
 <div class="cmMilestone"><b>突破进度</b><span>${r.tier} / ${training.length}</span></div>
 <div class="cmSkills">${training.map(([name, detail, cost], i) => `<div class="${i < r.tier ? 'done' : i === r.tier ? 'next' : ''}"><i>${i < r.tier ? icon('check', 16) : i + 1}</i><span><b>${name} <small>Lv.${gates[i]} · ${classes[i + 1]}</small></b><small>${detail}</small></span><small>${i < r.tier ? '已解锁' : cost + ' 币'}</small></div>`).join('')}</div>
 <div class="cmFlex"><small>每升两级，岗位效能 +1%</small><small>持有 ${compact(s.coins)} 铆币</small></div>
 <div class="quTray">${upgradeLink('crew', '全员突破')}${ready && next ? upgradeLink('member', '个人突破', id) : ''}</div>
 ${button('Promote', !aboard(s, id) ? '外勤归来再突破' : !next ? '已完成全部突破' : !ready ? 'Lv.' + gates[r.tier] + ' 可突破' : s.coins < fee ? '还差 ' + (fee - s.coins) + ' 铆币' : '突破为' + classes[r.tier + 1] + ' · ' + fee + ' 铆币', '', 'gold wide', !aboard(s, id) || !ready || s.coins < fee)}
 </section>`
}
function combat(s, id) {
  const r = recordOf(s, id),
    entry = memories[id],
    own = s.home.lead === id
  const { style, scale, ready } = supportOf(s, id)
  const [label, , tone] = styles[style],
    away = !aboard(s, id)
  const value = r.story >= 3 ? 10 : 5
  return `<section class="cmSide cmCombat" style="--tone:${tone}">
 <div class="cmGear"><div class="cmSeal">${icon(r.story ? 'award' : 'lock', 26)}</div>
   <div><small>专属 · ${r.story ? (r.worn ? '装备中' : '已卸下') : '赴约后获得'}</small><b>${entry.item}</b>
   <small>${r.worn ? '岗位效能 +' + kitBonus(r) + '%' : '装备后效能 +' + value + '%'} · 主效果 +12%</small></div>
   ${button('Wear', r.worn ? '卸下' : '装备', '', '', !r.story || away)}</div>
 <div class="cmMove">
 <div class="cmFlex"><small>${icon(tabIcons[2], 16)} ${label}</small><small>开战 ${ready} 秒就绪</small></div>
 <h3>${entry.call}</h3><p>${moveText(id)}</p>
 <small>主效果 +${Math.round(100 * (scale - 1))}% · 后续 +12% · 好感 50 再 +10%</small></div>
 <small>每程一次，途中并轨共用次数。单独追猎每场一次。火力取随车炮塔秒伤。支援不占岗位，外勤期间暂停。</small>
 <div class="cmFlex"><span>${s.home.lead === null ? '暂无支援' : '当前 · ' + passengers[s.home.lead].name + (aboard(s, s.home.lead) ? '' : '（外勤）')}</span>
 ${button('Auto', s.home.auto ? '自动释放' : '手动 · G', '', 'teal', false, state(s.home.auto))}</div>
 ${button(!r.story ? 'Tab' : 'Lead', own ? '撤下支援' : away ? '外勤归来再任命' : !r.story ? '去读个人故事，解锁支援' : s.home.lead === null ? '任命为支援' : '接替' + passengers[s.home.lead].name + '出任支援', !r.story ? 0 : '', own ? 'wide' : 'gold wide', away && !own)}
 </section>`
}
function conversation(s, m) {
  const { id, scene } = m,
    r = recordOf(s, id),
    chosen = side(r),
    memory = memories[id]
  const node = lineAt(id, scene),
    read = chosen !== null,
    coda = node.end
  const line = node.choices?.[chosen]
  let options
  if (node.choices) {
    if (read) options = button('Page', '当时的回答 ' + line.label, line.to, 'cmAnswer')
    else
      options = node.choices
        .map((c, i) => button('Choice', `<b>${i + 1}</b> ${c.label} ${icon('arrow', 16)}`, i, 'cmAnswer'))
        .join('')
  } else if (coda) {
    options = `<div class="cmTreasure">${icon('award', 23)}<div><b>珍藏 · ${memory.item}</b><small>装备后岗位效能 +10% · 支援主效果 +12%</small></div></div>`
  } else if (chapter(r) === 2 || (bond(s, id) >= 20 && aboard(s, id)))
    options = button('Coda', chapter(r) === 2 ? '重温后续' : '打开后续 · 珍藏信物', '', 'gold wide')
  else options = '<small>好感达到 20 后，回来看看这个选择的结果。</small>'
  return `<section class="cmScene cmSide">
  <div class="cmFlex"><small>${coda ? '后续' : '个人故事'} · ${passengers[id].name}</small>${button('Tab', '回到手记', 0)}</div>
  <div class="cmScript" data-line="${node.id}"><h2>${memory.title}</h2><p>${node.text}</p></div>
  ${options}
  ${!read ? '<small>回答会被记住，决定故事后续。两种选择都能获得同一件专属装备。</small>' : !node.choices ? `<div class="cmSceneEnd"><small>${r.worn ? '已装备 ' : '专属 '}${memory.item}</small>${button('Tab', '查看支援 ' + icon('arrow', 16), 2, 'teal')}</div>` : ''}
 </section>`
}
export function journal(s, m) {
  if (m.kind === 'cmIndex') return personalIndex(s)
  const { id, tab, art } = m,
    p = passengers[id],
    r = recordOf(s, id)
  if(m.exhibit)return exhibit(m,p,button)
  const panes = [() => together(s, m), () => growth(s, id), () => combat(s, id)]
  return [
    '同乘手记',
    `<div class="cmSpread">
  <div class="cmPortrait">
    <button class="cmActor ${art ? 'print' : ''}" data-f="cmGreet" aria-label="向${p.name}打招呼">${portrait(id)}<span class="cmSparks" aria-hidden="true"></span></button>
    ${art?'':button('Exhibit',icon('user',16)+' 展台','','cmAdmire',false,'aria-label="打开手办展台"')}
    <div class="cmIdentity"><span>${p.name} <small>Lv.${levelOf(r)} · ${p.job}</small></span>${button('Art', icon(art ? 'user' : 'photo', 16) + (art ? '动态' : '立绘'))}</div>
    <div class="cmChat" aria-live="polite">${m.speech || greetings[id]}</div>
    <div class="cmStepper">${button('Step', icon('back', 19), -1, '', false, 'aria-label="上一位乘客"')}${button('Index', icon('people', 17) + ' 换人')}${button('Step', icon('arrow', 19), 1, '', false, 'aria-label="下一位乘客"')}</div>
  </div>
  <div class="cmRight">
   ${m.scene ? '' : `<div class="cmTabs">${tabLabels.map((t, i) => button('Tab', icon(tabIcons[i], 18) + t, i, readyToTrain(s, id) && i === 1 ? 'fDot' : '', false, state(tab === i))).join('')}</div>`}
   <div class="cmScroll fScroll">${m.scene ? conversation(s, m) : panes[tab]()}</div>
  </div>
 </div>`,
  ]
}
