import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { wardrobeKeys, wardrobeFor, propFor } from '../../src/figure/bank.js'

// Ship exactly the components reachable from the roster. A missing hat or
// incomplete garment must fail packaging, not an offline player's visit.
export async function readFigures(ids, contacts = true) {
  const files = ids
    ? [
        ...new Set(
          ids.flatMap((id) => {
            const keys = wardrobeFor(id)
            const prop = propFor(id, 'hello')
            if (prop) keys.push('prop-' + prop)
            return keys
          }),
        ),
      ]
    : wardrobeKeys
  const archive = {}
  for (const key of files) {
    const source = await readFile(new URL('../../assets/figures/' + key + '.gz', import.meta.url))
    const data = gunzipSync(source)
    const head = JSON.parse(data.toString('utf8', 4, 4 + data.readUInt32LE(0)))
    if (head.version !== 2 || !head.nodes?.length) throw Error('Invalid crew part ' + key)
    archive[key] = source.toString('base64')
  }
  if (contacts) {
    const roster = ids || Array.from({ length: 80 }, (_, id) => id)
    for (const id of roster) {
      if (id === 12) continue
      const source = await readFile(new URL('../../assets/figures/contact/' + id + '.gz', import.meta.url))
      archive['contact/' + id] = source.toString('base64')
    }
  }
  return JSON.stringify(archive)
}
