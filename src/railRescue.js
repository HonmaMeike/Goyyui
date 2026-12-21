// Distress windows use the simulation clock, not travelled distance. Boost
// cannot shorten a call, and a paused train cannot miss a signal.
export const specialists = [
  {
    id: 'kite',
    stage: 0,
    at: 6.6,
    duration: 9,
    sweep: 2.45,
    width: 0.36,
    sockets: [0.59],
    name: '乔禾',
    role: '回收员',
    device: '拾荒无人机',
    icon: 'drone',
    color: 0xffaf37,
    quote: '小蜂，出发！看到亮闪闪的箱子了吗？',
    hail: '这边！我的车快撑不住了！',
    reply: '箱子交给小蜂，你专心开车。',
    benefit: '无人机每 14 秒可回收一个沿途物资箱。',
  },
  {
    id: 'shield',
    stage: 1,
    at: 14,
    duration: 11,
    sweep: 2.08,
    width: 0.3,
    sockets: [0.69, 0.31],
    name: '程野',
    role: '装甲师',
    device: '脉冲护盾',
    icon: 'shield',
    color: 0x4fe9fa,
    quote: '挤一挤，大家都能躲进我的盾里！',
    hail: '听得到吗？我还有一块护盾电池。',
    reply: '护盾接通了。我来挡第一波。',
    benefit: '接上车时获得 24 点护盾，以后每程发车补满。',
  },
  {
    id: 'salvo',
    stage: 3,
    at: 14.8,
    duration: 13,
    sweep: 1.94,
    width: 0.26,
    sockets: [0.38, 0.74, 0.32],
    name: '白榆',
    role: '火箭手',
    device: '双联火箭',
    icon: 'rocket',
    color: 0xff6751,
    quote: '三、二、一！给大块头送颗小星星！',
    hail: '我看到车灯了！掩护我靠过来！',
    reply: '火箭架就位。大的那只归我。',
    benefit: '每 6 秒发射两枚火箭，优先攻击首领与重甲虫。',
  },
]
export const barrierCapacity = 24
export const approachSeconds = 1.85
export const transferSeconds = 2.15
export const exitSeconds = 2.38
export const completeTeam = (state) => specialists.every(({ id }) => state.escorts?.includes(id))
export const specialistAt = (stage) => specialists.find((s) => s.stage === stage)

// Every saved specialist must have arrived on an earlier leg. The order is
// fixed even if the player skipped an encounter or imported an older journey.
export function validEscorts(list, stage) {
  if (!Array.isArray(list) || list.length > specialists.length) return false
  let previous = -1
  for (const id of list) {
    const person = specialists.find((x) => x.id === id)
    if (!person || person.stage <= previous || person.stage >= stage) return false
    previous = person.stage
  }
  return true
}

export function startCall(person) {
  return {
    person,
    phase: 'approach',
    age: 0,
    left: person.duration,
    latched: 0,
    errors: 0,
    timer: 0,
    lockout: 0,
    miss: false,
    position: 0,
    inside: false,
  }
}
function enter(call, phase) {
  call.phase = phase
  call.age = 0
  call.inside = false
  return phase
}
export function latch(call) {
  if (call?.phase !== 'aim' || call.lockout > 0) return
  if (!call.inside) {
    call.errors++
    call.left = Math.max(0, call.left - 0.65)
    call.lockout = 0.8
    call.miss = true
    if (!call.left) return enter(call, 'lost')
    return 'miss'
  }
  call.inside = false
  call.latched++
  if (call.latched === call.person.sockets.length) return enter(call, 'transfer')
  call.lockout = 0.36
  return 'lock'
}
export function advanceCall(call, dt) {
  call.age += dt
  if (call.phase === 'approach') {
    if (call.age >= approachSeconds) return enter(call, 'aim')
  } else if (call.phase === 'aim') {
    call.left = Math.max(0, call.left - dt)
    if (!call.left) return enter(call, 'lost')
    if (call.lockout > 0) {
      call.lockout = Math.max(0, call.lockout - dt)
      if (!call.lockout) call.miss = false
    }
    const spec = call.person
    // At low frame rates the narrow third window used to sweep past in
    // just a few frames. Ease into each live target, keeping the visible
    // green interval at least 0.76 s. Never accept a hit outside the band.
    const speed = call.inside ? Math.min(1, (spec.sweep * spec.width) / 0.76) : 1
    call.timer += dt * speed
    call.position = 1 - Math.abs(1 - ((call.timer / spec.sweep) % 2))
    const wasInside = call.inside
    call.inside = !call.lockout && Math.abs(call.position - spec.sockets[call.latched]) <= spec.width / 2
    if (call.inside && !wasInside) return 'ready'
  } else if (call.phase === 'transfer') {
    if (call.age >= transferSeconds) return enter(call, 'aboard')
  } else if (call.age >= exitSeconds) return enter(call, 'done')
}

export function callSnapshot(call) {
  if (!call) return null
  const { person, phase, age, left, latched, errors, lockout, position, inside } = call
  return {
    id: person.id,
    phase,
    age,
    left,
    latched,
    required: person.sockets.length,
    errors,
    lockout,
    position,
    inside,
    center: person.sockets[latched],
    width: person.width,
  }
}
