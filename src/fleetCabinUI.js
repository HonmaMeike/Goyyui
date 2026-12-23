import { homeLine } from './companionUI.js'
import { icon } from './icons.js'
import { passengers } from './fleetCast.js'
import { chassis } from './fleetCatalog.js'
import { rooms, company, visited, unread, seatActivities, nextSeat } from './fleetActivities.js'
import { trinkets } from './fleetEpisodes.js'
import { dutyOf } from './fleetState.js'
import { portrait } from './fleetCards.js'
import { action, money, code } from './fleetPanels.js'
import { greetings, replies } from './fleetGreetings.js'

export function guestDetails(s, room, id, original = false) {
  const guest = passengers[id],
    data = rooms[room]
  const on = dutyOf(s, id),
    done = visited(s, room, id)
  return `<div class="vHelloTop">
      <button data-f="person" ${code(id)} aria-label="查看${guest.name}的档案">${portrait(id)}</button>
      <div><b>${guest.name}</b><small>${on ? chassis[on.car].name + ' · 轮休' : guest.job + ' · 待命'}</small></div>
      ${action('supply', '补给', 'chest', 'fSmall spCompact', code('cabin'))}
      ${action('inviteGuest', '邀请', 'plus', 'fSmall')}
    </div>
    <div class="cmAtHome">${homeLine(s, id)}<button data-f="swapSeat" title="换座，不影响列车岗位">${icon('switch', 16)}去${seatActivities[room][nextSeat(s, room, id)]}</button></div>
    <p aria-live="polite">${done && !original ? replies[id][room] : greetings[id]}</p>
    <div class="vGive">
      ${
        done
          ? action('chat', original ? '听听回应' : '再聊一句', data.icon, '', code(original ? 0 : 1))
          : action('hangout', data.action + ' ' + money(data.reward), data.icon, 'fGold')
      }
      ${s.mail.includes(id) ? action('letter', '来信', 'journal', '', code(id)) : action('seekLetter', '外勤', 'route', '', code(id))}
    </div>`
}
export function cabinPage(s, room, id) {
  const r = rooms[room],
    group = company(s, room),
    charm = trinkets[s.charm]
  return `<div class="vCabin" style="--local:${r.ink}">
    <div class="vCabTop">
      <div class="vRoomTabs">${rooms.map((a, i) => `<button data-f="room" ${code(i)} aria-pressed="${room === i}">${icon(a.icon, 20)}${a.name}</button>`).join('')}</div>
      <div class="vRoomLinks">${action('episodes', '车站故事', 'journal', 'fSmall' + (unread(s) ? ' fDot' : ''))}${action('cabinet', '挂件', 'star', 'fSmall')}</div>
    </div>
    <div class="vCabBay">
      <div class="vLiving">
        <div class="vRoomSign"><b>${r.title}</b><small>${r.tag}</small></div>
        <div class="fFocus vFloor" data-f="floor" aria-hidden="true"></div>
        <div class="vSeatTags">${group.map((who) => `<button data-f="visit" ${code(who)} aria-pressed="${who === id}">${passengers[who].name}</button>`).join('')}</div>
        <div class="vRoomNav">
          <button data-f="rotateCab" data-id="-1" aria-label="向左看">${icon('back', 17)}</button>
          <button data-f="zoomCab" aria-label="切换近景">${icon('search', 16)}<span>看近些</span></button>
          <button data-f="rotateCab" data-id="1" aria-label="向右看">${icon('arrow', 17)}</button>
          <button data-f="dmOpen">${icon('home', 17)}布置宿舍</button>
        </div>
      </div>
      <aside class="vMeetAside fScroll">
        <div class="vCorner"><span>${icon(r.icon, 21)} ${r.name}小聚</span><strong>${s.visits.filter((v) => v & (1 << room)).length} / ${s.copies.filter(Boolean).length}</strong></div>
        <div class="vChat" id="vMeet">${guestDetails(s, room, id)}</div>
        <div class="vMemories">
        <button data-f="mail">${icon('journal', 22)}<span>明信片<small>已收 ${s.mail.length} 封</small></span></button>
        <button data-f="cabinet">${icon(charm?.icon || 'star', 22)}<span>${charm?.name || '纪念挂件'}<small>${charm ? '装饰中' : '完成故事解锁'}</small></span></button></div>
        <button type="button" class="spEntry" data-f="supply" data-id="cabin">${icon('chest', 22)}<b>车内补给站</b>${icon('arrow', 18)}</button>
        <small class="vHostNote">点车里的人聊聊。每人在每个房间首次互动有礼物，轮休不影响本职工作。</small>
      </aside>
    </div></div>`
}
