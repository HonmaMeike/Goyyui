// Build a lightweight, navigable offline contact album from unmodified
// station-camera exports. It is also usable without WebGL or Node.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { passengers } from '../../src/fleetCast.js'
import { artFrame } from '../../src/fleetCards.js'
import { withHan } from '../han.mjs'
import { makeQuality } from './quality.mjs'

const [input, output, supplement, quality] = process.argv.slice(2)
assert(input && output, 'Provide photo and album folders, and optionally an extra screenshots JSON file')
const src = resolve(input),
  dst = resolve(output)
assert.notEqual(src, dst)
const labels = { front: '正面', side: '侧面', back: '背面', portrait: '特写' }
const people = passengers.map(({ id, name, job, quote, grade, line, talent }) => ({
  id: id + 1,
  name,
  job,
  quote,
  grade,
  line,
  talent,
  art: artFrame(id),
}))
const pages = []
// Use the very same prints and framing as the in-game roster, including the
// initial three triptychs and the original radio crew.
await mkdir(join(dst, 'art'), { recursive: true })
for (const sheet of new Set(people.map((p) => p.art.sheet))) {
  const source = sheet ? 'rail-crew-' + sheet + '.webp' : 'crew.webp'
  await copyFile(new URL('../../assets/' + source, import.meta.url), join(dst, 'art', sheet + '.webp'))
}
const index = await readFile(new URL('./gallery.html', import.meta.url), 'utf8')
for (const mode of Object.keys(labels)) {
  const dir = join(dst, mode)
  await mkdir(dir, { recursive: true })
  for (const actor of people) {
    const file = String(actor.id).padStart(2, '0') + '.webp'
    const source = join(src, mode, file)
    const bytes = await readFile(source)
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', file)
    assert.ok(bytes.length > 11000, 'Missing image ' + source)
    await copyFile(source, join(dir, file))
  }
}
if (supplement) {
  await mkdir(join(dst, 'screens'), { recursive: true })
  for (const { path, title, group } of JSON.parse(await readFile(supplement, 'utf8'))) {
    const name = basename(path)
    assert(/^[a-z\d._-]+\.(jpg|png|webp)$/i.test(name))
    assert(title && group)
    const file = 'screens/' + name
    assert(!pages.some((page) => page.file === file), file)
    await copyFile(path, join(dst, file))
    pages.push({ file, title, group })
  }
}
assert.equal(index.split('<!-- STATION-ALBUM -->').length, 2, 'Missing gallery data slot')
if (quality) await makeQuality(resolve(quality), join(dst, 'quality.html'))
const data = JSON.stringify({ people, labels, pages, quality: !!quality }).replaceAll('<', '\\u003c')
await writeFile(
  join(dst, 'index.html'),
  withHan(index).replace('<!-- STATION-ALBUM -->', () => data),
)
console.log(
  people.length * Object.keys(labels).length,
  'portraits and',
  pages.length,
  'supplemental screenshots',
)
