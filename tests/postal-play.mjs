// Check the distributed HTML with networking disabled, including actual pointer targets.
// These are the light-paper fields where the older night palette made costs unreadable.
import assert from 'node:assert/strict'
import { play } from './play.mjs'

const { browser, p, wait, select, ui, state, dir, errors, touch } = await play({ actionTimeout: 50000 })
const shot = async (name) =>
  p.screenshot({
    path: dir + '/postal-' + (touch ? 'touch' : 'desk') + '-' + name + '.jpg',
    animations: 'disabled',
    quality: 94,
    timeout: 60000,
  })
const cmd = (f, id) => select(`[data-f="${f}"]` + (id === undefined ? '' : `[data-id="${id}"]`))
const close = async () => {
  await select('#fModal .fDialogTop [data-f="close"]')
  await wait('!s.dialog')
}
const dialog = (name) => wait(`s.dialog==="${name}"`, 30000)

async function icons(selector, expected) {
  const artwork = await p.locator(selector).evaluateAll(async (nodes) => {
    const seen = new Set()
    const decoded = new Map()
    for (const button of nodes) {
      const icon = button.querySelector(':scope > svg')
      if (!icon || !(button.getAttribute('aria-label') || button.textContent.trim()))
        return 'missing icon or label'
      const css = getComputedStyle(icon)
      const src = css.backgroundImage.match(/^url\("(data:image\/webp;base64,[^"]+)"\)$/)?.[1]
      if (!src || !css.getPropertyValue('--decal'))
        return 'missing inline sprite on ' + button.outerHTML.slice(0, 110)
      if (!decoded.has(src)) {
        const img = new Image()
        img.src = src
        await img.decode()
        if (!img.naturalWidth || !img.naturalHeight) return 'invalid sprite'
        decoded.set(src, decoded.size)
      }
      seen.add(decoded.get(src) + ':' + css.backgroundPosition)
    }
    return seen.size
  })
  assert.equal(
    artwork,
    expected,
    selector + ' should show distinct illustrations and accessible labels, got ' + artwork,
  )
}

let fields = 0
async function printed(selector) {
  const stats = await p.locator(selector).evaluateAll((nodes) => {
    // Reference the warm edge of the ticket stock, not its lighter centre.
    const luminance = (rgb) =>
      rgb
        .map((x) => x / 255)
        .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
        .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0)
    const paper = luminance([255, 230, 182])
    const bad = []
    let count = 0
    for (const n of nodes) {
      if (!n.getClientRects().length || !n.textContent.trim()) continue
      const rgb = getComputedStyle(n).color.match(/\d+/g).slice(0, 3).map(Number)
      const ratio = (paper + 0.05) / (luminance(rgb) + 0.05)
      count++
      if (ratio < 4.5) bad.push([n.textContent.trim().slice(0, 24), rgb, ratio.toFixed(2)])
    }
    return { count, bad }
  })
  assert.ok(stats.count, 'No printed fields found for ' + selector)
  assert.deepEqual(stats.bad, [], selector + ' text needs dark ink on ticket stock')
  fields += stats.count
}

try {
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 90000)
  await p.evaluate(() => document.fonts.ready)
  await icons('#library .st-ui .st-dock', 8)
  await shot('station')
  await ui('supply')
  await icons('.fNav [data-f="tab"]', 6)
  const before = (await state()).profile
  await printed('.rrCounter .fPity strong')
  await shot('radio')
  await cmd('rates')
  await dialog('rates')
  await printed('#fModal .fSpec span')
  await shot('rates')
  await close()
  await cmd('goals')
  await dialog('goals')
  await printed('#fModal .fRewards .fCash b')
  await close()
  await cmd('gearTab', 'gun')
  await cmd('gearInfo')
  await dialog('gearInfo')
  await printed('#fModal .geRules b, #fModal .geRates b, #fModal .geRates > div')
  await close()
  await cmd('tab', 'market')
  await shot('market')
  await cmd('offer')
  await dialog('offer')
  await printed('#fModal .fOfferInfo h2, #fModal .fH3 .fCash b')
  await shot('offer')
  await close()
  await cmd('supply', 'daily')
  await dialog('supply')
  await printed('#fModal .spUsage small, #fModal .spFree small, #fModal .spIntro')
  await shot('daily')
  await close()
  const after = (await state()).profile
  for (const k of ['stars', 'tickets', 'coins', 'draws']) assert.equal(after[k], before[k], k)
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline, 8 station and 6 navigation illustrations, ' + fields + ' printed fields and no purchase',
  )
} finally {
  await browser.close()
}
