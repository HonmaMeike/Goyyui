import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile, readdir } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { fitStock, updateStock, detachStock, releaseStock } from '../src/foundry.js'
import { heads, combat, support } from '../src/arena/catalog.js'
import { carIds, gunIds } from '../src/fleetCatalog.js'
import { rivals, targetTypes } from '../src/huntData.js'
import cues from '../assets/effects/cues.json' with { type: 'json' }

import { giants } from '../src/cataclysm/catalog.js'
const assets = new URL('../assets/', import.meta.url)
const cars = new Set([...carIds.filter((k) => k !== 'engine'), ...[...combat, ...support].map((c) => c.id)])
const enemies = [...rivals.map((r) => r.id), ...Object.keys(targetTypes).filter((id) => id !== 'drive')]
const keys = [
  ...heads.map((_, i) => 'head-' + i),
  ...[...cars].map((c) => 'car-' + c),
  ...gunIds.map((g) => 'gun-' + g),
  ...giants.map((g) => 'giant-' + g.id),
  ...enemies.map((e) => 'enemy-' + e),
]
const tiers = ['far', 'near']
const get = (path) => readFile(new URL(path, assets))
const manifest = (buffer) => {
  const raw = gunzipSync(buffer)
  return JSON.parse(raw.toString('utf8', 4, 4 + raw.readUInt32LE(0)))
}

test('Both detail tiers cover every catalogue entry and use the same physical sockets', async () => {
  assert.equal(new Set(keys).size, 65)
  const files = await readdir(new URL('foundry/', assets))
  assert.deepEqual(
    files.filter((k) => k.endsWith('.gz')).sort(),
    keys.flatMap((k) => tiers.map((l) => k + '.' + l + '.gz')).sort(),
  )
  for (const key of keys) {
    const definitions = await Promise.all(
      tiers.map(async (tier) => {
        const { nodes, v, paint } = manifest(await get('foundry/' + key + '.' + tier + '.gz'))
        assert.equal(v, 1)
        const pivots = new Map()
        for (const [name, p, x, y, z, n, count, act] of nodes) {
          assert(!pivots.has(name), key + '/' + name)
          const parent = p < 0 ? null : nodes[p][0]
          assert(!parent || pivots.has(parent), key + '/' + parent)
          assert([x, y, z].every(Number.isFinite))
          assert(Number.isSafeInteger(n) && n >= 0 && n <= 65535 && count % 3 === 0)
          pivots.set(name, { parent, x, y, z, act })
        }
        return { pivots, paint, triangles: nodes.reduce((t, row) => t + row[6] / 3, 0) }
      }),
    )
    const [far, near] = definitions
    assert(near.triangles > 1000 && far.triangles > 0 && near.triangles > far.triangles, key)
    assert.deepEqual(near.paint, far.paint, key)
    for (const [name, transform] of far.pivots)
      assert.deepEqual(near.pivots.get(name), transform, key + '/' + name)
    if (key.startsWith('head-') || key.startsWith('gun-')) {
      for (const joint of ['Traverse', 'Elevation', 'Slide', 'Muzzle'])
        assert(far.pivots.has(joint), key + '/' + joint)
    }
    if (key.startsWith('giant-'))
      for (const name of ['Heart', 'NodeA', 'NodeB', 'SightA', 'SightB', 'Eye'])
        assert(far.pivots.has(name), key + '/' + name)
    if (key === 'car-carrier' || key === 'car-silo') assert(far.pivots.has('Aux'))
  }
})

test('Real Three meshes are finite, share buffers, and keep aimed barrels stable across zoom and disposal', async () => {
  const archive = {}
  for (const key of keys)
    for (const tier of tiers) {
      const id = key + '.' + tier
      archive[id] = (await get('foundry/' + id + '.gz')).toString('base64')
    }
  const tag = { textContent: JSON.stringify(archive) }
  const old = globalThis.document
  try {
    globalThis.document = {
      getElementById(id) {
        assert.equal(id, 'foundry')
        return tag
      },
    }
    const camera = new T.PerspectiveCamera(45, 1, 0.1, 500)
    camera.position.set(0, 2, 15)
    for (const key of keys) {
      const world = new T.Scene()
      const rig = fitStock(world, key, 5)
      const { Slide, Traverse, Elevation } = rig.joints
      if (Slide) Slide.position.x = -0.24
      if (Traverse) Traverse.rotation.y = 0.64
      if (Elevation) Elevation.rotation.z = 0.26
      const ports = Object.entries(rig.joints)
        .filter(([k]) => /^(Muzzle|Port|Aux)/.test(k))
        .map(([, p]) => p)
      const before = ports.map((p) => p.getWorldPosition(new T.Vector3()))
      for (const close of [true, false, true]) {
        updateStock(world, camera, close ? 980 : 87, 0.825, 25)
        assert.equal(rig.close, close, key)
        assert(rig.levels[close].every((m) => m.visible))
        assert(rig.levels[!close].every((m) => !m.visible))
        ports.forEach((p, i) => assert(p.getWorldPosition(new T.Vector3()).distanceTo(before[i]) < 1e-6, key))
        for (const mesh of rig.levels[close]) {
          const geo = mesh.geometry
          const n = geo.attributes.position.count
          assert(geo.boundingSphere.radius > 0 && geo.boundingSphere.radius < 12, geo.name)
          for (const attr of ['normal', 'finish', 'color']) assert.equal(geo.attributes[attr].count, n)
          assert(
            geo.index.array.every((i) => i < n),
            geo.name,
          )
        }
      }
      const second = fitStock(world, key, 5)
      const geometry = second.levels.false[0].geometry
      assert.equal(geometry, rig.levels.false[0].geometry)
      assert.notEqual(rig.mat, second.mat)
      let freed = false
      geometry.addEventListener('dispose', () => {
        freed = true
      })
      detachStock(rig.frame)
      assert.equal(freed, false)
      const inspection = new T.Scene()
      const copy = fitStock(inspection, key, 5).levels.false[0].geometry
      assert.notEqual(copy, geometry)
      assert.equal(copy.attributes.position, geometry.attributes.position)
      releaseStock(inspection)
      assert.equal(freed, false)
      releaseStock(world)
      assert.equal(freed, true)
    }
    assert.equal(tag.textContent, '')
  } finally {
    if (old) globalThis.document = old
    else delete globalThis.document
  }
})

test('Isolated, padded takes cover all main and auxiliary weapons, motion and boss threats', async () => {
  const { rate, timings } = cues
  const banks = new Map()
  for (const [name, [bank, offset, length]] of Object.entries(timings)) {
    assert(Number.isInteger(offset) && offset >= (banks.get(bank) || 0) + 0.08 * rate, name)
    assert(Number.isInteger(length) && length > 0.025 * rate && length < 12 * rate, name)
    banks.set(bank, offset + length)
  }
  assert.equal(Object.keys(timings).length, 121)
  assert.deepEqual(
    (await readdir(new URL('effects/', assets))).filter((n) => n.endsWith('.mp3')).sort(),
    [...banks.keys()].map((n) => n + '.mp3').sort(),
  )
  for (const [bank, frames] of banks)
    assert((await get('effects/' + bank + '.mp3')).length > (frames / rate) * 22000)
  for (const key of [
    'rail',
    'air',
    'horn',
    'brake',
    'dodge',
    'revive',
    ...giants.flatMap((giant, i) => ['roar' + i, ...giant.skills.map((_, k) => 'siege' + i + k)]),
    ...heads.map((_, i) => 'surge' + i),
    'boost',
    ...gunIds.map((id) => 'gun-' + id),
    ...heads.flatMap((_, i) => ['wind' + i, 'launch' + i, i ? 'strike' + i : 'impact0']),
    ...[0, 1, 2].flatMap((i) => ['impact' + i, 'warning' + i, 'counter' + i]),
  ])
    assert(timings[key], key)
})
