// Match all terms in one section. Keep headings and links available in
// the original article for the browser's own Find and Back operations.
{
  const panel = document.getElementById('lookup')
  const input = panel.querySelector('input')
  const clear = panel.querySelector('button')
  const status = panel.querySelector('[role=status]')
  const results = document.getElementById('results')
  const nodes = document.querySelectorAll('#book h2, #book h3, #book p, #book li, #book tr')
  const normalize = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim()
  const sections = [{ id: 'book', title: '快速开始', blocks: [] }]
  for (const el of nodes) {
    if (el.matches('h2,h3')) {
      sections.push({ id: el.id, title: el.textContent, blocks: [] })
    } else {
      const source = el.matches('tr') ? [...el.cells].map((c) => c.textContent).join(' · ') : el.textContent
      const text = source.replace(/\s+/g, ' ').trim()
      sections[sections.length - 1].blocks.push(text)
    }
  }
  function render() {
    const query = normalize(input.value)
    results.replaceChildren()
    status.textContent = ''
    clear.hidden = !input.value
    if (!query) return
    const terms = query.split(' ')
    for (const { id, title, blocks } of sections) {
      const all = normalize(title + ' ' + blocks.join(' '))
      if (!terms.every((word) => all.includes(word))) continue
      // Choose a matching paragraph or table row. A section title may
      // already contain every term, in which case show its opening.
      const block =
        blocks.find((s) => terms.every((t) => normalize(s).includes(t))) ||
        blocks.find((s) => terms.some((t) => normalize(s).includes(t))) ||
        blocks[0] ||
        ''
      const word = terms.find((t) => normalize(block).includes(t))
      const pos = word ? normalize(block).indexOf(word) : 0
      const start = Math.max(0, pos - 19)
      const end = Math.min(block.length, Math.max(start + 80, pos + (word?.length || 0)))
      const link = document.createElement('a')
      link.href = '#' + id
      const heading = document.createElement('strong')
      heading.textContent = title
      link.append(heading)
      if (start) link.append('…')
      if (word) {
        const mark = document.createElement('mark')
        mark.textContent = block.slice(pos, pos + word.length)
        link.append(block.slice(start, pos), mark, block.slice(pos + word.length, end))
      } else link.append(block.slice(start, end))
      if (end < block.length) link.append('…')
      results.append(link)
    }
    const n = results.childElementCount
    status.textContent = n ? '找到 ' + n + ' 节，点标题跳转' : '没找到。试试「拆甲」「火种」或「值守」。'
  }
  function reset() {
    input.value = ''
    render()
    input.focus()
  }
  clear.addEventListener('click', reset)
  input.addEventListener('input', render)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && results.firstElementChild) {
      input.blur()
      results.firstElementChild.click()
    }
    if (e.key === 'Escape') reset()
  })
  panel.hidden = false
  render()
}
