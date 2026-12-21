import assert from 'node:assert/strict'
import { checkpoint, initial, rewards, validSave } from '../src/railJourney.js'

// The station copy must exclude transient objects and must not change when
// the player spends more scrap or empties the next crate.
const crew = { kind: 'help', value: 1, slot: 2 }
const first = initial(73)
first.scrap += 7
const remaining = [{ kind: 'box', value: 5, slot: 1, mesh: {} }, crew]
remaining[0].mesh.parent = remaining[0]
const saved = checkpoint(first, remaining)
first.scrap = 0
first.jobs.push(2)
remaining[0].value = 9
assert.equal(saved.state.scrap, 21)
assert.deepEqual(saved.state.jobs, [])
assert.deepEqual(saved.supplies, [{ kind: 'box', value: 5, slot: 1 }, crew])
assert(validSave(JSON.parse(JSON.stringify(saved))))

const final = checkpoint(
  {
    ...initial(535),
    stage: 4,
    maxHp: 225,
    hp: 196,
    path: ['rust', 'lake', 'hive', 'marsh', 'city'],
    perks: ['wall', 'arc', 'guard', 'cryo'],
    team: 6,
    jobs: [2, 0, 1, 1, 2, 2],
    built: true,
    cars: ['loco', 'coach', 'gun', 'ice', 'gun', 'ice', 'gun'],
    level: 5,
    beacon: true,
  },
  [],
)
assert(validSave(final))
const pending = structuredClone(final)
delete pending.state.beacon
pending.state.perks.pop()
pending.state.built = false
pending.state.cars.pop()
pending.state.team--
pending.state.jobs.pop()
pending.supplies.push(crew)
pending.state.pending = rewards(pending.state, () => 0)
assert(validSave(pending))
assert.equal(pending.state.pending.length, 3)

for (const bad of [
  null,
  {},
  { version: 1, state: first, supplies: [] },
  { version: 2, state: null, supplies: [null] },
  { ...saved, supplies: [null] },
  { ...saved, supplies: [crew, crew] },
  { ...saved, supplies: [{ ...crew, slot: 1 }] },
  { ...saved, supplies: [{ kind: 'box', slot: 0, value: 1000 }] },
  { ...final, supplies: [crew] },
  { ...final, supplies: new Array(10000) },
  { ...saved, extra: '<img onerror=alert()>' },
])
  assert.equal(validSave(bad), false)
for (const [base, overrides] of [
  [saved, { seed: Infinity }],
  [saved, { stage: 1.1 }],
  [saved, { stage: 10000 }],
  [saved, { beacon: true }],
  [saved, { jobs: [-1], team: 1 }],
  [saved, { scrap: -1 }],
  [saved, { path: ['rust', 'lake', 'hive', 'marsh', 'city'] }],
  [pending, { beacon: true }],
  [pending, { pending: ['arc', 'arc', 'arc'] }],
  [final, { path: ['rust', null, 'hive', 'marsh', 'city'] }],
  [final, { path: ['rust', 'lake', 'hive', '<script>', 'city'] }],
  [final, { perks: ['wall', 'speed', 'arc', '<img>'] }],
  [final, { jobs: [1] }],
  [final, { built: false }],
  [final, { level: 6 }],
  [final, { maxHp: 125 }],
  [final, { hp: 0 }],
  [final, { hp: 226 }],
  [final, { jobs: [1, 1, 2, 2, 0, 3] }],
  [final, { cars: ['loco', 'coach', '<img>'] }],
  [final, { extra: 'unused' }],
])
  assert.equal(
    validSave({ ...base, state: { ...base.state, ...overrides } }),
    false,
    JSON.stringify(overrides),
  )

console.log('PASS station copies, pending upgrades, branch rewards, beacon and malformed saves')
