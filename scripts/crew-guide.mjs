// Public, spoiler-free companion lookup for people reading the repository
// on a phone. Story text stays in the game. Regenerate after editing the cast.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { passengers } from '../src/fleetCast.js'
import { idLabel } from '../src/fleetCatalog.js'
import { gifts } from '../src/companions.js'
import { styles, moveText } from '../src/crewSupport.js'
import { memories } from '../src/personalLines.js'

const target = new URL('../docs/CREW.md', import.meta.url)
const advice = [
  '三名敌人同时靠近时齐射。想救下一节车厢，可以先锁定正在蓄力的敌车。',
  '等重炮快要命中时再叫人。已有满盾时不会浪费这次机会。',
  '能救回还在运作的车厢，也能解除冻结。追猎时最好在车厢被击毁前使用。',
  '等一群敌人压上来，再一起减速，给炮塔留出装填时间。',
  '敌人越密集越合适。蜂巢母舰号放出无人机后再用，雷电能打到更多目标。',
  '留到火力最集中的一轮。对付终焉方舟号，等独立护盾被打穿再开。',
  '先点选要集火的敌车，再叫支援。把后续几轮重炮也打在它身上。',
  '用来打断敌人的节奏。等几节敌车同时蓄力，为下一轮齐射争取时间。',
]
const rows = [
  '# 乘客手册 · 带谁出战',
  '',
  '[打开 3D 手办展台](https://honmameike.github.io/play/crew/#compare-13) · [80 人立绘总览](preview/passengers.jpg) · [完整角色表](../dist/Crew-80.csv) · [乘客培养与宿舍](../试玩说明.md#车厢生活) · [回到首页](../README.md)',
  '',
  '点下表的乘客姓名，可以对照原画，转身看背后的发饰和装备。图鉴首次加载需要下载全部模型。离线包内打开 `Crew-80.html` 也能看。',
  '',
  '第一次出发，先在餐车找到乔禾。送她发条小鸟，读《失物箱里的太阳》，选一个回答。进「支援」任命她，下一场巡航就能见到小蜂。',
  '',
  '**先挑支援，再挑人。** 每场只任命一位支援，乘客可以同时留在原岗位。默认自动出招，点「自动释放」可切成手动，等头像亮起再点，键盘用 **G**。追猎里的支援会避开敌方物资车。',
  '',
  '| 支援 | 人数 | 适合什么时候用 |',
  '| --- | ---: | --- |',
]
assert.equal(advice.length, styles.length)
const groups = styles.map(([name], style) => {
  const entries = memories.filter((m) => m.style === style)
  rows.push(`| [${name}](#${name}) | ${entries.length} | ${advice[style]} |`)
  return entries
})
assert.equal(new Set(groups.flat().map((m) => m.id)).size, passengers.length)
rows.push(
  '',
  '## 送出第一份礼物',
  '',
  '每个人的第一份礼物免费。送最喜欢的物品加 8 点好感，其他礼物加 5 点。好感 5 时选一次回答，获得专属装备。好感 20 时回去看后续。这里仅列故事名，两个选择都能拿到同一件装备。',
  '',
  '| 礼物 | 喜欢的乘客 |',
  '| --- | --- |',
)
for (const [id, [name]] of gifts.entries()) {
  const people = memories.filter((m) => m.likes === id)
  rows.push(`| ${name} | ${people.map((m) => m.name).join('、')} |`)
}
rows.push(
  '',
  '下面列出每一招的基础主效果和个人附加效果。穿上专属装备、珍藏故事、好感达到 50 都会增强主效果。要查擅长的岗位和炮塔，可在离线版的乘务图鉴里点开同一编号。',
)
for (const [i, group] of groups.entries()) {
  const [name, base] = styles[i]
  rows.push(
    '',
    `## ${name}`,
    '',
    base + '。',
    '',
    '| 乘客 | 最爱 | 绝招与附加效果 | 个人故事与专属装备 |',
    '| --- | --- | --- | --- |',
  )
  for (const m of group) {
    const p = passengers[m.id]
    assert.equal(p.name, m.name)
    const detail = moveText(p.id)
    assert(detail.startsWith(base + '。'))
    const extra = detail.slice(base.length + 1, -1)
    assert(extra)
    rows.push(
      `| ${idLabel(p.id)} [**${p.name}**](https://honmameike.github.io/play/crew/#compare-${p.id + 1}) · ${p.grade} | ${gifts[m.likes][0]} | ${m.call}<br>${extra} | 《${m.title}》<br>${m.item} |`,
    )
  }
}
rows.push(
  '',
  '## 全员立绘',
  '',
  '[![乘务图鉴全页，按故乡排列的 80 位乘客](preview/passengers.jpg)](preview/passengers.jpg)',
  '',
)
const doc = rows.join('\n')
if (process.argv.includes('--check'))
  assert.equal(
    await readFile(target, 'utf8'),
    doc,
    'Run node scripts/crew-guide.mjs to update the player guide',
  )
else await writeFile(target, doc)
console.log(
  'PASS matching public guide for',
  passengers.length,
  'passengers,',
  styles.length,
  'support types and',
  gifts.length,
  'gifts',
)
