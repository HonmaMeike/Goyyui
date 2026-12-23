// Measure the shipped journal templates using the actual game styles. This
// is a layout sweep; home-play and home-portraits exercise the live controls.
import { play } from './play.mjs'
import { passengers } from '../src/fleetCast.js'
import { newFleet } from '../src/fleetState.js'
import { journal } from '../src/companionUI.js'
import { greetings, replies } from '../src/fleetGreetings.js'
import { memories } from '../src/personalLines.js'
import { gifts } from '../src/companions.js'
import assert from 'node:assert/strict'
const train = newFleet()
train.copies.fill(1)
const pages = passengers.map(({ id, name, quote }) => {
  const gift = memories[id].likes
  const lines = [
    greetings[id],
    quote,
    ...replies[id],
    '是' + gifts[gift][0] + '！你也喜欢这个吗？',
    memories[id].call,
  ]
  const entry = { kind: 'cmBook', id, tab: 0, gift, art: true }
  const make = (scene, tab = 0) => journal(train, { ...entry, tab, scene })[1]
  const ask = make('ask')
  train.home.crew[id] = { xp: 36000, tier: 3, affection: 100, gift: 0, story: 3, worn: true }
  return {
    id,
    name,
    lines,
    panes: [
      ask,
      make(null),
      make(null, 1),
      make(null, 2),
      make('stay'),
      make('leftEnd'),
      make('go'),
      make('rightEnd'),
    ],
  }
})
const screens = [
  [320, 568],
  [360, 640],
  [390, 844],
  [380, 460],
  [460, 320],
  [568, 320],
  [844, 390],
  [768, 1024],
  [1440, 900],
]
const { p, ui, select, errors, browser } = await play({ actionTimeout: 20000 })
try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('http://127.0.0.1/?inspect')
  await ui('homeCar')
  await select('[data-f="cmBook"][data-id="0"]')
  await p.locator('#fModal .cmSpread').waitFor()
  await p.evaluate(async (input) => {
    window.layoutPages = input
    await document.fonts.ready
  }, pages)
  let flags = 0
  for (const [width, height] of screens) {
    await p.setViewportSize({ width, height })
    const issues = await p.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const root = document.querySelector('#fModal')
      const list = []
      const box = (q) => root.querySelector(q).getBoundingClientRect()
      for (const { id, name, panes, lines } of window.layoutPages) {
        for (const [i, html] of panes.entries()) {
          root.querySelector('.cmSpread').outerHTML = html
          for (const node of root.querySelectorAll(
            '.cmIdentity,.cmIdentity > span,.cmStepper,.cmRight,.cmScroll,.cmSide,.cmScript,.cmAnswer,.cmSceneEnd,.cmTreasure,.cmFlex',
          )) {
            if (node.getClientRects().length && node.scrollWidth > node.clientWidth + 1)
              list.push([name, i, node.className, 'overflow', node.scrollWidth - node.clientWidth])
          }
          if (i !== 1) continue
          const title = box('.cmIdentity'),
            step = box('.cmStepper')
          const line = root.querySelector('.cmChat')
          const toggle = box('.cmIdentity button')
          if (box('.cmIdentity > span').right > toggle.left) list.push([name, 'name vs art'])
          for (const text of lines) {
            line.textContent = text
            const a = line.getBoundingClientRect()
            if (
              a.top < title.bottom - 0.5 ||
              a.bottom > step.top + 0.5 ||
              a.left < 0 ||
              a.right > innerWidth + 0.5 ||
              line.scrollHeight > line.clientHeight + 1 ||
              line.scrollWidth > line.clientWidth + 1
            )
              list.push([
                id,
                name,
                text,
                'title to speech',
                a.top - title.bottom,
                'speech to controls',
                step.top - a.bottom,
              ])
          }
        }
      }
      return list
    })
    console.log(width, height, 'layout issues', issues.length, JSON.stringify(issues.slice(0, 4)))
    flags += issues.length
  }
  assert.equal(flags, 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    pages.length,
    'identities,',
    pages.reduce((n, p) => n + p.lines.length, 0),
    'lines and',
    pages.length * pages[0].panes.length,
    'journal views at each of',
    screens.length,
    'sizes',
  )
} finally {
  await browser.close()
}
