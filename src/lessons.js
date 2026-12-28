// A lesson describes the actual control the player can use. No action here
// may spend a ticket, apply a formation, or change the active battle.
import { carPrice } from './fleetState.js'
import { chassis, compact } from './fleetCatalog.js'
import { carLimit } from './fleetProgress.js'
import { lastStop } from './fleetRoutes.js'
import { icon } from './icons.js'

export const lessons = [
  ['train', '编组与动力', '升级车头，开出第一趟车', 'train'],
  ['pulse', '沿途战斗', '主炮、抢修与自动作战', 'shot'],
  ['route', '自由选关', '看敌情、预估奖励与自动再战', 'route'],
  ['draw', '招募乘客', '认识车票，可不花券练习', 'ticket'],
  ['crew', '乘客上阵', '对比专长，安排岗位', 'cap'],
  ['gun', '编排与装炮', '战斗车厢、适配炮塔与炮位', 'gear'],
  ['map', '更多挑战', '认路、怪潮和世界首领', 'chart'],
]
export const steps = [
  'train',
  'leave',
  'pulse',
  'repair',
  'auto',
  'route',
  'draw',
  'crew',
  'gun',
  'mount',
  'map',
  'tide',
  'boss',
  'done',
  'off',
]
export const syllabus = () =>
  `<section class="coachList">${lessons
    .map(
      ([id, title, note, sym], i) =>
        `<button type="button" data-ui="lesson-${id}">${icon(sym, 24)}<span><b>${title}</b><small>${note}</small></span><em>0${i + 1}</em></button>`,
    )
    .join('')}</section>`
const base = (chapter, target, line, next, label, pose = 1) => ({ chapter, target, line, next, label, pose })
const next = (page) => `.fNav [data-f="tab"][data-id="${page}"]`
const weaponCar = (s) => s.cars.find((c) => c.mounts.length && c.id !== 'engine')
const closeSheet = '.fDialogTop [data-f="close"]'
const closeDoor = '.fHome'
const depart = '.st-controls [data-ui="fleet"]'

function engine(d, initial) {
  const s = d.s,
    car = s.cars[0]
  const canRaise = car.lv < carLimit(s, car) && s.coins >= carPrice(car)
  if (d.sheet === 'work') {
    if (d.focus !== 0)
      return base(
        0,
        '[data-ui="st-choose0"]',
        '最前面是车头。选中它，看看动力还能升多少。',
        'leave',
        '先出发',
      )
    if (!canRaise || car.lv > initial)
      return base(
        0,
        '[data-ui="st-close"]',
        car.lv > initial
          ? '动力提升啦！点「完成」回站台，带大家出发。'
          : '动力够跑一程了。点「完成」回站台，路上能赚铆币和经验。',
        'leave',
        '下一步',
        2,
      )
    return base(
      0,
      '[data-ui="st-upgrade"]',
      '花 ' + compact(carPrice(car)) + ' 铆币把车头升到 ' + (car.lv + 1) + ' 级，也能提高炮位等级上限。',
      'leave',
      '先不升级',
    )
  }
  return base(
    0,
    '.st-controls .st-work',
    '列车长，我是汐月！点「编组」，一起给车头加点动力吧。',
    'leave',
    '直接学开车',
    0,
  )
}

function depotLesson(step, d, initial) {
  if (d.sheet && d.sheet !== 'work') return
  if (step === 'train') return engine(d, initial)
  if (step === 'gun') {
    const c = weaponCar(d.s)
    if (!c)
      return base(
        5,
        '.st-controls .st-work',
        '出战队伍里需要能装炮的战斗车厢。先在车库调整编组。',
        'map',
        '下一课',
      )
    if (!d.sheet)
      return base(5, '.st-controls .st-work', '点「编组」，这次找一节能装武器的战斗车厢。', 'map', '下一课')
    if (d.car !== c)
      return base(
        5,
        '[data-car="' + d.s.cars.indexOf(c) + '"]',
        '选「' + chassis[c.id].name + '」。拖动能换位置，挨在一起的车厢还能联动。',
        'map',
        '下一课',
      )
    return base(
      5,
      '[data-ui="garage"]',
      '进车库给战斗车装炮。辅助车没有炮位，车头用专属主炮。',
      'map',
      '下一课',
    )
  }
  if (d.sheet) return base(0, '[data-ui="st-close"]', '点「完成」回到站台。', null, null)
  switch (step) {
    case 'leave':
    case 'pulse':
      return base(1, depart, '点「出发」开上铁路。炮塔会自动射击，你也能亲自指挥。', 'route', '先学选关', 2)
    case 'route':
      return base(
        2,
        '[data-ui="stages"]',
        '程数是走过的路，关卡决定敌人强度。点这里自由选关。',
        'draw',
        '下一课',
      )
    case 'draw':
      return base(
        3,
        '[data-ui="supply"]',
        '点「招募」看看谁在等车。乘客、炮塔、车厢分别抽取。',
        'crew',
        '先去上阵',
      )
    case 'crew':
      return base(4, '[data-ui="crew"]', '已有的同伴也能直接上阵。点「乘务」安排工作。', 'gun', '下一课')
    case 'map':
      return base(
        6,
        '.st-starboard [data-ui="network"]',
        '想去别的车站？在「世界地图」选终点，沿途还能接到求援。',
        'tide',
        '看怪潮',
      )
    case 'tide':
      return base(6, '.tdPin', '怪潮五档任选。建议从 I 练习，鸣笛会引来更多敌人。', 'boss', '看首领')
    case 'boss':
      return base(
        6,
        '[data-ui="boss"]',
        '世界首领打不死！环轨上限时 60 秒，伤害越高，奖励越多。',
        'done',
        '完成教学',
      )
    case 'done':
      return base(6, depart, '准备齐了！想重温哪一课，点车站的问号就能找到我。', 'off', '收好手册', 2)
  }
}

// Native dialogs sit above the WebView's regular page. Target their own controls,
// never a visually similar control behind the modal.
function dialogLesson(step, f) {
  const { modal: m, s } = f
  if (step === 'route' && m.kind === 'route') {
    const pending = s.pilot.retryIn
    const line = pending
      ? '再胜 ' + pending + ' 场就会挑战第 ' + lastStop(s) + ' 关。手动选关会取消这次重试。'
      : '输入关卡先看敌情和奖励。选「逐步增难」连胜推关，或固定难度刷资源。'
    return base(2, '#fRoute', line, 'draw', '知道了')
  }
  if (step === 'draw' && m.kind === 'results' && !f.reel) {
    if (m.seen.size < m.drawn.length)
      return base(3, '.fTicketBack', '点车票揭晓乘客。重复招到同一人会增加默契。', 'crew', '下一课')
    return base(
      3,
      '.fGatherResults [data-f="close"]',
      '上车啦！收好车票，去乘务页找个合适的岗位。',
      'crew',
      '下一课',
      2,
    )
  }
  if (step === 'crew' && m.kind === 'crewPlan') {
    if (!m.applied && m.plan.changes)
      return base(
        4,
        '[data-f="crewDeploy"]',
        '先对比全列火力与耐久。满意再点「一键上阵」，这次排班可以撤销。',
        'gun',
        '保留原班',
      )
    return base(
      4,
      closeSheet,
      m.applied ? '大家都到岗了！关闭面板，去车库看看炮塔。' : '当前排班已合适。关闭面板，去车库看看炮塔。',
      'gun',
      '下一课',
      2,
    )
  }
  if (step === 'gun' && m.kind === 'gun') {
    const upgrade = f.box.querySelector('[data-f="slotUpgrade"][data-count="1"]:not([data-pay])')
    return base(
      5,
      upgrade ? '[data-f="slotUpgrade"][data-count="1"]:not([data-pay])' : '.geSlot',
      '先升车头，再用铆币升炮位。换炮后等级保留，炮塔本身用同名卡升星。',
      'mount',
      '看安装',
    )
  }
  if (step === 'mount' && m.kind === 'gun') {
    const free = '.fGunGrid [data-f="install"]:not(:disabled)'
    return f.box.querySelector(free)
      ? base(5, free, '这门炮已获得，点它就能免费安装。换装前先看看秒伤变化。', 'map', '保留配置')
      : base(
          5,
          '.fGunGrid [data-pool="gun"]',
          '这里只列出适配的炮塔。已有炮可复用，新炮从招募获得。最后一门炮不能卸下。',
          'map',
          '知道了',
        )
  }
}

function fleetLesson(step, f) {
  const { s, page, battle: b } = f
  if (f.modal) return dialogLesson(step, f)
  if (step === 'pulse' || step === 'repair' || step === 'auto') {
    if (page !== 'fight' || !b.ride || b.tide || b.result || b.waiting || f.stopped || f.stationDoor) return
    if (step === 'pulse') {
      const ready = b.enemies.length && b.cool.pulse <= 0 && !b.mainRound
      return base(
        1,
        '[data-f="skill"][data-id="pulse"]',
        ready
          ? '现在点「主炮」！也能按空格开火，打断首领蓄力。'
          : '点敌人能集火。等主炮亮起来，再轰它们一炮！',
        'repair',
        '看抢修',
      )
    }
    if (step === 'repair')
      return base(
        1,
        '[data-f="skill"][data-id="repair"]',
        '左上是耐久。受伤后点「抢修」补回耐久，满血时不用修。',
        'auto',
        '看自动',
        2,
      )
    return base(
      1,
      '[data-f="ride"][data-id="auto"]',
      '「自动」帮你开炮、抢修和救援。「挂机」可另设离线值守。',
      'route',
      '学推关',
    )
  }
  if (step === 'route' && page === 'fight' && !b.tide && !b.result && !f.stationDoor)
    return base(
      2,
      '[data-f="chooseStage"]',
      s.pilot.retry
        ? '点左上角选关。推关失利，整备连胜 3 场再战。点「挂机」可改强化和铆币预留。'
        : '点左上角选关。想战败后自动重试，在「挂机」里开启整备后再战。',
      'draw',
      '下一课',
    )
  if (step === 'draw') {
    if (page !== 'draw')
      return base(3, next('draw'), '点「招募」。打开页面不会花掉车票。', 'crew', '先去上阵')
    if (f.main.querySelector('[data-f="recruit"]'))
      return s.tickets > 0
        ? base(
            3,
            '[data-f="recruit"][data-id="1"]',
            '点一次会用 1 张招募券。也可以留着车票，用现有伙伴练习排班。',
            'crew',
            '不花券',
          )
        : base(3, '.rrDrawButtons', '招募要用车票。现在没有券，先让车上的伙伴上阵吧。', 'crew', '去排班')
  }
  if (step === 'draw' && page === 'draw')
    return base(
      3,
      '[data-f="gearTab"][data-id="crew"]',
      '这里是装备补给。切回「乘客」就能使用招募券。',
      'crew',
      '先去上阵',
    )
  if (step === 'crew')
    return page === 'crew'
      ? base(
          4,
          '[data-f="crewPlan"]',
          '点「强度推荐」预览排班。专长对口的乘客能发挥更大的作用。',
          'gun',
          '下一课',
        )
      : base(4, next('crew'), '点「乘务」，给驾驶室、车厢和炮塔安排合适的人手。', 'gun', '下一课')
  if (step === 'gun' || step === 'mount') {
    const c = weaponCar(s)
    if (page !== 'garage' || !c)
      return base(5, next('garage'), '点「车库」。主炮归车头，只有战斗车厢能安装炮塔。', 'map', '下一课')
    if (f.car !== c.id)
      return base(
        5,
        '.fRailTabs [data-id="' + c.id + '"]',
        '选「' + chassis[c.id].name + '」查看炮位。辅助车厢不能装武器。',
        'map',
        '下一课',
      )
    return base(
      5,
      '.geHardpoint [data-f="gun"]',
      '点炮位可换炮、指派炮手。先升车头，再给战斗车厢升星扩展炮位。',
      'map',
      '下一课',
    )
  }
  if (step === 'map') {
    if (page === 'fight' && !f.stationDoor)
      return base(
        6,
        '[data-f="ride"][data-id="park"]',
        s.line.standby
          ? '已经预约停车。抵达下一站后，咱们看看其他玩法。'
          : '点「到站停」可以打完这一程再回站。想继续跑就先留在车上。',
        'off',
        '继续巡航',
        2,
      )
    return base(
      6,
      closeDoor,
      f.stationDoor
        ? '回车站看看其他挑战，列车编组和养成都能沿用。'
        : '回到巡航后，可点「到站停」回站。编组和养成都能沿用。',
      'off',
      '结束引导',
      2,
    )
  }
}
export function lesson(step, d, f, initial) {
  if (d) return depotLesson(step, d, initial)
  if (f?.fleet && !f.arena && !f.hunt && !f.reel && !f.rewards?.locked) return fleetLesson(step, f)
}
