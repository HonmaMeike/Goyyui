import { passengers } from './fleetCast.js'
import { memories, lineAt, storyGraph } from './personalLines.js'
import { greetings, replies } from './fleetGreetings.js'
import {
  assignLead,
  offerGift,
  remember,
  wear,
  promoteMember,
  recordOf,
  side,
  bond,
  gifts,
  owns,
  chapter,
  aboard,
} from './companions.js'
import { arrange } from './fleetActivities.js'
import { LiveCompanion } from './liveCompanion.js'
import { audio } from './audio.js'

function pageFor(id, tab = 0, art = false) {
  return { id, gift: memories[id].likes, tab, art, scene: null, speech: '', talk: 0, at: null }
}
function switchTo(f, index) {
  if (!owns(f.s, index)) return
  const from = f.modal
  if (from?.kind === 'cmBook') {
    Object.assign(from, pageFor(index, from.tab, from.art))
    return f.drawModal()
  }
  if (from?.kind === 'cmIndex' && f.stack.at(-2)?.kind === 'cmBook') {
    f.stack.pop()
    return switchTo(f, index)
  }
  // An entry reached through a dossier always goes back to that dossier.
  f.open('cmBook', pageFor(index))
}
export function attachJournal(f) {
  const m = f.modal
  if (m?.kind !== 'cmBook') return
  const hideArtSwitch = () => {
    f.box.querySelector('[data-f="cmArt"]')?.remove()
    f.box.querySelector('[data-f="cmExhibit"]')?.remove()
    if (m.exhibit) f.back()
  }
  if (f.fallbackArt) return hideArtSwitch()
  if (m.art) return
  const host = f.box.querySelector('.cmActor')
  if (!host) return
  try {
    f.live ??= new LiveCompanion(f.world.still)
    f.live.attach(host, m.id, f.view.eco, !!m.exhibit)
  } catch {
    // Low-memory WebViews may disallow a second GL context. Their original
    // illustration, dialogue and controls stay available.
    f.live?.destroy()
    f.live = null
    f.fallbackArt = true
    hideArtSwitch()
    host.classList.remove('painted')
    f.toast('当前设备已切换为原画')
  }
}
function say(f, line, emotion) {
  const box = f.box.querySelector('.cmChat')
  if (!box) return
  if (line) f.modal.speech = box.textContent = line
  if (!f.modal.art) f.live?.greet(emotion)
  const sparks = f.box.querySelector('.cmSparks')
  sparks.innerHTML = Array.from(
    { length: 6 },
    (_, i) =>
      `<i style="--dx:${(i % 2 === 0 ? 1 : -1) * (14 + i * 1.1)}%;--dt:${i * 0.055}s">${emotion === 'joy' ? '♥' : '✦'}</i>`,
  ).join('')
}
function save(f, message, emotion = 'joy') {
  f.mutated({ message, model: false })
  say(f, '', emotion)
}
function flip(f, scene = null, tab = f.modal.tab) {
  Object.assign(f.modal, { scene, tab, at: null, speech: '' })
  f.drawModal()
}
export function journalCommand(f, cmd, value) {
  const s = f.s,
    m = f.modal,
    n = Number(value)
  if (cmd === 'cmBook') return switchTo(f, n)
  if (cmd === 'cmIndex') return f.open('cmIndex')
  if (m?.kind !== 'cmBook' || !owns(s, m.id)) return
  const id = m.id,
    r = recordOf(s, id),
    story = memories[id]
  const branch = () => storyGraph.nodes.ask.choices[side(recordOf(s, id))]?.to
  switch (cmd) {
    case 'cmGreet': {
      const lines = [passengers[id].quote, ...replies[id], greetings[id]]
      const turn = m.talk++ % lines.length
      say(f, lines[turn], ['wave', 'joy', 'surprise'][turn % 3])
      return
    }
    case 'cmExhibit':
      if (!m.exhibit && f.live && !m.art) return f.open('cmBook', { ...pageFor(id, m.tab), exhibit: true })
      return
    case 'cmTurn':
      return f.live?.adjust(value)
    case 'cmSnapshot':
      try {
        if (f.live?.photograph(passengers[id].name)) return
      } catch {}
      return f.toast('图片未生成，请稍后重试')
    case 'cmArt':
      m.art = !m.art
      return f.drawModal(true)
    case 'cmStep': {
      const group = passengers.filter((p) => s.copies[p.id])
      return switchTo(f, group[(group.findIndex((p) => p.id === id) + n + group.length) % group.length].id)
    }
    case 'cmTab':
      if ([0, 1, 2].includes(n)) flip(f, null, n)
      return
    case 'cmGift':
      if (!gifts[n]) return
      m.gift = n
      f.drawModal(true)
      if (n === story.likes) say(f, '是' + gifts[n][0] + '！你也喜欢这个吗？', 'surprise')
      return
    case 'cmGive': {
      const gift = offerGift(s, id, m.gift)
      if (!gift) return
      m.speech = gift.favourite
        ? '正是我一直想要的' + gifts[m.gift][0] + '！谢谢你，列车长。'
        : '谢谢你，这份心意我收下了！'
      return save(f, '好感 +' + gift.points + (gift.price ? '　铆币 −' + gift.price : '　首次赠礼'))
    }
    case 'cmPromote':
      if (promoteMember(s, id)) {
        m.speech = passengers[id].quote
        save(f, '突破成功 · 已解锁新被动')
      }
      return
    case 'cmRead': {
      const next = r.story && chapter(r) === 1 && bond(s, id) >= 20 && aboard(s, id)
      if (!r.story && (bond(s, id) < 5 || !aboard(s, id))) return
      // The first reply can be revisited before reading its continuation.
      return flip(f, next ? branch() : storyGraph.start)
    }
    case 'cmPage':
      if (m.scene === storyGraph.start && branch() && value === branch()) return flip(f, value)
      return
    case 'cmChoice':
      if (m.scene !== storyGraph.start || r.story || !remember(s, id, n)) return
      m.scene = branch()
      m.speech = '这件' + story.item + '，我会好好保管的。'
      return save(f, '解锁支援 · ' + story.call)
    case 'cmCoda':
      if (!r.story || m.scene !== branch()) return
      if (chapter(r) === 2) return flip(f, lineAt(id, m.scene).next)
      if (!remember(s, id, 2)) return
      m.scene = lineAt(id, m.scene).next
      m.speech = '还记得我们那天说的话吗？'
      return save(f, '故事已珍藏 · ' + story.item + ' 增强')
    case 'cmWear':
      if (wear(s, id, !r.worn)) save(f, (r.worn ? '已卸下 · ' : '已装备 · ') + story.item, 'wave')
      return
    case 'cmVisit':
      if (!arrange(s, n, id)) return
      f.room = n
      f.guest = id
      f.go('cabin')
      f.savePoint()
      f.world.cabin?.greet(id)
      return
    case 'cmLead': {
      const current = s.home.lead === id
      if (!assignLead(s, current ? null : id)) return
      m.speech = current ? '我去餐车等你们回来。' : story.call
      return save(f, current ? '已撤下支援' : passengers[id].name + ' · 出任支援', 'wave')
    }
    case 'cmAuto':
      s.home.auto = !s.home.auto
      f.savePoint()
      f.drawModal(true)
      audio.fx('cog')
      return
  }
}
export function journalKey(f, e, code) {
  if (f.modal?.kind !== 'cmBook') return false
  if (e.repeat) return true
  if (e.altKey || e.ctrlKey || e.metaKey) return false
  if (f.modal.exhibit) {
    const controls = {
      KeyC: 'compare',
      KeyA: 'left',
      KeyD: 'right',
      KeyR: 'reset',
      Equal: 'in',
      Minus: 'out',
      NumpadAdd: 'in',
      NumpadSubtract: 'out',
    }
    if (Object.hasOwn(controls, code)) {
      e.preventDefault()
      f.live?.adjust(controls[code])
      return true
    }
    if (code !== 'ArrowLeft' && code !== 'ArrowRight') return true
  }
  if (code === 'ArrowLeft' || code === 'ArrowRight') {
    e.preventDefault()
    journalCommand(f, 'cmStep', code === 'ArrowLeft' ? -1 : 1)
  } else if (/^Digit[12]$/.test(code) && f.modal.scene === storyGraph.start) {
    e.preventDefault()
    journalCommand(f, 'cmChoice', Number(code.at(-1)) - 1)
  } else if (!f.modal.scene && /^Digit[123]$/.test(code)) {
    e.preventDefault()
    journalCommand(f, 'cmTab', Number(code.at(-1)) - 1)
  }
  return true
}
