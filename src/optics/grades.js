// Each canvas belongs to one renderer. Budget offscreen colour, depth and
// multisample attachments as well as the on-screen image. A device preference
// survives power saving, thermal slowdown and a lost WebGL context.
const grades = {
  lite: { id: 'lite', level: 0, dpr: 1.1, pixels: 540000, yard: 1130, stand: 1030, shadow: 0 },
  sharp: { id: 'sharp', level: 1, dpr: 2, pixels: 2540000, yard: 1820, stand: 1520, shadow: 1024 },
  ultra: { id: 'ultra', level: 2, dpr: 2, pixels: 2850000, yard: 2020, stand: 1792, shadow: 1536 },
  cinema: { id: 'cinema', level: 3, dpr: 2.5, pixels: 3360000, yard: 2400, stand: 2120, shadow: 2048 },
}
export function gradeFor(id, saving = false) {
  return saving ? grades.lite : Object.hasOwn(grades, id) ? grades[id] : grades.sharp
}

export function screenScale(grade, surface, w, h, software, device = 1) {
  const side = Math.max(w, h, 1)
  const hi = grade.level >= 2
  // WebGL over a software driver still lets players compare every finish.
  // It cannot shade millions of samples per frame at interactive rates.
  const limit = software
    ? surface === 'yard'
      ? hi
        ? 1152
        : 970
      : surface === 'stand'
        ? 1120
        : Infinity
    : grade[surface] || Infinity
  const budget = software ? Math.min(grade.pixels, hi ? 1100000 : 740000) : grade.pixels
  return Math.min(device || 1, grade.dpr, limit / side, Math.sqrt(budget / Math.max(1, w * h)))
}

export function setupShadows(renderer, sun, grade, software, yard = false) {
  const size = software
    ? grade.level >= 2 && yard
      ? 1024
      : 0
    : grade.shadow && yard
      ? Math.max(1536, grade.shadow)
      : grade.shadow
  const shadow = sun.shadow
  const enabled = size > 0
  if (!enabled || size !== shadow.mapSize.x) {
    shadow.map?.dispose()
    shadow.map = null
    if (enabled) shadow.mapSize.set(size, size)
  }
  renderer.shadowMap.enabled = enabled
  renderer.shadowMap.needsUpdate = true
}

export function softwareDriver(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  return !!ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
}
