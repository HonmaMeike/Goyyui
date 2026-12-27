// Play the workbench in isolation, without an existing profile or a game build.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dir = process.env.PLAY_OUTPUT || 'playtest-output'
await mkdir(dir, { recursive: true })
const { outputFiles } = await build({
  stdin: {
    resolveDir: root,
    contents: `
    import { tableView, tableCommand, tableReady, tableKey } from './src/trackTableUI.js'
    const box = document.querySelector('dialog')
    const f = {box}
    window.openTable = (route,replay=false)=>{
      f.modal = {kind:'rrTable',route,replay}
      box.innerHTML=tableView(f,f.modal)
      if (!box.open) box.showModal()
      else box.querySelector(".fDialogTop button").focus()
    }
    box.addEventListener('keydown',e=>tableKey(f,e,e.code))
    box.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if (!b || b.disabled) return
      const { f:cmd,id }=b.dataset
      if(cmd==='rrLight' && tableReady(f.modal)) return box.close()
      if(cmd==='back'||cmd==='close') return box.close()
      tableCommand(f,cmd,id,b)
    })
    openTable(Number(new URLSearchParams(location.search).get('route')??-1))
  `,
  },
  write: false,
  bundle: true,
  format: 'iife',
})
const styles = [
  'palette',
  'game',
  'railFleetArt',
  'railFleetBase',
  'railFleetDialogs',
  'postalCommon',
  'trackTable',
]
let css = (await Promise.all(styles.map((name) => readFile(root + 'src/' + name + '.css', 'utf8')))).join(
  '\n',
)
for (const name of ['rail-parchment.webp', 'rail-walnut.webp']) {
  css = css.replaceAll(
    'asset:' + name,
    'data:image/webp;base64,' + (await readFile(root + 'assets/' + name)).toString('base64'),
  )
}
css = css.replaceAll(/asset:[\w.-]+/g, 'data:,')
const html = `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style>
<body><div id="game" class="fleet fTheme"><div id="hud"><dialog id="fModal" data-kind="rrTable" class="fDialog" aria-labelledby="fTitle"></dialog></div></div>
<script>${outputFiles[0].text}</script></body></html>`
if (process.env.TABLE_DEMO) await writeFile(dir + '/table.html', html)
const exe = process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath: exe })
const errors = []
try {
  for (const touch of [true, false]) {
    const p = await browser.newPage({ offline: true, hasTouch: touch, isMobile: touch })
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.setContent(html)
    const hit = async (sel) => p.locator(sel)[touch ? 'tap' : 'click']({ timeout: 10000 })
    const sizes = touch
      ? [
          [320, 568],
          [390, 844],
          [844, 390],
          [460, 320],
          [568, 320],
          [380, 460],
          [375, 576],
          [640, 800],
          [430, 932],
        ]
      : [
          [720, 600],
          [1280, 800],
        ]
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      for (const route of [-1, 0, 1, 2, 3, 4]) {
        await p.evaluate((r) => window.openTable(r), route)
        const issues = await p.evaluate(() => {
          const bad = []
          for (const b of document.querySelectorAll('dialog,button,.tieSlip,.tieRoute,.tieMeter,.tieTip')) {
            const r = b.getBoundingClientRect()
            if (
              r.left < 0 ||
              r.top < 0 ||
              r.right > innerWidth + 1 ||
              r.bottom > innerHeight + 1 ||
              b.scrollWidth > b.clientWidth + 1 ||
              b.scrollHeight > b.clientHeight + 1
            )
              bad.push([b.className, r.width, r.height, b.scrollWidth, b.scrollHeight])
            if (
              b.tagName === 'BUTTON' &&
              !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            )
              bad.push(b.outerHTML.slice(0, 60))
          }
          return bad
        })
        if (issues.length) errors.push([width, height, route, issues])
        if (route === -1 || route === 4)
          await p.screenshot({ path: dir + '/table-' + width + '-' + route + '.png', animations: 'disabled' })
      }
    }
    const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 800 }
    await p.setViewportSize(viewport)
    await p.evaluate(() => window.openTable(-1))
    if (!touch) {
      await p.keyboard.press('ArrowRight')
      assert.equal(await p.locator('.tieMark:focus').count(), 1)
      await p.keyboard.press('Enter')
      await p.keyboard.press('z')
      await p.keyboard.press('ArrowUp')
      await p.keyboard.press('Enter')
      await p.keyboard.press('ArrowUp')
      await p.keyboard.press('ArrowUp')
      await p.keyboard.press('Space')
      assert.equal(await p.locator('[data-f=rrLight]').count(), 1)
      await p.keyboard.press('Enter')
      assert.equal(await p.locator('dialog[open]').count(), 1, 'no implicit dispatch')
      await hit('[data-f=tieReset]')
    }
    await hit('.tieMark')
    await hit('.tieMark')
    assert.equal(await p.locator('[data-f=rrLight]').count(), 1)
    const ride = await p.locator('.tieRide').evaluate((svg) => {
      svg.pauseAnimations()
      const train = svg.querySelector('.tieRun')
      const point = (time) => {
        svg.setCurrentTime(time)
        const { e, f } = train.getCTM()
        return [e, f]
      }
      const start = point(0)
      const finish = point(2)
      const middle = point(0.85)
      return start[0] < middle[0] && middle[0] < finish[0] && start[1] > middle[1] && middle[1] > finish[1]
    })
    assert.equal(ride, true, 'test locomotive moves along both bends')
    await p.screenshot({ path: dir + '/table-train-' + viewport.width + '.png', animations: 'disabled' })
    await hit('[data-f=tieUndo]')
    await hit('[data-f=tieReset]')
    assert.equal(await p.locator('[data-f=rrLight]').count(), 0)
    for (const r of [0, 1, 2, 3, 4]) {
      await p.evaluate((r) => {
        document.documentElement.dataset.livery = r % 2 ? 'orchid' : 'carbon'
        window.openTable(r, r === 4)
      }, r)
      await hit('[data-f=tieHint]')
      await hit('.tieMark')
      await hit('[data-f=tieAuto]')
      if (r === 4) {
        await p.emulateMedia({ reducedMotion: 'reduce' })
        assert.equal(await p.locator('.tieRun').isVisible(), false)
        await p.screenshot({ path: dir + '/table-ready-' + viewport.width + '.png', animations: 'disabled' })
      }
      await hit('[data-f=rrLight]')
      assert.equal(await p.locator('dialog[open]').count(), 0)
    }
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log('Track table · touch, keyboard, mouse, six routes, eleven sizes, three liveries')
} finally {
  await browser.close()
}
