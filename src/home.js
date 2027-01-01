import { stations, tracks } from './railNetwork.js'
import { $ } from './ui.js'
import { icon } from './icons.js'
import { gradeGuide } from './fleetCatalog.js'
import { designs } from './mementos.js'
import { specialists } from './railRescue.js'
import { Depot } from './station/depot.js'

export const info = {
  rail: {
    title: '末日列车',
    chapter: '失联车队',
    opening: '旧线回忆',
    book: '行车日志',
    intro: '循着最后的电波，把失联的队友带回曙光城。',
    resumeAt: '行驶中退出，续玩会回到本段发车前。',
    tips: [
      [
        '先编组，再出发',
        '点车身看装备，点「编组」升级或调换车厢。点「出发」沿铁路连续行驶，列车长会选路、接应和开火。想回站改装就点「到站停」。',
      ],
      [
        '追踪机械巨兽',
        '想打巨兽，就在车站点「机械天灾」。点模型能试放招式，选中巨兽后点追踪，回站点「出发」。不追踪也能照常巡航。',
      ],
      [
        '沿途救援',
        '每五程护送一轮。第 1、2、4 程接应失联小队。绿区亮起时点接应或按 F，托管时列车长也会帮忙。乔禾带回铆币，程野补盾，白榆提供双联火箭。',
      ],
      [
        '道岔和火种',
        '第 2、4 程选一条支线，效果持续至本轮结束。第 5 程可点亮火种，首领更强，铆币奖励更高。到站后去行车日志看新车票。',
      ],
      [
        '两次交锋',
        '第 3 程点一处弱点集中火力，第 5 程它会带伤再来。红色「变速」变绿时点一下或按 D，可免伤并为觉醒充能。第 5 程可直接打核心。',
      ],
      [
        '深渊挑战',
        '击败一只巨兽后，再追它到第 5 程，点「深渊」可挑战更高层数。遇到装甲封锁，等它蓄力时发射主炮，或完美闪避，趁失衡打核心。失利可再战，托管不会擅自选择。',
      ],
      [
        '车头觉醒',
        '攻击、击破部件和完美闪避都会充能。满格后点「觉醒」或按 S。想亲手选时机，进战术选「手动释放」。世界 BOSS 也能用。',
      ],
      [
        '铁路与难度',
        `点车站关卡牌或战斗左上角可自由选关。逐步增难每胜一场进一关，固定难度只走路线。「世界地图」有 ${new Set(stations.map((s) => s.realm ?? 0)).size} 个大区、${stations.length} 座车站、${tracks.length} 条线路。点选车站排好行程，开车后按 N 查看。沿途支援可选「抢修」补盾回血，或「超载」令主炮就绪，18 秒内增伤 25%。`,
      ],
      [
        '钢铁追猎',
        '普通巡航第 3 程有敌车靠近时，可迎击或避让。先拆动力车，留住物资车。打完继续赶路。也可在铁路图里点「追踪敌车」选择目标与威胁。',
      ],
      [
        '战斗操作',
        '点敌人集火，Q 或空格发射主炮，E 抢修，A 切换自动，P 暂停。并轨时按 W 开屏障，环轨按 W 加速。点击「视角」调整镜头，双指或鼠标滚轮缩放，Z 回正。',
      ],
      [
        '改装这列车',
        '一台车头最多带七节车厢。先升车头，再给战斗车厢升星扩炮位。每种炮塔只装在适配的战斗车厢，换炮保留炮位等级。辅助车厢只装功能模块。',
      ],
      [
        '联动与传奇',
        '把铁壁战车和拾荒货仓排在一起，变速时能回血。点「机械天灾」里的「联动」预览编组。首胜必得一件全列通用的传奇组件，可在「传奇」里换装。',
      ],
      [
        '同乘手记',
        '在车内赠礼、读故事、解锁专属装备。选一人支援，每程点头像或按 G 发动一次，并轨时沿用。外勤结束别忘了收信。',
      ],
      [
        '抽到新人，怎么上阵',
        '在招募结果点「推荐上阵」，或在乘务点「强度推荐」。先看每个岗位的变动，再点「一键上阵」。想保留原班人马，就用「补齐空岗」。',
      ],
      [
        '品阶和岗位怎么选',
        `单张未培养时的岗位效能为 ${gradeGuide}把擅长的 R 派去当炮手，有时比不对口的 SSR 更合适。`,
      ],
      [
        '智能值守',
        '推关失败后默认连胜 3 场再战。新档整备时用铆币升车头和炮位，预留 1,000 铆币。可在「智能值守」的战术中关闭重试，或在整备中关闭自动升级。离线仅自动走已授权的免费路线。等待应答、定向拦截敌车或到站停车时会暂停。',
      ],
      [
        '鸣钟归航',
        '点整备站「鸣钟归航」或按 H。直接用现有列车驶向旧港，初次可选初潮、自动指挥和灯塔。驻防时接到 20 人就能撤离，40 人时鸣笛再接 20 人。点暂停查看噬钟者四招的解法。',
      ],
      [
        '末日狂潮',
        '点车站「末日狂潮」或按 V 接令。五档任选，首次建议从 I 开始。路上按 V 鸣笛引怪，最多三次，胜利额外加奖。按 U 清屏或恢复。断轨巨神现身后可点部件集火。核心暴走时在 12 秒内按 Q，自动主炮开启时列车长也会帮忙。',
      ],
      [
        '世界 BOSS 与竞技场',
        '都带上站台这列车。环轨限时 60 秒，红区合拢前加速，炉心打开后开主炮。竞技场对手由本机 AI 生成，公平排位统一基础数值，巅峰赛计算养成。',
      ],
      [
        '行车日志',
        '从设置进入日志，导出完整备份、导入存档或回放旧线故事与急援。重置会清空全部进度，请先备份。',
      ],
    ],
  },
}
export function escapeText(value) {
  const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return String(value).replace(/[&<>"']/g, (c) => chars[c])
}
export function howto(id) {
  const groups = {
    0: ['初次发车', '发车', 'station'],
    4: ['沿途战斗', '战斗', 'battle'],
    10: ['整备与乘务', '整备', 'crew'],
    16: ['挑战与记录', '挑战', 'challenge'],
  }
  const index = Object.entries(groups)
    .map(
      ([key, [title, short, picture]]) =>
        `<button data-ui="chapter-${key}" aria-label="${title}" data-cover="${picture}">${short}</button>`,
    )
    .join('')
  const entries = info[id].tips.map(([t, d], i) => {
    const chapter = groups[i]
    const banner = chapter ? `<h3 data-section="${i}" data-cover="${chapter[2]}">${chapter[0]}</h3>` : ''
    return `${banner}<article><i>${String(i + 1).padStart(2, '0')}</i><div><b>${t}</b><p>${d}</p></div></article>`
  })
  return `<nav class="guideJump" aria-label="指南目录">${index}</nav><div class="tiplist" role="region" aria-label="操作说明" tabindex="0">${entries.join('')}</div>`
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
export function logPage(id, slot, notice = '', hasTrain = false, stamps = []) {
  const { value } = slot
  const win = value.lastWin
  const latest = win
    ? `<div class="winline">${icon('award', 18)}<b>${escapeText(win.title)}</b><span>共通关 ${value.wins} 次</span></div>${statsRow(win.stats)}`
    : ''
  const hasData = !!(value.run || win)
  const content =
    saveStatus(slot.message) +
    saveStatus(notice, notice === '存档已导入。') +
    `<div class="cxLedger">
      <section>
        <header class="cxHero cxSignal"><small>${icon('save', 18)} 车站档案</small><strong>行车日志</strong>
          <span>${hasData || hasTrain ? '本机进度' : '尚无存档'}</span></header>
        <p class="copy">完整备份包含列车、铁路、竞技记录和旧线回忆。换设备前请先导出。</p>
        ${slot.playable ? `<div class="dialogRow">${hasData || hasTrain ? btn('backup', '完整备份', 'exportFile') : ''}${btn('import-' + id, '导入存档', 'importFile', 'secondary')}</div>` : ''}
      </section>
      <section>
        ${collection(id, [...new Set([...stamps, ...value.marks])])}
        ${savedRun(value, slot.localOnly || slot.status === 'conflict' ? '本次进度' : '本地自动存档')}
        ${latest}
        ${slot.playable ? `<div class="dialogRow">${btn('start-' + id, value.run ? '继续旧线' : '旧线回忆', 'journal', 'secondary')}${btn('sprint', '旧版急援', 'timer', 'secondary')}</div>` : ''}
        ${slot.playable && hasData ? `<div class="dialogRow">${btn('export-' + id, '导出存档', 'exportFile', 'inline')}${value.run ? btn('new-' + id, '重开旧线', 'reset', 'inline') : ''}</div>` : ''}
      </section>
    </div>`
  const controls =
    btn('resume', '返回', 'back', 'secondary') + btn('reset-open', '重置存档', 'reset', 'inline')
  return [content, controls]
}
export function startText(slot) {
  return slot.value.run ? '继续旧线' : slot.value.lastWin ? '重走旧线' : info[slot.game].opening
}
export function home(slot, best, fleetSlot, onStart) {
  return new Depot(fleetSlot, best, startText(slot), faceLinks(false), onStart, {
    wins: slot.value.wins,
    reunion: slot.value.marks.includes('reunion'),
    rush: best,
  })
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
    <p class="rushBest">${best ? '最高 ' + best + ' 分 · ' : ''}独立计分，保留旧线存档</p>`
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
