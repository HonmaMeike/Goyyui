export function dragControls(p, touch) {
  const box = async (sel) => {
    const loc = p.locator(sel)
    await loc.scrollIntoViewIfNeeded()
    const b = await loc.boundingBox()
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }
  async function drag(from, to) {
    if (touch) {
      const cdp = await p.context().newCDPSession(p)
      const send = (type, point) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ ...point, id: 1 }] : [] })
      await send('touchStart', from)
      await send('touchMove', { x: from.x, y: from.y + 18 })
      await send('touchMove', to)
      await send('touchEnd')
      await cdp.detach()
    } else {
      await p.mouse.move(from.x, from.y)
      await p.mouse.down()
      await p.mouse.move(to.x, to.y, { steps: 5 })
      await p.mouse.up()
    }
  }
  return { box, drag }
}
