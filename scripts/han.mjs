// The game, companion book and extras must show Chinese offline even on
// systems with only Latin fonts installed. Keep the native families first.
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const script = fileURLToPath(import.meta.url)
const root = dirname(dirname(script))

export function characters() {
  const glyphs = new Set()
  function collect(file) {
    const body = readFileSync(join(root, file), 'utf8')
    for (const c of body.match(/[\p{Script=Han}\u3000-\u303f\uff01-\uff60]/gu) || []) glyphs.add(c)
  }
  for (const dir of ['src', 'scripts/giant-guide', 'scripts/figure']) {
    for (const f of readdirSync(join(root, dir), { recursive: true })) {
      if (/\.(?:m?js|html|css)$/.test(f)) collect(join(dir, f))
    }
  }
  for (const f of ['scripts/field-manual.mjs', 'scripts/crew-guide.mjs', '试玩说明.md', 'docs/CREW.md']) collect(f)
  return [...glyphs].sort().join('')
}

export function withHan(html) {
  const mark = '<style>'
  const from = html.indexOf(mark)
  const to = html.indexOf('</style>', from)
  assert(from !== -1 && to > from)
  const font = readFileSync(join(root, 'assets/rail-han.woff')).toString('base64')
  const license = readFileSync(join(root, 'assets/rail-han-license.txt'), 'utf8')
  assert(!license.includes('*/'))
  // Only terminal generic families in CSS declarations. Never rewrite HTML,
  // script strings, existing font URLs, or earlier names in the stack.
  const css = html.slice(from + mark.length, to).replace(
    /([\s,:])((?:sans-)?serif|monospace|system-ui)(?=\s*(?:!important\s*)?[;}])/g,
    "$1$2, 'Rail Han'",
  )
  assert(css.includes(", 'Rail Han'"))
  const fallback = '/* ' + license + ' */\n' +
    "@font-face{font-family:'Rail Han';font-display:swap;src:url('data:font/woff;base64," +
    font + "') format('woff')}\n"
  return html.slice(0, from + mark.length) + fallback + css + html.slice(to)
}

if (process.argv[1] && resolve(process.argv[1]) === script) process.stdout.write(characters())
