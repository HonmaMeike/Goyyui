import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import { bellDefaults, rewardFor, shapes, seas, freshTrip } from '../src/bell/catalog.js'
import { beginTrip, completeLeg, recordChoice, waitingFor } from '../src/bell/order.js'
import { sealedHeart, listening, perfectWindow } from '../src/bell/heart.js'
import { defend, formAge } from '../src/bell/fortress.js'
import { sounds, renderChime } from '../src/bell/chimes.js'
import { themeFor, tracks } from '../src/soundtrack.js'
import { InfinityBattle, simulation } from '../src/infinity/battle.js'
import { wavePlan, checkpoint } from '../src/infinity/run.js'
import { outfitForDeparture } from './gear-fixture.mjs'
import { advance, trained } from './infinity-fixture.mjs'
import { lastLight, starter, restore, launch, tickTo, sail } from './bell-fixture.mjs'

test('the published 1.9 save migrates without consuming its stage, challenge, perks or formation', () => {
  const raw = JSON.parse(lastLight).run.data
  const slot = new FleetSlot(null)
  const read = slot.parse(lastLight)
  assert.equal(read.sourceFormat, 18)
  assert(read.migrated)
  let s = read.value.run.data
  assert.deepEqual(s, { ...raw, format: 19, bell: bellDefaults() })
  assert.equal(s.cars.length, 8)
  assert.equal(s.copies.filter(Boolean).length, 80)
  const old = wavePlan(s.infinity.run)
  assert.equal(old.wave, 5)
  assert(old.gate)
  assert(!validFleet(migrateFleet({ ...raw, bell: null })))
  const future = JSON.parse(lastLight)
  future.run.data.format = 20
  assert.equal(slot.parse(JSON.stringify(future)).problem, 'newer')
  s = restore(sail(s))
  for (const key of [
    'arena',
    'tide',
    'infinity',
    'network',
    'line',
    'cars',
    'pilot',
    'gear',
    'copies',
    'lastAt',
    'stage',
    'orders',
  ])
    assert.deepEqual(s[key], raw[key], key)
  assert.deepEqual(wavePlan(s.infinity.run), old)
  const b = new InfinityBattle(simulation(s), s.infinity.run)
  b.open()
  advance(b)
  assert(checkpoint(s, b))
  assert.equal(s.infinity.run.cleared, 5)
  assert.equal(restore(s).bell.saved, 60)
})

test('each completed leg survives a round trip, cannot be banked twice and pays only at home', () => {
  let s = outfitForDeparture(starter())
  s.bell.policy = 'all'
  const before = structuredClone(s)
  let cumulative = 0,
    total = 0
  const seen = new Set()
  for (let leg = 1; leg <= 5; leg++) {
    const b = launch(s, (k) => seen.add(k))
    assert.equal(b.bell.leg, leg)
    assert.equal(b.checkpoint, beginTrip(s))
    assert.equal(completeLeg(s, b), null)
    assert(b.hp > 0 && b.hp <= b.kit.hp)
    tickTo(b)
    assert(b.result.win)
    cumulative += b.defeated
    total += Math.round(b.dealt)
    assert.equal(completeLeg(restore(s), b), null)
    const result = completeLeg(s, b)
    assert(result.win)
    const settled = structuredClone(s)
    assert.equal(completeLeg(s, b), null)
    assert.deepEqual(s, settled)
    if (leg < 5) {
      assert.equal(s.bell.run.leg, leg + 1)
      assert.equal(s.bell.run.log.kills, cumulative)
      assert(s.bell.run.hull >= 7200)
      assert.equal(s.stars, before.stars)
      assert.equal(s.coins, before.coins)
      assert.equal(s.kills, before.kills)
      assert.deepEqual(s.home, before.home)
      assert.equal(s.bell.saved, 0)
    } else {
      assert(result.duty?.people > 0)
      assert.equal(s.bell.run, null)
      assert.equal(s.kills, before.kills + cumulative)
      const l = result.last
      assert.equal(l.log.dealt, total)
      assert.equal(l.log.kills, cumulative)
      assert.equal(l.log.scores[l.log.champion], l.log.highest)
      assert.equal(Math.max(...Object.values(l.log.scores)), l.log.highest)
      assert(Object.values(l.log.scores).reduce((n, x) => x + n, 0) <= total)
      assert(l.log.bestShot > 0 && l.log.bestShot <= total)
      assert(l.log.ultimates > 0 && l.log.calls > 0 && l.log.pulses > 0)
      assert.equal(l.boarded, 60)
      assert.equal(s.bell.seals, 5)
      assert.equal(s.bell.saved, 60)
      const prize = rewardFor(1, 60, true)
      assert.equal(s.coins - before.coins, prize.coins)
      assert.equal(s.stars - before.stars, prize.stars)
      assert.equal(s.freight.alloy - before.freight.alloy, prize.alloy)
    }
    s = restore(s)
  }
  for (const key of [
    'bellChoice',
    'bellRequest',
    'bellBoard',
    'bellLeave',
    'bellShore',
    'bellWarn',
    'bellTrue',
    'bellSink',
    'bellForm',
  ])
    assert(seen.has(key), key)
})

test('the departure switch stays fixed over a reload and real shore fire replaces lighthouse marks', () => {
  let s = sail(starter(), 2)
  s.bell.speed = 2
  const b = launch(s)
  assert.equal(b.pace, 2)
  assert(!b.chooseRoute('gun'))
  tickTo(b, (x) => x.canChoose)
  assert.equal(b.pace, 1)
  assert(!b.chooseRoute('other'))
  assert(b.chooseRoute('gun'))
  assert(!b.chooseRoute('light'))
  assert(!recordChoice(s, b))
  assert.equal(s.bell.run.route, 'gun')
  assert.equal(b.pace, 2)
  s = restore(s)
  const r = launch(s)
  tickTo(r, (x) => x.time >= 7)
  assert(!r.canChoose && !r.chooseRoute('light'))
  tickTo(r)
  assert(completeLeg(s, r).win)
  sail(s, 4)
  const shots = []
  const next = launch(s, (k, p) => {
    if (k === 'bellShore') shots.push(p.gun)
  })
  tickTo(next)
  assert(shots.length > 1 && shots.every(Boolean))
  assert.equal(shots.length, next.bell.calls)
  assert.equal(next.bell.route, 'gun')
  assert(completeLeg(s, next).win)
  assert(launch(s).bell.boss.revealed)
  assert(listening(s))
  s.cars[0].work = null
  assert(!listening(s))
  assert(!launch(s).bell.boss.revealed)
})

test('parking halts the wheels, keeps combat running and each horn has one reinforcement budget', () => {
  const s = sail(outfitForDeparture(starter()), 3)
  const b = launch(s)
  assert(!b.leave() && !b.request())
  tickTo(b, (x) => x.bell.anchor === 1)
  const meters = b.bell.meters
  assert.equal(b.bell.speed, 0)
  tickTo(b, (x) => x.canLeave)
  assert.equal(b.bell.boarded, 20)
  assert(!b.canHorn)
  assert(b.defeated > 0)
  tickTo(b, (x) => x.canHorn)
  assert.equal(b.bell.meters, meters)
  const n = b.tide.total
  assert(b.use('horn'))
  assert(!b.use('horn'))
  assert.equal(b.tide.total, n + Math.ceil(seas[0].wave * 1.24))
  tickTo(b, (x) => x.bell.leaving)
  assert.equal(b.bell.boarded, 60)
  assert(!b.leave() && !b.request())
  tickTo(b)
  assert.equal(b.bell.anchor, 0)
  assert(b.bell.meters > meters)
  assert.equal(completeLeg(s, b).leg, 3)
  assert.equal(restore(s).bell.run.boarded, 60)
})

test('retreat really saves 20 people, another crossing prioritizes the remaining 40 without duplicating first-clear stars', () => {
  const s = starter()
  s.bell.policy = 'early'
  sail(s)
  assert.equal(s.bell.last.boarded, 20)
  assert.equal(s.bell.seals, 1)
  assert.equal(waitingFor(s), 40)
  outfitForDeparture(s)
  const {
    coins,
    stars,
    freight: { alloy },
  } = s
  s.bell.policy = 'all'
  s.bell.route = 'gun'
  sail(s)
  assert.equal(s.bell.last.boarded, 60)
  assert.equal(s.bell.last.rescued, 40)
  assert(!s.bell.last.first)
  assert.equal(s.bell.seals, 7)
  assert.equal(s.bell.saved, 80)
  assert.equal(waitingFor(s), 0)
  assert.equal(s.coins - coins, rewardFor(1, 60, false).coins)
  assert.equal(s.stars, stars)
  assert.equal(s.freight.alloy - alloy, 1)
  assert.deepEqual(restore(s).bell.clears, [2, 0, 0, 0, 0])
})

test('the last group is optional and a manual train can depart with a partially boarded group', () => {
  const s = sail(starter(), 3)
  const b = launch(s)
  tickTo(b, (x) => x.bell.boarded === 19)
  b.assist = false
  tickTo(b, (x) => x.bell.boarded === 27)
  assert(b.leave() && !b.request())
  tickTo(b)
  assert(b.result.win)
  completeLeg(s, b)
  assert.equal(restore(s).bell.run.boarded, 27)
  sail(s)
  assert.equal(s.bell.last.coins, rewardFor(1, 27, true).coins)
  assert.equal(waitingFor(s), 33)
})

test('a lost ticket cannot award anything and retries keep all real currency and progress', () => {
  const s = starter()
  s.bell.level = 5
  const b = launch(s)
  const old = structuredClone(s)
  tickTo(b)
  assert(!b.result.win)
  assert.equal(completeLeg(s, b).win, false)
  assert.equal(completeLeg(s, b), null)
  assert.deepEqual(s, old)
  assert.notEqual(s.bell.run, b.checkpoint)
  const retry = launch(restore(s))
  assert.deepEqual(retry.checkpoint, b.checkpoint)
  assert.equal(retry.hp, retry.kit.hp)
  assert.equal(retry.defeated, 0)
})

test('boss armor respects all four telegraphs even for an overpowered train, with precise manual counterplay', () => {
  const s = sail(trained(), 5)
  s.bell.auto = false
  s.bell.speed = 2
  const b = launch(s)
  const g = b.bell.boss
  assert(sealedHeart(g))
  assert.equal(b.hurt(g.e, 1e12, 'rail'), 0)
  assert(!b.echo(0) && !b.use('drift'))
  for (const [k, type] of ['lance', 'toll', 'echo', 'storm'].entries()) {
    tickTo(b, (x) => x.bell.boss.attack)
    assert.equal(g.phase, k + 1)
    assert.equal(g.attack.type, type)
    assert.equal(b.pace, 1)
    b.hurt(g.e, 1e12, 'rail')
    assert(g.hp > (g.max * (3 - k)) / 4)
    if (type === 'echo') {
      assert(g.mask && g.revealed)
      assert(!b.echo(3))
      assert(!b.use('pulse'))
      assert(b.echo((g.truth + 1) % 3))
      assert.equal(b.bell.errors, 1)
      assert(!b.echo(g.truth))
      tickTo(b, () => g.miss <= 0)
      assert(b.echo(g.truth))
      assert(!b.echo(g.truth))
      assert.equal(b.cool.pulse, 0)
    } else if (type === 'toll') {
      assert.equal(b.cool.pulse, 0)
      assert(b.use('pulse'))
      assert(!b.use('pulse'))
    } else {
      tickTo(b, () => g.attack.left <= perfectWindow(b))
      assert(b.use('drift'))
      assert(!b.use('drift'))
      tickTo(b, () => !g.attack)
    }
    assert.equal(g.attack, null)
    assert(g.strike.dodged)
    assert.equal(b.pace, 2)
  }
  tickTo(b, () => g.dead)
  assert(!b.result)
  assert.equal(b.bell.dodges, 2)
  assert.equal(b.hp, b.kit.hp)
  assert(Math.abs(b.dealt - g.max) < 1e-8)
  assert.equal(b.defeated, 1)
  tickTo(b)
  assert(g.fall >= 2.5)
  assert(completeLeg(s, b).win)
  assert.equal(restore(s).bell.last.dodges, 2)
})
test('early evasion softens the impact while a missed toll jams the guns and an unpicked echo expires', () => {
  const s = sail(trained(), 5)
  s.bell.auto = false
  const b = launch(s)
  const g = b.bell.boss
  tickTo(b, () => g.attack)
  assert(b.use('drift'))
  assert.equal(g.attack.dodge, 1)
  assert.equal(b.bell.dodges, 0)
  tickTo(b, () => g.attack?.type === 'toll')
  tickTo(b, () => !!g.strike)
  assert.equal(g.strike.type, 'toll')
  assert(!g.strike.dodged)
  assert(b.cool.pulse > 2)
  tickTo(b, () => g.mask)
  tickTo(b, () => !g.mask)
  assert(g.strike.type === 'echo' && !g.strike.dodged)
  assert(!b.echo(g.truth))
})

test('defensive orders use the cars present in this consist and cannot add slots or new cars', () => {
  const b = launch(starter())
  const t = b.kit.turrets[0]
  const c = b.cannons.get(t.key)
  c.reload = 1
  b.tide.acid = 2
  b.cool.pulse = 3
  b.hp = 50
  const v = perfectWindow(b),
    charge = b.drive.charge
  const list = structuredClone(b.s.cars)
  assert(b.bell.rate > 1.85)
  defend(b, 1)
  assert.equal(c.reload, 0.75)
  const shield = b.shield
  assert.equal(b.hp, 50)
  assert.equal(b.tide.acid, 2)
  assert.equal(b.cool.pulse, 3)
  assert(b.drive.charge > charge)
  b.bell.cars = new Set(['engine', 'radar', 'medic', 'aegis', 'biolab', 'forge', 'reactor'])
  const start = b.drive.charge
  defend(b, 1)
  assert(perfectWindow(b) > v)
  assert.equal(b.tide.acid, 0)
  assert(b.cool.pulse < 3 && b.hp > 50)
  assert(b.shield > shield * 2)
  assert(b.drive.charge - start > start - charge)
  assert.deepEqual(b.s.cars, list)
})

test('all eight transformations use real charge once and their own ten-second battle timer', () => {
  assert.equal(new Set(shapes.map((x) => x[0])).size, 8)
  for (const [k, [name]] of shapes.entries()) {
    const s = starter()
    s.bell.auto = false
    const events = []
    const b = launch(s, (key, v) => {
      if (key === 'bellForm') events.push(v.k)
    })
    b.s.arena.owned.head = k
    assert.equal(formAge(b), -1)
    assert(!b.use('awaken'))
    tickTo(b, (x) => x.enemies.length > 1)
    b.drive.charge = 100
    assert(b.use('awaken'), name)
    assert.equal(formAge(b), 0)
    assert.equal(b.drive.cast.k, k)
    assert.equal(b.drive.charge, 0)
    const start = b.time
    tickTo(b, (x) => x.time > start + 5)
    b.drive.charge = 100
    assert(!b.use('awaken'))
    tickTo(b, (x) => x.time > start + 10)
    assert.equal(formAge(b), -1)
    assert(events.length && events.every((n) => n === k), name)
    assert.equal(b.drive.ultimates, 1)
    assert.equal(s.arena.owned.head, 0)
  }
})

test('highest sea level, eight cars, bounded swarms, independent toll and mirror on the gun route', () => {
  const s = trained()
  s.network.seed = 915
  s.bell.policy = 'all'
  s.bell.route = 'gun'
  s.bell.level = 5
  const seen = new Set()
  let max = 0
  for (let i = 0; i < 5; i++) {
    const b = launch(s, (key, v) => {
      if (key === 'bellWarn') seen.add(v.type)
    })
    while (!b.result && b.time < 170) {
      b.tick(1 / 30)
      max = Math.max(max, b.enemies.length)
    }
    assert(completeLeg(s, b)?.win)
    assert(validFleet(s))
  }
  assert(max <= 160 && max > 40)
  assert.equal(seen.size, 4)
  const l = restore(s).bell.last
  assert.equal(l.boarded, 60)
  assert(l.log.kills > 4500)
  assert(l.log.taken > 0)
  assert(l.log.dealt >= seas.at(-1).core)
  assert.equal(l.route, 'gun')
  assert.equal(l.stars, 150)
})

test('checkpoint validation rejects missing, impossible, overpaid and unowned records', () => {
  const running = sail(starter(), 4)
  const done = sail(structuredClone(running))
  const denied = (s, mutations) => {
    for (const modify of mutations) {
      const copy = structuredClone(s)
      modify(copy.bell)
      assert(!validFleet(copy), String(modify))
    }
  }
  denied(starter(), [
    (a) => (a.level = 6),
    (a) => (a.level = 1.5),
    (a) => (a.extra = 0),
    (a) => (a.auto = 0),
    (a) => (a.speed = 3),
    (a) => (a.policy = 'toString'),
    (a) => (a.route = 'none'),
    (a) => {
      a.auto = false
      a.repeat = true
    },
    (a) => a.clears.pop(),
    (a) => (a.saved = 1),
    (a) => (a.seals = 1),
    (a) => (a.run = { ...freshTrip(1, 1), charge: 1 }),
  ])
  denied(running, [
    (a) => (a.run.level = 2),
    (a) => (a.run.seed = -1),
    (a) => (a.run.leg = 6),
    (a) => (a.run.route = null),
    (a) => (a.run.boarded = 19),
    (a) => (a.run.boarded = 61),
    (a) => (a.run.hull = 1),
    (a) => (a.run.hull = 10001),
    (a) => (a.run.charge = 1999),
    (a) => (a.run.log.combo = 99999),
    (a) => (a.run.log.scores = null),
    (a) => (a.run.log.elapsed = -1),
    (a) => (a.run.log.highest = 0),
    (a) => (a.run.log.scores['019'] = 9),
    (a) => (a.run.log.scores['79'] = 1),
  ])
  denied(done, [
    (a) => (a.saved = 0),
    (a) => (a.seals = 0),
    (a) => (a.last.log.champion = 79),
    (a) => (a.last.head = 8),
    (a) => a.last.coins++,
    (a) => a.last.stars++,
    (a) => a.last.alloy++,
    (a) => (a.last.rescued = 2),
    (a) => (a.last.log.scores = {}),
    (a) => (a.last.first = false),
    (a) => (a.last.log.bestShot = 1e9),
  ])
})

test('both new scores resolve from offline assets and every bronze cue is finite and distinct', () => {
  const battle = { bell: { boss: null } }
  const c = { bell: true, phase: 'run', battle }
  assert.equal(themeFor(c), 'harbor')
  battle.bell.boss = {}
  assert.equal(themeFor(c), 'leviathan')
  for (const [phase, expected] of [
    ['result', 'title'],
    ['details', 'title'],
    ['lost', 'night'],
  ])
    assert.equal(themeFor({ ...c, phase }), expected)
  for (const name of ['harbor', 'leviathan']) {
    assert.equal(tracks.filter((t) => t[0] === name).length, 1)
    const mp3 = readFileSync(new URL('../assets/rail-music-' + name + '.mp3', import.meta.url))
    assert(mp3.length > 550000 && mp3.length < 1050000)
  }
  assert.equal(sounds.length, 13)
  const signatures = new Set()
  for (const name of sounds) {
    const data = renderChime(name)
    assert(data.length > 2400 && data.length <= 96000 && data.every(Number.isFinite))
    const peak = Math.max(...data.map(Math.abs))
    assert(peak > 0.15 && peak < 0.9)
    assert(Math.abs(data[0]) < 0.0001 && Math.abs(data.at(-1)) < 0.0001)
    assert.deepEqual(data, renderChime(name))
    signatures.add(data.length + '/' + peak)
  }
  assert.equal(signatures.size, sounds.length)
})
test('an empty rail mount never borrows the captain and delayed hits remember their crew', () => {
  const s = sail(starter(), 5)
  s.bell.auto = false
  const b = launch(s)
  const e = b.bell.boss.e
  tickTo(b, (x) => !sealedHeart(x.bell.boss))
  b.bell.crew.clear()
  b.usedSupport = { id: 1 }
  assert(b.hurt(e, 1, 'rail', { person: null }) > 0)
  assert.equal(b.bell.crew.size, 0)
  const lead = b.hurt(e, 1, 'rail')
  const crew = b.hurt(e, 1, 'ember', undefined, { mount: { person: 0 } })
  const engine = b.hurt(e, 1, 'ember', undefined, { main: true })
  assert.deepEqual(
    b.bell.crew,
    new Map([
      [1, lead],
      [0, crew],
      [12, engine],
    ]),
  )
})
