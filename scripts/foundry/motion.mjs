// Bake the same local joint transforms used in battle. The GLB stays
// unanimated, the editable .blend gets 4 seconds of non-destructive keys.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Object3D } from 'three'
import { giants } from '../../src/cataclysm/catalog.js'
import { poseGiant } from '../../src/cataclysm/motion.js'

const id = giants.findIndex(({ id }) => 'giant-' + id === process.argv[2])
assert(id !== -1)
const rest = JSON.parse(readFileSync(0, 'utf8'))
const joints = {}
for (const [key, pos] of Object.entries(rest)) {
  const o = (joints[key] = new Object3D())
  o.position.fromArray(pos)
}
const tracks = {}
for (let i = 0; i <= 120; i++) {
  const t = i / 30
  const phase = (i % 60) / 60
  const wind = Math.max(0, Math.min(1, (phase - 0.1) * 2.2, (0.75 - phase) * 6))
  const recoil = Math.exp(-Math.max(0, phase - 0.6) * 29) * (phase >= 0.6 ? 1 : 0)
  const pose = { phase: i < 60 ? 1 : 2, attack: i < 60 ? 0 : 1, e: { mark: phase < 0.75 } }
  poseGiant(joints, id, t, pose, 1, wind, 0, recoil)
  for (const [key, o] of Object.entries(joints)) {
    ;(tracks[key] ??= []).push([...o.position.toArray(), ...o.quaternion.toArray(), o.scale.x])
  }
}
for (const [key, frames] of Object.entries(tracks)) {
  if (frames.every((f) => f.every((n, i) => n === frames[0][i]))) delete tracks[key]
}
assert(Object.keys(tracks).length >= 5)
process.stdout.write(JSON.stringify(tracks))
