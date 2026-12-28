// Export phone-sized reference sheets from the same monster atlas and stats as the game.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { breeds, swarms, threats, traits, partLabels, hornRates } from '../src/tide/catalog.js'
const source = (path) => new URL('../' + path, import.meta.url)
const { version } = JSON.parse(readFileSync(source('package.json'), 'utf8'))
const pic = (path, format = 'webp') =>
  'data:image/' + format + ';base64,' + readFileSync(source(path)).toString('base64')
const poster = pic('assets/tide-breaker.webp')
const atlas = pic('assets/tide-bestiary.webp')
const titan = pic('docs/preview/tide-railbreaker.jpg', 'jpeg')
const style = `
@page{size:600px 1000px;margin:0}
*{box-sizing:border-box}
body{font:21px/1.48 "Noto Sans CJK SC",sans-serif;color:#492316;margin:0;background:#fff9eb}
article{height:1000px;width:600px;position:relative;break-after:page;background:linear-gradient(120deg,#fffdf6,#ffefd9);--red:#ac310e}
article:last-child{break-after:auto}
.bar,footer{display:flex;align-items:center;justify-content:space-between;padding:0 32px;height:60px;font-size:18px;font-weight:700;letter-spacing:1px}
.bar{background:#441b12;color:#ffd999}
.bar span{color:#fff0d8;letter-spacing:2px}
footer{position:absolute;bottom:0;width:100%;border-top:1px solid #dcbea4;color:#844a34;font-size:15px;height:53px}
footer strong{font-size:20px;font-style:italic;color:var(--red)}
.hero{height:264px;background:linear-gradient(0deg,#330f09e0 0%,#41140b9c 19%,transparent 55%),url('${poster}') center center/cover;display:flex;justify-content:flex-end;flex-direction:column;color:white;padding:18px 32px}
.hero small{color:#ffdb80;letter-spacing:2px;font-size:20px;font-weight:700}
h1{font-size:48px;letter-spacing:-2px;font-weight:900;line-height:1.3;margin:0}
h2{margin:0 0 4px;font-size:26px;line-height:1.4}
b{color:var(--red)}
p{margin:0}
main{padding:22px 32px 0}
table{width:100%;border-collapse:collapse;text-align:right;line-height:1.22;font-size:21px;font-variant-numeric:tabular-nums}
th,td{padding:9px 9px;border-bottom:1px solid #e0c6ac}
th{font-size:17px;background:#f3dcc2;color:#7e371c}
tr:last-child td{font-weight:800;color:var(--red)}
tr>*:first-child{text-align:left}
.punch{padding:14px 19px;color:#fffaf3;background:var(--red);border-radius:4px;margin:17px 0 13px;font-size:21px;line-height:1.5}
.punch strong{color:#ffe399;font-size:25px;font-weight:900}
.notice{font-size:19px;line-height:1.6}
.note{margin-top:17px}
.field h1{font-size:41px;margin:0 0 14px}
.spec{display:flex;gap:18px;align-items:center;height:132px;border-top:1px solid #dbbba0}
.spec i{width:108px;height:108px;border-radius:50%;flex:none;background:no-repeat center/cover;box-shadow:0 0 0 2px #e9d3bd}
.spec h2{display:flex;align-items:center;gap:14px}
.spec h2 span{font:italic bold 20px sans-serif;color:var(--red)}
.spec p{font-size:20px}
.field .punch{margin-top:7px;line-height:1.6;font-size:20px}
.field .punch b{color:#ffe4a7}
.titan .image{height:268px;background:url('${titan}') center/cover}
.titan main{padding-top:14px}
.titan h1{font-size:36px;margin-bottom:11px}
.part{display:grid;grid-template-columns:34px 147px 1fr;align-items:center;font-size:20px;min-height:59px;border-top:1px solid #ddc4a9;line-height:1.26}
.part em{color:var(--red);font-weight:800}
.titan .punch{font-size:20px}
`
const footer = (n) =>
  '<footer><span>HONMAMEIKE STUDIO　 ·　 V ' + version + '</span><strong>0' + n + ' / 04</strong></footer>'
function page(n, slug, body, cls = '') {
  return (
    '<article class="' +
    cls +
    '"><div class="bar"><span>末日列车　/　末日狂潮</span>' +
    slug +
    '</div>' +
    body +
    footer(n) +
    '</article>'
  )
}
const cover = page(
  1,
  '出击令',
  `
<section class="hero"><small>06:03　/　掩护撤离</small><h1>这一程，鸣几次笛？</h1></section>
<main><h2>五档任选，初次建议选 I</h2>
<p class="notice">点「末日狂潮 → 迎战巨神」。保持自动驾驶，先关自动鸣笛。<br>等你能守住两侧，再试着鸣笛引来新的追兵。</p>
<table class="note"><tr><th>威胁等级</th><th>额外怪群</th><th>每响一次</th><th>胜利加奖</th></tr>
${threats.map((t) => '<tr><td>' + t.rank + '　' + t.name + '</td><td>' + t.count.toLocaleString('zh-CN') + '</td><td>+' + t.burst + '</td><td>+' + t.coins + '%</td></tr>').join('')}</table>
<div class="punch">鸣笛间隔 9 秒，最多 3 次。累计再加<br><strong>+${hornRates.slice(1).join('%　/　+')}%</strong>　基础铆币。</div>
<p class="notice">胜利时按基础铆币结算，两项加成相加。每档首胜单独计奖。最高档三次鸣笛共有 4,350 只额外来敌。</p>
</main>`,
)
const passiveTips = [
  ['rage', '残血加速，迅速补刀'],
  ['plate', '用穿甲武器'],
  ['regen', '用燃烧压制'],
  ['split', '给幼体留范围火力'],
  ['guard', '先打护卫再清群'],
  ['jam', '干扰结束后重新锁定'],
  ['leader', '优先击破，降低周围怪群的攻势'],
]
function field(second) {
  const first = second ? 5 : 0
  const rows = breeds
    .slice(first, first + 5)
    .map((key, j) => {
      const i = first + j,
        m = swarms[key]
      return `<section class="spec"><i data-sprite="${i}"></i>
  <div><h2><span>${String(i + 1).padStart(2, '0')}</span>${m.name}</h2><p>${m.tip}</p></div></section>`
    })
    .join('')
  const tips = passiveTips
    .slice(second ? 4 : 0, second ? 7 : 4)
    .map(([id, hint]) => '<b>' + traits[id] + '</b> ' + hint)
  return page(
    second ? 3 : 2,
    '怪物图鉴　' + (second ? '02' : '01'),
    `<main><h1>${second ? '防空、破甲与后排' : '守住车头和车身'}</h1>${rows}<div class="punch">${tips.slice(0, 2).join('　')}<br>${tips.slice(2).join('　')}</div></main>`,
    'field',
  )
}
const tips = [
  '封住导弹齐射，保护整列车。',
  '封住轨道重炮，省下主炮反击。',
  '车尾被抓后，5 秒内击破可脱身。',
  '拖慢蓄力和攻击，争取抢修时间。',
  '本体受到的伤害提高 38%。',
]
const last = page(
  4,
  '断轨巨神',
  `<div class="image"></div><main>
<h1>先拆武器，再打核心</h1>
${partLabels.map((name, i) => '<div class="part"><em>0' + (i + 1) + '</em><b>' + name + '</b><span>' + tips[i] + '</span></div>').join('')}
<div class="punch"><strong>反应堆暴走　/　最后 12 秒</strong><br>主炮会立刻充满。点主炮或按 Q 终结核心。<br>自动驾驶可代为终结，值守时请允许主炮。</div>
<p class="notice">点击巨神或上方部件条指定目标。蓄力时开主炮可打断。<br>电脑快捷键　<b>V</b> 鸣笛　<b>E</b> 抢修　<b>U</b> 清屏　<b>P</b> 暂停</p>
</main>`,
  'titan',
)
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const p = await browser.newPage({ viewport: { width: 600, height: 1000 }, offline: true })
  await p.setContent(
    '<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><title>末日列车 · 狂潮速查卡</title><style>' +
      style +
      '</style><body>' +
      cover +
      field(false) +
      field(true) +
      last +
      '</body></html>',
  )
  // Give the PDF printer compact JPEGs. Printing WebP backgrounds directly
  // would store the whole atlas and cover as uncompressed bitmap data.
  await p.evaluate(
    async ({ poster, atlas }) => {
      const image = async (src) => {
        const img = new Image()
        img.src = src
        await img.decode()
        return img
      }
      const render = (img, width, height, cols = 1, rows = 1, idx = 0) => {
        const out = document.createElement('canvas')
        out.width = width
        out.height = height
        const ctx = out.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        const w = img.width / cols,
          h = img.height / rows
        ctx.drawImage(img, (idx % cols) * w, Math.floor(idx / cols) * h, w, h, 0, 0, width, height)
        return out.toDataURL('image/jpeg', 0.92)
      }
      const [cover, sprites] = await Promise.all([image(poster), image(atlas)])
      const hero = document.querySelector('.hero')
      hero.style.backgroundImage = getComputedStyle(hero).backgroundImage.replace(
        poster,
        render(cover, 1360, 765),
      )
      const visible = [...document.querySelectorAll('[data-sprite]')]
      await Promise.all(
        visible.map(async (tile) => {
          const icon = await image(render(sprites, 264, 264, 5, 2, Number(tile.dataset.sprite)))
          tile.style.backgroundImage = 'url(' + icon.src + ')'
        }),
      )
      await document.fonts.ready
    },
    { poster, atlas },
  )
  const gaps = await p
    .locator('article')
    .evaluateAll((els) =>
      els.map((el) =>
        Math.round(
          el.querySelector('footer').getBoundingClientRect().top -
            el.querySelector('main').getBoundingClientRect().bottom,
        ),
      ),
    )
  console.log('Space before footer', gaps)
  assert(gaps.length === 4 && gaps.every((n) => n >= 5))
  await p.pdf({
    path: fileURLToPath(source('docs/preview/tide-guide.pdf')),
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  })
} finally {
  await browser.close()
}
