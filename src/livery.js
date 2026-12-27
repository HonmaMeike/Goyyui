// UI paint stays on this device and never becomes part of a saved fleet.
const key = 'Goyyui-rail.theme'
const themes = [
  { id: 'sunset', label: '日落橙', paper: '珍珠白', tint: '#fff2e2' },
  { id: 'orchid', label: '紫晶', paper: '樱花粉', tint: '#f7eaff' },
  { id: 'carbon', label: '炭黑', paper: '瓷白', tint: '#f9f6f1' },
]
let active = themes[0]
let temporary = false

function apply(theme) {
  active = theme
  document.documentElement.dataset.livery = theme.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.tint)
}

export function startLivery(storage) {
  let choice
  try {
    choice = storage?.getItem(key)
  } catch {
    // Some offline viewers block storage even for reading.
  }
  apply(themes.find((t) => t.id === choice) || themes[0])
}

export function liveryControls() {
  return `<div class="cxLivery" role="group" aria-label="界面配色">
    <div>界面配色<small role="status">${status()}</small></div>
    ${themes
      .map(
        (t) =>
          `<button type="button" data-f="livery" data-id="${t.id}" aria-label="${t.paper}配${t.label}" aria-pressed="${active === t}"><i aria-hidden="true"></i>${t.label}</button>`,
      )
      .join('')}
  </div>`
}

function status() {
  return active.paper + ' × ' + active.label + (temporary ? ' · 仅本次' : '')
}

export function selectLivery(id) {
  const theme = themes.find((t) => t.id === id)
  if (!theme) return
  apply(theme)
  try {
    localStorage.setItem(key, id)
    temporary = false
  } catch {
    temporary = true
  }
  // Keep the actual button and its keyboard focus, and leave pause/scroll alone.
  for (const row of document.querySelectorAll('.cxLivery')) {
    for (const b of row.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.id === id))
    row.querySelector('[role="status"]').textContent = status()
  }
}
