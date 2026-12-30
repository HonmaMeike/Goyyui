// Export the release contact sheets from the same offline Rail.html and
// native image callback as the Android app. No cut scenes or camera mocks.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { play } from './play.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { newFleet } from '../src/fleetState.js'
import { passengers } from '../src/fleetCast.js'

const sequence = process.argv.slice(2).map(Number)
const ids = sequence.length ? sequence : passengers.map((p) => p.id)
assert(ids.every((id) => Number.isInteger(id) && passengers[id]))
const width = 862,
  height = 770
const grade = process.env.ALBUM_GRADE || 'cinema'
const save = 'goyyui.rail.fleet.progress'
const { browser, p, dir, wait, ui, errors, state } = await play({ actionTimeout: 180000 })
try {
  await p.setViewportSize({ width, height })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  const fleet = newFleet()
  fleet.cars[0].work = 12
  fleet.cars[1].work = 1
  fleet.copies[12] = Math.max(1, fleet.copies[12])
  await p.addInitScript(
    ({ archive, save, grade }) => {
      localStorage.setItem(save, archive)
      localStorage.setItem('goyyui.rail.graphics', grade)
      window.RailDevice = {
        saveFile: (name, data) => {
          window.imageExport = { name, data }
        },
      }
    },
    { archive: archiveFleet(fleet), save, grade },
  )
  await p.goto('http://127.0.0.1/?inspect', { timeout: 180000 })
  await wait('s.depot?.view?.draws>0', 180000)
  console.log('Platform ready', new Date().toISOString())
  const original = await p.evaluate((k) => localStorage.getItem(k), save)
  await ui('st-camera')
  const preset = async () => {
    console.log('Switching to the portrait camera', new Date().toISOString())
    await ui('st-optics')
    await ui('st-shot5')
    await wait('s.depot?.view?.shot===5', 120000)
  }
  const images = new Set()
  const requested = process.env.ALBUM_SHOTS?.split(',') || ['front', 'side', 'back', 'portrait']
  assert(
    requested.every((mode) => ['front', 'side', 'back', 'portrait'].includes(mode)),
    'unknown camera angle',
  )
  for (const [mode, turn, zoom] of [
    ['front', 0, 1],
    ['side', -1.18, 1],
    ['back', Math.PI, 1],
    ['portrait', 0, 2.08],
  ]) {
    if (!requested.includes(mode)) continue
    await preset()
    if (turn) {
      const distance = (turn * Math.min(width, 1.6 * height)) / (2 * Math.PI)
      const x = width * 0.5 - distance * 0.5,
        y = height * 0.63
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.mouse.move(x + distance, y)
      await p.mouse.up()
    }
    if (zoom !== 1) {
      await p.mouse.move(width * 0.5, height * 0.5)
      await p.mouse.wheel(0, -Math.log(zoom) * 1000)
      await wait('s.depot.view?.zoom>2', 120000)
    }
    const dst = join(dir, mode)
    await mkdir(dst, { recursive: true })
    for (let i = 0; i < ids.length; i += 5) {
      // Batch at most five camera clicks per turn to avoid excess memory.
      const group = ids.slice(i, i + 5)
      const photos = await p.evaluate((group) => {
        const pick = document.querySelector('.st-guest select')
        const expose = document.querySelector('[data-ui=st-expose]')
        return group.map((id) => {
          pick.value = String(id)
          pick.dispatchEvent(new Event('change', { bubbles: true }))
          window.imageExport = null
          expose.click()
          if (!window.imageExport) throw Error('No image for crew ' + id)
          const { name, data } = window.imageExport
          const { subject, heading, zoom, finish } = window.inspectGame().depot.view
          return { name, data, subject, heading, zoom, finish }
        })
      }, group)
      for (const [index, photo] of photos.entries()) {
        const id = group[index]
        assert.equal(photo.subject, id)
        assert.equal(photo.finish, grade)
        assert.ok(Math.abs(photo.heading - turn) < 0.016, 'rotation: ' + photo.heading)
        assert.ok(Math.abs(photo.zoom - zoom) < 0.001)
        assert.ok(photo.name.startsWith('末日列车-人像-' + passengers[id].name + '-'))
        assert.ok(photo.data.startsWith('data:image/webp;base64,'))
        const bytes = Buffer.from(photo.data.split(',')[1], 'base64')
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
        assert(bytes.length > 11000, 'empty portrait')
        const serial = String(id + 1).padStart(2, '0')
        await writeFile(join(dst, serial + '.webp'), bytes)
        images.add(mode + '/' + serial)
      }
      assert.deepEqual(errors, [])
      assert.equal(await p.evaluate((k) => localStorage.getItem(k), save), original)
      console.log(grade, mode, i + group.length, '/', ids.length, new Date().toISOString())
    }
  }
  assert.equal(images.size, requested.length * ids.length)
  assert.equal((await state()).depot.view.shot, 5)
  assert.deepEqual(errors, [])
  console.log('PASS station album', images.size, 'exports; unchanged campaign')
} finally {
  await browser.close()
}
