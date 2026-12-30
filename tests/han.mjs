import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { characters, withHan } from '../scripts/han.mjs'

// Read the real Unicode cmap. No system CJK font, network or Python needed.
function glyphFor(woff) {
  assert.equal(woff.toString('ascii', 0, 4), 'wOFF')
  const count = woff.readUInt16BE(12)
  const index = Array.from({ length: count }, (_, i) => 44 + i * 20).find(
    (at) => woff.toString('ascii', at, at + 4) === 'cmap',
  )
  assert(index)
  const start = woff.readUInt32BE(index + 4)
  const length = woff.readUInt32BE(index + 8)
  const full = woff.readUInt32BE(index + 12)
  const block = woff.subarray(start, start + length)
  const cmap = length === full ? block : inflateSync(block)
  assert.equal(cmap.length, full)
  const offset = Array.from({ length: cmap.readUInt16BE(2) }, (_, i) => 4 + i * 8)
    .map((n) => cmap.readUInt32BE(n + 4))
    .find((n) => cmap.readUInt16BE(n) === 4)
  assert(offset, 'Expected a format 4 Unicode cmap')
  const table = cmap.subarray(offset)
  const word = (i) => table.readUInt16BE(i)
  const size = word(6)
  return (code) => {
    if (code > 0xffff) return 0
    for (let i = 0; i < size; i += 2) {
      if (word(14 + i) < code) continue
      const first = word(16 + size + i)
      if (code < first) return 0
      const delta = word(16 + 2 * size + i)
      const at = 16 + 3 * size + i
      const range = word(at)
      const value = range ? word(at + range + 2 * (code - first)) : code
      return value ? (value + delta) & 65535 : 0
    }
    return 0
  }
}

test('every Chinese character in the game and guide has a glyph without system fonts', () => {
  const font = readFileSync(new URL('../assets/rail-han.woff', import.meta.url))
  const glyph = glyphFor(font)
  const text = [...characters()]
  assert(text.length > 2000)
  assert.equal(glyph(0x41), 0, 'The fallback must leave Latin letters alone')
  const missing = text.filter((c) => !glyph(c.codePointAt(0)))
  assert.equal(missing.join(''), '', 'Update with python3 scripts/subset-han.py: ' + missing.join(''))
  assert.equal(new Set([...'汐月洛蓝朝歌'].map((c) => glyph(c.codePointAt(0)))).size, 6)
})

test('keep native fonts ahead of Rail Han and include its licence, leaving scripts untouched', () => {
  const script = '<script>let x="system-ui;"</script>'
  const sample = '<style>body{font:14px Arial, sans-serif}b{font-family:system-ui;}</style>' + script
  const body = withHan(sample)
  assert(body.includes('SIL OPEN FONT LICENSE'))
  assert(body.includes('data:font/woff;base64,'))
  assert(body.includes("font:14px Arial, sans-serif, 'Rail Han'"))
  assert(body.includes("font-family:system-ui, 'Rail Han';"))
  assert(body.endsWith(script))
})
