import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { giants } from '../src/cataclysm/catalog.js'

// Package the manual as one self-contained file. The article, table of
// contents and direct jumps into the 3D viewer also work without scripts.
const file = (name) => new URL(name, import.meta.url)
const asset = (key) =>
  'data:image/webp;base64,' + readFileSync(file('../assets/' + key + '.webp')).toString('base64')
const fragment = (id) => 'href="#' + id + '"'
const shortcuts = [
  ['怎么接回旧港居民', '鸣钟归航'],
  ['噬钟者怎么打', '噬钟者攻略'],
  ['在站台拍一张合照', '画质与拍照'],
  ['怎么挑战万怪无尽', '万怪无尽'],
  ['跟汐月开第一趟车', '汐月的七节课'],
  ['自由选关和战败再战', '选关与再战'],
  ['怎么迎战断轨巨神', '迎战巨神'],
  ['怎么修好第一座桥', '修第一座桥'],
  ['想从中央车站重新开始', '备份与重置'],
]

export function fieldManual(version, body) {
  const contents = Array.from(body.matchAll(/<h([23]) id="([^"]+)">([^<]+)<\/h\1>/g))
  assert(contents.length && shortcuts.every(([id]) => contents.some(([, , key]) => key === id)))
  const nav = contents
    .map(([, level, id, title]) => `<a class="l${level}" ${fragment(id)}>${title}</a>`)
    .join('')
  const steps = shortcuts
    .map(([id, text], i) => `<a ${fragment(id)}><small>0${i + 1}</small>${text}</a>`)
    .join('')
  const deck = giants
    .map(
      ({
        id,
        name,
        color,
      }) => `<a href="Giants.html#${id}" style="--tone:#${color.toString(16).padStart(6, '0')}">
    <img width="640" height="448" src="${asset('giant-' + id)}" alt="">${name}</a>`,
    )
    .join('')
  const article = body.replace(/<h1\b.*?<\/h1>/, '')
  assert(!article.includes('<h1'))
  return `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>末日列车 ${version} · 试玩说明</title>
<meta name="theme-color" content="#fff2e2">
<style>:root{--manual-paper:url("${asset('rail-parchment')}");--manual-station:url("${asset('bell-return')}")}
${readFileSync(file('field-manual.css'), 'utf8')}
</style>
<body id="top">
<header><div><a href="Rail.html">开始游戏</a><a href="Giants.html">巨兽图鉴</a><a href="Crew-80.html">乘务图鉴</a><a href="#top">回到目录</a></div></header>
<main>
<section class="cover" aria-labelledby="edition">
  <b>列车长手册　·　${version}</b>
  <h1 id="edition">末日列车 <span>鸣钟归航</span></h1>
  <p><a href="Crew-80.html#compare-13">转一转汐月的手办</a>，或到车站拍照。<br><a href="Railway.pdf">打开全线图 · 40 站 / 52 线 / 5 专线</a></p>
</section>
<nav class="first" aria-label="第一趟车">${steps}</nav>
<section id="lookup" hidden role="search" aria-label="查阅手册">
  <div class="bar">
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    <input type="search" placeholder="搜打法、车厢、乘客…" aria-label="搜索手册" autocomplete="off" maxlength="80" aria-controls="results">
    <button type="button" hidden>清空</button>
  </div>
  <p role="status"></p>
  <div id="results"></div>
</section>
<details>
  <summary>全部目录　<small>${contents.length} 节</small></summary>
  <nav class="contents" aria-label="玩法目录">${nav}</nav>
</details>
<section class="index" aria-label="巨兽拆解">
  <p><strong>先拆哪儿？</strong> 点图转动巨兽，试拆弱点。</p>
  <div>${deck}</div>
</section>
<article id="book">${article}</article>
</main>
<script>${readFileSync(file('field-search.js'), 'utf8')}</script>
</body></html>`
}
