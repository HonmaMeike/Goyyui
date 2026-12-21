import { sectors, stops } from './fleetRoutes.js'

// One prologue and one chapter per district. Text and line identifiers are
// independent of the UI; a bookmark can point to any line or to the exercise.
const tales = [
  {
    title: '多出来的碗',
    cast: [3, 4, 12],
    place: '餐车 · 第一次晚饭',
    needs: [],
    intro: [
      [3, '桌上六只碗，锅边怎么还有只小的？陆铆，你又捡了谁上车？'],
      [4, '我就从车底拎了只旧铁皮饭盒。刚才它跟着车轮，敲了三长两短。'],
      [12, '嘘。盒盖里面写着「要是还有人，就照这个顺序亮灯」。对面的山头有人在等。'],
    ],
    task: ['signal', '点亮餐车的信号灯', '山那头回了三声。'],
    ask: [3, '回信说，他们明早才赶得上。小碗里留点什么好？'],
    paths: [
      [
        '盛碗热汤',
        '白瓷汤碗',
        'cup',
        [4, '我给饭盒焊了个双层底，隔夜也暖。'],
        [3, '天还没亮，门口就有双手捧住了它。多出来的碗，这会儿刚刚好。'],
      ],
      [
        '留一盏灯',
        '餐桌夜灯',
        'lamp',
        [12, '把灯罩倒扣在碗上，整扇车窗都变成了月亮。'],
        [4, '他们说昨晚跟着月亮走了六里。喏，给你的谢礼，一包山栗子。'],
      ],
    ],
  },
  {
    title: '锈湾重逢',
    cast: [0, 1, 2],
    place: '断桥营地 · 日出前',
    intro: [
      [0, '你们看，那节滑走的小车！窗框上的第九枚螺丝，是我留给列车长的北极星。'],
      [1, '这窗我认得。装甲往下挪过一掌，正好能看见河。里面还有个小姑娘！'],
      [2, '我教她折过纸火箭。她把火箭绑在绳头上了……列车长，接住她抛来的引线！'],
    ],
    task: ['cable', '把失联的车厢牵回锈湾', '两枚锁扣都咬住了。'],
    ask: [2, '她已经上车了。她想把第一张回程票送给外婆，可票上没写站名。'],
    paths: [
      [
        '画上河边的家',
        '晴窗河湾',
        'wave',
        [1, '借她一扇窗。沿着河拐两个弯，看到那棵开花的树了吗？'],
        [0, '树下有人挥手！今天我们三个都在，谁也别躲镜头后面。'],
      ],
      [
        '折一枚纸火箭',
        '归途纸翼',
        'rocket',
        [2, '三、二、一！顺着风，从车窗飞到站台，刚好落进一个菜篮。'],
        [0, '外婆接到了！我们仨挤在窗边喊她，喊着喊着，全车人都跟着喊了。'],
      ],
    ],
  },
  {
    title: '冰面下的来客',
    cast: [16, 20],
    place: '冰湖救援站 · 雪后',
    intro: [
      [16, '我的红围巾冻在冰里了。下面那条河明明醒了，怎么一直往回流？'],
      [20, '不是水流。你看这两下拍水，是那只毕业的小海豹！它被冰盖挡住了。'],
      [16, '别直接砸。把岸边的热水管接到那道旧冰缝，能给它开一扇门。'],
    ],
    task: ['pipe', '接通救援站的热水管', '薄冰裂开了一道口子。'],
    ask: [20, '它游出来了，嘴里还叼着我的蓝毛巾。要怎么和它道别？'],
    paths: [
      [
        '系一面双色旗',
        '双色小旗',
        'flag',
        [16, '红围巾和蓝毛巾各出一半，挂在水塔最高处。'],
        [20, '风一吹就像两只手在拍水。它每次经过，都知道我们在。'],
      ],
      [
        '敲两下车窗',
        '冰纹铃',
        'bell',
        [20, '咚，咚。它也拍了两下。这是我们约好的暗号。'],
        [16, '第三声从冰底传来。整条河都开始唱歌了。'],
      ],
    ],
  },
  {
    title: '炉灰里的眼睛',
    cast: [25, 28],
    place: '熔炉货栈 · 夜班',
    intro: [
      [25, '那块小狗形状的煤，早烧完啦。可这两颗眼睛，我怎么也舍不得扔。'],
      [28, '我家机械猫把螺帽摆成了一只小狗的轮廓。把石头放到这里试试。'],
      [25, '耳朵动了！还差锅炉旁那条小蒸汽管，要把它接到心口。'],
    ],
    task: ['pipe', '接上机械小狗的蒸汽管', '小家伙打了一个带火星的喷嚏。'],
    ask: [28, '它叼着一串钥匙不松口。今天开始，它算哪个班的？'],
    paths: [
      [
        '值夜班，给候车室送暖',
        '炭火爪印',
        'paw',
        [25, '它知道谁还没领到毯子，比我数得清。'],
        [28, '夜里猫趴在它背上，呼噜声和锅炉声一模一样。'],
      ],
      [
        '上早班，陪大家发车',
        '发条小轮',
        'gear',
        [28, '钥匙挂在脖子上，走三步响一声。'],
        [25, '现在每趟发车前，我都能听见有人喊它。嘿，小煤球，跟上！'],
      ],
    ],
  },
  {
    title: '第三勺蜂蜜',
    cast: [32, 36],
    place: '雾林岗哨 · 雨歇',
    intro: [
      [32, '罐头花盆上的站名让雨洗没了。糟糕，这群蜜蜂只肯跟着它飞。'],
      [36, '蜂场在浓雾后面。岗哨的灯每一盏都涂过不同的花粉。'],
      [32, '让灯按花期的顺序亮，给它们铺一条能闻见的路。'],
    ],
    task: ['signal', '顺着花期点亮岗哨', '雾里传来翅膀振动的声音。'],
    ask: [36, '蜂群回家了。给照看花盆的人留的第三勺蜂蜜，该怎么分？'],
    paths: [
      [
        '烤一炉蜂蜜面包',
        '蜜糖花',
        'flower',
        [32, '把每节车厢的名字写在面包上，这次不会被雨洗掉了。'],
        [36, '却被吃掉了呀。没关系，我记得今天每一张笑脸。'],
      ],
      [
        '请蜜蜂也尝一口',
        '琥珀蜂巢',
        'hex',
        [36, '滴在罐底的小碟子上吧。总有一两只天黑了才回来。'],
        [32, '第二天碟子空了，旁边多了一粒种子。等它开花，就知道从哪来啦。'],
      ],
    ],
  },
  {
    title: '云上回邮',
    cast: [41, 44],
    place: '风塔电站 · 午后',
    intro: [
      [41, '第十架纸飞机飞回来了，机翼写着「回信已装满一筐，烦请上山取」。'],
      [44, '哪用爬山？看看那只羊的铃铛，山上有人把邮筐挂进了运草缆车。'],
      [41, '风向转了，缆车在往坡下滑。趁它经过桥面，把牵引绳扣好！'],
    ],
    task: ['cable', '接住掠过桥面的邮筐', '一整筐信稳稳落在车顶。'],
    ask: [44, '一百封都是给我的，问我那只小羊后来怎么样了。拿什么回信呢？'],
    paths: [
      [
        '寄一小缕羊毛',
        '云团',
        'cloud',
        [44, '给每封信缝一床指头大的被子。'],
        [41, '羊毛机翼飞不远，正好一封一封落在沿途人家的屋檐上。'],
      ],
      [
        '把铃声传下山',
        '风塔铜铃',
        'bell',
        [41, '把车载广播借我，风正往山那边吹。'],
        [44, '你听，山脚下有一百只茶杯在叮叮当当地回信呢。'],
      ],
    ],
  },
  {
    title: '借一拍心跳',
    cast: [56, 57],
    place: '蜂巢关 · 地下回廊',
    intro: [
      [56, '那晚我断了一根琴弦，台下有人替我哼完那句。今天又听见了。'],
      [57, '在水晶墙后面！施工队被困在另一边了。要让他们跟着鼓声走。'],
      [56, '这段轨道有三条岔路。照他们的节拍回灯，告诉他们哪条路通风。'],
    ],
    task: ['signal', '用三色灯回一段节拍', '隧道深处的脚步和鼓声重合了。'],
    ask: [57, '全员到齐。那个一直哼歌的人，想听一遍完整的曲子。'],
    paths: [
      [
        '把缺的那一拍留给他',
        '半拍音符',
        'note',
        [56, '我把弓悬在半空。那个人张开嘴，周围的同伴一起唱了起来。'],
        [57, '水晶把这一拍还给我们好多次。散场后我还在听。'],
      ],
      [
        '用脚步做伴奏',
        '行进小鼓',
        'drum',
        [57, '咚，咚。原来他们带着木板救人时，也在用我的节奏。'],
        [56, '这回弦全齐了。我却还是觉得，人声最好听。'],
      ],
    ],
  },
  {
    title: '留给掌灯人的票',
    cast: [65, 74, 79],
    place: '曙光城 · 零点',
    intro: [
      [65, '三号月台拆了，邮箱还在。我在最后一个箱子里找到一张没投出的车票。'],
      [74, '是朝歌的！她在给整条街点灯，自己的那盏却怎么都点不亮。'],
      [79, '没事，我再等一班。先帮我把桥两头的灯接到一块儿吧。'],
    ],
    task: ['pipe', '接通最后一盏路灯', '桥上的鱼灯一盏接一盏亮了。'],
    ask: [65, '列车长，最后一位乘客还在站台上。她说得等到有人接班。'],
    paths: [
      [
        '让车灯替她站一晚',
        '曙光星灯',
        'star',
        [74, '把掠过车窗的光交给鱼灯，再从桥头一路送到桥尾。'],
        [79, '第一次坐在车上看自己点亮的街。原来这么亮啊。'],
      ],
      [
        '请整条街一起接班',
        '长街灯笼',
        'lamp',
        [65, '有人举起茶壶，有人提着南瓜灯。今天每家都有人来送她。'],
        [79, '我把票根贴在餐车的碗边了。下一站有谁赶不上晚饭，记得留一份。'],
      ],
    ],
  },
]
const zh = {}
export const episodes = tales.map((tale, i) => {
  const region = sectors[Math.max(0, i - 1)],
    nodes = {}
  function line(key, [actor, text], exit) {
    const token = 'rail.' + i + '.' + key
    zh[token] = text
    nodes[key] = { actor, token, ...exit }
  }
  tale.intro.forEach((v, j) =>
    line('in' + j, v, { next: j === tale.intro.length - 1 ? 'task' : 'in' + (j + 1) }),
  )
  nodes.task = { action: tale.task[0], pass: 'ask' }
  line('ask', tale.ask, { choices: tale.paths.map(([label], j) => ({ label, to: 'path' + j })) })
  const prizes = tale.paths.map(([, name, icon, a, b], j) => {
    line('path' + j, a, { next: 'end' + j })
    line('end' + j, b, { ending: j })
    return { name, icon, code: i * 2 + j }
  })
  return {
    id: i,
    region,
    required: stops * Math.max(i - 1, 0),
    title: tale.title,
    place: tale.place,
    cast: tale.cast,
    needs: tale.needs || tale.cast,
    prizes,
    objective: tale.task[1],
    outcome: tale.task[2],
    nodes,
    start: 'in0',
    reward: i ? { stars: 60, medals: 5, tickets: 2 } : { coins: 360, tickets: 1 },
  }
})
export const lineText = (node) => zh[node?.token]
export const readyStory = (s, i) =>
  s.best >= episodes[i].required && episodes[i].needs.every((id) => s.mail.includes(id))
export const trinkets = episodes.flatMap((e) => e.prizes)
export const ownsTrinket = (s, id) =>
  Number.isInteger(id) && !!trinkets[id] && !!(s.endings[id >> 1] & (1 << (id % 2)))
export function readBeat(s, i) {
  const story = episodes[i]
  return story?.nodes[s.bookmarks[i] || story.start]
}
export function proceed(s, i, input) {
  if (!Number.isInteger(i) || !episodes[i] || !readyStory(s, i)) return false
  const node = readBeat(s, i)
  if (!node) return false
  if (node.ending !== undefined && input === 'finish') {
    const first = !s.endings[i],
      item = episodes[i].prizes[node.ending],
      fresh = !ownsTrinket(s, item.code)
    s.endings[i] |= 1 << node.ending
    if (fresh) s.charm = item.code
    s.bookmarks[i] = null
    return { first, item, fresh }
  }
  const next =
    node.next && input === 'next'
      ? node.next
      : node.action && input === 'solved'
        ? node.pass
        : Number.isInteger(input)
          ? node.choices?.[input]?.to
          : null
  if (!next) return false
  s.bookmarks[i] = next
  return true
}
