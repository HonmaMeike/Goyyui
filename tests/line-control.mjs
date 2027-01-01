// Reproducible opening decisions. This drives Expedition at 60 simulation
// steps per second. The buttons themselves are covered in titan-opening.mjs.
import assert from 'node:assert/strict'
import { newFleet, travel } from '../src/fleetState.js'
import { beginLine } from '../src/line.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'
import { validFleet } from '../src/fleetSave.js'
import { crossing } from '../src/lineBattle.js'
import { Expedition } from '../src/fleetBattle.js'
import { respond } from '../src/roadEvents.js'

const seeds = Array.from({ length: 16 }, (_, i) => Date.UTC(2026, 11, 28) + i * 630553)
const fps = 60

// Only one accepted command per decision. Use the same targeting, charge,
// cooldowns, shielding, in-flight projectiles and repair checks as the game.
function command(b, canShoot) {
  const targets = b.enemies.filter((e) => e.hp > 0 && e.age >= 0.35)
  const boss = targets.find((e) => e.kind === 'queen' || e.kind === 'titan')
  if (canShoot && boss?.mark && b.use('pulse')) return 'pulse'
  if (b.hp <= b.kit.hp * 0.64 && b.use('repair')) return 'repair'
  if (targets.length && b.use('awaken')) return 'awaken'
  if (canShoot && targets.length >= 4 && (!boss || b.enemies.length > 6) && b.use('pulse')) return 'pulse'
  if (b.focus < 0 || (boss?.mark && boss.id !== b.focus)) {
    const next = boss?.mark
      ? boss
      : targets.find((e) => e.kind === 'fly') ?? targets.find((e) => e.kind === 'brute') ?? boss ?? targets[0]
    if (next && b.target(next.id)) return 'focus'
  }
}

function trial(seed, stage, upgrade, hold, jitter) {
  const s = newFleet(seed)
  const wallet = [s.stars, s.vouchers, s.tickets, s.draws]
  if (upgrade) assert(commitUpgrade(s, quoteUpgrade(s, { scope: 'all' })))
  assert.deepEqual([s.stars, s.vouchers, s.tickets, s.draws], wallet)
  assert(travel(s, stage))
  beginLine(s)
  const b = new Expedition(s)
  assert.equal(b.stage, stage)
  assert.equal(s.pilot.on, false)
  assert.equal(s.line.auto, true)
  if (hold !== null) s.line.auto = false
  const actions = []
  let next = fps
  let sequence = seed >>> 0
  for (let i = 0; !b.result && i < fps * (b.limit + 7); i++) {
    if (b.waiting) assert(respond(b, 0))
    if (b.ride?.incoming) crossing(b, 1, true)
    if (hold !== null && i === next) {
      const input = command(b, i >= hold * fps)
      if (input) actions.push([i, input])
      // A separate clock for slower reactions. Only the decision offset
      // changes. The game RNG, combat time and enemy schedule stay untouched.
      sequence = (Math.imul(sequence, 1664525) + 1013904223) >>> 0
      next += fps + (jitter ? Math.floor((sequence / 2 ** 32) * 13) : 0)
    }
    b.tick(1 / fps)
  }
  assert(b.result && validFleet(s))
  assert.equal(b.result.stage, stage)
  const salvo = actions.find(([, input]) => input === 'pulse')
  if (hold === null) assert.equal(actions.length, 0)
  else if (salvo) assert(salvo[0] >= hold * fps)
  return {
    seed,
    win: b.result.win,
    seconds: Number(b.time.toFixed(2)),
    hp: Math.round(Math.max(0, b.hp)),
    kills: b.defeated,
    firstManualSalvo: salvo ? Number((salvo[0] / fps).toFixed(2)) : null,
    actions,
  }
}

for (const upgrade of [false, true]) {
  for (const stage of [5, 8, 10]) {
    for (const hold of [null, 1, 3, 5, 6]) {
      for (const jitter of hold === null ? [false] : [false, true]) {
        const trials = seeds.map((seed) => trial(seed, stage, upgrade, hold, jitter))
        const wins = trials.filter((t) => t.win).length
        if (stage === 5 && hold === null) assert.equal(wins, upgrade ? seeds.length : 0)
        if (stage === 5 && !upgrade && !jitter && hold === 5) assert(wins > 0)
        if (stage === 10 && !upgrade) assert.equal(wins, 0)
        console.log(JSON.stringify({ fps, stage, upgrade, hold, jitter, wins, trials }))
      }
    }
  }
}
