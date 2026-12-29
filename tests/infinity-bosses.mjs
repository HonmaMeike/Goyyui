import test from 'node:test'
import assert from 'node:assert/strict'
import { newFleet } from '../src/fleetState.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { beginRun } from '../src/infinity/run.js'
import { arrive, attacks, eclipseDamage } from '../src/infinity/eclipse.js'
import { bossTitle, bossHint, bossStatus, bossPhase } from '../src/infinity/bosses.js'
import { advance, startedAt } from './infinity-fixture.mjs'

const moves = {
  furnace: ['lava', 'rupture'],
  leviathan: ['freeze', 'wall'],
  thunder: ['storm', 'emp'],
  decay: ['devour', 'blight'],
  whale: ['gravity', 'rift'],
  night: ['sabre', 'eclipseWing', 'midnight'],
}
function duel(boss) {
  const s = newFleet(startedAt)
  const r = beginRun(s)
  r.cleared = 4
  const events = []
  const b = new InfinityBattle(simulation(s), r, (key, data) => events.push({ key, data }))
  b.plan.boss = boss
  b.assist = false
  b.shield = 20000
  for (const c of b.cannons.values()) c.reload = 100
  arrive(b)
  const g = b.eclipse
  const aim = () => advance(b, () => g.attack)
  const fire = () => advance(b, () => !g.attack)
  return { b, g, aim, fire, events }
}

test('route names, telegraphs, manual counter and fallback to the original eclipse', () => {
  assert.equal(bossTitle('unknown'), '蚀日母体')
  assert.equal(duel(undefined).g.boss, 'eclipse')
  assert.equal(new Set(Object.keys(moves).map(bossTitle)).size, 6)
  for (const [id, types] of Object.entries(moves)) {
    const { b, g, aim, events } = duel(id)
    assert(bossHint(id).length > 4)
    assert.equal(b.enemies.length, 0)
    assert.equal(b.use('pulse'), false)
    aim()
    assert.equal(g.attack.type, types[0])
    assert(b.use('pulse'))
    assert.equal(g.attack, null)
    assert(g.stun > 0 && g.e.exposed > 0)
    assert(events.some(({ key }) => key === 'eclipseStop'))
    assert.equal(b.drive.interrupts, 1)
    const run = duel(id)
    const phases = new Set()
    for (const [index, type] of types.entries()) {
      const { b, g } = run
      if (index) {
        const fraction = id === 'night' && index === 1 ? 0.6 : 0.29
        b.hurt(g.e, g.e.hp - g.e.max * fraction, 'pulse')
      }
      run.aim()
      phases.add(bossPhase(g))
      assert.equal(g.attack.type, type)
      assert(g.attack.left > 2 && g.e.mark)
      assert.equal(attacks[type].length, 4)
      assert(attacks[type][0] && attacks[type][1])
      const before = b.shield
      run.fire()
      assert(b.shield < before && !g.e.mark)
    }
    assert.equal(phases.size, types.length)
    assert.deepEqual(
      run.events.filter((e) => e.key === 'eclipseFire').map((e) => e.data.type),
      types,
    )
    run.b.hurt(run.g.e, run.g.e.max * 99, 'pulse')
    assert(run.g.dead && !run.b.result)
    advance(run.b)
    assert(run.b.result.win && run.b.enemies.length === 0)
    for (const key of ['eclipseDeath', 'eclipseCollapse'])
      assert.equal(run.events.filter((e) => e.key === key).length, 1)
  }
})

test('lava ticks stop on repair, even with a full hull, and the rail bomb stalls repairs', () => {
  const { b, g, aim, fire } = duel('furnace')
  aim()
  fire()
  assert.equal(g.heat, 3)
  assert.match(bossStatus(g), /灼烧/)
  const shield = b.shield
  advance(b, () => g.heat === 2)
  assert(b.shield < shield)
  assert.equal(b.hp, b.kit.hp)
  assert(b.use('repair'))
  assert.equal(g.heat, 0)
  const safe = b.shield
  aim()
  assert.equal(b.shield, safe)
  const ready = b.time + b.cool.repair
  fire()
  assert(Math.abs(b.time + b.cool.repair - ready - 3) < 0.03)
})

test('leviathan pauses one staffed carriage, creates a finite wall and carries excess fire damage through', () => {
  const { b, g, aim, fire, events } = duel('leviathan')
  aim()
  fire()
  assert(g.frozen > 0 && g.frozenKeys.length)
  const frozen = b.cannons.get(g.frozenKeys[0])
  const before = frozen.reload
  const now = b.time
  advance(b, () => b.time > now + 1)
  assert(Math.abs(frozen.reload - before) < 1e-5)
  aim()
  assert.equal(g.frozen, 0)
  fire()
  assert(g.wall > 0)
  const hp = g.e.hp
  b.hurt(g.e, 11, 'burst')
  assert.equal(g.wall, g.wallMax - 11)
  assert.equal(g.e.hp, hp)
  b.hurt(g.e, 3, 'ember')
  assert.equal(g.wall, g.wallMax - 20)
  b.hurt(g.e, g.wall / 3 + 15, 'pulse')
  assert(g.e.hp < hp && !g.wall)
  assert.equal(events.filter((e) => e.key === 'eclipseBreak').length, 1)
})

test('lightning jam clears on time and the alternating EMP removes focus and turret streaks', () => {
  const { b, g, aim, fire } = duel('thunder')
  aim()
  fire()
  assert(g.jam > 0 && b.tide.jammed)
  aim()
  assert(b.target(g.e.id))
  const cannon = [...b.cannons.values()][0]
  cannon.streak = 4
  fire()
  assert(!g.jam && !b.tide.jammed)
  assert.equal(b.focus, -1)
  assert.equal(cannon.streak, 0)
})

test('devour only consumes living brood and never pays phantom kills, streaks or detonations', () => {
  const { b, g, aim, fire } = duel('decay')
  const before = b.tide.total
  b.hurt(g.e, g.e.max * 0.21, 'burst')
  const hp = g.e.hp
  aim()
  const brood = b.enemies.filter((e) => e.brood)
  assert.equal(brood.length, 4)
  b.hurt(brood[0], 1e6, 'burst')
  assert(b.target(brood[1].id))
  fire()
  assert.equal(g.fed, 3)
  assert.deepEqual(g.feast, brood.slice(1).map(({ x, y, z }) => ({ x, y, z })))
  assert.equal(g.e.hp, hp + 0.018 * g.e.max * 3)
  assert.equal(b.focus, -1)
  assert.equal(b.tide.total, before + 1)
  assert.equal(b.tide.spawned, 1)
  assert.deepEqual([b.tide.kills, b.tide.best, b.tide.detonated], [1, 1, 0])
  aim()
  fire()
  assert(b.tide.acid > 0)
  assert(b.use('repair'))
  assert.equal(b.tide.acid, 0)
  aim()
  assert(b.enemies.some((e) => e.brood))
  b.hurt(g.e, 1e9, 'pulse')
  advance(b)
  assert.equal(b.tide.kills, 2)
  assert.equal(b.enemies.length, 0)
})

test('gravity can be pierced by a lock or pulse, and rifts remove charge without underflow', () => {
  const { b, g, aim, fire } = duel('whale')
  aim()
  fire()
  assert(g.gravity > 0)
  assert(eclipseDamage(b, 100, 'burst') < 100)
  assert.equal(eclipseDamage(b, 100, 'pulse'), 100)
  assert(b.target(g.e.id))
  assert.equal(eclipseDamage(b, 100, 'burst'), 100)
  aim()
  advance(b, () => g.attack.left <= 1 / 60)
  b.drive.charge = 9
  fire()
  assert(b.drive.charge >= 0 && b.drive.charge < 0.1)
  assert.equal(g.gravity, 0)
})
