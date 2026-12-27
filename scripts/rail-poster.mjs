// A3 landscape plate, shared with the interactive atlas. Keep the labels as
// live text and the railway as vector paths in Chromium's PDF output.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stations, tracks, crossings, siding, expressNames, expressRoutes } from '../src/railNetwork.js'
import { realms } from '../src/meridian.js'
import { points, railPath } from '../src/atlasLayout.js'

const project = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(process.argv[2] || resolve(project, 'dist'))
await mkdir(output, { recursive: true })
const file = resolve(output, 'Last-Train-Railway')
const image = (await readFile(resolve(project, 'assets/rail-meridian.webp'))).toString('base64')
const { version } = JSON.parse(await readFile(resolve(project, 'package.json'), 'utf8'))
const navy = '#0b1d2f',
  gold = '#ffd68c',
  bronze = '#c69356',
  rose = '#ffb2ac',
  ruby = '#a51f37',
  cream = '#fff4d8'
const text = (x, y, copy, size, fill = cream, cls = '', anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" class="${cls}" font-size="${size}">${copy}</text>`
const move = (x, y, body, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`
const turn = (angle, body) => `<g transform="rotate(${angle})">${body}</g>`
const circle = (r, fill, stroke = 'none', w = 1) =>
  `<circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const path = (d, stroke, sw = 1, fill = 'none', dash = '') =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${sw}" fill="${fill}" stroke-dasharray="${dash || 'none'}"/>`
const pair = (content) => content + `<g transform="scale(-1 1)">${content}</g>`
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const diamond = (x = 0, y = 0, r = 5, color = gold) =>
  move(x, y, path('M0-5 5 0 0 5-5 0Z', 'none', 0, color), r / 5)
const burst = repeat(8, (i) => turn(i * 45, path('M0-6V-14', gold, 2.2)))
const wing = pair(
  path(
    'M-13-3 -49-13 -44-6 -15 1ZM-16 3 -40-3 -34 3 -14 7ZM-15 9 -30 6 -23 12 -12 14Z',
    'none',
    0,
    'url(#brass)',
  ),
)
const wheel =
  wing +
  circle(18, navy, gold, 2.5) +
  burst +
  circle(13, 'none', gold, 1.5) +
  circle(6, 'url(#brass)', gold, 1) +
  circle(2.5, navy)
const compass = move(
  126,
  770,
  circle(76, '#061828b9', bronze, 1) +
    circle(72, 'none', gold, 1.5) +
    circle(50, 'none', gold) +
    circle(44, 'none', bronze) +
    repeat(48, (i) => turn(i * 7.5, path('M0-50v' + (i % 3 ? 3 : 6), gold, 1.3))) +
    repeat(4, (i) => turn(45 + i * 90, path('M-5-7 0-38 5-7Z', bronze, 1, navy))) +
    repeat(4, (i) =>
      turn(
        i * 90,
        path('M-10 0 0-54 10 0Z', gold, 1.4, i === 0 ? '#cb5746' : navy) +
          path('M0-54 0 0 10 0Z', 'none', 0, 'url(#brass)'),
      ),
    ) +
    circle(9, navy, gold, 2) +
    diamond(0, 0, 6) +
    text(0, -55, '北', 15, gold) +
    text(0, 67, '南', 13) +
    text(-61, 5, '西', 13) +
    text(61, 5, '东', 13),
)
const seals = [
  path(
    'M-11 6V-8Q-11-13 0-13Q11-13 11-8V6L8 9H-8ZM-8 9L-13 15M8 9L13 15M-9 13H9M-11-2H11M0-12V-2',
    'currentColor',
    2,
  ) + pair(move(6, 3, circle(2, 'currentColor'))),
  path(
    'M-6 7 -4-6H4L6 7M-7-6H7M-4-6V-11H4V-6M-6-11 0-16 6-11ZM-16 7Q-11 4-6 7T4 7T15 7M-15 12Q-10 9-5 12T5 12T15 12',
    'currentColor',
    1.8,
  ) + pair(path('M6-9L16-11M6-8L16-6', 'currentColor', 1.5)),
  path('M-17 11 -4-11 3 1 8-5 17 11ZM-10 0 -5-2 -2 2 1-2M3 1 9 11', 'currentColor', 2) +
    diamond(6, -11, 4, 'currentColor'),
  circle(8, 'none', 'currentColor', 2.2) +
    repeat(12, (i) => turn(30 * i, path('M0-12V-16', 'currentColor', 2))) +
    diamond(0, 0, 5, 'currentColor'),
  path('M-8 8Q-16-7 0-10Q10-11 13-15Q16 12-8 8ZM-14 15 5-4M-4 5V-3M0 2H7', 'currentColor', 2),
]
function address(realm, i) {
  const { color, name } = realm
  const [a, b] = expressRoutes[i]
  const addressOf = (id) => String(id + 1).padStart(2, '0') + ' ' + stations[id].name
  return move(
    73 + i * 309,
    988,
    `<g color="${color}">` +
      circle(29, navy, color, 1.6) +
      circle(25, 'none', color, 0.65) +
      repeat(4, (k) => turn(k * 90, diamond(0, 29, 2.7, color))) +
      seals[i] +
      '</g>' +
      text(45, -4, name, 23, color, 'serif', 'start') +
      diamond(151, -12, 3, bronze) +
      text(165, -5, expressNames[i], 18, rose, '', 'start') +
      text(45, 22, addressOf(a) + ' ↔ ' + addressOf(b), 15, cream, 'pair', 'start') +
      (i !== 4 ? path('M262-25V24', '#766951', 1) + diamond(262, 0, 3) : ''),
  )
}
// Label bearings keep the clock tower, bridges and adjoining tracks visible.
const mapHeight = 902
const offsets = [
  [62, 34],
  [0, -34],
  [0, -34],
  [71, -25],
  [-70, 0],
  [-67, 23],
  [55, 34],
  [67, 19],
  [-79, -23],
  [67, 0],
  [0, 34],
  [69, 8],
  [18, -48],
  [80, -16],
  [0, -34],
  [-80, 18],
  [55, -34],
  [-67, -23],
  [0, 34],
  [-67, 0],
  [-56, 41],
  [-55, 34],
  [-49, 25],
  [0, -34],
  [-66, -16],
  [0, -34],
  [-73, 5],
  [-49, 38],
  [55, -34],
  [-67, 0],
  [67, 0],
  [55, 34],
  [0, -40],
  [0, -34],
  [0, -34],
  [55, -34],
  [0, 34],
  [-55, -34],
  [0, -34],
  [68, 11],
]
function caption(station, i) {
  const [x, y] = points[i]
  const [cx, cy] = offsets[i],
    name = station.name,
    color = realms[station.realm].color
  const size = i === 0 ? 23 : 20
  const w = name.length * size + 18
  const label = move(
    cx,
    cy,
    `<rect x="${-w / 2}" y="-16" width="${w}" height="32" rx="5" fill="#07192ddf"/>` +
      text(0, 7, name, size, i === 0 ? gold : '#fffaf0', 'name'),
  )
  return move(
    x * 16,
    (y * mapHeight) / 100,
    label +
      circle(17, navy) +
      circle(14, color, navy, 1) +
      circle(11.8, 'none', '#17233866', 0.8) +
      text(0, 5, String(i + 1).padStart(2, '0'), 15, navy, 'num'),
  )
}
function link(d, side, bridge) {
  const color = bridge ? '#91ffef' : gold
  return (
    path(d, navy, 9) +
    path(d, color, 5, 'none', side ? '9 8' : '') +
    (side ? '' : path(d, navy, 1.5, 'none', '2 5'))
  )
}
// A continuous double red rail crosses over older tracks. Each riveted plate
// sits off the junctions, and the footer repeats both endpoint numbers.
function expressLink(d) {
  return path(d, navy, 14) + path(d, '#fff4d8', 10) + path(d, '#e32e48', 8) + path(d, rose, 2)
}
const plates = [
  [43.6, 37.6],
  [22.3, 26.5],
  [68.3, 24.8],
  [80.6, 61.8],
  [63.7, 84.1],
]
function plate(name, i) {
  const [x, y] = plates[i]
  return move(
    x * 16,
    (y * mapHeight) / 100,
    path('M-47 -15H47L56 0L47 15H-47L-56 0Z', navy, 5, ruby) +
      path('M-47 -15H47L56 0L47 15H-47L-56 0Z', rose, 1.6) +
      pair(diamond(46, 0, 3, cream)) +
      text(0, 6, name, 18, '#fffaf3', 'bridge'),
  )
}
const map =
  '<g transform="scale(1 ' +
  mapHeight / 960 +
  ')">' +
  tracks.map((_, i) => link(railPath(i), siding(i), crossings.has(i))).join('') +
  expressRoutes.map((_, i) => expressLink(railPath(tracks.length + i))).join('') +
  '</g>' +
  stations.map(caption).join('') +
  expressNames.map(plate).join('')
const key = (x, label, side, bridge) =>
  move(
    x,
    1076,
    (side === 'express' ? expressLink('M0 0H52') : link('M0 0H52', side, bridge)) +
      text(66, 6, label, 17, side === 'express' ? rose : cream, '', 'start'),
  )
const bar = pair(
  path('M-141 0H-367M-176 6H-298', bronze, 1) +
    diamond(-152, 0, 5) +
    diamond(-330, 0, 3) +
    path('M-122 0 -131-6 -140 0 -131 6Z', gold, 1.2),
)
const corners = pair(
  path('M-766 36V15H-716M-759 15V29H-782M-782 33V98M-755 22H-736', gold, 1.4) + diamond(-782, 15, 5),
)
const title =
  move(86, 58, wheel) +
  text(151, 61, '末日列车', 32, cream, 'serif', 'start') +
  text(153, 86, 'G O Y Y U I    /    ' + version, 14, gold, 'num', 'start') +
  move(800, 57, bar) +
  text(800, 69, '铁道复兴', 44, cream, 'title') +
  text(800, 91, '五 境 铁 道 全 线 图', 17, gold) +
  text(1224, 70, stations.length, 38, gold, 'display') +
  text(1266, 68, '站', 19, cream) +
  diamond(1296, 60, 4) +
  text(1340, 70, tracks.length, 38, gold, 'display') +
  text(1393, 68, '原线', 19, cream) +
  diamond(1434, 60, 4) +
  text(1465, 70, expressRoutes.length, 38, rose, 'display') +
  text(1508, 68, '专线', 19, rose)
const art = `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><title>《末日列车》${version} · 铁道复兴 · 五境铁道全线图</title>
<style>
@page{size:420mm 297mm;margin:0}
body{margin:0;background:${navy};-webkit-print-color-adjust:exact;print-color-adjust:exact}
svg{display:block;font:700 20px "Noto Sans CJK SC","Microsoft YaHei",sans-serif}
.serif,.title,.display{font-family:"Noto Serif CJK SC","Songti SC",serif;letter-spacing:2px}
.title{letter-spacing:8px}
.num{font-family:Arial,sans-serif;font-weight:700}
@media print{svg{zoom:.991}}
</style><body>
<svg width="1600" height="1131" viewBox="0 0 1600 1131" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round">
<defs>
  <linearGradient id="brass" x2="0%" y2="100%"><stop stop-color="#fffbd9"/><stop offset="55%" stop-color="#ffdd8d"/><stop offset="100%" stop-color="#b46d33"/></linearGradient>
  <linearGradient id="edge" x2="0%" y2="100%"><stop stop-color="#081726"/><stop offset=".07" stop-color="${navy}"/><stop offset=".125" stop-color="${navy}" stop-opacity=".22"/><stop offset=".45" stop-color="#020e20" stop-opacity=".18"/><stop offset=".79" stop-color="#020e20" stop-opacity=".22"/><stop offset=".85" stop-color="${navy}"/><stop offset="1" stop-color="#061725"/></linearGradient>
</defs>
<image x="0" y="87" width="1600" height="${mapHeight}" preserveAspectRatio="xMidYMid slice" href="data:image/webp;base64,${image}"/>
<rect width="1600" height="1131" fill="url(#edge)"/>
${title}
${move(0, 87, map + compass)}
<path d="M40 945H1560M40 1039H1560" stroke="${bronze}" fill="none"/>
${realms.map(address).join('')}
${key(57, '境内线', false, false) + key(205, '跨境线', false, true) + key(353, '联络线', true, false) + key(501, '复兴专线', 'express')}
${move(679, 1076, path('M0-23V23', bronze, 1) + diamond(0, 0, 4))}
${text(710, 1069, '联络线', 17, gold, '', 'start') + text(806, 1069, '到访虚线两端的车站后自动开放。', 17, cream, '', 'start')}
${text(710, 1096, '复兴专线', 17, rose, '', 'start') + text(806, 1096, '到访两端车站，让本境的主站、货场和工坊全部复工，再完成接轨即可通车。', 17, cream, '', 'start')}
<rect x="18" y="15" width="1564" height="1101" fill="none" stroke="${bronze}" stroke-width="1.2"/>
${move(800, 0, corners) + move(800, 1131, turn(180, corners))}
</svg></body></html>`
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1131 }, deviceScaleFactor: 3.125 })
  await page.setContent(art, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  // Measure the rendered Chinese labels with the actual print fonts. Catch
  // missing names, substitutions that grow too wide, and occluded station IDs.
  await page.evaluate(
    ({ stations, expressNames }) => {
      const errors = []
      for (const [selector, expected] of [
        ['.name', stations],
        ['.bridge', expressNames],
      ]) {
        const actual = [...document.querySelectorAll(selector)].map((el) => el.textContent)
        if (actual.join() !== expected.join()) errors.push('Missing label in ' + selector)
      }
      const boxes = []
      for (const el of document.querySelectorAll('text')) {
        const plate = el.matches('.name,.bridge') ? el.parentNode : el
        const { left, top, right, bottom } = plate.getBoundingClientRect()
        if (el.matches('.pair') && right - left > 210) errors.push('Footer too wide: ' + el.textContent)
        const name = el.textContent
        if (left < 18 || right > 1582 || top < 15 || bottom > 1116) errors.push('Outside border: ' + name)
        if (el.classList.contains('title')) continue // Subtitle occupies the font's descender space.
        for (const b of boxes)
          if (left < b.right && right > b.left && top < b.bottom && bottom > b.top)
            errors.push(name + ' overlaps ' + b.name)
        boxes.push({ name, left, top, right, bottom })
      }
      if (errors.length) throw Error(errors.join(', '))
    },
    { stations: stations.map((s) => s.name), expressNames },
  )
  await page.pdf({ path: file + '.pdf', preferCSSPageSize: true, printBackground: true })
  const jpeg = await page.screenshot({ type: 'jpeg', quality: 95 })
  // Mark Chromium's JFIF output with its A3 print density, without re-encoding.
  if (jpeg.toString('ascii', 6, 11) === 'JFIF\0') {
    const dpi = Math.round((5000 * 25.4) / 420)
    jpeg[13] = 1
    jpeg.writeUInt16BE(dpi, 14)
    jpeg.writeUInt16BE(dpi, 16)
  }
  await writeFile(file + '.jpg', jpeg)
  console.log(
    'A3 · ' +
      stations.length +
      ' stations, ' +
      tracks.length +
      ' regular + ' +
      expressRoutes.length +
      ' express · ' +
      file +
      '.{jpg,pdf}',
  )
} finally {
  await browser.close()
}
