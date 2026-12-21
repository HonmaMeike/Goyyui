import assert from 'node:assert/strict'
import { journey } from './journey-ui.mjs'
import { firstCircuit } from './journey-fixture.mjs'
import { episodes } from '../src/fleetEpisodes.js'
import { pipePorts } from '../src/fleetActivities.js'

await journey(async ({ p, cmd, key, touch, start, load, backup, stamp, data, modal, state, wait, shot }) => {
  const initial = await load(firstCircuit(stamp))
  assert.equal(initial.mail.length, 80)
  await cmd('tab', 'cabin')
  const open = () => (touch ? cmd('episodes') : key('j'))
  await open()
  await shot('book')
  for (const ep of episodes) {
    const id = ep.id
    await cmd('episodeDetail', id)
    await modal('episodeDetail')
    assert(await p.locator('[data-f=readChapter]').isEnabled())
    await cmd('readChapter', id)
    for (let branch = 0; branch < 2; branch++) {
      const before = await data()
      while (!(await state()).activity) {
        await modal('scene')
        if (touch) await cmd('pageStory', 'next')
        else await key('f')
      }
      const task = (await state()).activity
      if (!branch) await shot('task-' + id)
      if (task.type === 'signal') {
        const signal = (n) => (touch ? cmd('taskTap', n) : key(String(n + 1)))
        await signal((task.sequence[0] + 1) % 3)
        assert((await state()).activity.wrong)
        for (const n of task.sequence) await signal(n)
      } else if (task.type === 'pipe') {
        for (const k of task.path) {
          for (let j = 0; j < 4; j++) {
            const t = (await state()).activity
            if (t.won || t.dest[k].every((port) => pipePorts(t, k).includes(port))) break
            await cmd('taskTap', k)
          }
        }
      } else {
        if (id === 1 && !branch && !touch) {
          await cmd('taskTap', 0)
          await wait('s.activity?.fail', 45000)
          assert.equal((await data()).bookmarks[1], 'task')
          await shot('timeout')
          await cmd('retryTask')
        }
        if (branch || touch) await cmd('retryTask', 'easy')
        const input = () => (touch ? cmd('taskTap', 0) : key('f'))
        await input()
        for (let i = 0; i < 5; i++) {
          await wait(
            's.activity?.fail||s.activity?.won||(!s.activity.cool&&s.activity.pos>=s.activity.left&&s.activity.pos<=s.activity.left+s.activity.width*.63)',
          )
          const { activity: t } = await state()
          if (t.won || t.fail) break
          await input()
        }
      }
      assert((await state()).activity.won, 'unsolved ' + ep.title)
      assert.equal((await data()).bookmarks[id], 'ask')
      if (id === 2 && !branch) {
        await p.reload()
        await start()
        await cmd('tab', 'cabin')
        await open()
        await cmd('episodeDetail', id)
        await cmd('readChapter', id)
      } else if (touch) await cmd('pageStory', 'solved')
      else await key('f')
      if (!branch && [0, 2, 7].includes(id)) await shot('choice-' + id)
      await cmd('choice', branch)
      await cmd('pageStory', 'next')
      await cmd('pageStory', 'finish')
      await modal('epilogue')
      const after = await data()
      assert.equal(after.charm, id * 2 + branch)
      assert.equal(after.endings[id], branch ? 3 : 1)
      assert.equal(after.bookmarks[id], null)
      for (const field of ['coins', 'medals', 'tickets', 'stars'])
        assert.equal(after[field], before[field] + (branch ? 0 : ep.reward[field] || 0))
      if (!branch) await cmd('again')
    }
    console.log(id, ep.title, 'both endings')
    if (id === 7) {
      await shot('last-epilogue')
      await cmd('inside')
      break
    }
    await cmd('back')
    await modal('episodeDetail')
    await cmd('episodes', undefined, 'dialog ')
    await modal('episodes')
  }
  await cmd('cabinet')
  assert.equal(await p.locator('.vShelf .owned').count(), 16)
  await shot('all-trinkets')
  await cmd('hang', -1)
  assert.equal((await data()).charm, null)
  for (const i of [1, 3, 7, 11, 15, 0]) {
    await cmd('hang', i)
    assert.equal((await data()).charm, i)
  }
  await cmd('close')
  await shot('first-bowl')
  const exported = await backup()
  await p.reload()
  await start()
  const restored = await data()
  assert.deepEqual(restored.endings, Array(8).fill(3))
  assert.equal(restored.charm, 0)
  assert.equal(JSON.parse(exported).run.data.charm, 0)
  console.log('16 collectibles, 8 rewards and reload')
})
