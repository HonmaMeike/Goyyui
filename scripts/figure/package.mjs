// Bake the authored forms offline. Only the compact articulated mesh enters
// the web build; no editor, geometry generator or network assets are needed.
import * as T from 'three'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { encode } from './lod.mjs'
import { dyeKeys, wardrobeKeys } from '../../src/figure/bank.js'
import { finishes } from './clay.mjs'
import { sculptFace } from './face.mjs'
import { headdress } from './hat.mjs'
import { hairstyle } from './hair.mjs'
import { wardrobe } from './wardrobe.mjs'
import { limbs } from './limbs.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const scratch = await mkdtemp(join(tmpdir(), 'rail-figure-'))
const baked = join(scratch, 'form.bin')
const target = join(root, 'assets/figures')
await mkdir(target, { recursive: true })

const bones =
  /^(body|neck|head|hem|prop|bell|anemometer|satchel|trainTail|wheel|flyer|petHead|rabbit|planet|projection|prism|lift|wing[LR]|talon[LR]|blade[LR]|ball[1-3]|mallet[LR]|rotor[1-4]|signal[LR]|(arm|elbow|hand|sleeve|fore|cuff|grip|thigh|knee|boot|braid|cape|drop)[LR])$/
async function pack(key) {
  const body = new T.Group(),
    head = new T.Group(),
    neck = new T.Group()
  body.name = 'body'
  head.name = 'head'
  neck.name = 'neck'
  neck.position.y = 1.555
  head.position.y = 0.305
  body.add(neck)
  neck.add(head)
  const label = key.split('-').slice(1).join('-')
  if (key === 'sailor') {
    sculptFace(head)
    headdress(head)
    hairstyle(head)
    wardrobe(body)
    limbs(body)
  } else if (key === 'face') sculptFace(head)
  else if (key.startsWith('prop-')) {
    const prop = new T.Group()
    prop.name = 'prop'
    body.add(prop)
    if (label === 'rocket' || label === 'drone') (await import('./souvenirs.mjs')).souvenir(prop, label)
    else if (label.startsWith('item')) {
      const id = Number(label.slice(4))
      if (id <= 26) (await import('./cargoA.mjs')).cargoA(prop, id)
      else if (id <= 52) (await import('./cargoB.mjs')).cargoB(prop, id)
      else (await import('./cargoC.mjs')).cargoC(prop, id)
    } else (await import('./tools.mjs')).tool(prop, label)
  } else if (key.startsWith('sig-')) (await import('./details.mjs')).finishing(body, head, Number(label))
  else if (key.startsWith('trim-')) (await import('./trim.mjs')).headwear(head, label)
  else if (key.startsWith('gear-')) (await import('./gear.mjs')).uniformLimbs(body, label)
  else if (key.startsWith('cut-')) (await import('./cuts.mjs')).haircut(head, label)
  else if (key.startsWith('dress-')) (await import('./outfits.mjs')).costume(body, label)
  else throw Error(key)
  body.updateMatrixWorld(true)
  const parts = []
  const q16 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255)
  const keys = Object.keys(finishes)
  function visit(node, parent, slot) {
    slot = node.userData.slot || slot
    let anchor = parent
    if (node.isGroup && bones.test(node.name)) {
      if (parts.some((p) => p.node === node.name)) throw Error('Duplicate joint ' + node.name)
      anchor = {
        index: parts.length,
        node: node.name,
        parent: parent?.index ?? -1,
        world: node.matrixWorld.clone(),
        pieces: [],
      }
      parts.push(anchor)
    }
    if (node.isMesh) {
      node.userData.paint = slot
      anchor.pieces.push(node)
    }
    for (const child of node.children) visit(child, anchor, slot)
  }
  visit(body, null)
  const manifest = { version: 1, nodes: [], finishes: keys }
  const blocks = []
  let tris = 0,
    nVerts = 0
  for (const { node, parent, world, pieces } of parts) {
    const local =
      parent < 0 ? world.clone() : new T.Matrix4().copy(parts[parent].world).invert().multiply(world)
    const n = pieces.reduce((total, m) => total + m.geometry.attributes.position.count, 0)
    if (n >= 65536) throw Error('Single joint exceeds mobile index size ' + node + ': ' + n)
    const m = pieces.reduce(
      (total, o) => total + (o.geometry.index || o.geometry.attributes.position).count,
      0,
    )
    if (m % 3) throw Error('Non-triangular group ' + node)
    const mat = local.toArray().map((x) => Math.round(x * 1e7) * 1e-7)
    manifest.nodes.push([node, parent, mat, n, m])
    const positions = new Int16Array(n * 3),
      normals = new Int8Array(n * 3)
    const colors = new Uint8Array(n * 3),
      style = new Uint8Array(n),
      shadow = new Uint8Array(n)
    const triangles = new Uint16Array(m)
    let cursor = 0,
      offset = 0
    const point = new T.Vector3(),
      normal = new T.Vector3(),
      paint = new T.Color()
    for (const piece of pieces) {
      const transform = world.clone().invert().multiply(piece.matrixWorld)
      const nm = new T.Matrix3().getNormalMatrix(transform)
      const { position, normal: nor, color } = piece.geometry.attributes
      const finish = keys.indexOf(piece.userData.finish)
      if (finish < 0) throw Error('No surface finish for ' + node)
      const slot =
        piece.userData.paint ||
        (piece.userData.finish === 'skin' ? 'skin' : piece.userData.finish === 'hair' ? 'hair' : '')
      const dye = dyeKeys.indexOf(slot)
      if (dye === -1) throw Error('Unknown crew palette ' + slot)
      const stream = piece.geometry.index
      const count = stream?.count || position.count
      for (let j = 0; j < count; j++) triangles[offset++] = cursor + (stream ? stream.getX(j) : j)
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(transform)
        if (!(point.length() < 3.99)) throw Error('Invalid point in ' + node)
        normal.fromBufferAttribute(nor, i).applyNormalMatrix(nm)
        if (!Number.isFinite(normal.lengthSq())) throw Error('Invalid normal in ' + node)
        if (normal.lengthSq() < 0.001) normal.set(0, 1, 0)
        const j = cursor * 3
        point.multiplyScalar(8192).round().toArray(positions, j)
        normal.multiplyScalar(127).round().toArray(normals, j)
        if (color) paint.fromBufferAttribute(color, i).multiply(piece.material.color)
        else paint.copy(piece.material.color)
        paint.convertLinearToSRGB()
        colors[j] = q16(paint.r)
        colors[j + 1] = q16(paint.g)
        colors[j + 2] = q16(paint.b)
        style[cursor] = finish + 16 * dye
        shadow[cursor++] = 255
      }
    }
    tris += m / 3
    nVerts += n
    for (const buffer of [positions, normals, colors, style, shadow, triangles])
      blocks.push(Buffer.from(buffer.buffer))
  }
  if (tris === 0) throw Error('Empty model ' + key)
  const header = Buffer.from(JSON.stringify(manifest))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(header.length)
  await writeFile(baked, Buffer.concat([size, header, ...blocks]))
  if (!process.argv.includes('--draft')) {
    execFileSync(
      process.env.BLENDER || 'blender',
      [
        '-b',
        '--factory-startup',
        '--python-exit-code',
        '1',
        '--python',
        join(root, 'scripts/figure/shade.py'),
        '--',
        baked,
        process.env.FIGURE_RAYS || '74',
      ],
      { stdio: 'inherit' },
    )
  }
  const { close, distant, data } = await encode(await readFile(baked), key === 'sailor' || key === 'face')
  await writeFile(join(target, key + '.gz'), data)
  console.log(
    key,
    parts.length,
    'joints',
    nVerts,
    'vertices',
    close,
    'near',
    distant,
    'far',
    data.length,
    'bytes',
  )
}
try {
  const selected = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
  const keys = wardrobeKeys.filter(
    (key) =>
      !selected.length ||
      selected.some((id) => key === id || ((id.endsWith('-') || id === 'prop-item') && key.startsWith(id))),
  )
  if (!keys.length) throw Error('Unknown figure part ' + selected.join('/'))
  for (const key of keys) await pack(key)
} finally {
  await rm(scratch, { recursive: true, force: true })
}
