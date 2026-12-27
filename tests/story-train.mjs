import { allowedGuns } from '../src/loadout.js'
import { unlock, advanceCar } from './gear-fixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { newFleet, aimAt, sendTrip, upgrade, install, assign, posts, stats } from '../src/fleetState.js'
import { canUndoFit, layout, quickFit, quickFitPlan, undoFit } from '../src/fleetFormations.js'
import { validFleet } from '../src/fleetSave.js'
import { carIds, gunIds } from '../src/fleetCatalog.js'
import { StoryTrain, storyKit } from '../src/storyTrain.js'
import { orbitVector } from '../src/trainCamera.js'

test('quick fit only uses known blueprints and a spare operator, with the selected car first', () => {
  const s = newFleet()
  assert(upgrade(s, 'engine', 2))
  assert(advanceCar(s, 'guard', 2))
  assert(advanceCar(s, 'cargo', 2))
  aimAt(s, 'guard', 0, 'air')
  const baseline = structuredClone(s)
  const preview = quickFitPlan(s, 'guard')
  assert.deepEqual(s, baseline)
  assert.equal(preview.guns, 1)
  assert.equal(preview.staff, 2)
  assert.equal(preview.cars[1].mounts[1].op, 2)
  const applied = quickFit(s, 'guard')
  assert.deepEqual(s.cars, preview.cars)
  assert.deepEqual(s.cars[1].mounts[0], baseline.cars[1].mounts[0])
  for (const t of posts(s)) if (t.gun) assert(s.lab[t.gun] > 0)
  assert.equal(s.coins, baseline.coins)
  assert.deepEqual(s.lab, baseline.lab)
  assert(validFleet(s))
  assert.equal(quickFit(s, 'guard'), null)
  assert(undoFit(s, applied))
  assert.deepEqual(s, baseline)
  assert(!undoFit(s, applied))
})
test('personnel away on a trip and saved formations survive a refit, undo cannot clobber manual edits', () => {
  const s = newFleet()
  assert(sendTrip(s, 0, 3))
  s.previous = layout(s)
  s.plans[1] = layout(s)
  const before = structuredClone(s)
  upgrade(s, 'engine', 2)
  assert(advanceCar(s, 'guard', 2))
  assert(sendTrip(s, 1, 2))
  before.trips = structuredClone(s.trips)
  const change = quickFit(s, 'guard')
  assert.equal(change.guns, 1)
  assert.equal(change.staff, 0)
  assert.equal(s.cars[1].mounts[1].op, null)
  assert(canUndoFit(s, change))
  assert(aimAt(s, 'guard', 1, 'weak'))
  assert(!undoFit(s, change))
  assert.equal(s.cars[1].mounts[1].aim, 'weak')
  for (const key of ['plans', 'previous', 'trips', 'lab']) assert.deepEqual(s[key], before[key])
  assert(validFleet(s))
})
test('undo changes only equipment and posts, never rewinds upgrades or earnings', () => {
  const s = newFleet()
  assert(assign(s, 'cargo', -1, null))
  const before = layout(s)
  const change = quickFit(s, 'cargo')
  upgrade(s, 'engine')
  const coins = s.coins
  assert(undoFit(s, change))
  assert.deepEqual(layout(s), before)
  assert.equal(s.coins, coins)
  assert.equal(s.cars[0].lv, 2)
  assert(validFleet(s))
})
test('the story carries over operators, levels and priorities with a bounded damage budget', () => {
  const s = newFleet()
  const initial = storyKit(s)
  assert.equal(initial.count, 3)
  assert.equal(initial.staff, 4)
  assert(initial.dps > 9 && initial.dps < 13)
  assert(upgrade(s, 'engine', 2))
  assert(advanceCar(s, 'guard', 2))
  assert(install(s, 'guard', 1, 'burst'))
  assert(assign(s, 'guard', 1, 3))
  assert(aimAt(s, 'guard', 1, 'strong'))
  const staffed = storyKit(s)
  assert(staffed.dps > initial.dps)
  assert.equal(staffed.turrets[1].aim, 'strong')
  assert.equal(staffed.turrets[1].person, 3)
  upgrade(s, 'engine', 2)
  assert(storyKit(s).dps > staffed.dps)
  s.coins = 1e13
  s.wins = 4e6
  for (const id of carIds.slice(0, 8)) {
    if (!s.cars.some((c) => c.id === id)) assert(unlock(s, 'car', id))
    assert(advanceCar(s, id, 5000))
  }
  quickFit(s, 'engine')
  const full = storyKit(s)
  assert.equal(full.turrets.length, 9)
  assert(full.dps > 50 && full.dps < 54)
  assert(full.armor <= 24 && full.armor > initial.armor)
  assert(Math.abs(full.dps - full.turrets.reduce((n, t) => n + t.hit / t.cd, 0)) < 1e-8)
})

const target = (id, kind = 'bug') => ({
  id,
  kind,
  hp: 50000,
  max: 50000,
  x: id,
  z: 3,
  y: 1,
  age: 1,
  side: 1,
  wait: 0,
  embers: [],
  exposed: 0,
  attack: 0,
})
function encounter(s) {
  const game = {
    elapsed: 0,
    state: { hp: 125, maxHp: 125 },
    enemies: [target(1, 'brute'), target(2, 'fly'), target(3, 'titan')],
    hit(e, n) {
      assert(Number.isInteger(n) && n > 0)
      e.hp -= n
    },
    heal(n) {
      this.state.hp = Math.min(this.state.maxHp, this.state.hp + n)
    },
  }
  const shots = []
  const train = new StoryTrain(game, s, ({ t, cluster }) => shots.push({ t, target: cluster[0].e.id }))
  return { game, train, shots }
}
test('compatible weapons, locked fire and crew effects operate in the story without mutating the profile', () => {
  const s = newFleet()
  s.coins = 1e6
  s.wins = 2000
  for (const id of gunIds) if (!s.lab[id]) assert(unlock(s, 'gun', id))
  assert(advanceCar(s, 'engine', 9))
  assert(unlock(s, 'car', 'sky'))
  for (const id of ['guard', 'sky', 'silo', 'sprayer', 'arcCar', 'maglev']) {
    if (!s.cars.some((c) => c.id === id)) assert(unlock(s, 'car', id))
    assert(advanceCar(s, id, 9))
    allowedGuns(id).forEach((gun, j) => install(s, id, j, gun))
  }
  assign(s, 'guard', 1, 3)
  s.mail = [0, 1, 2, 3, 4, 12]
  const before = structuredClone(s)
  const { game, train, shots } = encounter(s)
  game.locked = game.enemies[2]
  for (let i = 0; i < 180; i++) {
    game.elapsed += 1 / 60
    train.tick(1 / 60)
  }
  assert.equal(new Set(shots.map(({ t }) => t.gun)).size, 14)
  assert(shots.every((s) => s.target === game.locked.id))
  assert(train.nextTalent.size > 0)
  assert(game.locked.hp < 50000)
  assert.deepEqual(s, before)
  const protectedHp = train.protection
  assert.equal(train.absorb(85), 85 - protectedHp)
  assert.equal(train.protection, 0)
  train.depart()
  assert.equal(train.nextTalent.size, 0)
  assert.equal(train.protection, train.kit.armor)
  assert.equal(stats(s).turrets.length, 15)
  assert.equal(s.cars[3].id, 'sky')
})
test('fractional turret and burn damage accumulate independently of frame rate', () => {
  const run = (fps) => {
    const { game, train } = encounter(newFleet())
    for (let i = 0; i < fps; i++) train.hurt(game.enemies[1], 17.4 / fps, 'ember')
    return game.enemies[1].hp
  }
  for (const fps of [20, 30, 60, 120]) assert.equal(run(fps), 49983)
})
test('orbit preserves auto framing, clamps pitch and compensates when a long train turns broadside', () => {
  const initial = { yaw: 0, tilt: 0, zoom: 1 }
  const camera = (pose, aspect = 0.46, n = 7) => orbitVector(31, 21, 15, pose, aspect, n)
  const same = camera(initial, 1, 3)
  for (const [i, x] of [31, 21, 15].entries()) assert(Math.abs(x - same[i]) < 1e-8)
  const broad = camera({ ...initial, yaw: -Math.atan2(31, 15) })
  assert(Math.hypot(...broad) > Math.hypot(...camera(initial)))
  for (const aspect of [0.42, 1, 2.1])
    for (const zoom of [0.58, 1, 1.58])
      for (const tilt of [-10, 10]) {
        const xyz = camera({ yaw: 3.47, tilt, zoom }, aspect)
        const len = Math.hypot(...xyz)
        assert(xyz[1] / len >= 0.33 && xyz[1] / len < 0.96)
        assert(len >= 11.99 && len < 145)
      }
})
