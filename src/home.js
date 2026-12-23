import { stations, visited } from './railNetwork.js'
import { $ } from './ui.js'
import { icon } from './icons.js'
import { designs } from './mementos.js'
import { specialists } from './railRescue.js'
import { portrait } from './fleetCards.js'

export const info = {
  rail: {
    title: '末日列车',
    chapter: '失联车队',
    opening: '主线闯关',
    book: '行车日志',
    intro: '循着最后的电波，把失联的队友带回曙光城。',
    resumeAt: '行驶中退出，续玩会回到本段发车前。',
    tips: [
      [
        '同一列车',
        '追猎、巡航和主线共用车厢、炮塔与乘客。车站点「车库」改装，再点「回主线」返回原站。车体损伤和废铁只跟随本次旅程。',
      ],
      [
        '第一门副炮',
        '车库里先把车头升到 3 级，点「免费整备」补齐空位。去「招募」抽车厢与炮塔，用同名卡升星。升级炮位后，换炮也能保留加成。',
      ],
      [
        '荒原铁路',
        '主菜单点「荒原铁路」或按 4，巡航中按 N。点地图换终点，查看逐站天气、增益和胜算。手动答复电台，或交给列车长。高风险驶向要塞或终焉可触发特别战斗。',
      ],
      [
        '钢铁追猎',
        '点敌方车厢或下方目标集火，再点一次交回列车长。先拆动力，保住物资车。Q 脉冲打断，W 屏障减伤，点己方车厢按 E 抢修。P 暂停，A 切换自动技能。',
      ],
      [
        '编排与进化',
        '在车库拖动车厢左侧把手调整顺序。击败 1、3、6 种敌车后，对应星级的炮塔可进化。每个炮位单独选路线、装组件，随时免费更换。',
      ],
      ['锈湾整备', '点「收齐补给」接上幸存者，也可按 F 依次收取。按 C 调整随行队员的临时分工。'],
      ['车站强化', '每站可用废铁加一门支援炮。1 机炮，2 霜冻，3 强化主炮，4 维修，回车发车。'],
      [
        '转动视角',
        '双指拖动旋转，捏合缩放，点「视角」可单手转动。电脑右键拖动、滚轮缩放、Z 回正。追猎按 C 换镜头，主线行车和巡航可在「视角」里切换，快捷键 H。',
      ],
      [
        '抛缆救援',
        '第 1、2、4 程有求援信号。指针进入绿区时按 F 或点抛缆，每次点亮一扣。整备时按 V 查看车队电台。',
      ],
      ['岔路抉择', '点站名或按 M 查看路线。去冰湖能增援电工，去熔炉能强化主炮。每条支线都有不同奖励。'],
      [
        '沿途火力',
        '主炮默认自动开火。点敌人追踪集火，点空地解除，长按直瞄增伤。A 切换自动，空格临时开火。点黄箱捡废铁。',
      ],
      ['冲过夜幕', 'W 提速或 Q 震荡都能避开落弹。电弧炮充满后按 E，留到铁脊巨兽蓄力时打断它。'],
      ['火种委托', '最后一站可按 R 挑战火种护送。迎战更强的巨兽，抵达曙光城，点亮万家灯火。'],
    ],
  },
}
export function escapeText(value) {
  const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return String(value).replace(/[&<>"']/g, (c) => chars[c])
}
export function howto(id) {
  return `<div class="tiplist" role="region" aria-label="操作说明" tabindex="0">${info[id].tips.map(([t, d], i) => `<article><i>${String(i + 1).padStart(2, '0')}</i><div><b>${t}</b><p>${d}</p></div></article>`).join('')}</div>`
}
export const btn = (act, label, symbol = 'play', cls = 'primary') =>
  `<button class="${cls}" data-ui="${act}">${icon(symbol, 18)}${escapeText(label)}</button>`
export function statsRow(stats) {
  return `<div class="result">${stats.map(([key, value]) => `<div><b>${escapeText(value)}</b>${escapeText(key)}</div>`).join('')}</div>`
}
export function saveStatus(message, success = false) {
  return message
    ? `<p class="saveStatus${success ? ' confirmed' : ''}" role="status">${icon(success ? 'check' : 'help', 16)}${escapeText(message)}</p>`
    : ''
}
export function savedRun(value, headline = '上次进度') {
  if (!value.run) return ''
  const when = new Date(value.at)
  const date = Number.isFinite(when.valueOf())
    ? when.toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : ''
  return `<div class="savedRun">
  <div class="stamp">${icon('save', 15)} ${headline}<time>${date}</time></div>
  <strong>${escapeText(value.run.label)}</strong><p>${escapeText(value.run.detail)}</p></div>`
}
export function photoButton(won = false) {
  return `<button data-ui="photo" class="photoButton${won ? ' winning' : ''}">${won ? '<img alt="">' : ''}<span>${icon('photo', 16)}查看合影</span></button>`
}
export function collection(id, marks, newMarks) {
  const newOnly = !!newMarks
  if (newOnly && !newMarks.length) return ''
  const badges = designs[id].filter(([k]) => !newOnly || newMarks.includes(k))
  const title = '旅途车票'
  const top = newOnly ? '新获得' + title : title
  const hint = '抵达曙光城时可获得支线、火种和重逢车票。点选车票查看条件。'
  if (newOnly)
    return `<div class="acquired">${top}${badges.map(([, sym, name]) => `<b>${icon(sym, 16)}${name}</b>`).join('')}</div>`
  return `<section class="collection">
    <div class="winline"><b>${title}</b>${marks.includes('reunion') ? photoButton() : ''}<span>${marks.length} / ${badges.length}</span></div>
    <div class="markRow">${badges.map(([k, sym, name], i) => `<button class="token ${marks.includes(k) ? 'earned' : ''}" aria-label="${name} · ${marks.includes(k) ? '已获得' : '未获得'}" data-ui="inspect-${i}" aria-pressed="false">${icon(sym, 21)}${name}</button>`).join('')}</div>
    <p id="markHint" data-hint="${hint}" aria-live="polite">${hint}</p></section>`
}
export function inspectMark(id, n) {
  const hint = $('#markHint')
  const b = $(`[data-ui="inspect-${n}"]`)
  if (!hint || !b) return
  const open = b.getAttribute('aria-pressed') !== 'true'
  for (const mark of document.querySelectorAll('.token'))
    mark.setAttribute('aria-pressed', String(open && mark === b))
  hint.textContent = open ? designs[id][n][3] : hint.dataset.hint
}
export function logPage(id, slot, notice = '', hasTrain = false) {
  const entry = info[id],
    { value } = slot
  const win = value.lastWin
  const latest = win
    ? `<div class="winline">${icon('award', 18)}<b>${escapeText(win.title)}</b><span>共通关 ${value.wins} 次</span></div>${statsRow(win.stats)}`
    : ''
  const hasData = !!(value.run || win)
  const content =
    saveStatus(slot.message) +
    saveStatus(notice, notice === '存档已导入。') +
    savedRun(value, slot.localOnly || slot.status === 'conflict' ? '本次进度' : '本地自动存档') +
    latest +
    collection(id, value.marks) +
    `<p class="copy bookTip">${entry.resumeAt}「完整备份」可把主线、巡航、追猎和急援纪录一起带走。「导入存档」可读取主线单档或完整备份。</p>`
  const controls =
    (!slot.playable
      ? ''
      : (value.run ? btn('start-' + id, '继续游戏') : btn('start-' + id, entry.opening)) +
        (hasData || hasTrain ? btn('backup', '完整备份', 'exportFile', 'secondary') : '') +
        `<div class="dialogRow">${hasData ? btn('export-' + id, '导出存档', 'exportFile', 'secondary') : ''}${btn('import-' + id, '导入存档', 'importFile', 'secondary')}</div>` +
        (value.run ? btn('new-' + id, '另开新局', 'reset', 'inline') : '')) +
    btn('resume', '返回', 'back', 'inline')
  return [content, controls]
}
export function startText(slot) {
  return slot.value.run ? '继续主线' : slot.value.lastWin ? '重走主线' : info[slot.game].opening
}
export function home(slot, best = 0, fleet) {
  const id = slot.game,
    a = info[id],
    { run, wins } = slot.value
  const label = startText(slot)
  const roster =
    fleet?.cars.flatMap((c) => [c.work, ...c.mounts.map((t) => t.op)]).filter((id) => id !== null) || []
  const faces = [...new Set([...roster, 12, 4, 1])].slice(0, 3)
  const detail = run ? escapeText(run.label) : wins ? '已通关 ' + wins + ' 次' : ''
  const status = detail
    ? `<div class="lastPlace">${icon(run ? 'save' : 'award', 16)}<span>${detail}</span></div>`
    : ''
  $('#covers').innerHTML = `<section class="cover ${id}" data-id="${id}" aria-label="${a.title}">
      <div class="art"></div><div class="motes" aria-hidden="true">${Array.from({ length: 32 }, (_, j) => `<i style="--x:${(j * 97.7) % 100}%;--y:${(j * 24.4) % 100}%;--s:${1.5 + (j % 5)}px;--d:${6 + (j % 9)}s;--w:${-j * 1.4}s"></i>`).join('')}</div>
      <div class="intro">
        <div class="genre">${icon('train', 23)}<i></i>荒原新生
          <div class="homeCast" role="group" aria-label="车队立绘">${faceLinks(false)}</div>
        </div>
        <h1>${a.title}</h1>
        <p class="pitch">穿过风雪与雷暴，让失联的车站重新亮起灯。</p>
        <div class="nwLaunch">
        <button class="huntLink nwLink" data-ui="network">${icon('route', 25)}<span><b>荒原铁路</b><small>${fleet?.network ? stations[fleet.network.at].name + ' · ' + visited(fleet) + '/8' : '八站探索 · 自由选路'}</small></span>${icon('arrow', 18)}</button>
        <button class="huntLink" data-ui="hunt">${icon('shot', 27)}<span><b>钢铁追猎</b><small>双轨列车战 · ${fleet?.hunt?.records.filter((r) => r.level).length || 0} / 6</small></span>${icon('arrow', 21)}</button>
        </div>
        <button class="fleetLink" data-ui="fleet">
        <span class="fleetLineup">${faces.map((id) => portrait(id)).join('')}</span>
        <span><b>列车巡航</b><small>${fleet ? `机车 Lv.${fleet.cars[0].lv} · 第 ${fleet.stage} 关 · ${fleet.pilot?.on ? '值守中' : '自动战斗'}` : '挂机 · 改装 · 排班'}</small></span>${icon('arrow', 25)}</button>
        <div class="calls">
          <button class="launch" data-ui="start-${id}" aria-label="${label} · ${a.title}">${icon('play', 18)}${label}</button>
          <div class="sideCalls">
            <button class="guide" data-ui="help-${id}" aria-label="${a.title}操作指南">${icon('pad', 21)}<span>操作指南</span></button>
            <button class="guide" data-ui="log-${id}" aria-label="${a.title}存档" title="${a.book}">${icon('journal', 19)}<span>存档</span></button>
          </div>
        </div>
        ${status}
      </div>
      <button class="rushLink" data-ui="sprint" aria-label="60 秒急援 · 计时挑战">
        ${icon('timer', 25)}<span><b>60 秒急援</b><small>${best ? '最高 ' + best + ' 分' : '固定列车'}</small></span>${icon('arrow', 18)}
      </button>
    </section>`
}

function faceLinks(caption) {
  return specialists
    .map(
      (
        { name, sockets },
        i,
      ) => `<button data-ui="portrait-${i}" aria-label="查看${name}立绘" aria-haspopup="dialog" title="查看${name}立绘">
    <span class="radioFace" style="--column:${i * 50}%"></span>${caption ? `<b>${name} · ${sockets.length} 扣</b>` : ''}</button>`,
    )
    .join('')
}
export function sprintBrief(best) {
  return `<div class="rushCrew">${faceLinks(true)}</div>
    <p class="copy rushDesc">守住列车 60 秒，接回三位队友。全员归队且没有失手，就能拿到 S 级评价。</p>
    <div class="rushInstructions"><p>${icon('shot', 18)}<span>使用固定列车，主炮自动开火。点敌人集火，震荡或提速拦截落弹，补给箱修复 8 点车体。</span></p>
    <p>${icon('cable', 18)}<span>指针进绿区时按 F 或点「抛缆」。救人得 1000 分，越快越高。击退敌人得 10 分，补给得 30 分。</span></p></div>
    <p class="rushBest">${best ? '最高 ' + best + ' 分 · ' : ''}独立计分，保留主线存档</p>`
}
export function sprintSummary(report, record, fresh) {
  const { survived, rank, score, count, errors, kills, boxes } = report
  const best = (record.storage ? '本机最高 ' : '本次最高 ') + record.best + ' 分'
  return `<div class="rushResult">
    <strong>${rank}</strong><div><b>${score} 分</b><span>${fresh ? '新纪录 · ' : ''}${survived ? best : '未抵达电台，本次不计纪录'}</span></div></div>
    ${statsRow([
      ['归队', count + '/3'],
      ['击退', kills],
      ['失手', errors],
    ])}
    <p class="copy">${survived ? (rank === 'S' ? '全员归队，六扣全中！海岸电台已收到你的呼叫。' : '接回三人且全程抛缆零失误，就能获得 S 级。') : '开启主炮自动开火，用震荡波清理近敌。每个补给箱能修复 8 点车体。'}</p>
    <p class="rushBest">救援 ${score - kills * 10 - boxes * 30} · 击退 ${kills * 10} · 补给 ${boxes * 30}</p>`
}
