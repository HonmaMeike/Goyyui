// Phone-sized reference for players who want to keep the game full screen.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const path = (name) => fileURLToPath(new URL('../' + name, import.meta.url))
const { version } = JSON.parse(readFileSync(path('package.json'), 'utf8'))
const embed = (file, type) => 'data:image/' + type + ';base64,' + readFileSync(path(file)).toString('base64')
const face = embed('assets/rail-coach.webp', 'webp')
const pages = [
  {
    title: '把列车开出车站',
    call: '列车长，第一炮交给你！',
    pic: 'station',
    alt: '站台下方的编组与出发按钮',
    steps: [
      ['加动力', '点「编组」，用 120 铆币升级车头。想先试车，选「直接学开车」。'],
      ['上路', '点「出发」。炮手自动迎敌，点一个敌人，全车就会优先攻击它。'],
      ['开主炮', '等「主炮」亮起，点它开火。键盘按 Q 或空格，受伤后按 E 抢修。'],
    ],
    tip: '想自己玩就点「跳过引导」。回到车站，点问号里的「车站实操引导」，再点「选课」就能复习。',
  },
  {
    title: '自己挑一关',
    call: '先看敌情，再决定要不要出发。',
    note: '战斗中换关需要再次确认',
    pic: 'boss',
    alt: '输入 25，查看首领和战败风险',
    steps: [
      ['在哪里选', '点车站底部或战斗左上角的关卡号。战斗时还可以按 M 打开。'],
      ['试着输入 25', '看首领、满血试算和基础奖励。只预览不花资源，关掉也不会换关。'],
      ['选一种打法', '「逐步增难」每胜一场升一关。「固定难度」适合刷物资，胜败都留在所选关。'],
    ],
    tip: '确认后从本段起点重开，保留原路线。跳关只领打赢的那一关，打破最高通关纪录才有首通奖。',
  },
  {
    title: '打不过，先整备',
    call: '关卡是难度，程数是你走过的路。',
    note: '整备时不会花掉招募券',
    pic: 'regroup',
    alt: '回到第一关获得首胜，提示再胜两场',
    steps: [
      ['退回整备', '推关失利后降低难度。还没有通关纪录时，从第 1 关开始。'],
      ['连胜三场', '看结算条提示还要赢几场。整备完成，自动挑战最高纪录的下一关。'],
      ['管好铆币', '新档默认留 1,000 铆币，每次整备胜利最多强化一次车头或已装炮的炮位。'],
    ],
    tip: '点「挂机 → 战术」可关掉整备后再战。要自己升级，去「挂机 → 整备 → 自动升级」选「关闭」。',
  },
  {
    title: '把人和炮配好',
    call: '七节实操，挑你想练的那一节。',
    note: '每台车头自带一门专属主炮',
    pic: 'mount',
    alt: '炮塔工坊列出适配武器与炮手',
    steps: [
      ['招募乘客', '招募一次用 1 张券。先点「不花券」，用初始乘客也能练习上阵。'],
      ['先看再换', '进「乘务 → 强度推荐」，对比整列火力和耐久。点「一键上阵」才会换人。'],
      ['给战车装炮', '车库里选铁壁战车，点炮位查看可用武器。换炮保留炮位等级，辅助车厢不装炮。'],
    ],
    tip: '准备好就回车站点「末日狂潮」。五档威胁全部开放，新车建议先试 I。巨神核心暴走时记得开主炮。',
  },
]
const style = `
@page{size:600px 1000px;margin:0}
*{box-sizing:border-box}
body{margin:0;font:21px/1.48 "Noto Sans CJK SC",sans-serif;color:#442314}
article{position:relative;width:600px;height:1000px;break-after:page;background:linear-gradient(160deg,#ffdf9e,#fff5db 23%,#fffdf6 65%,#ffefc8)}
article:last-child{break-after:auto}
header,footer{display:flex;align-items:center;justify-content:space-between;padding:0 30px;color:#fff7db;background:#4b2016;font-weight:700}
header{height:52px;font-size:18px;letter-spacing:.8px}
header span{color:#ffcd76}
main{padding:0 30px}
.top{position:relative;height:163px;padding-top:26px}
h1{margin:0;font-weight:900;font-size:44px;letter-spacing:1px}
.sub{margin:5px 0 0;font-size:21px;color:#9d3016;font-weight:700}
.face{position:absolute;right:-12px;top:9px;width:146px;height:147px;background:url(${face}) no-repeat 0 0/300% 100%}
article:nth-of-type(2) .face,article:nth-of-type(3) .face{background-position:50% 0}
article:last-child .face{background-position:100% 0}
section{display:flex;align-items:center;gap:24px}
img{display:block;width:244px;height:auto;border-radius:12px;box-shadow:0 4px 9px #51240d2d}
ol{list-style:none;flex:1;margin:0;padding:0}
li{padding:15px 0}
li:first-child{padding-top:0}
li:last-child{padding-bottom:0}
li+li{border-top:2px dotted #e5c8a4}
b{display:block;color:#9e3014;font-size:23px}
li p{margin:7px 0 0;font-size:21px;line-height:1.52}
.wide{display:block}
.wide img{width:100%}
.wide ol{margin-top:14px}
.wide li{display:flex;align-items:baseline;gap:16px;padding:10px 0}
.wide b{min-width:80px}
.wide p{margin:0}
strong{display:block;margin:19px 0 0;font-size:20px;text-align:center;color:#9e3014;letter-spacing:1px}
aside{position:absolute;bottom:73px;width:540px;border-top:2px dashed #cc8d54;padding:18px 0 0;font-weight:700;line-height:1.5}
footer{position:absolute;width:100%;bottom:0;height:54px;font-size:17px}
footer a{color:#ffe097;text-decoration:none;border-bottom:1px solid #ffcc69}
`
const pagesHtml = pages
  .map(
    ({ title, call, pic, alt, steps, tip, note }, i) => `
<article>
  <header><span>末日列车　/　汐月的行车课</span> 0${i + 1}　/　04</header>
  <main>
    <div class="top"><h1>${title}</h1><p class="sub">${call}</p><div class="face"></div></div>
    <section class="${i ? '' : 'wide'}">
      <img alt="${alt}" src="${embed('docs/preview/coach-' + pic + '.jpg', 'jpeg')}">
      <ol>${steps.map(([label, text]) => `<li><b>${label}</b><p>${text}</p></li>`).join('')}</ol>
    </section>
    ${note ? '<strong>—　' + note + '　—</strong>' : ''}
    <aside>${tip}</aside>
  </main>
  <footer><span>HonmaMeike Studio　·　${version}</span>
    <a href="https://honmameike.github.io/media/coach.mp4">44 秒实录 ↗</a>
    <a href="https://honmameike.github.io/play/">在线试玩 ↗</a>
  </footer>
</article>`,
  )
  .join('')
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const p = await browser.newPage({ viewport: { width: 600, height: 1000 }, offline: true })
  await p.setContent(
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>末日列车 · 汐月的行车课</title><style>${style}</style><body>${pagesHtml}</body></html>`,
  )
  await p.evaluate(() => document.fonts.ready)
  const gaps = await p.locator('article').evaluateAll((pages) =>
    pages.map((e) => {
      const pos = (s) => e.querySelector(s).getBoundingClientRect()
      return Math.floor(pos('aside').top - pos('section').bottom)
    }),
  )
  console.log('Clearance between steps and tips', gaps)
  assert.equal(gaps.length, 4)
  assert(gaps.every((gap) => gap > 3))
  await p.pdf({
    path: path('docs/preview/coach-guide.pdf'),
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  })
} finally {
  await browser.close()
}
