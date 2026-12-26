// Render a printable field guide from the same catalogue and Three.js rigs
// as the station. These files live outside the APK and offline HTML.
import { chromium } from 'playwright'
import { tactics, caption, sheetStyle } from './field-tactics.mjs'
import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { combat, support, heads, types } from '../src/arena/catalog.js'
import { gunIds, weapons } from '../src/fleetCatalog.js'
import { rivals, targetTypes } from '../src/huntData.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const { version } = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
const output = resolve(root, 'dist')
const sheets = [
  ...tactics,
  {
    id: 'heads',
    title: '车头、主炮与觉醒',
    sub: '作战充满后按 S 觉醒。主炮有独立冷却，可以留到巨兽蓄力时按 Q 截击。',
    tag: 'LOCOMOTIVES',
    cols: 2,
    cards: heads.map((h, i) => [{ key: 'head-' + i }, h.name, types[i].name, types[i].label]),
  },
  {
    id: 'cars',
    title: '战斗与辅助车厢',
    sub: '竞技编组里，战斗车按定位选炮，辅助车依靠自己的模块提供支援。',
    tag: 'CARRIAGES',
    cols: 3,
    cards: [...combat, ...support].map((c) => [
      c,
      c.name,
      c.allowed ? c.allowed.map((id) => weapons[id].name).join(' / ') : c.module,
      c.allowed ? '战斗' : '辅助',
    ]),
  },
  {
    id: 'guns',
    title: '车载炮塔',
    sub: '每门炮下方标有竞技场适配车厢。在检阅台可试听装填、开火和命中。',
    tag: 'TURRETS',
    cols: 4,
    cards: gunIds.map((id) => [
      { key: 'gun-' + id, gun: true },
      weapons[id].name,
      combat.find((c) => c.allowed.includes(id)).name,
      id.toUpperCase(),
    ]),
  },
  {
    id: 'foes',
    title: '追猎目标',
    sub: '先认清敌军的动力、维修和弹药车。保住物资车，获胜后可以缴获战利品。',
    tag: 'PURSUIT',
    cols: 3,
    cards: [
      ...rivals.map((r) => [{ key: 'enemy-' + r.id }, r.name, r.counter, '敌车']),
      ...Object.entries(targetTypes)
        .filter(([k]) => k !== 'drive')
        .map(([id, [name]]) => [
          { key: 'enemy-' + id },
          name,
          {
            battery: '削弱齐射',
            ammo: '引发连锁爆炸',
            repair: '阻止敌方维修',
            command: '扰乱指挥',
            cargo: '保留可缴获物资',
            hangar: '切断机群补给',
            frost: '减少冻结脉冲',
            railgun: '打断蓄力',
            shield: '阻断护盾再生',
            drone: '拦截空中威胁',
            bug: '清除近身威胁',
          }[id],
          ['bug', 'drone'].includes(id) ? '机群' : '车厢',
        ]),
    ],
  },
]
const padded = (i) => String(i).padStart(2, '0')
const total = sheets.flatMap((s) => s.cards).reduce((n, [m]) => n + (m.pair?.length || 1), 0)
for (const s of tactics) {
  for (const [item] of s.cards) {
    if (item.photo) {
      const src = await readFile(resolve(root, 'assets', item.photo + '.webp'))
      item.image = 'data:image/webp;base64,' + src.toString('base64')
    }
  }
}
const sheetHTML = (s, i) => `
<article class="${s.id}" style="--cols:${s.cols};--rows:${Math.ceil(s.cards.length / s.cols)}">
  <header>
    <div class="cap"><b>末日列车</b><span>机械天灾　/　战术与装备</span><em>${s.tag}　 ―　${padded(s.cards.length)}</em></div>
    <h1>${s.title}</h1><p>${s.sub}</p>
    <div class="count">${padded(i + 1)}<small> / ${padded(sheets.length)}</small></div>
  </header>
  <main>
    ${s.cards
      .map(
        ([item, name, note, label], j) => `
      <section${item.color ? ' style="--light:' + item.color + '"' : ''}>
        <div class="key"><small>${padded(j + 1)}</small><span>${label}</span></div>
        <figure></figure>
        <div class="caption"${item.pair ? ' data-pair="' + label + '"' : ''}>${caption(s, j, name, note)}</div>
      </section>`,
      )
      .join('')}
  </main>
  <footer><b>HonmaMeike Studio</b><span>${s.tip || '在车站点「编组 → 检阅」，可旋转模型和试听音效'}</span><strong>V ${version}</strong></footer>
</article>`
const style = `
  @page { size:900px 1200px; margin:0 }
  * { box-sizing:border-box;margin:0;padding:0 }
  html { font-family:"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact }
  article { --key:#ffba62;position:relative;width:900px;height:1200px;padding:36px 38px 23px;color:#f3f6fa;
    display:grid;grid-template-rows:auto 1fr auto;gap:19px;break-after:page;
    background:radial-gradient(ellipse at 22% 0,#233b56,transparent 50%),linear-gradient(165deg,#101f33,#0a1728 88%) }
  article:last-child { break-after:auto }
  .cars { --key:#67e0db } .guns { --key:#9fc2ff } .foes { --key:#ff946d }
  header, section, figure { position:relative }
  header::before { content:'';width:50px;height:13px;transform:skewX(-23deg);margin-inline:3px 9px;float:left;
   background:repeating-linear-gradient(90deg,var(--key) 0 8px,transparent 8px 12px);margin-top:4px }
  .cap,footer,.key { display:flex;align-items:center;line-height:21px }
  .cap { gap:12px;color:#afc2da;font-size:14px;letter-spacing:2px }
  .cap b { font-size:16px;color:var(--key) }
  .cap em { margin-left:auto;font:700 12px monospace;letter-spacing:2px;color:var(--key) }
  h1 { margin:13px 0 5px;font-size:37px;letter-spacing:3px;line-height:1.28 }
  header p { font-size:15px;color:#cbdbef }
  .count { position:absolute;right:0;bottom:6px;font:700 58px/1 monospace;color:var(--key) }
  .count small { font-size:18px;color:#92aac4 }
  main { display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-template-rows:repeat(var(--rows),minmax(0,1fr));gap:11px }
  section { border:1px solid #405570;border-radius:9px;overflow:hidden;background:linear-gradient(176deg,#1f344d,#14243b);
    display:grid;grid-template-rows:minmax(0,1fr) auto }
  section::before {content:'';position:absolute;inset:0;
    background:linear-gradient(#97bdea0c 1px,transparent 1px),linear-gradient(90deg,#97bdea0c 1px,transparent 1px);
    background-size:22px 22px;mask-image:linear-gradient(#000,transparent 92%) }
  .foes main { grid-template-columns:repeat(6,minmax(0,1fr)) }
  .foes section {grid-column:span 2} .foes section:nth-child(n+16){grid-column:span 3}
  .key {position:absolute;top:9px;left:13px;right:13px;justify-content:space-between;z-index:2;color:var(--key);
    font-size:12px;font-weight:700;letter-spacing:1px}
  .key small {font:700 13px monospace;color:#99b2ce;letter-spacing:1px}
  figure { margin:13px 10px 2px;background:radial-gradient(ellipse 40% 9% at 50% 87%,#050e1fbb,transparent),
    radial-gradient(ellipse 60% 80% at 50% 55%,#4383ba39,transparent) }
  img { position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 3px #060f2080) }
  .caption { padding:5px 5px 11px;text-align:center;z-index:1 }
  h2 { font-size:17px;line-height:1.35;letter-spacing:1px }
  .caption p {color:#aec8e2;font-size:13px;margin-top:3px;line-height:1.3}
  .heads h2 { font-size:22px } .heads .caption p { font-size:15px;color:#f3ca91 }
  .heads .caption {padding-bottom:15px} .heads figure {margin-top:12px}
  .guns figure {margin:28px 8px 5px} .guns .caption{padding-bottom:15px}
  .cars figure,.foes figure{margin-top:9px} .cars .caption,.foes .caption{padding-top:3px;padding-bottom:8px}
  footer { color:#a6bfd9;justify-content:space-between;font-size:13px }
  footer b {color:#d8e4f0;letter-spacing:.5px}footer strong {color:var(--key);font:700 14px monospace}
`
const bundle = await build({
  entryPoints: [resolve(root, 'scripts/gear-view.js')],
  write: false,
  bundle: true,
})
const archive = (await readFile(resolve(output, 'Rail.html'), 'utf8')).match(
  /<script id="foundry"[^>]*>[^<]*<\/script>/,
)?.[0]
assert(archive, 'Build dist/Rail.html before rendering the catalogue')
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
try {
  await mkdir(resolve(output, 'catalog'), { recursive: true })
  const p = await browser.newPage({
    offline: true,
    viewport: { width: 900, height: 1200 },
    deviceScaleFactor: 2,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <title>末日列车 · 机械天灾 · 战术与装备</title><style>${style}${sheetStyle}</style>
    ${archive}${sheets.map(sheetHTML).join('')}</html>`)
  await p.evaluate(() => {
    window.printCatalogue = true
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const s of sheets) {
    await p.evaluate(async (s) => {
      const holders = document.querySelectorAll('.' + s.id + ' figure')
      for (const [i, [item]] of s.cards.entries()) {
        const slot = holders[i]
        const figures = item.pair ? item.pair.map((id) => ({ key: 'car-' + id })) : [item]
        for (const model of figures) {
          const img = new Image()
          img.alt = s.cards[i][1]
          img.src =
            item.image ||
            window.stockPhoto(
              model,
              Math.ceil(slot.clientWidth * (item.pair ? 0.66 : 1.45)),
              Math.ceil(slot.clientHeight * 1.45),
            )
          await img.decode()
          slot.appendChild(img)
        }
      }
      await document.fonts.ready
    }, s)
    await p.locator('.' + s.id).screenshot({
      path: resolve(output, 'catalog', 'forge-' + s.id + '.jpg'),
      type: 'jpeg',
      quality: 92,
      timeout: 90000,
    })
    console.log(s.id, s.cards.length)
  }
  assert.deepEqual(errors, [])
  const ok = await p.evaluate(
    () => [...document.querySelectorAll('img')].filter((i) => i.naturalWidth > 100 && i.height > 65).length,
  )
  assert.equal(ok, total)
  const clipped = await p.evaluate(() =>
    [...document.querySelectorAll('section, .caption, article, footer, header')]
      .filter((el) => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)
      .map((el) => [
        el.tagName,
        el.textContent.trim().slice(0, 52),
        el.scrollHeight - el.clientHeight,
        el.scrollWidth - el.clientWidth,
      ]),
  )
  assert.deepEqual(clipped, [])
  const overlaps = await p.evaluate(() =>
    [...document.querySelectorAll('header')]
      .filter((el) => {
        const range = document.createRange()
        range.selectNodeContents(el.querySelector('p'))
        return (
          range.getBoundingClientRect().right + 8 > el.querySelector('.count').getBoundingClientRect().left
        )
      })
      .map((el) => el.querySelector('h1').textContent),
  )
  assert.deepEqual(overlaps, [])
  await p.pdf({
    path: resolve(output, 'Last-Train-' + version + '-Field-Guide.pdf'),
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
    timeout: 100000,
  })
} finally {
  await browser.close()
}
