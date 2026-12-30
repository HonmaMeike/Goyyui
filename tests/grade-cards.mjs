// Record the four actual photography settings with a stationary train.
// Everything below the inspection calls is the normal camera/save path.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { play } from './play.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { newFleet } from '../src/fleetState.js'

const { browser, p, ui, wait, dir, errors } = await play({ actionTimeout: 150000 })
const save = 'goyyui.rail.fleet.progress'
const samples = [
  ['platform', 0],
  ['cannon', 2],
  ['pair', 3],
  ['xiyue', 5, 12],
  ['chaoge', 5, 79],
]
const grades = ['lite', 'sharp', 'ultra', 'cinema']
const shots = []
const captures = new Set()
try {
  await p.setViewportSize({ width: 1152, height: 696 })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  const fleet = newFleet()
  fleet.cars[0].work = 12
  fleet.cars[1].work = 1
  fleet.copies[12] = Math.max(1, fleet.copies[12])
  await p.addInitScript(
    ({ save, archive }) => {
      localStorage.setItem(save, archive)
      localStorage.setItem('goyyui.rail.graphics', 'sharp')
      window.RailDevice = {
        saveFile: (name, data) => {
          window.captured = { name, data }
        },
      }
    },
    { save, archive: archiveFleet(fleet) },
  )
  await p.goto('http://127.0.0.1/?inspect', { timeout: 180000 })
  await wait('s.depot?.view?.draws>0', 180000)
  const progress = () => p.evaluate((k) => localStorage.getItem(k), save)
  const initial = await progress()
  await ui('st-camera')
  for (const [label, shot, who] of samples) {
    await ui('st-optics')
    await ui('st-shot' + shot)
    if (who !== undefined) {
      await p.locator('.st-guest select').selectOption(String(who))
      await wait('s.depot.view.subject===' + who, 60000)
      await p.mouse.move(563, 323)
      await p.mouse.wheel(0, -1000 * Math.log(1.62))
      await wait('s.depot.view.zoom>1.6', 60000)
    }
    const frames = await p.evaluate((grades) => {
      const click = (key) => {
        const button = document.querySelector('[data-ui=st-' + key + ']')
        if (!button?.getClientRects().length) throw Error('Unavailable ' + key)
        button.click()
      }
      return grades.map((grade) => {
        click('optics')
        click('light' + grade)
        window.captured = null
        click('expose')
        const { name, data } = window.captured
        const { finish, shot, subject, heading, zoom, surface, hdr } = window.inspectGame().depot.view
        return { grade, name, data, finish, shot, subject, heading, zoom, surface, hdr }
      })
    }, grades)
    for (const { grade, name, data, finish, shot: id, subject, heading, zoom, surface, hdr } of frames) {
      assert.equal(id, shot)
      if (who !== undefined) assert.equal(subject, who)
      assert.equal(finish, grade)
      assert.equal(heading, frames[0].heading)
      assert.equal(zoom, frames[0].zoom)
      if (who !== undefined) assert(Math.abs(zoom - 1.62) < 0.001)
      assert.match(name, /^末日列车-.+\.webp$/)
      assert.match(data, /^data:image\/webp;base64,/)
      const bytes = Buffer.from(data.split(',')[1], 'base64')
      const digest = createHash('sha256').update(bytes).digest('hex')
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
      assert.ok(bytes.length > 25000)
      assert(!captures.has(digest), 'repeated sample ' + label + '/' + grade)
      captures.add(digest)
      const file = label + '-' + grade + '.webp'
      await writeFile(join(dir, file), bytes)
      shots.push({ file, grade, shot, subject, heading, zoom, surface, hdr, digest })
    }
    assert.deepEqual(errors, [])
    assert.equal(await progress(), initial)
    console.log('PASS', label, frames.map((f) => f.finish + '/' + f.surface).join(' '), frames[0].zoom)
  }
  assert.equal(captures.size, samples.length * grades.length)
  await writeFile(join(dir, 'quality.json'), JSON.stringify(shots, null, 2) + '\n')
  console.log('PASS', shots.length, 'station camera exports, no campaign change')
} finally {
  await browser.close()
}
