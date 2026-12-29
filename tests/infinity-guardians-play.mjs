import assert from 'node:assert/strict'
import { field } from './infinity-field.mjs'
import { guardian } from './infinity-guardian.mjs'
import { validFleet } from '../src/fleetSave.js'
import { bossTitle } from '../src/infinity/bosses.js'
import { extraAlloy } from '../src/infinity/routes.js'

const requested = process.argv.slice(2).filter((arg) => !arg.startsWith('-'))
const ids = requested.length ? requested : ['leviathan', 'furnace', 'thunder', 'decay', 'whale', 'night']
const h = await field()
const { p, ix, until, state, shot, step, load, browser, raw, sizes, checkLayout, touch, errors } = h
async function duel(id) {
  const s = guardian(id)
  s.infinity.speed = 3
  const open = await load(s)
  assert.equal(open.boss, id)
  assert.equal(open.phase, 'run')
  const first = await until((g) => g.eclipse)
  assert.equal(first.boss, id)
  await ix('speed')
  const entered = await until((g) => g.eclipse?.age >= 1.36)
  assert(!entered.eclipse.dead)
  await checkLayout()
  if (id === 'leviathan' || id === 'night') await sizes(id + '-arrival')
  else await shot(id + '-arrival')
  const name = await p.locator('.ixEnemy b').textContent()
  assert.equal(name, bossTitle(id))
  await ix('aim')
  assert.equal((await state()).focus, entered.eclipse.id)
  const announced = await until((g) => g.eclipse?.attack || g.eclipse?.stun > 0 || g.eclipse?.phase > 1)
  if (announced.eclipse.attack) {
    await shot(id + '-warning')
    if (!announced.cooldown.pulse) {
      await ix('pulse')
      await until((g) => g.eclipse?.stun > 0 || g.eclipse?.dead)
    }
  }
  await ix('speed')
  const second = await until((g) => g.eclipse?.phase >= 2)
  assert(!second.eclipse.dead)
  await shot(id + '-rage')
  if (id === 'night') {
    const final = await until((g) => g.eclipse?.phase === 3)
    assert(!final.eclipse.dead)
    await shot(id + '-final')
  }
  await until((g) => g.eclipse?.dead)
  for (let i = 0; i < 5; i++) await step(104)
  await shot(id + '-fall')
  const g = await until((g) => g.phase === 'draft')
  const saved = await raw()
  assert(validFleet(saved))
  assert.equal(g.pending.fate.wins[id], s.infinity.run.fate.wins[id] + 1)
  assert.equal(g.pending.loose, 0)
  assert(g.pending.fate.damage.total > s.infinity.run.fate.damage.total)
  assert(g.pending.bank > s.infinity.run.bank)
  const initial = s.freight.alloy
  await ix('retreat')
  const paid = await raw()
  assert(validFleet(paid))
  assert.equal(paid.freight.alloy, initial + paid.infinity.last.alloy)
  assert.equal(extraAlloy(g.pending.fate), extraAlloy(paid.infinity.last.fate))
  if (id === 'night') {
    await shot('night-victory')
    await ix('report')
    await shot('night-report')
    await ix('back')
  }
  await ix('station')
  console.log(
    'PASS',
    touch ? 'touch' : 'mouse',
    name,
    'wave',
    g.wave,
    'kills',
    g.pending.kills,
    'alloy',
    paid.infinity.last.alloy,
  )
}
try {
  for (const id of ids) await duel(id)
  assert.deepEqual(errors, [])
} catch (e) {
  await shot('guardian-failure').catch(() => {})
  console.error(errors.slice(-2))
  const g = await state().catch(() => null)
  console.error(g?.phase, g?.boss, g?.time, g?.eclipse?.phase, g?.living, g?.issue)
  throw e
} finally {
  await browser.close()
}
