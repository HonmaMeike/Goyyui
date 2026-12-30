// Fit each head after assembling the actual headwear, face and haircut.
// Only the extra ambient shading is packaged. Shared geometry is unchanged.
import { Group } from 'three'
import { mkdir, mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { installArchive, sculpt } from '../../src/figure/form.js'
import { readFigures } from './archive.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const bake = await mkdtemp(join(tmpdir(), 'rail-contact-'))
const target = join(root, 'assets/figures/contact')
const path = join(bake, 'portrait.bin')
const requested = process.argv.slice(2).map(Number)
const ids = requested.length ? requested : Array.from({ length: 80 }, (_, i) => i)
try {
  await mkdir(target, { recursive: true })
  installArchive(await readFigures(ids, false))
  for (const id of ids) {
    if (id === 12) continue // The original complete sculpt was already baked in one pass.
    const a = sculpt(new Group(), id, 'hello')
    const g = a.joints.head.children.find((m) => m.isMesh).geometry
    const { position, normal, finish } = g.attributes
    const triangles = Uint32Array.from(g.index.array.subarray(0, g.drawRange.count))
    const raw = new Uint32Array([position.count, triangles.length / 3])
    await writeFile(
      path,
      Buffer.concat(
        [raw, position.array, normal.array, finish.array, triangles].map((v) => Buffer.from(v.buffer)),
      ),
    )
    a.dispose()
    execFileSync(
      process.env.BLENDER || 'blender',
      [
        '-b',
        '--factory-startup',
        '--python-exit-code',
        '1',
        '--python',
        join(root, 'scripts/figure/contact.py'),
        '--',
        path,
      ],
      { stdio: 'inherit' },
    )
    const bytes = await readFile(path)
    if (bytes.byteLength !== position.count) throw Error('Bad contact data ' + id)
    const file = gzipSync(bytes, { level: 9 })
    await writeFile(join(target, id + '.gz'), file)
    console.log(
      id,
      position.count,
      'vertices',
      bytes.filter((x) => x > 0).length,
      'contact',
      file.length,
      'bytes',
    )
  }
} finally {
  await rm(bake, { recursive: true, force: true })
}
