import { Coach } from './coach.js'
import { syllabus } from './lessons.js'
import { recoverReset } from './resetProgress.js'
import { startLivery } from './livery.js'
import { resetDialog } from './resetUI.js'
import { consolePages, stationConsole } from './railConsole.js'
import { editUpgrade, upgradePage, upgradeMarkup, upgradedText } from './quickUpgradeUI.js'
import { activePlacement, hasLedger, adState } from './gameRewards.js'
import { writable } from './fleetSupply.js'
import { lineMarks } from './line.js'
import { BellRescue } from './bell/controller.js'
import { bellSummary } from './bell/catalog.js'
import { Endurance } from './infinity/controller.js'
import { Arena } from './arena/controller.js'
import { Rail } from './rail.js'
import { TrainCamera } from './trainCamera.js'
import { softwareRendering } from './scene.js'
import { Fleet } from './fleet.js'
import { enterYard } from './revivalUI.js'
import { railMap } from './fleetNetwork.js'
import { finishedNotes, finishes } from './dormPlan.js'
import { stations, visited } from './railNetwork.js'
import { FleetSlot } from './fleetSave.js'
import { $, tools, choices, notice } from './ui.js'
import {
  info,
  home,
  btn,
  howto,
  statsRow,
  logPage,
  savedRun,
  saveStatus,
  escapeText,
  collection,
  inspectMark,
  sprintBrief,
  sprintSummary,
  photoButton,
} from './home.js'
import { awardsFor } from './mementos.js'
import { backupFile, stationBackup, restoreBackup, recoverBackup, MAX_BACKUP_SIZE } from './campaign.js'
import { SaveSlot, downloadSave, browserStorage, MAX_SAVE_SIZE, resetJournal } from './saves.js'
import { completeTeam } from './railRescue.js'
import { showPortrait } from './railRadio.js'
import { RushRecords } from './railRush.js'
import { themeFor } from './soundtrack.js'
import { Inspection, inspectionMarkup } from './inspection.js'
import { travelSpeed } from './railSound.js'
import { musicDesk, playTrack, reflectMusic, wireMixer } from './musicDesk.js'
import { audio } from './audio.js'
import { device, chooseFile, saveImage, controlCode } from './device.js'
import { bootUpdates, updatePanel, updateAction } from './gameUpdates.js'
import { updateSaves } from './updateSaves.js'

const gameId = 'rail',
  homeTitle = document.title
// Never autosave over a partially restored journal if the device is
// still unable to write. The next launch can retry the original recovery.
const storage = browserStorage()
const progressStorage = recoverReset(storage) ? storage : null
const rushRecords = new RushRecords(progressStorage)
const fleetSlot = new FleetSlot(progressStorage)
let controls
let resetting
let inspection
let returnToMix = false
let depot
function showHome() {
  depot?.destroy()
  depot = home(slotData, rushRecords.read(), fleetSlot, (mode) =>
    launch(gameId, null, false, mode === 'infinity' || mode === 'bell' ? mode : true, false, 'depart'),
  )
  coach.station(depot)
}
const slotData = new SaveSlot(gameId, (data) => Rail.validSave(data), progressStorage)
recoverBackup(slotData, fleetSlot)
let current = null
let quickPage = null
let panel = '',
  panelId,
  onChoice,
  pendingSave,
  opener,
  waiting = false
let completed = false,
  captureFailed = false,
  nextSave = 0
const keys = new Set(),
  pointers = new Map()
const game = $('#game')
const album = $('#album')
const gallery = $('#portraitGallery')
const photo = $('#album img')
const coach = new Coach(fleetSlot, () => ({
  depot, current, blocked: !!panel || gallery.open || album.open || camera.free,
}), () => {
  if (depot && !panel)
    modal(gameId, '汐月的乘车手册', '选择实操课程', syllabus(), btn('resume', '返回车站', 'back'), 'lessons')
})
const homeLabel = () => '返回主菜单'
const playing = () => !!current && !panel && !current.rewards?.locked
const camera = new TrainCamera(game, () => (playing() ? current : null))
const storeKey = 'goyyui.rail.sound'

function blurKeys() {
  camera.release()
  keys.clear()
  pointers.clear()
  current?.release()
}
function capture() {
  if (!current || completed) return
  const slot = slotData
  const point = current.savePoint()
  if (point) captureFailed = !slot.save(point)
}

function modal(id, tag, title, content, buttons, kind) {
  if (!panel) opener = document.activeElement
  blurKeys()
  panel = kind
  panelId = id
  if (coach.layer.isConnected) coach.hide()
  $('#veil').className = id + (consolePages.has(kind) ? ' cxSheet' : '')
  $('#veil').dataset.panel = kind
  const sheet = $('#sheet')
  sheet.innerHTML = `<div class="eyebrow">${escapeText(tag)}</div><h2 id="panelTitle">${escapeText(title)}</h2>${content}${buttons ? `<div class="dialogBtns">${buttons}</div>` : ''}`
  const thumbnail = sheet.querySelector('.winning img')
  if (thumbnail) thumbnail.src = photo.dataset.src
  $('#veil').hidden = false
  sheet.scrollTop = 0
  game.inert = true
  $('#library').inert = true
  const focus = sheet.querySelector('.option, .mixLevels input, .cxLedger button, .dialogBtns button')
  focus?.focus({ preventScroll: true })
}
function close() {
  resetting = null
  controls = null
  if (inspection) {
    inspection.destroy()
    inspection = null
  }
  if (panel === 'mix') audio.preview = ''
  panel = ''
  quickPage = null
  panelId = null
  onChoice = undefined
  pendingSave = null
  $('#veil').hidden = true
  game.inert = false
  $('#library').inert = false
  $('#sheet').replaceChildren()
  blurKeys()
  if (!current && opener) {
    // Tools rebuild after toggling. Find the same action in the new toolbar.
    const trigger = opener.isConnected
      ? opener
      : [...document.querySelectorAll('#library [data-ui]')].find((b) => b.dataset.ui === opener.dataset.ui)
    trigger?.focus({ preventScroll: true })
  }
  opener = null
}
function resetStage() {
  close()
  camera.free = false
  current?.destroy()
  current = null
  for (const s of ['#stage', '#hud', '#numbers', '#marks']) $(s).replaceChildren()
  $('#notice').className = ''
  $('#harm').className = ''
  $('#hud').hidden = false
  $('#numbers').hidden = false
  $('#marks').hidden = false
  $('#marks').inert = false
  completed = captureFailed = false
  nextSave = 0
}
function menu() {
  const lastId = current?.id,
    stationDoor =
      current?.stationDoor === 'network' && current?.yardEntrance ? 'works' : current?.stationDoor,
    selected = stationDoor === 'garage' && current?.car,
    wasFleet = !!current?.fleet,
    wasArena = !!current?.arena,
    wasRush = !!current?.rush
  capture()
  resetStage()
  camera.reset()
  game.hidden = true
  $('#library').hidden = false
  showHome()
  audio.mode('library')
  document.title = homeTitle
  if (selected) {
    const car = depot.s.cars.findIndex((c) => c.id === selected)
    if (car >= 0) depot.choose(car)
    depot.act('work')
    depot.drawer.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })
  } else if (stationDoor) $('[data-ui="' + stationDoor + '"]')?.focus({ preventScroll: true })
  else if (wasArena) $('[data-ui="arena"]')?.focus({ preventScroll: true })
  else if (wasFleet) $('[data-ui="fleet"]')?.focus({ preventScroll: true })
  else if (wasRush) $('[data-ui="sprint"]')?.focus({ preventScroll: true })
  else if (lastId) $('[data-ui="fleet"]')?.focus({ preventScroll: true })
}
const host = {
  keys,
  camera,
  get paused() {
    return !!panel
  },
  choose(tag, title, options, cb) {
    modal(current.id, tag, title, choices(options), '', 'choice')
    onChoice = cb
    capture()
  },
  rushOutcome(report) {
    completed = true
    const fresh = rushRecords.record(report)
    audio.fx(report.survived ? 'win' : 'lose')
    modal(
      gameId,
      '雷鸣海峡 / 60 秒急援',
      report.survived ? '抵达海岸电台' : '急援中断',
      sprintSummary(report, rushRecords, fresh),
      btn('rush', '再来一次', 'reset') + btn('menu', homeLabel(), 'home', 'inline'),
      'rushOver',
    )
  },
  outcome(won, tag, summary, stats, checkpoint = false) {
    const id = current.id
    let gained = ''
    if (won) {
      completed = true
      const awards = awardsFor(id, current.state)
      const fresh = awards.filter((k) => !slotData.value.marks.includes(k))
      captureFailed = !slotData.clearRun(tag, stats, awards)
      if (!captureFailed) gained = collection(id, slotData.value.marks, fresh)
    } else capture()
    audio.fx(won ? 'win' : 'lose')
    modal(
      id,
      info[id].title,
      tag,
      (won && completeTeam(current.state) ? photoButton(true) : '') +
        `<p class="copy">${escapeText(summary)}</p>${statsRow(stats)}` +
        gained +
        saveStatus(captureFailed ? '进度写入失败，已保留原存档。' : slotData.message),
      (checkpoint ? btn('retry', '从本段重试', 'reset') : '') +
        (!won && activePlacement('defeat') && writable(fleetSlot) && !captureFailed
          ? btn('relief', '战后补给', 'chest', 'secondary')
          : '') +
        btn('fleet', '回到巡航', 'train', won ? 'primary' : 'secondary') +
        btn('restart', won ? '再玩一局' : '重新开始', 'reset', 'secondary') +
        btn('menu', homeLabel(), 'home', 'inline'),
      'over',
    )
  },
}

function pause() {
  if (!current || panel || current.victory !== undefined) return
  if (current.fleet) return
  capture()
  const id = current.id,
    slot = slotData
  if (current.rush) {
    modal(
      id,
      '雷鸣海峡 / 60 秒急援',
      '暂停中',
      `<p class="copy">${escapeText(current.objective())}</p><p class="rushBest">${current.rush.score(current.state)} 分 · 本次急援不写入旧线</p>`,
      btn('resume', '继续急援') +
        btn('help-' + id, '操作指南', 'pad', 'secondary') +
        `<div class="dialogRow">${btn('again', '重新挑战', 'reset', 'secondary')}${btn('menu', homeLabel(), 'home', 'secondary')}</div>`,
      'pause',
    )
    return
  }
  const issue = captureFailed ? '进度写入失败，已保留原存档。' : slot.message
  modal(
    id,
    info[id].title,
    '暂停中',
    `<p class="copy">${escapeText(current.objective())}</p>` +
      saveStatus(issue) +
      (slot.value.run
        ? `<div class="pauseSave"><span>${slot.localOnly || slot.status === 'conflict' ? '当前进度' : '自动存档'} · ${escapeText(slot.value.run.label)}</span>${btn('export-' + id, '导出', 'exportFile', 'inline')}</div>`
        : ''),
    btn('resume', '继续游戏') +
      btn('help-' + id, '操作指南', 'pad', 'secondary') +
      `<div class="dialogRow">${btn('confirm', '重新开始', 'reset', 'secondary')}${btn('menu', homeLabel(), 'home', 'secondary')}</div>`,
    'pause',
  )
}
function graphicsError(id) {
  modal(
    id,
    '末日列车',
    '无法启动 3D 场景',
    '<p class="copy">请开启硬件加速，使用支持 WebGL 2 的新版浏览器或更新系统 WebView 后重新打开游戏。车站仍可管理编组、调整设置和备份存档。</p>',
    btn(depot ? 'resume' : 'menu', controls ? '返回设置' : '返回车站', 'back') +
      (depot ? btn('log-' + id, '备份与导出', 'exportFile', 'secondary') : ''),
    'error',
  )
}
function launch(id, checkpoint, rushMode = false, fleetMode = false, fromStation = false, route = '') {
  if (waiting || id !== gameId) return
  // A shortcut can beat the first station frame. Reuse the renderer's
  // cached check before dropping the only view with a static fallback.
  if (depot && !depot.world && !depot.failed) {
    try {
      softwareRendering()
    } catch {
      depot.fallback()
    }
  }
  if (depot?.failed) {
    depot.sync()
    return graphicsError(id)
  }
  waiting = true
  depot?.destroy()
  depot = null
  resetStage()
  $('#library').hidden = true
  game.className = fleetMode === 'arena' ? 'arena' : fleetMode ? 'fleet fTheme' : rushMode ? id + ' rush' : id
  game.hidden = false
  document.title = `${info[id].title} · ${fleetMode ? '列车巡航' : rushMode ? '60 秒急援' : info[id].chapter}`
  audio.mode(id)
  try {
    if (!rushMode && !fleetSlot.localOnly && !fleetSlot.protected && fleetSlot.status !== 'conflict')
      fleetSlot.load()
    if (fleetMode === 'bell') {
      document.title = '末日列车 · 鸣钟归航'
      game.classList.add('homecoming')
      current = new BellRescue(fleetSlot, { menu, camera, resumeClock: () => { previous = performance.now() } })
    } else if (fleetMode === 'infinity') {
      document.title = '末日列车 · 命运岔道'
      game.classList.add('endurance')
      current = new Endurance(fleetSlot, { menu, camera, resumeClock: () => { previous = performance.now() } })
    } else if (fleetMode === 'arena') {
      document.title = '末日列车 · 熔炉竞技场'
      current = new Arena(fleetSlot, {
        menu,
        route,
        garage: (mode, id) => {
          capture()
          launch(gameId, null, false, true, false, mode)
          if (current?.fleet && !current.slot.message) {
            current.stationDoor = 'arena'
            current.car = id
            current.go('garage')
          }
        },
        sound: () => ui('sound'),
        resumeClock: () => {
          previous = performance.now()
        },
      })
    } else if (fleetMode) {
      current = new Fleet(fleetSlot, {
        menu,
        camera,
        departure: route === 'depart',
        archive: slotData.value,
        fromStation,
        takeTrain: () => {
          menu()
          depot?.depart()
        },
        returnGarage: () => {
          capture()
          launch(gameId, null, false, 'arena', false, route)
        },
        resumeClock: () => {
          previous = performance.now()
        },
        storyStage: (slotData.value.run?.data.state.stage ?? 0) + 1,
        sound: () => ui('sound'),
        updates: () => ui('updates'),
        full: () => ui('full'),
        story: () => {
          if (!slotData.playable || slotData.status === 'bad') menu()
          ui('start-' + gameId)
        },
        sprint: () => {
          menu()
          ui('sprint')
        },
        records: {
          wins: slotData.value.wins,
          reunion: slotData.value.marks.includes('reunion'),
          rush: rushRecords.read(),
        },
      })
    } else {
      const fleet = rushMode ? null : fleetSlot.snapshot()
      // Start the passive income clock even when the first trip is a story
      // mission. Only Fleet settles it, so loading a station never pays twice.
      if (fleet && !fleetSlot.value.run && !fleetSlot.protected) fleetSlot.persist(fleet)
      current = new Rail(host, checkpoint, rushMode, fleet)
    }
    current.resize()
    camera.refresh()
    current.draw(0)
    if (!panel) document.activeElement?.blur()
    capture()
  } catch (error) {
    console.error(error)
    current?.destroy()
    current = null
    graphicsError(id)
  } finally {
    waiting = false
    previous = performance.now()
  }
}
function book(id, message) {
  pendingSave = null
  const [content, buttons] = logPage(
    id,
    slotData,
    message,
    !!fleetSlot.value.run || !!rushRecords.read(),
    lineMarks(fleetSlot.snapshot()),
  )
  modal(id, info[id].title, info[id].book, content, buttons, 'log')
}
function confirmNew(id, fromGame) {
  modal(
    id,
    info[id].title,
    '重新开始？',
    '<p class="copy">新局会替换这款游戏的当前进度，通关记录保留。</p>',
    btn(fromGame ? 'back' : 'log-' + id, '取消', 'back', 'secondary') +
      btn(fromGame ? 'restart' : 'fresh-' + id, '重新开始', 'reset'),
    fromGame ? 'confirm' : 'new',
  )
}
const invalidMessages = {
  bad: '无法读取这个文件。请选择本游戏导出的 JSON 存档。',
  different: '存档属于另一款游戏，请检查文件名。',
  newer: '存档来自更新版本，请用新版游戏导入。',
}
$('#importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  const id = panelId
  if (!file || panel !== 'log') return
  if (file.size > MAX_BACKUP_SIZE) return book(id, invalidMessages.bad)
  let raw
  try {
    raw = await file.text()
  } catch {
    if (panel === 'log' && panelId === id) book(id, invalidMessages.bad)
    return
  }
  if (panel !== 'log' || id !== panelId) return
  const bundle = stationBackup(raw, slotData, fleetSlot)
  if (bundle.value) {
    const { story, fleet, best } = bundle.value,
      profile = fleet?.run?.data
    pendingSave = bundle.raw
    return modal(
      id,
      info[id].title,
      bundle.trainOnly ? '仅恢复列车？' : '恢复完整备份？',
      (story
        ? savedRun(story, '旧线 · 通关 ' + story.wins + ' 次') +
          (!story.run ? `<p class="copy">旧线已通关 ${story.wins} 次，当前没有进行中的旅程。</p>` : '')
        : bundle.trainOnly
          ? ''
          : '<p class="copy">不改变本机旧线</p>') +
        (profile
          ? savedRun(
              fleet,
              '巡航 · 追猎已击破 ' +
                profile.hunt.records.filter((r) => r.level).length +
                ' 列敌车 · ' +
                stations[profile.network.at].name +
                ' ' +
                visited(profile) +
                '/' +
                stations.length +
                ' 站 · 珍藏 ' +
                finishedNotes(profile) +
                ' 篇 · 宿舍 ' +
                finishes[profile.home.room.finish][0] +
                (bellSummary(profile) ? ' · 旧港' + bellSummary(profile) : ''),
            )
          : '<p class="copy">不改变本机巡航和追猎</p>') +
        (bundle.trainOnly
          ? '<p class="copy">仅替换本机列车及其乘客、物资、铁路行程、竞技与值守记录。旧线回忆和急援最高分保留。资源无法合并，请先备份本机进度。</p>'
          : `<p class="copy">急援最高分 ${best}，保留较高纪录。确认后将替换备份中包含的进度，无法合并资源。请先备份本机进度。</p>`),
      btn('log-' + id, '取消', 'back', 'secondary') + btn('restore-' + id, '确认恢复', 'importFile'),
      'import',
    )
  }
  if (bundle.problem !== 'different') return book(id, invalidMessages[bundle.problem])
  if (file.size > MAX_SAVE_SIZE) return book(id, invalidMessages.bad)
  const { value, problem } = slotData.parse(raw)
  if (problem) return book(id, invalidMessages[problem])
  pendingSave = raw
  modal(
    id,
    info[id].title,
    '导入存档？',
    savedRun(value, '文件中的进度') +
      `<p class="copy">通关 ${value.wins} 次。导入将替换这款游戏的本地进度和通关记录。</p>`,
    btn('log-' + id, '取消', 'back', 'secondary') + btn('accept-' + id, '确认导入', 'importFile'),
    'import',
  )
})

function beginReset() {
  const train = current?.modal?.kind === 'settings'
  const parent = panel
  if (!train && parent !== 'settings' && parent !== 'log') return
  const top = $('#sheet').scrollTop
  if (train) current.hideSettings()
  else if (parent === 'settings') controls.remember()
  const cancel = () => {
    resetting = null
    if (train) {
      close()
      current.restoreSettings()
    } else if (parent === 'settings') controls.back()
    else {
      book(gameId)
      $('#sheet').scrollTop = top
      $('#sheet [data-ui="reset-open"]').focus({ preventScroll: true })
    }
  }
  const done = () => {
    // Leave the old train without letting menu capture or destroy write
    // its checkpoint back into the freshly emptied slots.
    if (train) {
      current.closed = true
      current.stationDoor = ''
    }
    menu()
    depot.notify('存档已重置，欢迎回到中央车站')
    $('[data-ui="settings"]')?.focus({ preventScroll: true })
  }
  resetting = resetDialog(modal, slotData, fleetSlot, rushRecords, cancel, done)
}

function ui(action) {
  audio.unlock()
  if (action !== 'sound' && !action.startsWith('console-')) audio.fx('tap')
  const [a, id] = action.split('-')
  if (depot?.leaving && action !== 'st-skip') return
  switch (a) {
    case 'reset':
      if (id === 'open') return beginReset()
      if (panel === 'reset') return resetting?.(id)
      return
    case 'settings':
      if (depot && !panel) controls = stationConsole(() => depot, modal)
      return
    case 'console':
      if (!controls || !['settings', 'pilot', 'notice'].includes(panel)) return
      if (!['sound', 'close', 'back', 'full', 'log', 'help', 'updates'].includes(id)) audio.fx('tap')
      if (id === 'exit') return close()
      return controls.command(id, action.split('-').slice(2).join('-'), ui)
    case 'rapid': {
      if (!depot || depot.slot.message || (panel && panel !== 'rapid')) return
      if (!id) {
        if (panel || depot.settleForEdit()) return
        quickPage = upgradePage(depot.s, 'all', depot.car.id)
        if (depot.car.id !== 'engine') quickPage.target = 'car'
      } else {
        if (panel !== 'rapid' || !quickPage) return
        if (id === 'cancel') return close()
        if (id === 'apply' && depot.settleForEdit()) return close()
        if (editUpgrade(depot.s, quickPage, id)) {
          const message = upgradedText(quickPage.order)
          close()
          audio.fx('reforge')
          depot.persist(message, true)
          return
        }
      }
      modal(gameId, '列车编组', '一键升级', upgradeMarkup(depot.s, quickPage, true), '', 'rapid')
      $('#sheet .quScope [aria-pressed=true], #sheet .quLocal [aria-pressed=true]')?.focus({
        preventScroll: true,
      })
      return
    }
    case 'showroom': {
      if (panel && panel !== 'mix') return
      returnToMix = panel === 'mix'
      audio.preview = ''
      modal(gameId, 'HonmaMeike Studio', '列车检阅', inspectionMarkup(), '', 'inspection')
      const head = (current?.s || depot?.s)?.arena?.owned?.head
      const beast = /^giant[0-5]$/.test(id) ? Number(id.at(-1)) : null
      inspection = new Inspection($('.in-room'), returnToMix ? null : depot?.car?.id, head, beast)
      $('.in-room [data-ui="unview"]').focus({ preventScroll: true })
      break
    }
    case 'unview': {
      if (panel !== 'inspection') return
      const parent = controls
      close()
      if (returnToMix) {
        controls = parent
        ui('mix')
      }
      break
    }
    case 'mix':
      if ((panel && panel !== 'settings') || (current?.arena && current.phase === 'run')) return
      if (panel === 'settings') controls.remember()
      if (current?.fleet && !current.arena) current.hideSettings()
      audio.preview = themeFor(current)
      modal(
        gameId,
        'HonmaMeike Studio',
        '列车电台',
        musicDesk(),
        btn('showroom', '列车检阅', 'orbit', 'secondary') + btn('resume', '完成', 'check'),
        'mix',
      )
      reflectMusic()
      break
    case 'track':
      if (panel === 'mix') {
        if (!audio.on) ui('sound')
        playTrack(id)
      }
      break
    case 'updates':
      if ((!panel || panel === 'settings') && (!current || current.fleet)) {
        const saves = updateSaves(slotData, fleetSlot, rushRecords, (action) => {
          if (action) {
            if (current?.suspended || current?.rewards?.locked) return false
            capture()
          }
          return !captureFailed && !current?.issue && !current?.writeError
        })
        updatePanel(modal, saves)
      }
      return
    case 'update':
      if (panel === 'updates') updateAction(id)
      return
    case 'camera':
      return camera.toggle()
    case 'lens':
      return camera.cycle()
    case 'recenter':
      return camera.reset()
    case 'workshop':
    case 'sail':
      if (!current?.train || current.phase !== 'stop' || panel || current.slotsOpen) return
      capture()
      if (captureFailed) return notice('当前车站未能保存，请先检查存档')
      launch(gameId, null, false, true, a === 'workshop')
      break
    case 'relief': {
      if (
        panel !== 'over' ||
        !activePlacement('defeat') ||
        !current?.train ||
        current.victory ||
        !writable(fleetSlot)
      )
        return
      const station = current.checkpoint
      launch(gameId, null, false, true)
      if (!current?.fleet || !writable(fleetSlot)) return
      current.close()
      current.s.freight.defeat = current.s.lastAt
      current.s.freight.story = true
      current.savePoint()
      current.open('supply', { spot: 'defeat', retry: station && (() => launch(gameId, station)) })
      break
    }
    case 'st':
      if (!panel && depot) depot.act(id)
      break
    case 'crew':
    case 'garage':
    case 'supply':
    case 'range':
    case 'market': {
      if (!depot || panel) return
      const car = depot.car
      launch(gameId, null, false, true)
      if (!current?.fleet || current.slot.message) return
      current.stationDoor = a
      if (a === 'garage') current.car = car.id
      if (a === 'range') current.rangeGun = car.mounts.find((x) => x.gun)?.gun || 'burst'
      current.go(a === 'supply' ? 'draw' : a)
      break
    }
    case 'hangar':
      launch(gameId, null, false, 'arena')
      if (current?.arena) {
        if (current.a.pending) current.start()
        else current.act('hangar')
      }
      break
    case 'homeCar':
      launch(gameId, null, false, true)
      if (current?.fleet && !current.slot.message) {
        current.stationDoor = 'homeCar'
        current.go('cabin')
      }
      break
    case 'stages': {
      if (!depot || panel || depot.sheet) return
      launch(gameId, null, false, true)
      if (!current?.fleet || current.slot.message) return
      if (current.modal?.kind === 'idle') current.close()
      current.stationDoor = 'network'
      current.open('route', { stage: current.s.stage, fromDepot: true })
      break
    }
    case 'works':
    case 'network':
      launch(gameId, null, false, true)
      if (current?.fleet && !current.slot.message) {
        if (current.modal?.kind === 'idle') current.close()
        current.stationDoor = 'network'
        current.yardEntrance = a === 'works'
        if (current.yardEntrance) enterYard(current)
        else railMap(current)
      }
      break
    case 'boss':
    case 'arena':
      launch(gameId, null, false, 'arena', false, a)
      break
    case 'fleet':
      if (depot) {
        if (panel) close()
        return depot.depart()
      }
      launch(gameId, null, false, true, false, 'depart')
      break
    case 'sound':
      audio.toggle()
      try {
        browserStorage()?.setItem(storeKey, audio.on ? '1' : '0')
      } catch {
        /* A muted session still works. */
      }
      tools()
      if (panel === 'mix') reflectMusic()
      if (inspection) {
        inspection.interrupt()
        inspection.refresh()
      }
      break
    case 'full':
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {})
      else document.exitFullscreen().catch(() => {})
      break
    case 'pause':
      pause()
      break
    case 'menu':
      menu()
      break
    case 'back':
      close()
      pause()
      break
    case 'resume': {
      if (controls && panel !== 'settings') {
        if (panel === 'mix') audio.preview = ''
        pendingSave = null
        return controls.back()
      }
      const settings = (panel === 'updates' || panel === 'mix') && current?.fleet && !current.arena
      close()
      if (settings) current.restoreSettings()
      break
    }
    case 'sprint':
      modal(
        gameId,
        '计时挑战 / 雷鸣海峡',
        '60 秒急援',
        sprintBrief(rushRecords.read()),
        btn('rush', '立即发车', 'speed') + btn('resume', homeLabel(), 'back', 'inline'),
        'sprint',
      )
      break
    case 'rush':
      launch(gameId, null, true)
      break
    case 'again':
      modal(
        gameId,
        '60 秒急援',
        '重新挑战？',
        '<p class="copy">放弃当前急援分数，重新发车。</p>',
        btn('back', '继续急援', 'back', 'secondary') + btn('rush', '重新挑战', 'reset'),
        'confirm',
      )
      break
    case 'start':
      if (!slotData.playable) return book(id)
      if (slotData.status === 'bad') return confirmNew(id, false)
      launch(id, slotData.value.run?.data)
      break
    case 'log':
      book(id)
      break
    case 'portrait':
      showPortrait(Number(id))
      break
    case 'before':
    case 'after':
      showPortrait(Number(gallery.dataset.index) + (a === 'after' ? 1 : -1))
      break
    case 'fold':
      gallery.close()
      break
    case 'photo':
      if (!photo.hasAttribute('src')) photo.src = photo.dataset.src
      album.showModal()
      break
    case 'putaway':
      album.close()
      break
    case 'keepsake': {
      saveImage('末日列车-曙光城合影.webp', photo.src)
      break
    }
    case 'inspect':
      inspectMark(panelId, Number(id))
      break
    case 'import':
      chooseFile($('#importFile'))
      break
    case 'backup': {
      if (current || panel !== 'log') return
      const raw = backupFile(slotData, fleetSlot, rushRecords.read())
      if (!raw) return book(gameId, '没有可备份的有效进度。')
      return downloadSave({ game: 'rail.backup', serialize: () => raw })
    }
    case 'restore': {
      if (current || panel !== 'import' || !pendingSave) return
      const result = restoreBackup(
        pendingSave,
        slotData,
        fleetSlot,
        rushRecords,
        hasLedger && !!adState().book?.pending,
      )
      if (result === 'ok' || result === 'memory') coach.move('off')
      showHome()
      const message = {
        ok: '存档已导入。',
        memory: '已恢复到本次游戏。本机无法持久保存，请在退出前备份。',
        score: '已恢复列车和旧线，急援纪录仅暂存。',
        storage: '无法完成写入。请检查设备存储空间，再重新打开游戏。',
        conflict: '本机进度已变化或需要更新版本。请先备份当前进度，再重开游戏。',
        pending: '有一份物资待确认，请进入巡航结算后再恢复。',
      }[result]
      return book(id, message || invalidMessages[result] || invalidMessages.bad)
    }
    case 'export':
      downloadSave(slotData)
      break
    case 'accept': {
      const ok = slotData.replace(pendingSave)
      pendingSave = null
      showHome()
      book(id, ok ? '存档已导入。' : invalidMessages.bad)
      break
    }
    case 'new':
      confirmNew(id, false)
      break
    case 'fresh':
      launch(id)
      break
    case 'chapter': {
      if (panel !== 'help') return
      const list = $('#sheet .tiplist')
      const header = list?.querySelector('[data-section="' + id + '"]')
      if (!header) return
      list.scrollTop += header.getBoundingClientRect().top - list.getBoundingClientRect().top - 8
      list.focus({ preventScroll: true })
      return
    }
    case 'lesson':
      if (panel === 'lessons' && depot) {
        close()
        coach.begin(depot, id)
      }
      break
    case 'coach':
      if (panel === 'help' && depot) {
        close()
        coach.begin(depot)
      }
      break
    case 'help':
      modal(
        id,
        info[id].title,
        '操作指南',
        current?.rush ? sprintBrief(rushRecords.read()) : howto(id),
        current
          ? btn('resume', '继续游戏')
          : btn('coach', '车站实操引导', 'formation') +
              btn('fleet', '沿铁路出发', 'play', 'secondary') +
              btn('resume', controls ? '返回设置' : '返回车站', 'back', 'inline'),
        'help',
      )
      break
    case 'confirm':
      confirmNew(current.id, true)
      break
    case 'restart':
      launch(current.id)
      break
    case 'retry':
      launch(current.id, current.checkpoint)
      break
    case 'choice': {
      const cb = onChoice
      if (cb) {
        close()
        cb(Number(id))
        capture()
      }
      break
    }
  }
}

function dismiss() {
  if (panel === 'reset') return ui('reset-cancel')
  if (panel === 'rapid' || panel === 'lessons') return close()
  if (panel === 'inspection') return ui('unview')
  if (panel === 'confirm' || (panel === 'help' && current)) ui('back')
  else if (panel === 'import' || panel === 'new') ui('log-' + panelId)
  else if (
    ['pause', 'help', 'log', 'sprint', 'updates', 'mix', 'settings', 'pilot', 'notice'].includes(panel)
  )
    ui('resume')
  else if (panel === 'error') ui(depot ? 'resume' : 'menu')
}
if (device) {
  window.railSave = capture
  window.railSuspend = (at) => {
    if (current?.rewards?.locked) return
    if (current?.fleet) current.suspend(at)
    else {
      capture()
      pause()
    }
    inspection?.interrupt()
    audio.blur(true)
    blurKeys()
  }
  window.railResume = () => {
    if (document.hidden) return
    if (current?.rewards?.locked) return current.rewards.sync()
    audio.blur(false)
    if (current?.fleet) current.returned(['updates', 'mix', 'inspection', 'reset'].includes(panel))
    previous = performance.now()
  }
  window.railBack = () => {
    if (current?.rewards?.locked) return true
    if (gallery.open) gallery.close()
    else if (album.open) album.close()
    else if (panel === 'over' || panel === 'rushOver') menu()
    else if (panel === 'choice') return false
    else if (panel) dismiss()
    else if (depot) return depot.back()
    else if (camera.free && camera.active) camera.toggle()
    else if (current?.arena || current?.infinity || current?.bell) current.back()
    else if (current?.fleet) {
      if (current.modal) current.back()
      else if (current.page !== 'fight') current.returnToBattle()
      else current.open('settings')
    } else if (current?.slotsOpen) current.action('closePanel', true)
    else if (current) pause()
    else return false
    return true
  }
}

document.addEventListener('fullscreenchange', tools)
// The radio or an upgrade dialog can open under a thumb on pointerdown.
// Only activate a UI button if the same button received the press.
// Keyboard and assistive-technology clicks use detail 0 without a pointer.
let pressedButton = null
let backdropDown = false
document.addEventListener(
  'pointerdown',
  (e) => {
    backdropDown = !!panel && e.target === $('#veil')
    pressedButton = e.target.closest('[data-ui]')
  },
  true,
)
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-ui]')
  const pressed = pressedButton
  pressedButton = null
  if (button && e.detail > 0 && pressed !== button) return
  if (button && !button.disabled) return ui(button.dataset.ui)
  if (e.target === $('#veil')) {
    if (backdropDown) dismiss()
    backdropDown = false
    return
  }
  const act = e.target.closest('[data-act]')
  if (!panel && act && e.detail === 0 && !act.disabled) {
    current?.action(act.dataset.act, true)
    current?.action(act.dataset.act, false)
  }
})

let swipe
gallery.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || !e.target.closest('.portraitPrint')) return
  swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }
  gallery.setPointerCapture(e.pointerId)
})
// Don't let a fast horizontal flick start inertial scrolling. Otherwise
// Chromium swallows the next tap on the close button as a scroll stop.
gallery.addEventListener(
  'touchmove',
  (e) => {
    if (!swipe || !e.cancelable || e.touches.length !== 1) return
    const { clientX, clientY } = e.touches[0]
    if (Math.abs(clientX - swipe.x) > Math.abs(clientY - swipe.y)) e.preventDefault()
  },
  { passive: false },
)
gallery.addEventListener('pointerup', (e) => {
  if (swipe?.id !== e.pointerId) return
  const dx = e.clientX - swipe.x,
    dy = e.clientY - swipe.y
  swipe = null
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25) ui(dx < 0 ? 'after' : 'before')
})
gallery.addEventListener('lostpointercapture', () => {
  swipe = null
})

function focusNext(e, code, scope = panel ? $('#sheet') : $('#library')) {
  const buttons = [
    ...scope.querySelectorAll('button:enabled, input:enabled:not([type="hidden"]), [tabindex="0"]'),
  ].filter((button) => button.getClientRects().length && getComputedStyle(button).visibility !== 'hidden')
  const from = buttons.indexOf(document.activeElement)
  if (!buttons.length) return
  e.preventDefault()
  const dir = e.shiftKey || code === 'ArrowLeft' || code === 'ArrowUp' ? -1 : 1
  const i = from === -1 ? (dir > 0 ? 0 : buttons.length - 1) : (from + dir + buttons.length) % buttons.length
  buttons[i].focus({ preventScroll: true })
  if (panel || scope !== $('#library')) buttons[i].scrollIntoView({ block: 'nearest' })
}
window.addEventListener('keydown', (e) => {
  if (current?.rewards?.locked) return e.preventDefault()
  const k = controlCode(e)
  if (gallery.open) {
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault()
      ui(k === 'ArrowLeft' ? 'before' : 'after')
    }
    return
  }
  if (album.open || e.ctrlKey || e.metaKey || e.altKey) return
  if (inspection && !e.target.matches('input') && !(e.repeat && k === 'Space') && inspection.key(k))
    return e.preventDefault()
  if (e.target.closest('.coachLayer') && (k === 'Enter' || k === 'Space')) {
    if (e.repeat) e.preventDefault()
    return
  }
  if (camera.key(e, k)) return
  if (current?.fleet && !panel) {
    if (
      (k === 'Tab' || (k.startsWith('Arrow') && current.modal?.kind === 'settings')) &&
      current.box?.matches('.cxSheet[open]')
    )
      return focusNext(e, k, current.box)
    return current.keyboard(e, k)
  }
  if (panel === 'mix' && e.target.matches('input[type="range"]') && !['Tab', 'Escape'].includes(k)) return
  if (panel === 'help' && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(k)) {
    const list = $('#sheet .tiplist')
    if (list) {
      e.preventDefault()
      if (k === 'Home' || k === 'End') list.scrollTop = k === 'Home' ? 0 : list.scrollHeight
      else
        list.scrollBy(0, (k.endsWith('Up') ? -1 : 1) * (k.startsWith('Page') ? list.clientHeight * 0.9 : 64))
      return
    }
  }
  if (e.repeat) {
    if (k === 'Space' || k === 'Enter') e.preventDefault()
    return
  }
  if (!panel && k === 'Escape' && current?.slotsOpen) return current.action('closePanel', true)
  if (!panel && depot) {
    if (k === 'Escape' && depot.back()) return
    if (depot.leaving) {
      if (k === 'Space' || k === 'Enter') depot.finish()
      e.preventDefault()
      return
    }
    if (depot.photo && k !== 'KeyX' && k !== 'KeyZ' && k !== 'Tab' && !k.startsWith('Arrow')) return
    if (k === 'KeyH' && !depot.sheet) return depot.act('bell')
    if (depot.sheet === 'bell' && depot.bellOrder?.page === 'main' && /^Digit[1-5]$/.test(k))
      return depot.act('bellLevel' + k.at(-1))
    if (k === 'KeyV' && !depot.sheet) return depot.act('tide')
    if (depot.sheet === 'tide' && k === 'KeyI') return depot.act('tideTab4')
    if (depot.sheet === 'tide' && depot.dispatchOrder.page !== 4 && /^Digit[1-5]$/.test(k)) return depot.act('tideLevel' + k.at(-1))
    if (k === 'KeyX' && !depot.sheet && !depot.failed) return depot.act('camera')
    if (k === 'KeyZ') return depot.act('reset')
    if (k === 'BracketLeft' || k === 'BracketRight') return depot.act(k === 'BracketLeft' ? 'left' : 'right')
  }
  if (k === 'Escape' || k === 'KeyP') {
    if (!panel && current) ui('pause')
    else dismiss()
    return
  }
  if ((panel || !current) && (k === 'Tab' || k.startsWith('Arrow'))) return focusNext(e, k)
  if (panel) {
    if (onChoice && /^Digit[1-9]$/.test(k)) {
      const b = $('[data-ui="choice-' + (Number(k.at(-1)) - 1) + '"]')
      b?.click()
    }
    return
  }
  if (!current) {
    if (k === 'Digit1') ui('fleet')
    else if (k === 'Digit2') ui('fleet')
    else if (k === 'Digit3') ui('boss')
    else if (k === 'Digit6') ui('arena')
    else if (k === 'Digit5') ui('homeCar')
    else if (k === 'Digit4' || k === 'KeyN') ui('network')
    else if (k === 'KeyB') ui('works')
    else if ((k === 'Enter' || k === 'Space') && !e.target.matches('button')) {
      e.preventDefault()
      if (!depot?.sheet && !depot?.photo) ui('fleet')
    }
    return
  }
  if (e.target.matches('button') && k === 'Enter' && e.target.matches(':focus-visible')) return
  if (k === 'Space' || k === 'Enter' || k.startsWith('Arrow')) e.preventDefault()
  audio.unlock()
  keys.add(k)
  current.key(k)
})
window.addEventListener('keyup', (e) => keys.delete(controlCode(e)))

game.addEventListener('contextmenu', (e) => e.preventDefault())
game.addEventListener('pointerdown', (e) => {
  if (!playing() || current.fleet || e.target.closest('[data-ui]')) return
  const button = e.target.closest('[data-act]')
  if (button?.disabled) return
  audio.unlock()
  e.preventDefault()
  const a = button?.dataset.act || (e.target.closest('[data-stick]') ? 'stick' : 'world')
  game.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, a)
  if (a === 'world' || a === 'stick') current.pointer('start', e, a)
  else current.action(a, true)
})
function lift(e) {
  const a = pointers.get(e.pointerId)
  if (!a) return
  pointers.delete(e.pointerId)
  if (!playing()) return
  if (a === 'stick' || a === 'world') current.pointer('end', e, a)
  else if (!Array.from(pointers.values()).includes(a)) current.action(a, false)
}
game.addEventListener('pointermove', (e) => {
  if (!playing() || current.fleet || camera.free) return
  const a = pointers.get(e.pointerId)
  if (a === 'world' || a === 'stick') current.pointer('move', e, a)
  else if (!a && e.pointerType === 'mouse') current.pointer('hover', e, 'world')
})
game.addEventListener('pointerup', lift)
game.addEventListener('pointercancel', lift)
game.addEventListener('lostpointercapture', lift)
function resize() {
  camera.release()
  depot?.resize()
  current?.resize()
  if (panel) current?.draw(0)
}
window.addEventListener('resize', resize)
window.addEventListener('blur', () => {
  inspection?.interrupt()
  blurKeys()
})
window.addEventListener('pagehide', capture)
document.addEventListener('visibilitychange', () => {
  if (current?.rewards?.locked) {
    if (!document.hidden) current.rewards.sync()
    return
  }
  if (document.hidden) inspection?.interrupt()
  audio.blur(document.hidden)
  if (document.hidden) {
    if (current?.fleet) current.suspend()
    else {
      capture()
      pause()
    }
  } else if (current?.fleet) current.returned(['updates', 'mix', 'inspection', 'reset'].includes(panel))
  previous = performance.now()
})
window.addEventListener('storage', (event) => {
  if (current || panel) return
  if (event.key === resetJournal && event.newValue === null) {
    // Empty slots receive no removal event. Reload only idle saved sessions.
    if ([slotData, fleetSlot].some((slot) => slot.localOnly || slot.status === 'conflict')) return
    slotData.load()
    fleetSlot.load()
    rushRecords.load()
    showHome()
    return
  }
  if (event.newValue === null) return
  if (
    event.key === fleetSlot.key &&
    !fleetSlot.localOnly &&
    !fleetSlot.protected &&
    fleetSlot.status !== 'conflict'
  ) {
    fleetSlot.load()
    showHome()
  }
  if (event.key === slotData.key && !slotData.localOnly && slotData.status !== 'conflict') {
    slotData.load()
    showHome()
  }
})
let previous = performance.now()
function frame(t) {
  const dt = Math.min(0.125, Math.max(0, (t - previous) / 1000))
  previous = t
  depot?.frame(t, panel || gallery.open || album.open)
  const active = playing()
  const score =
    (current?.arena && current.phase === 'run') || current?.hunt || current?.boss?.kind === 'titan'
      ? 'titan'
      : current?.id
  if (!current?.rewards?.locked) {
    const arena = current?.arena && current.m
    const silence =
      current?.suspended ||
      current?.phase === 'pause' ||
      (current?.bell && current.phase === 'guide' && current.from === 'pause') ||
      panel === 'pause'
    if (inspection) inspection.frame(dt)
    else audio.motion(active && !silence ? travelSpeed(current) : 0)
    audio.tick(
      active && current.phase === 'run',
      score,
      themeFor(current),
      !!silence || !!inspection,
      arena && current.phase === 'run' ? arena.t : null,
      !!(
        arena?.forge?.remaining ||
        arena?.drive?.cast ||
        panel === 'choice' ||
        current?.battle?.drive?.cast ||
        current?.hunt?.battle?.drive?.cast
      ),
    )
  }
  if (active && !current.suspended && !(document.hidden && current.fleet)) {
    // Arrival can park the train and dispose this view mid-step. Leave
    // drawing and saving the new station to its own frame.
    const owner = current
    for (let n = dt; n > 0 && !panel && current === owner; n -= 1 / 60) owner.update(Math.min(1 / 60, n))
    if (current === owner) owner.draw(dt)
    if (current === owner && (t >= nextSave || panel)) {
      capture()
      nextSave = t + 1800
    }
  }
  coach.tick(t)
  requestAnimationFrame(frame)
}
function boot() {
  startLivery(storage)
  wireMixer($('#sheet'))
  $('#library').addEventListener('pointerdown', () => audio.unlock())
  try {
    audio.on = browserStorage()?.getItem(storeKey) !== '0'
  } catch {
    /* muted preferences are optional */
  }
  showHome()
  tools()
  bootUpdates()
  requestAnimationFrame(frame)
  requestAnimationFrame(() => $('#firstPlatform')?.remove())
  if (new URLSearchParams(location.search).has('inspect')) {
    window.inspectGame = () => ({
      panel,
      guide: coach.step,
      inspection: inspection?.snapshot(),
      depot: depot?.snapshot(),
      camera: camera.snapshot(),
      ...current?.snapshot(),
      rushBest: rushRecords.best,
      graphics: current?.view?.info(),
      saves: {
        [gameId]: {
          label: slotData.value.run?.label,
          wins: slotData.value.wins,
          marks: [...slotData.value.marks],
          issue: slotData.message,
        },
      },
      sound: audio.snapshot(),
      captureFailed,
    })
  }
}

boot()
