// Optional production source pack. Only the exported catalogue and original
// sounds are admitted. The game itself needs neither Blender nor this pack.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { heads, combat, support, types } from '../src/arena/catalog.js'
import { weapons, gunIds } from '../src/fleetCatalog.js'
import { rivals, targetTypes } from '../src/huntData.js'
import { giants, relics, awakenings } from '../src/cataclysm/catalog.js'
import cues from '../assets/effects/cues.json' with { type: 'json' }

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'dist')
const original = resolve(process.argv[2] || join(dist, 'workshop'))
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
assert(/^\d+\.\d+\.\d+$/.test(version))
const name = `Last-Train-${version}-Workshop.zip`
const loader = new GLTFLoader()
const catalogue = [
  ...heads.map((h, i) => ['head-' + i, '车头', h.name, types[i].name]),
  ...combat.map((c) => [
    'car-' + c.id,
    '战斗车厢',
    c.name,
    c.allowed.map((g) => weapons[g].name).join(' / '),
  ]),
  ...support.map((c) => ['car-' + c.id, '辅助车厢', c.name, c.module]),
  ...gunIds.map((id) => ['gun-' + id, '炮塔', weapons[id].name, weapons[id].text]),
  ...giants.map((g) => ['giant-' + g.id, '机械巨兽', g.name, g.skills.join(' / ')]),
  ...rivals.map((r) => ['enemy-' + r.id, '敌车', r.name, r.counter]),
  ...Object.entries(targetTypes)
    .filter(([id]) => id !== 'drive')
    .map(([id, [n, , hint]]) => [
      'enemy-' + id,
      ['drone', 'bug'].includes(id) ? '机群单位' : '敌方车厢',
      n,
      hint,
    ]),
]
const hasRelics = existsSync(join(original, 'Studio', 'relic-chain.blend'))
if (hasRelics)
  for (const [name, text, key] of relics) catalogue.push(['relic-' + key, '传奇组件', name, text])
const labels = {
  rail: '车轮与铁轨循环',
  air: '行驶气流循环',
  horn: '汽笛',
  brake: '气刹',
  arrive: '进站',
  tap: '轻触',
  ding: '确认',
  select: '切换选择',
  cog: '齿轮',
  tick: '刻度',
  miss: '错过',
  lock: '锁定',
  lamp0: '信号灯一',
  lamp1: '信号灯二',
  lamp2: '信号灯三',
  signal: '求援信号',
  inRange: '进入救援范围',
  latched: '挂钩接合',
  slip: '脱钩',
  winch: '绞盘',
  draw: '抽取',
  fit: '装配',
  reforge: '重铸',
  boost: '加速',
  absorb: '吸收',
  boom: '爆炸',
  destroy: '击破',
  guard: '护盾',
  hurt: '受击',
  level: '升级',
  lose: '战败',
  pulse: '脉冲',
  rare: '稀有奖励',
  reload: '装填',
  repair: '抢修',
  scrap: '回收',
  storm: '风暴',
  thunder: '雷声',
  win: '胜利',
  dodge: '变速闪避',
  revive: '凤凰反应炉 · 复苏',
}
for (const [i, g] of giants.entries()) {
  labels['roar' + i] = g.name + ' · 登场'
  for (const [j, skill] of g.skills.entries()) labels['siege' + i + j] = g.name + ' · ' + skill
}
for (const [i, t] of types.entries()) {
  labels['surge' + i] = heads[i].name + ' · ' + awakenings[i][0]
  const title = heads[i].name + ' · ' + t.name
  labels['wind' + i] = title + ' · 蓄力'
  labels['launch' + i] = title + ' · 释放'
  if (i) labels['strike' + i] = title + ' · 命中'
}
for (const id of gunIds) labels['gun-' + id] = weapons[id].name
for (const [i, title] of ['追踪弹雨', '重锤震荡', '熔炉射线'].entries()) {
  labels['impact' + i] = '金属撞击 ' + (i + 1)
  labels['warning' + i] = title + ' · 预警'
  labels['counter' + i] = title + ' · 落击'
}
const csv = (rows) =>
  '\ufeff' +
  rows.map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n') +
  '\r\n'
const digest = (b) => createHash('sha256').update(b).digest('hex')
const folder = mkdtempSync(join(tmpdir(), 'rail-workshop-'))
const files = []
function store(file, b) {
  assert(/^[a-zA-Z0-9.\/_-]+$/.test(file) && !file.includes('..') && !files.includes(file))
  writeFileSync(join(folder, file), b)
  files.push(file)
}
const fromStudio = (file) => readFileSync(join(original, file))
try {
  for (const d of [dist, join(folder, 'Studio'), join(folder, 'Sounds')]) mkdirSync(d, { recursive: true })
  const models = [['文件名', '类别', '名称', '主炮 / 适配 / 用途', '网格数', '三角面数']]
  const sounds = [['文件名', '音效组', '声音', '采样帧数', '秒']]
  for (const row of catalogue) {
    const key = 'Studio/' + row[0]
    const blend = fromStudio(key + '.blend'),
      b = fromStudio(key + '.glb')
    // Blender compression uses Zstandard, an uncompressed file starts with BLENDER.
    assert(
      blend.length > 4096 &&
        (blend.toString('ascii', 0, 7) === 'BLENDER' || blend.readUInt32LE(0) === 0xfd2fb528),
      key + '.blend',
    )
    const { scene } = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')
    const bounds = new Box3().setFromObject(scene)
    assert(!bounds.isEmpty() && Number.isFinite(bounds.max.length() + bounds.min.length()), key)
    let meshes = 0,
      triangles = 0
    scene.traverse((o) => {
      if (!o.isMesh) return
      const { color, position } = o.geometry.attributes
      assert(
        position?.count && position.count === color?.count && o.matrixWorld.elements.every(Number.isFinite),
        key,
      )
      triangles += (o.geometry.index?.count || position.count) / 3
      meshes++
      o.geometry.dispose()
      o.material.dispose()
    })
    assert(triangles > 0 && Number.isInteger(triangles))
    models.push([...row, meshes, triangles])
    store(key + '.blend', blend)
    store(key + '.glb', b)
  }
  for (const [key, [bank, , n]] of Object.entries(cues.timings)) {
    const file = 'Sounds/' + key + '.wav',
      b = fromStudio(file)
    // scipy.io.wavfile writes canonical stereo PCM16 with a 44-byte header.
    assert(
      b.toString('ascii', 0, 4) === 'RIFF' &&
        b.toString('ascii', 8, 16) === 'WAVEfmt ' &&
        b.readUInt16LE(20) === 1 &&
        b.readUInt16LE(22) === 2 &&
        b.readUInt32LE(24) === cues.rate &&
        b.readUInt16LE(34) === 16 &&
        b.readUInt32LE(40) === n * 4 &&
        b.length === 44 + n * 4,
      file,
    )
    assert(labels[key], key)
    sounds.push([key + '.wav', bank, labels[key], n, (n / cues.rate).toFixed(3)])
    store(file, b)
  }
  store('Models.csv', csv(models))
  store('Audio.csv', csv(sounds))
  store(
    'README.md',
    `# 末日列车 · ${version} · 制作资料

建议从 Studio/head-0.blend 开始。用 Blender 4.3.2 打开，空格播放，F12 渲染。拖到第 37 帧看炮管后坐。深色物体在渲染视图下可看见灯光与烤漆。动件可单独选中，修改前建议另存副本。

- 本版新增六台机械巨兽。打开 Studio/giant-strider.blend 可看交替迈步，giant-drake.blend 可看双翼和尾椎，giant-arbiter.blend 可看第二相。四秒动作取自游戏关节，每个工程都标出了两次攻击。
${hasRelics ? '- 另附六件传奇组件的造型原件。打开 Studio/relic-clock.blend，可单独查看时间晶体的外环和刻度。游戏内的小图由同一组几何体渲染。\n' : ''}- Models.csv 收录 ${models.length - 1} 个模型。Studio 的同名 GLB 是静态交换文件，保留节点和 COLOR_0 顶点色。查看器需要启用顶点色。灯光、机械动画、相机和材质保存在 Blender 工程中。
- Audio.csv 收录 ${sounds.length - 1} 条原创音效。Sounds 为 44.1 kHz、16 位立体声 WAV。roar0 到 roar5 是六台巨兽的登场声，siege 的两位数字对应巨兽和攻击，surge0 到 surge7 是车头觉醒。先听 horn、rail 和 brake，再依次听 wind2、launch2、strike2，可听到雷霆号从蓄力到命中的三个阶段。星火号命中使用 impact 系列。
- SHA256SUMS.txt 记录本压缩包内各文件的指纹。无需把此包拷进游戏。直接打开正式版的「编组 → 检阅」即可对照查看。
- 制作脚本、原始代码与实测说明见 https://github.com/HonmaMeike/Goyyui/blob/v${version}/docs/FOUNDRY.md

© HonmaMeike Studio
`,
  )
  store('SHA256SUMS.txt', files.map((f) => digest(readFileSync(join(folder, f))) + '  ' + f + '\n').join(''))
  const out = join(folder, name)
  execFileSync('zip', ['-q', '-X', '-9', out, ...files], { cwd: folder })
  execFileSync('unzip', ['-t', out])
  copyFileSync(out, join(dist, name))
  console.log(
    name,
    catalogue.length,
    'GLB / blend pairs,',
    sounds.length - 1,
    'WAV',
    digest(readFileSync(out)),
  )
} finally {
  rmSync(folder, { recursive: true, force: true })
}
