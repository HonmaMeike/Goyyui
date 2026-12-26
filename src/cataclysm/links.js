// Connections depend on the physical consist, not array slots stored in a
// save. Taking carriages out of service must never connect across the gap.
export const couplers = [
  {
    a: 'reactor',
    b: 'silo',
    key: 'salvo',
    name: '过载齐射',
    text: '导弹车每第三次开火追加一轮导弹',
    color: 0xff9a4a,
  },
  {
    a: 'aegis',
    b: 'medic',
    key: 'repair',
    name: '再生屏障',
    text: '每 6 秒回复 22% 屏障，紧急抢修额外补充护盾',
    color: 0x67f1bf,
  },
  {
    a: 'radar',
    b: 'carrier',
    key: 'scan',
    name: '蜂群标定',
    text: '舰载无人机优先追猎首领，命中后暴露弱点',
    color: 0xffdd6e,
  },
  {
    a: 'biolab',
    b: 'frost',
    key: 'brittle',
    name: '低温催化',
    text: '低温目标每 2 秒引发一次腐蚀碎裂',
    color: 0x8ee9ff,
  },
  {
    a: 'hauler',
    b: 'cargo',
    key: 'freight',
    name: '双联回收',
    text: '沿途胜利铆币和离线铆币额外增加 18%',
    color: 0xd7acff,
  },
  {
    a: 'guard',
    b: 'cargo',
    key: 'brace',
    name: '应急牵引',
    text: '天灾途中变速闪避时恢复 6% 耐久',
    color: 0x6ac7ff,
  },
]
export function activeLinks(cars, disabled) {
  const list = []
  for (const pair of couplers) {
    if (disabled?.has(pair.a) || disabled?.has(pair.b)) continue
    const a = cars.findIndex((c) => c.id === pair.a),
      b = cars.findIndex((c) => c.id === pair.b)
    if (a > 0 && b > 0 && Math.abs(a - b) === 1) list.push({ ...pair, from: Math.min(a, b) })
  }
  return list
}
export const routes = [
  {
    name: '穿甲突击',
    icon: 'shot',
    keys: ['salvo', 'scan', 'brittle', 'repair', 'brace', 'freight'],
    head: [2, 0, 4],
    aim: 'strong',
    hint: '前置导弹、暴露弱点，锁定高耐久部位',
  },
  {
    name: '蜂群制空',
    icon: 'wing',
    keys: ['scan', 'salvo', 'brittle', 'repair', 'brace', 'freight'],
    head: [5, 7, 0],
    aim: 'air',
    hint: '无人机侦察优先，拦截空中增援',
  },
  {
    name: '重装续航',
    icon: 'shield',
    keys: ['repair', 'brace', 'brittle', 'scan', 'salvo', 'freight'],
    head: [1, 6, 3],
    aim: 'close',
    hint: '护盾与维修车靠前，优先保护车头',
  },
  {
    name: '远途回收',
    icon: 'chest',
    keys: ['freight', 'repair', 'salvo', 'scan', 'brittle', 'brace'],
    head: [7, 6, 0],
    aim: 'close',
    hint: '优先双联回收和生存，增加长途收益',
  },
]
export function recommendedOrder(cars, index) {
  if (!Number.isInteger(index) || !routes[index]) return null
  const route = routes[index]
  const ids = cars.map((c) => c.id)
  const order = ['engine']
  for (const key of route.keys) {
    const { a, b } = couplers.find((p) => p.key === key)
    if (!ids.includes(a) || !ids.includes(b)) continue
    // Cargo may feed both the collector and the emergency brake.
    // Extend a linked pair at its free end without displacing the engine.
    if (order.includes(b)) {
      const j = order.indexOf(b)
      if (j > 1) order.splice(j + 1, 0, a)
      else order.splice(j, 0, a)
    } else order.push(a, b)
  }
  return [...order, ...ids.filter((id) => !order.includes(id))]
}
export function linkPower(links) {
  return Object.fromEntries(links.map((p) => [p.key, true]))
}
export function linkHeal(b, manual = false) {
  if (!b.kit.links.repair) return
  const fraction = manual ? 0.45 : 0.22
  if (b.hull) {
    for (const car of b.hull)
      if (car.hp > 0 && b.kit.cover.includes(car.id)) {
        const cap = b.kit.values.aegis
        car.shield = Math.min(cap, car.shield + cap * fraction)
      }
  } else b.field = Math.min(b.kit.armorField, b.field + b.kit.armorField * fraction)
  b.drive.linked++
  b.notify('couple', { key: 'repair' })
}
export function linkedShot(b, t, target) {
  const r = b.drive
  if (!r || target.hp <= 0 || target.section === 'cargo') return
  if (t.aux && t.car === 'silo' && b.kit.links.salvo && ++r.volley % 3 === 0) {
    r.linked++
    b.notify('couple', { key: 'salvo', target, t })
    return true
  }
  return false
}
export function linkHit(b, t, e) {
  if (!b.drive || !b.kit.links || e.hp <= 0 || e.section === 'cargo') return
  if (t?.car === 'carrier' && b.kit.links.scan && t.aux) {
    e.exposed = Math.max(e.exposed, 1.8)
    b.drive.linked++
    b.notify('couple', { key: 'scan', target: e, t })
  }
  if (b.kit.links.brittle && e.slow > 0 && !(e.thaw > b.time)) {
    e.thaw = b.time + 2
    b.drive.linked++
    b.notify('couple', { key: 'brittle', target: e, t })
    b.hurt(e, b.kit.dps * 0.26, 'acid')
  }
}
