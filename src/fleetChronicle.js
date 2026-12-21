import { icon } from './icons.js'
import { passengers } from './fleetCast.js'
import { letters } from './fleetLetters.js'
import { episodes, ownsTrinket, trinkets, lineText, readBeat, readyStory } from './fleetEpisodes.js'
import { regions } from './fleetRoutes.js'
import {
  lamps,
  pipePorts,
  connected,
  shortTrip,
  rooms,
  visited,
  available,
  inGreen,
} from './fleetActivities.js'
import { dutyOf, errands, remaining, tripOf } from './fleetState.js'
import { chassis } from './fleetCatalog.js'
import { portrait } from './fleetCards.js'
import { action, code, duration, money } from './fleetPanels.js'
const paint = (e) => {
  const r = regions[e.region]
  return `--local:${r.ink};--x:${r.x}%;--y:${r.y}%`
}
const stripTag = (e) => (e.id === 0 ? '序 · 发车前' : '第 ' + e.id + ' 站 · ' + regions[e.region].name)
function flag(s, e) {
  if (s.bookmarks[e.id]) return '继续阅读'
  if (s.endings[e.id] === 3) return '全结局'
  if (s.endings[e.id]) return '已完成 1/2'
  if (readyStory(s, e.id)) return '可阅读'
  if (e.required > s.best) return '通过第 ' + e.required + ' 关'
  return '来信 ' + e.needs.filter((id) => s.mail.includes(id)).length + '/' + e.needs.length
}
const starCount = (s) => trinkets.filter((x) => ownsTrinket(s, x.code)).length
function episodesView(s) {
  const count = starCount(s)
  return `<div class="vBookTop"><b>沿途灯火 · ${s.endings.filter(Boolean).length} / ${episodes.length}</b>${action('cabinet', '挂件 ' + count + ' / 16', 'star', 'fSmall')}</div>
  <div class="vChapters">${episodes
    .map(
      (e) => `<button data-f="episodeDetail" ${code(e.id)} class="vChapter" style="${paint(e)}">
    <i>${portrait(e.cast[0])}</i><span><small>${stripTag(e)}</small><b>${e.title}</b><em>${icon(readyStory(s, e.id) ? (s.endings[e.id] ? 'check' : 'journal') : 'lock', 13)} ${flag(s, e)}</em></span>${icon('arrow', 18)}</button>`,
    )
    .join('')}</div>
  <p class="fNote">集齐指定来信，抵达对应地区。第一次完成领物资，换个选择再玩能收集第二件挂饰。</p>`
}
const trinket = (s, t) =>
  `<span class="vTrinket ${ownsTrinket(s, t.code) ? 'earned' : ''}">${icon(t.icon, 19)} ${t.name}</span>`
function letterRequest(s, id) {
  const known = s.copies[id],
    stamp = s.mail.includes(id),
    trip = tripOf(s, id),
    a = trip && remaining(s, trip)
  const target = stamp ? 'letter' : !known ? 'person' : trip ? (a ? 'trips' : 'meetScout') : 'seekLetter'
  const note = stamp ? '读信' : !known ? '邀请' : trip ? (a ? duration(a + 999) : '接站') : '派外勤'
  return `<div class="fListItem vWant">${portrait(id)}
    <span><b>${passengers[id].name}</b><small>${stamp ? '已收 · ' : ''}${letters[id][0]}</small></span>
    ${action(target, note, '', 'fSmall ' + (stamp ? '' : trip && !a ? 'fGold' : 'fMint'), code(id))}</div>`
}
function requirements(s, id) {
  const e = episodes[id],
    start = readyStory(s, id)
  return `<div class="vTitleCard" style="${paint(e)}"><span>${e.cast.map((id) => portrait(id)).join('')}</span><div><small>${stripTag(e)}</small><h2>${e.title}</h2><p>${e.place}</p></div></div>
    ${
      e.needs.length
        ? `<div class="vBookTop"><b>来信 ${e.needs.filter((id) => s.mail.includes(id)).length} / ${e.needs.length}</b><small>${e.required > 0 ? (s.best >= e.required ? '已抵达' : '需先通过第 ' + e.required + ' 关') : '首次外勤取得来信'}</small></div>
      <div class="fList">${e.needs.map((who) => letterRequest(s, who)).join('')}</div>`
        : '<p class="fNote">薄荷在锅边发现了第七只碗。天黑前，还会有谁来吃饭？</p>'
    }
    <div class="vTwinkle">${e.prizes.map((t) => trinket(s, t)).join('')}</div>
    ${!s.endings[id] ? `<div class="fRow vOnce"><span>首次完成</span><span class="fRewards">${money(e.reward)}</span></div>` : '<p class="fNote">首通奖励已领取。重读可以选择另一条结局。</p>'}
    <div class="vTwin">
      ${action('episodes', '全部故事', 'journal')}
      ${action('readChapter', s.bookmarks[id] ? '继续阅读' : s.endings[id] ? '重读故事' : start ? '开始故事' : '等待解锁', start ? 'play' : 'lock', 'fGold', code(id), !start)}
    </div>`
}
function dispatch(s, id) {
  const route = shortTrip(s),
    trip = errands[route],
    post = dutyOf(s, id)
  if (!trip)
    return `<p class="fNote">三组外勤都已出发。请先接站或召回。</p>${action('trips', '查看外勤', 'route', 'fGold')}`
  return `<div class="fListItem">${portrait(id)}<span><b>${passengers[id].name} · ${trip.title}</b><small>${trip.line} · ${trip.minutes} 分钟后接站</small></span></div>
    <p class="fNote">回来后能收到《${letters[id][0]}》。${post ? '出发会暂时空出' + chassis[post.car].name + '的' + post.name + '岗，回来后可手动安排上岗。' : '外勤时不能同时在车上任职。'}</p>
    <div class="vTwin">${action('back', '先等等')}${action('sendScout', post ? '离岗并出发' : '确认出发', 'route', 'fGold')}</div>`
}
function pipePuzzle(t) {
  const lit = connected(t)
  const vectors = [
    [25, 0],
    [50, 25],
    [25, 50],
    [0, 25],
  ]
  return `<div class="vPipeGame"><div class="vPipes">
  ${t.dest
    .map((pair, i) => {
      if (!pair) return `<span>${icon('gear', 26)}</span>`
      const ports = pipePorts(t, i)
      return `<button type="button" class="${lit.includes(i) ? 'lit' : ''}" data-f="taskTap" ${code(i)}
    aria-label="管道 ${i + 1} · ${ports.map((j) => '上右下左'[j]).join('接')}，顺时针旋转">
     <svg viewBox="0 0 50 50" aria-hidden="true"><path d="M${vectors[ports[0]]} L25 25 L${vectors[ports[1]]}"/><circle cx="25" cy="25" r="6"/></svg>
    </button>`
    })
    .join('')}</div></div><small>点管节顺时针转动，连接左上入口和右下出口。</small>`
}
function signalPuzzle(t) {
  return `<div class="vNotes">${t.sequence.map((key, i) => `<span data-tone="${key}" class="${t.sent.length > i ? 'lit' : ''}">${t.sent.length > i ? icon('check', 22) : lamps[key]}</span>`).join('')}</div>
    <div class="vLamps">${lamps.map((label, j) => `<button data-tone="${j}" data-f="taskTap" ${code(j)}><i></i><b>${label}灯</b><kbd>${j + 1}</kbd></button>`).join('')}</div>
    <small role="status">${t.wrong ? '信号没对上，从第一盏灯重新来。' : '按上方从左到右的顺序点灯，或按数字 1、2、3。'}</small>`
}
function cable(t) {
  return `<div class="vAimBox">
    <div class="fRow"><b>锁扣 ${t.locks} / 2</b><strong id="vSeconds">${Math.ceil(t.limit - t.time)} 秒</strong></div>
    <div class="vAim ${inGreen(t) ? 'inside' : ''}" style="--at:${t.left * 100}%;--size:${t.width * 100}%;--pos:${t.pos * 100}%"><span></span><i></i></div>
    <small>${t.fail ? '列车驶过了会合点。重新出发，进度和物资不会损失。' : '指针进入绿色区时点抛缆或按 F，扣住两次。' + (t.misses ? ' 已错过 ' + t.misses + ' 次。' : '')}</small></div>
    <div class="vTwin">
    ${action('retryTask', t.easy ? '重置慢速' : '慢速辅助', 'timer', '', code('easy'))}
    ${t.fail ? action('retryTask', '再试一次', 'reset', 'fGold') : action('taskTap', t.playing ? '抛缆   F' : '开始计时', 'cable', 'fGold', code(0))}
    </div>`
}
function taskView(e, t) {
  return `<div class="vTask"><div class="vTaskBanner" style="${paint(e)}">
    <small>${e.place}</small><h2>${t.won ? e.outcome : e.objective}</h2></div>
    ${
      t.won
        ? `<div class="vSolved">${icon('check', 49)}${action('pageStory', '继续故事', 'arrow', 'fGold', code('solved'))}</div>`
        : t.type === 'signal'
          ? signalPuzzle(t)
          : t.type === 'pipe'
            ? pipePuzzle(t)
            : cable(t)
    }</div>`
}
function sceneView(s, m) {
  const e = episodes[m.id],
    page = readBeat(s, m.id)
  if (m.task) return taskView(e, m.task)
  const p = passengers[page.actor]
  return `<div class="vScene" style="${paint(e)}">
    <div class="vPlace"><small>${e.place}</small></div>
    <div class="vSpeaker">${portrait(p.id)}<div>
      <span class="vName">${p.name} <small>${p.job}</small></span>
      <p>${lineText(page)}</p></div></div>
    <div class="vScript">
    ${
      page.choices
        ? page.choices
            .map(({ label }, i) => action('choice', label, e.prizes[i].icon, i ? '' : 'fGold', code(i)))
            .join('')
        : page.next
          ? action('pageStory', page.next === 'task' ? e.objective : '继续', 'arrow', 'fGold', code('next'))
          : action(
              'pageStory',
              '收好纪念 · ' + e.prizes[page.ending].name,
              e.prizes[page.ending].icon,
              'fGold',
              code('finish'),
            )
    }
    </div></div>`
}
function epilogue(s, m) {
  return `<div class="vEnding" style="${paint(episodes[m.id])}">
    <small>${episodes[m.id].title} · ${m.item.code % 2 ? '结局二' : '结局一'}</small>
    <i>${icon(m.item.icon, 58)}</i><h2>${m.item.name}</h2>
    <b>${m.fresh ? '新挂件已装上列车' : '已收集这份纪念'}</b>
    <p>${m.first ? money(episodes[m.id].reward) : '本章首通奖励已领取'}</p></div>
    <div class="vTwin">${action('again', '另一种选择', 'reset')}${action('inside', '去车里看看', 'train', 'fGold')}</div>`
}
function cabinet(s) {
  return `<div class="vBookTop"><b>纪念挂件 · ${starCount(s)} / 16</b>${action('hang', '收起挂件', 'reset', 'fSmall', code(-1), s.charm === null)}</div>
  <p class="fNote">点已收集的挂件装饰车头和车内。点未收集的挂件可查看解锁故事。</p>
  <div class="vShelf">${trinkets
    .map((t) => {
      const mine = ownsTrinket(s, t.code),
        e = episodes[t.code >> 1]
      return `<button data-f="${mine ? 'hang' : 'episodeDetail'}" ${code(mine ? t.code : e.id)} aria-pressed="${t.code === s.charm}" style="${paint(e)}" class="${mine ? 'owned' : ''}">
    ${icon(t.icon, 32)}<b>${t.name}</b><small>${t.code === s.charm ? '装饰中' : mine ? '已收集' : e.title}</small></button>`
    })
    .join('')}</div>`
}
function guestList(s, room) {
  const onboard = passengers.filter((p) => s.copies[p.id])
  return `<p class="fNote">可以邀请值班的乘客轮休，原岗位效能保持不变。外勤的朋友接站后才能赴约。</p>
    <div class="vGuestList">
      <label>${icon('search', 17)}<input type="search" id="vFindGuest" aria-label="搜索乘客姓名、职业或故乡" placeholder="姓名、职业或故乡" maxlength="24" autocomplete="off"></label>
      ${action('newGuests', '未相聚', 'cup', 'fSmall', 'aria-pressed="false"')}
    </div>
    <small id="vGuestCount" role="status">共 ${onboard.length} 位 · 此处首次相聚有礼物</small>
    <div class="vGuests">${onboard
      .map(
        (
          p,
        ) => `<button data-f="favorite" ${code(p.id)} ${available(s, p.id) ? '' : 'disabled'}>${portrait(p.id)}<span><b>${p.name}</b>
    <small>${tripOf(s, p.id) ? '外勤' : visited(s, room, p.id) ? '已相聚' : dutyOf(s, p.id) ? '值班中' : '待命'}</small></span></button>`,
      )
      .join('')}</div>`
}
export function chapterBoard(f, m) {
  const s = f.s
  switch (m.kind) {
    case 'episodes':
      return ['车站故事', episodesView(s)]
    case 'episodeDetail':
      return ['车站故事', requirements(s, m.id)]
    case 'seekLetter':
      return ['外勤取信', dispatch(s, m.id)]
    case 'scene':
      return [episodes[m.id].title, sceneView(s, m)]
    case 'epilogue':
      return ['旅途留念', epilogue(s, m)]
    case 'cabinet':
      return ['沿途收藏', cabinet(s)]
    case 'inviteGuest':
      return ['邀请到' + rooms[m.room].name, guestList(s, m.room)]
  }
}
