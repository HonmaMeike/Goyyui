// Art, cockpit, autopilot and the offline battle step share this order.
// The two side nodes control different attacks. Bit 0 always belongs to
// the first destructible node, bit 1 to the second. The core has no bit.
export const giants = [
  {
    id: 'strider',
    name: '裂地重装者',
    class: '桥墩伪装 · 六足攻城',
    color: 0xff9946,
    glow: 0x55eaff,
    scale: 1,
    parts: ['右肩炮', '支撑腿'],
    skills: ['断桥重炮', '裂地践踏', '熔核散射'],
    effect: ['解除右肩贯穿炮', '失衡倒地，延长破绽'],
    sight: '桥墩在移动！那是它的腿！',
    trace: '桥下传来整齐的脚步声。河面上没有一艘船。',
    break: ['列车长！看它的右肩！上次被我们轰开的缺口还在！', '它还在跛行。趁它站不稳，瞄准核心！'],
    action: ['炮口横扫全列', '脚下轨枕开裂', '从腹部喷射熔渣'],
  },
  {
    id: 'drake',
    name: '天穹龙皇',
    class: '高空俯冲 · 离子吐息',
    color: 0x4ddcff,
    glow: 0xffae50,
    scale: 1.07,
    parts: ['颚部焰喉', '右翼引擎'],
    skills: ['离子吐息', '掠地俯冲', '龙鳞飞弹'],
    effect: ['封住高热吐息', '迫降，无法再俯冲'],
    sight: '别看雷达，抬头！那片云在追我们！',
    trace: '高空有两道长长的尾迹。气温还在攀升。',
    break: ['它张嘴了！上次打掉的焰喉没能修好！', '右翼还在漏油，压低炮口，等它迫降！'],
    action: ['持续灼烧车顶', '从高空突袭车队', '跟踪弹逼近'],
  },
  {
    id: 'maw',
    name: '深渊吞轨者',
    class: '地下伏击 · 吞噬钢轨',
    color: 0xff6647,
    glow: 0xffdd70,
    scale: 1.14,
    parts: ['环形钻颚', '掘进鳍'],
    skills: ['吞轨绞杀', '潜地突袭', '矿脉喷发'],
    effect: ['钻颚无法撕裂装甲', '不能再潜地避炮'],
    sight: '前方的铁轨……一截接一截地消失了！',
    trace: '探针在轨道下三十米发现了另一列车的回声。',
    break: ['它的钻头已经卡死了，正面迎击！', '没了掘进鳍，它钻不回地底。别让它逃走！'],
    action: ['撕裂装甲并加深伤害', '潜地减伤后破土', '碎岩向外喷发'],
  },
  {
    id: 'weaver',
    name: '蜘蛛母皇',
    class: '织网缠绕 · 机械虫群',
    color: 0xe386ff,
    glow: 0x6affcb,
    scale: 1.22,
    parts: ['育巢囊', '纺丝腺'],
    skills: ['孵化潮', '缚车蛛网', '毒液飞针'],
    effect: ['停止孵化机械虫', '解除蛛网减速'],
    sight: '天桥下面挂的全是茧。别碰那些电缆！',
    trace: '整座信号塔被一根发光的细丝拉断了。',
    break: ['巢囊是空的。这次只需要对付它自己。', '纺丝腺没能复原！现在可以全速冲过去了！'],
    action: ['释放两只机械虫', '炮塔装填减慢', '腐蚀车厢外壳'],
  },
  {
    id: 'citadel',
    name: '移动要塞',
    class: '陆行舰炮 · 装甲壁垒',
    color: 0xffc44e,
    glow: 0xff5542,
    scale: 1.32,
    parts: ['三联巨炮', '护盾塔'],
    skills: ['齐射弹幕', '偏转力场', '垂直发射'],
    effect: ['拦下三轮齐射', '拆除偏转护盾'],
    sight: '那座堡垒换了一条山脊！它正朝我们开过来！',
    trace: '探照灯扫过山脊。整面山坡正在向东移动。',
    break: ['主炮塔还歪在那里，我们从它的盲区切入！', '发现缺口！上次拆掉的护盾塔没有备用件！'],
    action: ['三轮延迟炮击', '短暂大幅减伤', '火箭弹垂直落下'],
  },
  {
    id: 'arbiter',
    name: '终末审判者',
    class: '双相天体 · 轨道审判',
    color: 0xff527d,
    glow: 0x79eeff,
    scale: 1.46,
    parts: ['轨道镜', '引力环'],
    skills: ['天基裁决', '重力坍缩', '终末脉冲'],
    effect: ['切断轨道光束', '免受引力压制'],
    sight: '天上的第二轮太阳……它在校准我们的坐标！',
    trace: '正午的站台上，每个人都有两道影子。',
    break: ['光束没能聚焦！那面被打碎的镜子还在掉渣！', '引力环断着呢！让它试试主炮的滋味。'],
    action: ['连续天光打击', '延缓主炮与维修', '半血后全面过载'],
  },
]
// Timing is shared by damage, sound design and the interactive showcase.
export const strikeInterval = 0.23
export const strikeCount = (id, slot) => (slot === 0 ? [1, 4, 1, 1, 3, 3][id] : 1)
export const surprise = '等等……这座桥怎么站起来了？！'
export const awakenings = [
  ['群星贯穿', '贯穿整条战线，短时提升全列射速'],
  ['绝对防御', '展开反射壁垒，拦截伤害并反击'],
  ['万雷天罚', '多重雷击，破甲并引爆电弧'],
  ['永恒冰封', '冻住敌阵，解冻时再次碎裂'],
  ['焚天炼狱', '引爆熔球，留下持续燃烧的火海'],
  ['无尽蜂巢', '百机出巢，分批追踪存活目标'],
  ['天使降临', '光翼反击，恢复全列 30% 耐久'],
  ['星轨裁决', '标记最强敌人，召来三重轨道轰击'],
]
export const relics = [
  ['永动弹链', '炮塔连续开火逐步提速，最高 +25%', 'chain'],
  ['超载核心', '主炮连击同一目标时每次增伤 18%，最多三层', 'core'],
  ['凤凰反应炉', '首次致命伤时保住列车，恢复 30% 耐久', 'phoenix'],
  ['虚空炮管', '每 24 次炮击制造微型黑洞，牵引并伤害敌人', 'void'],
  ['时间晶体', '完美闪避或打断后，主炮和抢修冷却缩短 4 秒', 'clock'],
  ['猎杀芯片', '炮塔优先追猎首领，对首领与弱点增伤 24%', 'hunt'],
]
export const legTitles = ['异常信号', '备战道岔', '断肢追击', '穿越封锁', '决战核心']
export const castStyles = ['手动释放', '首领优先', '充满即放']
export const aimStyles = ['拆除武器', '限制行动', '直击核心']
export const giantTotal = (s) => s.tempest.wins.reduce((a, b) => a + b, 0)
export const artifact = (s) => relics[s.tempest?.socket]?.[2]
// A locked hull cannot take damage. The crew keeps its manual focus,
// covers the flanks and reacquires the giant when the plate opens.
export const sealed = (b) => !!(b.siege?.e.hp > 0 && (b.siege.locked || b.siege.intro > 0))
export const fireLine = (b) => (sealed(b) ? b.enemies.filter((e) => e !== b.siege.e) : b.enemies)
export const currentGiant = (s) => giants[s.tempest?.quarry]
export const wounded = (mask, i) => !!(mask & (1 << i))
export const tone = (num) => '#' + num.toString(16).padStart(6, '0')
export const impactTimes = [
  [0.83],
  [0.75],
  [0.66, 0.89, 1.12, 1.35, 1.58],
  [0.7, 2.8],
  [0.98],
  Array.from({ length: 10 }, (_, i) => 0.64 + 0.16 * i),
  [0.81],
  [0.85, 1.24, 1.63],
]
