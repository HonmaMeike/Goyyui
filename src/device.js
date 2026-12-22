// Android's document picker returns only what the player explicitly selected.
// Both paths go through the existing import preview, validator and confirmation.
export const device = typeof window !== 'undefined' && window.RailDevice

// Some Android key events carry a printable key but no hardware scan code.
// Prefer the physical key when present, preserving the desktop layout.
export function controlCode(e) {
  if (e.code && e.code !== 'Unidentified') return e.code
  if (e.isComposing || !e.key) return ''
  if (/^[a-z]$/i.test(e.key)) return 'Key' + e.key.toUpperCase()
  if (/^[0-9]$/.test(e.key)) return 'Digit' + e.key
  return e.key === ' ' ? 'Space' : e.key
}

export function chooseFile(input) {
  if (!device) return input.click()
  window.railReceive = (encoded) => {
    delete window.railReceive
    if (encoded == null || !input.isConnected) return
    const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
    const transfer = new DataTransfer()
    transfer.items.add(new File([bytes], 'rail.json', { type: 'application/json' }))
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }
  device.pickSave()
}

export function saveImage(name, source) {
  if (device) return device.saveFile(name, source)
  const a = document.createElement('a')
  a.href = source
  a.download = name
  a.click()
}
