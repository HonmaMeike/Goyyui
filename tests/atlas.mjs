import { play } from './play.mjs'
import { passengers } from '../src/fleetCast.js'
import { memories } from '../src/personalLines.js'
import { gifts } from '../src/companions.js'
import { styles, moveText } from '../src/crewSupport.js'
import { artFrame } from '../src/fleetCards.js'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
process.env.RAIL_HTML = fileURLToPath(new URL('../dist/Crew-80.html', import.meta.url))
const { browser, p, dir, errors, select, key } = await play()
const shot = async (label) => {
  await p.screenshot({ path: dir + '/atlas-' + label + '.jpg', quality: 90, animations: 'disabled' })
}
const checkDialog = async () => {
  const record = p.locator('dialog .fRecord')
  assert(await record.evaluate((n) => n.scrollWidth <= n.clientWidth))
  const controls = p.locator('dialog button')
  assert.equal(await controls.count(), 6)
  const blocked = await controls.evaluateAll((buttons) =>
    buttons
      .filter((b) => {
        const { x, y, width, height } = b.getBoundingClientRect()
        return !b.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      })
      .map((b) => b.dataset.f),
  )
  assert.deepEqual(blocked, [], 'Every portrait and action should be clickable without scrolling')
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
  const badges = cards.locator('.fTag')
  assert.deepEqual(await badges.allTextContents(), passengers.map((person) => person.grade))
  const colours = await badges.evaluateAll((tags) => tags.map((tag) => getComputedStyle(tag).backgroundColor))
  assert.equal(new Set(colours).size, 3)
  assert.equal(await p.locator('#lineup button').count(), 5)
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
    await checkDialog()
    await select('[data-f=zoom]')
    await key('ArrowRight')
    assert(await p.locator('dialog.fExpanded').count())
    assert((await p.locator('dialog .fPaper').textContent()).includes('乔禾'))
    await shot(width + '-zoom')
    await checkDialog()
    await select('[data-f=zoom]')
    assert(await p.locator('dialog').evaluate((n) => n.scrollWidth <= n.clientWidth))
    await select('[data-f="model"]')
    const stage=p.locator('.cmExhibit .cmActor.painted canvas')
    await stage.waitFor({state:'visible'})
    assert.equal(await p.locator('.cmExhibitName b').innerText(),'乔禾')
    await select('dialog .cmCompare')
    assert.equal(await p.locator('dialog .cmCompare').getAttribute('aria-pressed'),'true')
    await key('ArrowLeft')
    assert.equal(await p.locator('.cmExhibitName b').innerText(),'朝歌')
    const reference=p.locator('.cmReference')
    assert.equal(await reference.getAttribute('aria-label'),'朝歌的原立绘')
    assert(await reference.isVisible())
    const art=await reference.boundingBox(),model=await stage.boundingBox()
    assert(art.width>52&&art.x+art.width<=model.x+1,'illustration overlaps the model: '+width)
    assert(await p.locator('.cmExhibitFoot > div').evaluate(n=>{
      const r=n.getBoundingClientRect()
      const capture=n.querySelector('[data-f="cmSnapshot"]')
      return r.left>=0 && r.right<=innerWidth && capture.scrollWidth<=capture.clientWidth+1 && capture.clientHeight<=48
    }), 'controls overflow: '+width)
    await shot(width+'-compare')
    await key('KeyC')
    assert(!await reference.isVisible())
    await key('KeyD')
    await select('[data-f=cmTurn][data-id=in]')
    assert.equal(await p.locator('.cmExhibit output').innerText(),'135%')
    await shot(width+'-figure')
    await select('[data-f=cmGreet]')
    assert.equal(await p.locator('.cmChat').textContent(),passengers[79].quote)
    await key('Escape')
    assert.equal(await p.locator('dialog h2').innerText(),'朝歌')
    await key('Escape')
    await p.evaluate(() => scrollTo(0, 0))
  }
  for (const button of await p.locator('#lineup button').all()) {
    const id = await button.getAttribute('data-id')
    await select(`#lineup button[data-id="${id}"]`)
    assert.equal(await p.locator('dialog h2').textContent(), passengers[id].name)
    await select('[data-f="next"]')
    await select('[data-f="prev"]')
    assert.equal(await p.locator('dialog h2').textContent(), passengers[id].name)
    await select('[data-f="close"]')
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
  // Match every cell of the two new filters against the original data.
  // Empty intersections still leave a working reset control.
  const byGift = p.locator('[data-by=gift]')
  const byStyle = p.locator('[data-by=style]')
  for (const [type, [name]] of gifts.entries()) {
    await byGift.selectOption({ label: name })
    for (const [kind, [description]] of styles.entries()) {
      await byStyle.selectOption({ label: description })
      const found = memories.filter((m) => m.likes === type && m.style === kind).map((m) => m.name)
      assert.deepEqual(await cards.locator('strong').allTextContents(), found)
      if (!found.length) assert(await p.locator('.fNothing button').isVisible())
    }
  }
  await select('#select [data-f="reset"]')
  await byGift.selectOption({ label: '发条小鸟' })
  await byStyle.selectOption({ label: '蜂群齐射' })
  await shot('match')
  for (const term of ['萤石小扳手', '失物箱里的太阳', '小蜂，归队！']) {
    await p.locator('input').fill(term)
    assert.equal(await cards.count(), 1)
    assert.equal(await cards.locator('strong').innerText(), '乔禾')
  }
  await select('#pages .fTile')
  await key('ArrowRight')
  const spec = await p.locator('.crewEntry').innerText()
  for (const term of ['萤石小扳手', '失物箱里的太阳', '小蜂，归队！', '发条小鸟', '蜂群齐射', moveText(0)])
    assert(spec.includes(term), term)
  for (const term of Object.values(memories[0].text)) assert(!spec.includes(term))
  await shot('crew')
  await key('Escape')
  await select('#select [data-f="reset"]')
  assert.equal(await cards.count(), 80)
  console.log('PASS 48 gift and support intersections, journal lookup, no story spoilers')
  await p.setViewportSize({ width: 1060, height: 940 })
  await p.screenshot({ path: dir + '/atlas-all.jpg', fullPage: true, quality: 90, animations: 'disabled' })
  await p.evaluate(()=>location.hash='#compare-13')
  await p.locator('dialog .cmExhibit.paired canvas').waitFor()
  assert.equal(await p.locator('.cmExhibitName b').innerText(),'汐月')
  await shot('xiyue')
  await key('Escape')
  await key('Escape')
  await p.evaluate(()=>location.hash='#figure-99')
  assert(!await p.locator('dialog').isVisible())
  assert.deepEqual(errors, [])
  console.log('80 unique portraits in 13 sheets, filters, keyboard, PNG export and viewport checks OK')
} finally {
  await browser.close()
}
