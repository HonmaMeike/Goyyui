// Produce an offline release with local links. Only public, named game
// assets enter the package, even when dist/ contains older builds or APKs.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'dist')
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
assert(/^\d+\.\d+\.\d+$/.test(version))
const name = `Last-Train-${version}-Play.zip`
const game = ['Rail.html', 'Crew-80.html', 'Crew-80.csv']
const guide = '试玩说明'
const source = readFileSync(join(root, guide + '.md'), 'utf8')
  .replaceAll('dist/', '')
  .replaceAll('https://honmameike.github.io/trials/giants/', 'Giants.html')
assert(source.split('\n')[0].includes(version), 'Please update the guide for this version')
const body = execFileSync('pandoc', ['-f', 'gfm', '-t', 'html5', '--wrap=none'], {
  input: source,
  encoding: 'utf8',
})
const nav = [...body.matchAll(/<h[23] id="([^"]+)">([^<]+)<\/h[23]>/g)]
  .map(([, id, title]) => `<a href="#${id}">${title}</a>`)
  .join('')
const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>末日列车 ${version} · 试玩说明</title>
<style>
*{box-sizing:border-box}
html{scroll-padding-top:72px;color-scheme:dark}
body{margin:0 auto;background:#0e1925;color:#dce7ed;font:16px/1.82 system-ui,"PingFang SC","Microsoft Yahei",sans-serif}
main,header div{max-width:950px;margin:auto;padding:0 clamp(16px,5vw,56px)}
header{position:sticky;top:0;background:#112437;border-bottom:1px solid #344858}
header div,nav{display:flex;align-items:center;gap:12px}
header div{height:60px} header a{font-weight:700;font-size:15px;text-decoration:none}
a{color:#8debd9;text-underline-offset:4px} a:hover{text-decoration:underline}
header a:first-child{margin-right:auto;background:#88ebd5;color:#0f2730;border-radius:8px;padding:7px 14px}
h1,h2,h3{line-height:1.35;color:#ffda90}h1{font-size:clamp(23px,5vw,36px);margin:35px 0 23px}
h2{font-size:24px;padding-top:30px;border-top:1px solid #304658;margin:42px 0 10px}h3{font-size:20px;margin-top:30px}
nav{flex-wrap:wrap;gap:6px;margin:12px 0 24px}nav a{font-size:14px;text-decoration:none;border:1px solid #345160;padding:6px 10px;border-radius:8px}
strong{color:#fff7e4}code{color:#f7d497}li{margin:8px 0}ol,ul{padding-left:1.4em}
table{width:100%;border-collapse:collapse;line-height:1.58;font-size:15px;margin:20px 0;background:#16293b}
th,td{text-align:left;padding:9px;border:1px solid #365064;vertical-align:top}
th{background:#203b4d;color:#a6f5e3}tr:nth-child(even){background:#192e41}
main{padding-bottom:80px;overflow-wrap:anywhere}
@media(max-width:600px){th,td{font-size:13px;padding:6px}header div{gap:10px}header a{font-size:14px}header a:first-child{padding:7px 11px}}
@media(max-width:375px){header div{padding-inline:9px;gap:8px}header a{font-size:13px}header a:first-child{padding-inline:8px}}
@media print{header,nav{display:none}body,*{background:white!important;color:black!important}table{break-inside:avoid}h2,h3{break-after:avoid}}
</style>
<body id="top">
<header><div><a href="Rail.html">开始游戏</a><a href="Giants.html">巨兽图鉴</a><a href="Crew-80.html">乘务图鉴</a><a href="#top">回到目录</a></div></header>
<main>${body.replace('</h1>', `</h1><nav aria-label="玩法目录">${nav}</nav>`)}</main>
</body></html>`
const folder = mkdtempSync(join(tmpdir(), 'last-train-web-'))
try {
  for (const file of game) copyFileSync(join(dist, file), join(folder, file))
  // Bundle the viewer separately so opening the game never loads the
  // guide's second 3D context. The Play link must stay on the local disk.
  const viewer = 'Giants.html'
  execFileSync(process.execPath, [join(root, 'scripts/giant-guide/build.mjs'), '--offline-game'], {
    env: { ...process.env, GUIDE_OUTPUT: join(folder, viewer) },
  })
  const viewerText = readFileSync(join(folder, viewer), 'utf8')
  assert(viewerText.includes('class="go" href="Rail.html"'))
  assert(!viewerText.includes('https://honmameike.github.io/play/'))
  const files = [...game, viewer, guide + '.md', guide + '.html']
  writeFileSync(join(folder, guide + '.md'), source)
  writeFileSync(join(folder, guide + '.html'), html)
  // Create from scratch so a previously released file can never linger.
  const archive = join(folder, name)
  execFileSync('zip', ['-q', '-9', archive, ...files], { cwd: folder })
  execFileSync('unzip', ['-t', archive])
  for (const file of game) {
    const data = execFileSync('unzip', ['-p', archive, file], { maxBuffer: 96 * 1024 * 1024 })
    assert(data.equals(readFileSync(join(dist, file))), file + ' differs from the original build')
  }
  copyFileSync(archive, join(dist, name))
  const digest = createHash('sha256').update(readFileSync(archive)).digest('hex')
  writeFileSync(join(dist, name + '.sha256'), digest + '  ' + name + '\n')
  console.log(name, digest)
} finally {
  rmSync(folder, { recursive: true, force: true })
}
