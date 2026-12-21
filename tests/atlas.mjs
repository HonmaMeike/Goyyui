import { play } from './play.mjs'
import { passengers } from '../src/fleetCast.js'
import { artFrame } from '../src/fleetCards.js'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
process.env.RAIL_HTML = fileURLToPath(new URL('../dist/Crew-80.html', import.meta.url))
const { browser, p, dir, errors, select, key } = await play()
const shot = async (label) => {
  await p.screenshot({ path: dir + '/atlas-' + label + '.jpg', quality: 90, animations: 'disabled' })
}
try {
  await p.goto('http://127.0.0.1/?inspect')
  const cards = p.locator('#pages .fTile')
  await cards.first().waitFor({ timeout: 4000 })
  assert.equal(await cards.count(), 80)
  assert.deepEqual(
    await cards.locator('strong').allTextContents(),
    passengers.map((p) => p.name),
  )
  const frames = new Set(passengers.map((p) => JSON.stringify(artFrame(p.id))))
  assert.equal(frames.size, 80)
  const decoded = await p.locator('#pages .fPrint').evaluateAll(async (ns) => {
    const sheets = new Map(ns.map((n) => [n.dataset.sheet, getComputedStyle(n).backgroundImage]))
    return Promise.all(
      Array.from(sheets.values()).map(async (url) => {
        const image = new Image()
        image.src = url.replace(/^url\(["']?|["']?\)$/g, '')
        await image.decode()
        return image.naturalWidth
      }),
    )
  })
  assert.equal(decoded.length, 13)
  assert(decoded.every((w) => w >= 1200))
  for (const [width, height] of [
    [1440, 840],
    [390, 844],
    [320, 568],
    [740, 360],
  ]) {
    await p.setViewportSize({ width, height })
    await shot(width)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await select('#pages .fTile')
    await key('ArrowLeft')
    assert.equal(await p.locator('dialog h2').textContent(), '朝歌')
    await shot(width + '-record')
    await select('[data-f=zoom]')
    await key('ArrowRight')
    assert(await p.locator('dialog.fExpanded').count())
    assert((await p.locator('dialog .fPaper').textContent()).includes('乔禾'))
    await shot(width + '-zoom')
    await select('[data-f=zoom]')
    assert(await p.locator('dialog').evaluate((n) => n.scrollWidth <= n.clientWidth))
    await key('Escape')
    await p.evaluate(() => scrollTo(0, 0))
  }
  await p.locator('input').fill('朝歌')
  assert.equal(await cards.count(), 1)
  await select('#pages .fTile')
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), select('[data-f="export"]')])
  assert(dl.suggestedFilename().includes('80-朝歌'))
  await key('Escape')
  await select('[data-f="reset"]')
  await p.locator('[data-by="rank"]').selectOption('SSR')
  assert.equal(await cards.count(), 20)
  await p.locator('[data-by="line"]').selectOption('极光雪岭')
  assert.equal(await cards.count(), 2)
  await select('[data-f="reset"]')
  await p.setViewportSize({ width: 1060, height: 940 })
  await p.screenshot({ path: dir + '/atlas-all.jpg', fullPage: true, quality: 90, animations: 'disabled' })
  assert.deepEqual(errors, [])
  console.log('80 unique portraits in 13 sheets, filters, keyboard, PNG export and viewport checks OK')
} finally {
  await browser.close()
}
