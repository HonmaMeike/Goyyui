// Deterministic stress of interactions between the old train and the new
// journal. Use the actual state changes and storage codec. Only victory XP
// and elapsed errand time are injected. Combat is covered by balance:home.
import assert from 'node:assert/strict'
import {
  newFleet,
  assign,
  posts,
  autoStaff,
  sendTrip,
  endTrip,
  accrue,
  collect,
  errands,
} from '../src/fleetState.js'
import { FleetSlot, validFleet } from '../src/fleetSave.js'
import { company, arrange, spendTime, swapActivity } from '../src/fleetActivities.js'
import { DormPlan } from '../src/dormPlan.js'
import {
  aboard,
  assignLead,
  bond,
  dutyExperience,
  leadOf,
  levelOf,
  offerGift,
  promoteMember,
  recordOf,
  remember,
  side,
  wear,
} from '../src/companions.js'
import { memories } from '../src/personalLines.js'

let restores = 0,
  gifts = 0,
  choices = 0,
  conclusions = 0,
  promoted = 0,
  trips = 0,
  swaps = 0
const steps = 2400
const seeds = 12
for (let seed = 0; seed < seeds; seed++) {
  let bits = seed + 551
  function pick(n) {
    bits = (Math.imul(bits, 1664525) + 1013904223) >>> 0
    return Math.floor((bits * n) / 4294967296)
  }
  let s = newFleet(1)
  if (seed % 3 === 1) s.copies.fill(1, 0, 20)
  if (seed % 3 === 2) s.copies.fill(1)
  const roster = s.copies.flatMap((n, id) => (n ? [id] : []))
  const slot = new FleetSlot(null)
  const replies = new Map()
  for (let seq = 0; seq < steps; seq++) {
    const id = roster[pick(roster.length)]
    const room = pick(3)
    const r = recordOf(s, id)
    const before = s.coins
    const action = pick(16)
    const where = `seed ${seed} step ${seq} action ${action}`
    switch (action) {
      case 0: {
        const to = posts(s)
        const { car, slot } = to[pick(to.length)]
        assign(s, car, slot, pick(5) ? id : null)
        break
      }
      case 1:
        autoStaff(s)
        break
      case 2:
        if (sendTrip(s, pick(errands.length), id)) trips++
        break
      case 3: {
        const t = s.trips[pick(s.trips.length)]
        if (t) endTrip(s, t.id, !!pick(2))
        break
      }
      case 4:
        accrue(s, s.lastAt + pick(300) * 60000)
        if (pick(2)) collect(s)
        break
      case 5:
        arrange(s, room, id)
        if (pick(2)) spendTime(s, room, id)
        break
      case 6:
        if (swapActivity(s, room, company(s, room)[pick(3)])) swaps++
        break
      case 7: {
        const previous = bond(s, id)
        const gift = offerGift(s, id, pick(2) ? memories[id].likes : pick(6))
        if (gift) {
          gifts++
          assert.equal(bond(s, id), previous + gift.points, where)
          assert.equal(before - s.coins, gift.price, where)
          assert(!offerGift(s, id, memories[id].likes), where)
        } else assert.equal(s.coins, before, where)
        break
      }
      case 8:
      case 9: {
        const reply = r.story ? 2 : pick(2)
        if (remember(s, id, reply)) {
          if (reply === 2) conclusions++
          else {
            assert(!replies.has(id), where)
            replies.set(id, reply)
            choices++
          }
          assert(!remember(s, id, reply), where)
        }
        break
      }
      case 10:
        wear(s, id, !r.worn)
        break
      case 11:
        assignLead(s, pick(6) ? id : null)
        break
      case 12:
        if (promoteMember(s, id)) {
          promoted++
          assert.equal(recordOf(s, id).tier, r.tier + 1, where)
          assert(s.coins < before, where)
        } else assert.equal(s.coins, before, where)
        break
      case 13:
      case 14: {
        const earning = new Set(posts(s).map((t) => t.person))
        earning.delete(null)
        const lead = leadOf(s)
        if (lead) earning.add(lead.id)
        const old = s.home.crew.slice()
        const result = dutyExperience(s, 15 + pick(96), !!pick(2))
        assert.equal(result.people, earning.size, where)
        for (const person of roster) {
          const earlier = old[person]
          if (!earning.has(person)) assert.equal(s.home.crew[person], earlier, where)
          else {
            assert(aboard(s, person), where)
            const after = recordOf(s, person)
            assert(after.xp >= (earlier?.xp ?? 0), where)
            if (earlier) assert(levelOf(after) >= levelOf(earlier), where)
          }
        }
        break
      }
      case 15: {
        const plan = new DormPlan(s)
        const roomBefore = JSON.stringify(s.home.room)
        for (let i = 0; i < 8; i++) {
          const dest = pick(18)
          plan.arrange(s, dest, pick(13), pick(2) ? null : pick(18))
          if (pick(3) === 0) plan.tint(pick(4))
          if (pick(3) === 0) plan.step(!!pick(2))
        }
        assert.equal(JSON.stringify(s.home.room), roomBefore, where)
        if (pick(2)) assert(plan.commit(s), where)
        break
      }
    }
    const group = company(s, room)
    assert.equal(new Set(group).size, 3, where)
    assert(
      group.every((person) => aboard(s, person)),
      where,
    )
    assert.equal(leadOf(s)?.id ?? null, aboard(s, s.home.lead) ? s.home.lead : null, where)
    assert(validFleet(s), where)
    if ((seq + 1) % 32 === 0) {
      assert(slot.persist(s), where)
      const reloaded = new FleetSlot(null).parse(slot.serialize())
      assert(!reloaded.problem && !reloaded.migrated, where)
      const next = reloaded.value.run.data
      assert.deepEqual(next, s, where)
      s = next
      for (const [member, reply] of replies) assert.equal(side(recordOf(s, member)), reply, where)
      restores++
    }
  }
}
assert.equal(restores, (steps * seeds) / 32)
for (const n of [gifts, choices, conclusions, promoted, trips, swaps]) assert(n > 0)
console.log('PASS', steps * seeds, 'crew operations,', restores, 'save round trips', {
  gifts,
  choices,
  conclusions,
  promoted,
  trips,
  swaps,
})
