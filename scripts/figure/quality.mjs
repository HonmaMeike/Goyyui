// Build a standalone, offline split view from the exported camera frames.
// The same bytes can travel with the photo album or be opened on their own.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { withHan } from '../han.mjs'
import { readFile, writeFile } from 'node:fs/promises'

const modes = ['lite', 'sharp', 'ultra', 'cinema']
const views = ['platform', 'cannon', 'pair', 'xiyue', 'chaoge']
const token = '<!-- STATION-QUALITY -->'
export async function makeQuality(folder, dest) {
  const metadata = JSON.parse(await readFile(join(folder, 'quality.json'), 'utf8'))
  assert.equal(metadata.length, views.length * modes.length)
  const photos = {}
  const unique = new Set()
  for (const view of views) {
    photos[view] = {}
    let camera
    for (const grade of modes) {
      const name = view + '-' + grade + '.webp'
      const item = metadata.find((m) => m.file === name)
      assert.equal(item?.grade, grade, name)
      const pose = [item.shot, item.subject, item.heading, item.zoom]
      camera ??= pose
      assert.deepEqual(pose, camera, name)
      const data = await readFile(join(folder, name))
      assert.equal(data.toString('ascii', 8, 12), 'WEBP', name)
      const key = createHash('sha256').update(data).digest('hex')
      assert.equal(key, item.digest, name)
      assert(!unique.has(key), name)
      unique.add(key)
      photos[view][grade] = 'data:image/webp;base64,' + data.toString('base64')
    }
  }
  const source = await readFile(new URL('./quality.html', import.meta.url), 'utf8')
  assert.equal(source.split(token).length, 2, 'quality data slot')
  await writeFile(
    dest,
    withHan(source).replace(token, () => JSON.stringify(photos)),
  )
  console.log('PASS', unique.size, 'distinct station photos packaged in', dest)
}
