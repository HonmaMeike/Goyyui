// Check the public build at phone, split-screen, landscape and desktop sizes.
// Each page is navigated with real controls. Measurements never mutate game state.
import { play } from './play.mjs'
import assert from 'node:assert/strict'
const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [380, 460],
  [460, 320],
  [568, 320],
  [667, 375],
  [844, 390],
  [720, 600],
  [768, 1024],
  [1080, 660],
  [1440, 900],
]
const { browser, p, errors, key, ui, select, dir, wait } = await play()
const cmd = (name, id) => select(`[data-f="${name}"]` + (id === undefined ? '' : `[data-id="${id}"]`))
const failures = []
const pages = []
async function check(page) {
  pages.push(page)
  if (process.env.TRACE_SIZES) console.log('Checking', page)
  const screens = page === 'home' ? [...sizes, [320, 320], [405, 395], [430, 551], [390, 310]] : [...sizes]
  if (page === 'fight') {
    // Compact portraits must keep both the wallet and speed tip clear.
    screens.push([320, 405], [430, 444], [510, 530])
  }
  for (const [width, height] of screens) {
    await p.setViewportSize({ width, height })
    const issues = await p.evaluate(async () => {
      await new Promise((resolve, reject) => {
        const alarm = setTimeout(
          () =>
            reject(
              new Error(
                'No animation frame at ' +
                  innerWidth +
                  'x' +
                  innerHeight +
                  ' on ' +
                  (document.querySelector('dialog[open]')?.dataset.kind ||
                    document.querySelector('.fShell')?.dataset.page ||
                    'home'),
              ),
            ),
          18000,
        )
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            clearTimeout(alarm)
            resolve()
          }),
        )
      })
      const issues = []
      const root =
        document.querySelector('dialog[open]') ||
        document.querySelector('.fShell') ||
        document.querySelector('#library')
      const bounds = (n) => n.getBoundingClientRect()
      const match = (q) => [...root.querySelectorAll(q)].filter((n) => n.getClientRects().length)
      const name = (n) => n.dataset.f || n.dataset.ui || n.id || String(n.className)
      for (const n of [
        root,
        ...match(
          '.fRange,.fRangeTop,.fRangeBottom,.fRangePick,.fRangeNote,.fRankInfo,.fRankPath,.fWishGrid,.fOpenTickets,.fSpecs,.fCarBrief,.fEngineering,.fPity,.fWishlist,.fNeeded',
        ),
        ...match(
          '.geBar,.geTabs,.geBalance,.geStore,.geCatalog,.geTile,.geLead,.gePity,.gePulls,.geHint,.geManifest,.geSlot,.geGunStats,.geParts,.geRules,.geRates,.geLocations',
        ),
        ...match('.spAd,.spStock,.spPanel,.spFree,.spUsage,.spEntry,.spAlloy,.spPrivacyEntry,.spActions'),
        ...match('.pDesk,.pTabs,.pLeader,.pOptions,.pSwitch,.pCounters,.pLog,.pLinks,.pSelect'),
        ...match(
          '.fTop,.fWallet,.fArena,.fNav,.fBattleTop,.fBattleBar,.fPage:not(.fDraw),.fCarBody,.fFilters,.fRosterCount,.fActions,.fPicks,.fOffer,.fTrainBtns,.fPlace,.fMount,.fToggles,.fDialogTop,.fGunNow,.fSettings,.fDrawBtns,.fListItem,.fDrawDesc,.fInline,.vCabin,.vCabTop,.vRoomTabs,.vCabBay,.vChat,.vGive,.vMemories,.vWayTools,.vEast,.vWest,.vLineNav,.vPlan,.vTestTop,.vChapter,.vTask,.vBookTop,.vScript,.vShelf,.vTwin',
        ),
      ]) {
        if (n.scrollWidth > n.clientWidth + 1) issues.push([name(n), 'width', n.clientWidth, n.scrollWidth])
      }
      const hot = match(
        '#library button[data-ui],.fTop button,.fNav button,.fToggles button,.fBattleTop>button,.fBattleBar button,#fChallenge,#nwEntry,.htEntry,.fDialogTop button,.fHeading button,.fFilters input,.fFilters select,.fRosterCount button,.vWayTools button,.vCabTop button,.vRoomNav button,.vSeatTags button,.fRangeGo,.fOrbit button,.fRange button,.cameraTools button',
      )
      for (const n of hot) {
        const r = bounds(n)
        if (r.x < -0.8 || r.y < -0.8 || r.right > innerWidth + 0.8 || r.bottom > innerHeight + 0.8)
          issues.push([
            name(n),
            'clipped',
            Math.round(r.x),
            Math.round(r.y),
            Math.round(r.right),
            Math.round(r.bottom),
          ])
        const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        if (!n.contains(el) && !n.disabled) issues.push([name(n), 'covered', el && name(el)])
      }
      const tips = match('.fSpeedTip')
      for (const n of [...hot, ...tips])
        for (const v of hot) {
          if (v === n || v.contains(n) || n.contains(v)) continue
          const a = bounds(n),
            b = bounds(v)
          if (
            Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
          )
            issues.push([name(n), 'overlap', name(v)])
        }
      for (const n of match('#fCrewGrid,.fCarBody'))
        if (n.clientHeight < 60) issues.push([name(n), 'too short', n.clientHeight])
      for (const n of match('.vFloor'))
        if (n.clientHeight < 85) issues.push([name(n), 'too short', n.clientHeight])
      for (const n of match('.vStop')) {
        const r = bounds(n)
        const map = bounds(n.parentElement)
        if (r.x < map.x - 1 || r.right > map.right + 1 || r.top < map.top - 1 || r.bottom > map.bottom + 1)
          issues.push(['station', n.dataset.id, 'clipped'])
      }
      return issues
    })
    if (issues.length) {
      console.log(page, width, height, JSON.stringify(issues))
      failures.push({ page, width, height, issues })
    }
    if (issues.length || process.env.CAPTURE_FLEET)
      await p.screenshot({
        path: dir + '/layout-' + page + width + 'x' + height + '.jpg',
        quality: 90,
        animations: 'disabled',
      })
  }
}
try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('http://127.0.0.1/?inspect')
  await check('home')
  await ui('fleet')
  await wait('s.fleet')
  await cmd('pause')
  await cmd('tactics')
  await check('tactics')
  await cmd('push')
  await check('fight')
  await cmd('pilot')
  await check('pilot')
  await cmd('order', 'on')
  await cmd('pilotTab', 'supply')
  await cmd('policy', 'priority-2')
  await cmd('policy', 'reserve-3')
  await check('automation')
  await cmd('pilotTab', 'report')
  await check('pilot-report')
  await cmd('order', 'on')
  await key('Escape')
  await cmd('tactics')
  await cmd('formations')
  await cmd('drill')
  await check('formations')
  await cmd('inspectPlan', 2)
  await check('preview')
  await cmd('close')
  await cmd('tab', 'cabin')
  await check('cabin')
  await cmd('zoomCab')
  await check('closeup')
  await cmd('inviteGuest')
  await check('invite')
  await cmd('close')
  await cmd('cabinet')
  await check('cabinet')
  await cmd('close')
  await cmd('episodes')
  await check('episodes')
  await cmd('episodeDetail', 1)
  await check('requirements')
  await cmd('back')
  await cmd('episodeDetail', 0)
  await cmd('readChapter', 0)
  await check('talk')
  for (let i = 0; i < 3; i++) await cmd('pageStory', 'next')
  await check('lamps')
  await cmd('close')
  await cmd('tab', 'fight')
  await cmd('settings')
  await cmd('privacy')
  await check('privacy')
  await cmd('notice')
  await check('privacy-policy')
  await cmd('close')
  await cmd('settings')
  await cmd('supply', 'daily')
  await check('stock')
  await cmd('close')
  for (const d of ['settings', 'goals', 'routes', 'report', 'idle']) {
    if (d === 'report') await cmd('tactics')
    await cmd(d)
    await check(d)
    await key('Escape')
    if (d === 'report') await key('Escape')
  }
  await cmd('tab', 'garage')
  await check('garage')
  await cmd('range')
  await cmd('range', 'flak')
  await cmd('trialMod', 1)
  await check('shooting-range')
  await cmd('returnBattle')
  await cmd('car', 'guard')
  await cmd('combos')
  await check('combos')
  await key('Escape')
  await cmd('engineering')
  await check('engineering')
  await key('Escape')
  await cmd('car', 'engine')
  await cmd('upgrade', 1)
  await cmd('upgrade', 1)
  await cmd('refit')
  await check('refit')
  await cmd('specialize', 1)
  await check('refitted-engine')
  await cmd('car', 'guard')
  await check('guard')
  await cmd('gun', 0)
  await check('gun')
  await cmd('gearGo', 'burst')
  await check('gun-pool')
  await select('.geLead [data-f="gearInfo"]')
  await check('equipment-rates')
  await key('Escape')
  await cmd('gearPull', 10)
  await check('equipment-results')
  await cmd('close')
  await cmd('gearTab', 'car')
  await check('car-pool')
  await cmd('gearTab', 'crew')
  await cmd('tab', 'garage')
  await cmd('car', 'guard')
  await cmd('gun', 0)
  await cmd('gearRise', 'burst')
  await cmd('gearRise', 'burst')
  await cmd('tune')
  await check('design')
  await cmd('specialize', 1)
  await key('Escape')
  await cmd('tab', 'crew')
  await check('crew')
  await cmd('person', 0)
  await check('person')
  await cmd('zoom')
  await check('zoom')
  await key('Escape')
  await cmd('trips')
  await check('trips')
  await key('Escape')
  await cmd('tab', 'draw')
  await check('draw')
  await cmd('wishlist')
  await check('wishlist')
  await cmd('wish', 79)
  await cmd('rates')
  await check('rates')
  await key('Escape')
  await cmd('recruit', 10)
  await check('sealed')
  await cmd('revealAll')
  await check('results')
  await key('Escape')
  await cmd('tab', 'market')
  await cmd('market', 1)
  await check('market')
  assert.deepEqual(errors, [])
  assert.equal(failures.length, 0, 'layout checks failed')
  console.log('PASS', sizes.length, 'viewports,', pages.length, 'pages and overlays, including split-screen')
} finally {
  await browser.close()
}
