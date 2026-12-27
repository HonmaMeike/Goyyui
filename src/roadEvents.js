import { earn, plus } from './fleetState.js'
import { freightBonus } from './freightRun.js'
import { receiveSupplies } from './fleetSupply.js'
import {
  stations,
  hasBit,
  traversed,
  isExpress,
  currentLeg,
  explored,
  moveTrain,
  journalSize,
  signalTime,
} from './railNetwork.js'

// Index zero is always a free, non-interactive response. The dispatcher
// never buys a supply pack or initiates a duel on the player's behalf.
export const signals = [
  {
    name: '红色信号弹',
    kind: '幸存者求援',
    icon: 'heart',
    story: [
      '「这里是南风号，最后一节卧铺还有人！」山坡下，尾车正在倒滑。',
      '一节失去动力的客车卡在岔道。孩子们轮流举起手电，打着同一个求救信号。',
    ],
    options: [
      ['转发坐标', '叫来接驳车，获得 12% 护盾'],
      ['牵引救援', '迎击 3 名追兵，到站获 8 星晶'],
    ],
  },
  {
    name: '蓝灯夜市',
    kind: '神秘商人',
    icon: 'shop',
    story: [
      '蓝灯亮起，一间小铺在车窗外跟上了我们。店主用扳手敲了两下价目牌。',
      '「等到下个弯我就要下车了。」披风客放下货箱，等你开口。',
    ],
    options: [
      ['交换情报', '免费获得敌情，本段炮伤 +10%'],
      ['160 铆币', '立即换取 2 个维修包'],
      ['200 铆币', '立即换取 4 份强化合金'],
    ],
  },
  {
    name: '尘封的弹药库',
    kind: '废弃军火库',
    icon: 'shot',
    story: [
      '铁门上的铅封还在，货架上只剩两排木箱。车组来得及带走一排。',
      '「注意道旁的黄漆！」炮手认出了旧军标。岔道边藏着一座补给库。',
    ],
    options: [
      ['换装弹链', '本段炮塔射速 +25%'],
      ['回收零件', '到站获 2 份强化合金'],
    ],
  },
  {
    name: '地底的绿光',
    kind: '地下实验室',
    icon: 'herb',
    story: [
      '道床下面传来水泵声。一座地下实验室仍在照料最后一批培养罐。',
      '电梯一直通向地底。控制台上的医药和破甲两个项目，只够电启动一个。',
    ],
    options: [
      ['修复凝胶', '每秒恢复 1.2% 耐久'],
      ['分析弱点', '对重甲和首领伤害 +55%'],
    ],
  },
  {
    name: '断桥之前',
    kind: '铁轨坍塌',
    icon: 'gear',
    story: [
      '前方桥墩塌了，老巡道员招手示意。旁边还有条没封死的运煤道。',
      '山石越过了防护网。维修班发现一段废轨，也许还能把桥接起来。',
    ],
    options: [
      ['转入便道', '低速通过，本段承伤 −15%'],
      ['架设便桥', '消耗 1 个维修包，到站获 1 燃料和 2 合金'],
      ['清理山石', '击退 3 名伏兵，到站获 1 维修包'],
    ],
  },
  {
    name: '风暴中继站',
    kind: '气象警报',
    icon: 'power',
    story: [
      '气象塔的接地线断开了。维修班可以把列车接入这座巨大的蓄电池。',
      '广播只剩杂音，观测员举着黄旗站在塔顶。风暴马上就要越过轨道。',
    ],
    options: [
      ['接通地线', '获得 12% 护盾，解除风雪与沙尘减益'],
      ['超载蓄能', '立刻充满脉冲，本段脉冲威力 +80%'],
    ],
  },
  {
    name: '并线警报',
    kind: '敌车伏击',
    icon: 'train',
    story: [
      '右侧复线亮起了车灯。对方悄悄拆掉站牌，等我们驶入炮口。',
      '机车后视镜里出现了陌生的旗帜。对方加足马力，准备切断前路。',
    ],
    options: [
      ['放出烟幕', '避开敌车，继续本段巡航'],
      ['并轨反击', '进入追猎，胜利后本段炮伤 +25%，到站获 2 信章'],
    ],
  },
  {
    name: '归零日轮',
    kind: '隐藏首领',
    icon: 'sun',
    story: [
      '黑塔没有报时，太阳却从地平线升起了第二次。两颗翼卫正在为它充能。',
      '尘封的警报响起。旧城上空张开一只红色的眼睛，翼卫在它身边盘旋。',
    ],
    options: [
      ['静默绕过', '不惊动日轮，按原计划通行'],
      ['迎战日轮', '两翼出现后放脉冲，第 12 秒可再放。到站获 18 星晶和 2 合金'],
    ],
  },
]
export const wardenName = signals[7].name
export const signalTitle = (leg) =>
  leg.event === 6 && leg.pick === 2 ? '伏击告捷' : signals[leg.event].options[leg.pick]?.[0]
export function canRespond(s, leg, id) {
  if (!Number.isInteger(id) || !signals[leg.event].options[id]) return false
  if (leg.event === 1 && id) return s.coins >= (id === 1 ? 160 : 200)
  if (leg.event === 4 && id === 1) return s.freight.repair > 0
  return true
}
function match(s, leg) {
  const active = currentLeg(s)
  return (
    active &&
    active.serial === leg.serial &&
    active.from === leg.from &&
    active.to === leg.to &&
    active.risk === leg.risk &&
    active.event === leg.event &&
    active.line === leg.line &&
    active.pick === leg.pick &&
    active.crew === leg.crew
  )
}
export function respond(b, id) {
  const { s, leg } = b
  if (
    !b.waiting ||
    b.result ||
    !leg ||
    leg.pick !== -1 ||
    !match(s, leg) ||
    !canRespond(s, leg, id) ||
    (leg.crew && id !== 0)
  )
    return false
  if (leg.event === 1 && id) {
    s.coins -= id === 1 ? 160 : 200
    receiveSupplies(s, id === 1 ? { repair: 2 } : { alloy: 4 })
  }
  if (leg.event === 4 && id === 1) s.freight = { ...s.freight, repair: s.freight.repair - 1 }
  leg.pick = s.network.plan.pick = id
  b.waiting = false
  activateSignal(b)
  b.notify('responded', leg)
  return true
}
export function ambushWon(b) {
  const { leg, s } = b
  if (!leg || leg.event !== 6 || leg.pick !== 1 || !match(s, leg) || b.result) return false
  leg.pick = s.network.plan.pick = 2
  return true
}
export function readSignal(b) {
  if (!b.leg || b.answered || b.time < signalTime) return
  const { leg, s } = b
  if (leg.pick >= 0) return activateSignal(b)
  b.waiting = true
  leg.pick = s.network.plan.pick = -1
  if (leg.crew || b.preview) respond(b, 0)
  else b.notify('signal', leg)
}
function activateSignal(b) {
  if (b.answered) return
  b.answered = true
  const { event, pick } = b.leg
  if (!pick && (event === 0 || event === 5)) b.shield = Math.max(b.shield, b.kit.hp * 0.12)
  if (event === 5 && pick === 1) b.cool.pulse = 0
  const extra = []
  if ((event === 0 && pick === 1) || (event === 4 && pick === 2)) {
    const kind = event === 0 ? 'swift' : 'coal'
    for (let i = 0; i < 3; i++) extra.push({ at: signalTime + i * 0.52, kind, side: i === 1 ? 1 : -1 })
  }
  if (event === 7 && pick === 1) {
    // Separate from the normal stage boss. The guards can be targeted while
    // the eye charges, and clearing them drops its shield immediately.
    b.limit += 14
    for (const wing of [-1, 1]) extra.push({ at: signalTime, kind: 'drone', side: -1, wing })
    extra.push({ at: signalTime + 0.58, kind: 'queen', side: -1, warden: true })
  }
  if (extra.length)
    b.wave = [
      ...b.wave.slice(0, b.cursor),
      ...[...b.wave.slice(b.cursor), ...extra].sort((a, c) => a.at - c.at),
    ]
}
export function favor(b, event, pick) {
  return b.answered && b.leg.event === event && b.leg.pick === pick
}
export function weatherAt(leg, time) {
  if (!leg || time < 3 || time >= 19) return 'clear'
  if (leg.pick === 0 && leg.event === 5 && time >= signalTime && ['sand', 'snow'].includes(leg.sky))
    return 'clear'
  return leg.sky
}
export function frontierPower(b, e, kind, heavy) {
  const { profile: to } = stations[b.leg.to],
    sky = weatherAt(b.leg, b.time)
  let v = 1
  if (kind === 'pulse') {
    if (to === 5) v *= 1.4
    if (sky === 'storm') v *= 1.5
    if (favor(b, 5, 1)) v *= 1.8
  } else {
    if (to === 2) v *= 1.12
    if (favor(b, 1, 0)) v *= 1.1
    if (favor(b, 6, 2)) v *= 1.25
  }
  if (to === 7 && b.focus === e.id) v *= 1.3
  if (favor(b, 3, 1) && (heavy || e.kind === 'queen')) v *= 1.55
  if (sky === 'rain' && (kind === 'gauss' || kind === 'arc')) v *= 1.35
  if (sky === 'sand' && Math.abs(e.z) > 5.5 && b.focus !== e.id && !b.kit.values.radar) v *= 0.75
  return v
}
export function frontierSpeed(b) {
  return (
    (stations[b.leg.to].profile === 1 ? 1.12 : 1) *
    (favor(b, 2, 0) ? 1.25 : 1) *
    (weatherAt(b.leg, b.time) === 'snow' ? 0.9 : 1)
  )
}
export function frontierDamage(b) {
  return (b.leg.risk ? 1.2 : 1) * (stations[b.leg.to].profile === 6 ? 0.85 : 1) * (favor(b, 4, 0) ? 0.85 : 1)
}
export function frontierRegen(b) {
  return b.kit.hp * ((stations[b.leg.to].profile === 4 ? 0.006 : 0) + (favor(b, 3, 0) ? 0.012 : 0))
}
export function roadLoot({ event, pick, first, opened, bonus }) {
  const loot = { coins: bonus }
  if (first) loot.tickets = 1
  if (opened) loot.alloy = 1
  if (event === 0 && pick === 1) loot.stars = 8
  if (event === 2 && pick === 1) loot.alloy = (loot.alloy || 0) + 2
  if (event === 4 && pick === 1) {
    loot.fuel = 1
    loot.alloy = (loot.alloy || 0) + 2
  }
  if (event === 4 && pick === 2) loot.repair = 1
  if (event === 6 && pick === 2) loot.medals = 2
  if (event === 7 && pick === 1) {
    loot.stars = 18
    loot.alloy = (loot.alloy || 0) + 2
  }
  return loot
}
export function settleLeg(s, leg, stage, coins, mail = false, freight = null) {
  if (!leg || leg.pick < 0 || !match(s, leg)) return null
  const n = s.network
  const { from, to, risk, crew, pick, event, line } = leg
  const first = !hasBit(explored(n.lines), to),
    opened = !traversed(n, line)
  const escort = isExpress(line) ? freight : null
  const extra = freightBonus(escort)
  const bonus = Math.min(
    Number.MAX_SAFE_INTEGER,
    Math.max(1, Math.floor(coins * ((risk ? 1.05 : 0.68) + (mail ? 0.25 : 0) + extra / 100))),
  )
  const row = { from, to, risk, crew, pick, stage, first, opened, bonus }
  const loot = roadLoot({ ...row, event })
  earn(s, loot)
  receiveSupplies(s, loot)
  moveTrain(n, leg)
  n.log.unshift(row)
  n.log.length = Math.min(n.log.length, journalSize)
  if (event === 0 && pick === 1) n.saved = plus(n.saved, 1)
  if (event === 6 && pick === 2) n.victories = plus(n.victories, 1)
  if (event === 7 && pick === 1) n.guards = plus(n.guards, 1)
  return {
    leg,
    row,
    loot,
    mail,
    terminus: !n.plan,
    ...(escort ? { escort: { crates: escort.crates, perfect: escort.perfect, extra } } : {}),
  }
}
