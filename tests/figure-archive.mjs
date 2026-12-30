// A different tint, texture or file name should not pass for a different
// sculpt. Also catch an old offline guide shipped beside a newer game.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { passengers } from '../src/fleetCast.js'
import { wardrobeFor, propFor } from '../src/figure/bank.js'
import { modelData } from '../src/figure/form.js'
import { readFigures } from '../scripts/figure/archive.mjs'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const marker = Buffer.from('<script id="rail-figure" type="application/octet-stream">')
async function embedded(file, ids) {
  const doc = await readFile(new URL('../dist/' + file, import.meta.url))
  const start = doc.indexOf(marker)
  assert(start > 0 && doc.indexOf(marker, start + 1) === -1, 'missing or duplicate figure archive in ' + file)
  const end = doc.indexOf('</script>', start + marker.length)
  assert(end > start)
  const bytes = doc.subarray(start + marker.length, end)
  assert(bytes.equals(Buffer.from(await readFigures(ids))), file + ' has stale or missing passenger assets')
  const data = JSON.parse(bytes)
  const info = { file, sha256: sha(doc), archive: sha(bytes), parts: Object.keys(data).length }
  console.log('PASS', file, info.parts, 'embedded assets match the source')
  return { data, info }
}

const { data: game, info: main } = await embedded('Rail.html')
const { data: crew, info: guide } = await embedded(
  'Crew-80.html',
  passengers.map((p) => p.id),
)
for (const [key, value] of Object.entries(crew)) assert(value === game[key], key + ' differs in the guide')
const cabinOnly = Object.keys(game)
  .filter((key) => !crew[key])
  .sort()
assert.deepEqual(cabinOnly, ['prop-book', 'prop-hammer', 'prop-spoon', 'prop-tray'])
const cache = new Map()
function part(key) {
  if (cache.has(key)) return cache.get(key)
  const pieces = modelData(gunzipSync(Buffer.from(crew[key], 'base64')))
  const shape = createHash('sha256')
  let near = 0,
    far = 0,
    shaded = 0
  for (const piece of pieces) {
    if (!piece.positions) continue
    shape.update(piece.positions).update(piece.near)
    near += piece.near.length / 3
    far += (piece.far.length || piece.near.length) / 3
    for (const sample of piece.shade) if (sample < 246) ++shaded
  }
  assert(near > 0 && far > 0, key + ' geometry missing')
  const entry = { near, far, shaded, shape: shape.digest('hex') }
  cache.set(key, entry)
  return entry
}
const people = passengers.map(({ id, name }) => {
  const keys = wardrobeFor(id)
  const prop = propFor(id, 'hello')
  if (prop) keys.push('prop-' + prop)
  const signature = id === 12 ? 'sailor' : 'sig-' + id
  assert(keys.includes(signature), name + ' lacks personal sculpt')
  if (id !== 12) assert(crew['contact/' + id], name + ' lacks facial contact shadows')
  const parts = keys.map(part)
  assert(
    parts.some((p) => p.shaded > 0),
    name + ' has no baked shadows',
  )
  return {
    number: id + 1,
    name,
    keys,
    near: parts.reduce((total, p) => total + p.near, 0),
    far: parts.reduce((total, p) => total + p.far, 0),
    signature: part(signature).shape,
  }
})
assert.equal(new Set(people.map((p) => p.signature)).size, people.length, 'repeated personal sculpt')
console.log(
  'PASS',
  people.length,
  'distinct personal geometries. The only game extras are',
  cabinOnly.join(', '),
)
if (process.env.PLAY_OUTPUT) {
  await mkdir(process.env.PLAY_OUTPUT, { recursive: true })
  await writeFile(
    join(process.env.PLAY_OUTPUT, 'figure-archive.json'),
    JSON.stringify({ main, guide, cabinOnly, people }, null, 2) + '\n',
  )
}
