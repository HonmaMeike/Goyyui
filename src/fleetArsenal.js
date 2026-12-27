import { beaten, recovered, huntDefaults, maxThreat, rivals, tactics } from './huntData.js'

// A route calibrates the hardpoint. Its current weapon and the number of
// defeated rivals decide which node is live. A swap never consumes a copy.
const paths = {
  burst: ['加特林炮 金属风暴 无限弹链', '穿甲机炮 钨芯撕裂者 装甲粉碎者', '爆裂机炮 地狱弹幕 毁灭蜂群'],
  frost: ['雪针 冰雹 冰晶风暴', '冰锥 冻土钻 极地长矛', '碎冰 雪崩 永冬领域'],
  rocket: ['连装箭 连珠火 飞火流星', '破城锥 烈焰矛 穿山龙', '散花弹 遍地星 万雷齐鸣'],
  arc: ['跳火 紫电 超导电网', '聚雷 闪电枪 天罚之槌', '雷云 雷暴眼 雷霆穹顶'],
  rail: ['双轨 连射轨 电光列阵', '破盾针 长钉 贯日之枪', '裂甲弹 磁暴 潮汐碎星'],
  flak: ['燕群 猎风 暴风天幕', '猎隼 银翼 云层刺客', '星屑 天罗网 碎空焰火'],
  ember: ['火舌 流焰 火龙卷', '蓝焰 热切割 熔芯火枪', '烈油 焦土 灼日火海'],
  laser: ['脉冲束 多棱镜 晨曦阵列', '聚光 镜心 日冕之矛', '折光 星芒 极昼光环'],
  void: ['微星 涡旋群 银河潮汐', '引力针 坍缩核 奇点贯穿', '暗潮 事件视界 群星崩塌'],
  orbit: ['双星 星链 天穹阵列', '天钉 钨棒 神罚之杖', '散射镜 炽日 苍穹之怒'],
  swarm: ['蜂鸟 轮战群 无尽机巢', '猎刃 斩首队 破甲蜂王', '爆蜂 轰炸群 末日蜂潮'],
  barrage: ['轮射 风火轮 万箭齐发', '锥头 破障弹 钻地火龙', '散弹 星火雨 怒火天幕'],
  plasma: ['电球 球状闪电 极光湍流', '热针 穿甲束 破晓长虹', '离子云 熔池 恒星风暴'],
  saw: ['飞轮 回旋阵 齿轮洪流', '钢齿 碎甲刃 断金之轮', '锯屑 破片轮 风暴切割'],
  acid: ['毒针 雾化器 酸雨喷泉', '蚀刻 溶解剂 化骨尖牙', '毒雾 瘴幕 沉默沼泽'],
  gauss: ['电枢 双联磁轨 万钧雷霆', '钨芯 极速弹 超距贯星', '磁爆裂片 等离子云 天崩地裂'],
}
export const routeNames = ['标准', '速射', '穿甲', '爆裂']
export const routeIcons = ['reset', 'speed', 'shot', 'flame']
export const routeGates = [1, 3, 6]
export function routeName(gun, route, tier) {
  return route && tier ? paths[gun][route - 1].split(' ')[tier - 1] : '标准'
}
export const components = [
  { name: '扩容弹匣', icon: 'cannon', text: '射速 +12%' },
  { name: '精锻炮管', icon: 'metal', text: '单次伤害 +12%' },
  { name: '火控芯片', icon: 'shot', text: '对重甲、首领与敌车增伤 22%' },
  { name: '能源核心', icon: 'power', text: '单次伤害与射速各 +7%' },
]
export function routeEffect(route, tier) {
  if (!route || !tier) return '保留原始弹道'
  if (route === 1) return '射速 +' + tier * 20 + '%'
  if (route === 2) return '单次 +' + tier * 7 + '% · 对重甲额外 +' + tier * 22 + '%'
  return '单次 +' + tier * 4 + '% · ' + (4.8 + 0.45 * tier).toFixed(1) + ' 米溅射 +' + tier * 22 + '%'
}
export function unlockedTier(s, gun) {
  const wins = beaten(s)
  return routeGates.filter((n) => s.lab[gun] >= n && wins >= n).length
}
export function componentCount(s, part) {
  return Math.min(60, Math.floor((recovered(s) + 3 - part) / 4))
}
export function freeParts(s, part) {
  return componentCount(s, part) - Object.values(s.hunt.rigs).filter((r) => r.parts & (1 << part)).length
}
export const partLimit = (lv) => 1 + Number(lv >= 3) + Number(lv >= 6) + Number(lv >= 10)
export const partUsed = (bits) => components.filter((_, i) => bits & (1 << i)).length
function position(s, id, slot) {
  if (!Number.isInteger(slot) || slot < 0) return null
  return s.cars.find((c) => c.id === id)?.mounts[slot]
}
export const rigAt = (s, id, slot) => s.hunt.rigs[id + '-' + slot] || { route: 0, parts: 0 }
function setRig(s, id, slot, route, parts) {
  const key = id + '-' + slot
  if (route || parts) s.hunt.rigs[key] = { route, parts }
  else delete s.hunt.rigs[key]
  return true
}
export function evolve(s, id, slot, route) {
  const gun = position(s, id, slot)?.gun
  if (!gun || !Number.isInteger(route) || !routeNames[route] || (route && !beaten(s))) return false
  const rig = rigAt(s, id, slot)
  return route !== rig.route && setRig(s, id, slot, route, rig.parts)
}
export function togglePart(s, id, slot, part) {
  const m = position(s, id, slot)
  if (!m || !Number.isInteger(part) || !components[part]) return false
  const rig = rigAt(s, id, slot),
    mask = 1 << part
  if (
    !(rig.parts & mask) &&
    (!m.gun || freeParts(s, part) <= 0 || partUsed(rig.parts) >= partLimit(s.gear.levels[id][slot]))
  )
    return false
  return setRig(s, id, slot, rig.route, rig.parts ^ mask)
}
export function tuning(s, t) {
  const { route, parts } = rigAt(s, t.car, t.slot)
  const tier = route ? unlockedTier(s, t.gun) : 0
  return {
    route,
    tier,
    parts,
    rpm: 1 + (route === 1 ? tier * 0.2 : 0) + (parts & 1 ? 0.12 : 0) + (parts & 8 ? 0.07 : 0),
    force:
      1 +
      (route === 2 ? tier * 0.07 : route === 3 ? tier * 0.04 : 0) +
      (parts & 2 ? 0.12 : 0) +
      (parts & 8 ? 0.07 : 0),
    pierce: 1 + (route === 2 ? tier * 0.22 : 0) + (parts & 4 ? 0.22 : 0),
  }
}

export function validHunt(s, exact, whole) {
  const h = s.hunt
  if (
    !exact(h, Object.keys(huntDefaults())) ||
    !whole(h.tactic) ||
    !tactics[h.tactic] ||
    !Array.isArray(h.records) ||
    h.records.length !== rivals.length
  )
    return false
  for (const [i, r] of h.records.entries()) {
    if (
      !exact(r, ['wins', 'recovered', 'level', 'time', 'cleared', 'intact']) ||
      !whole(r.wins) ||
      !whole(r.recovered) ||
      !whole(r.level) ||
      !whole(r.time) ||
      typeof r.intact !== 'boolean' ||
      r.level > maxThreat ||
      !Array.isArray(r.cleared) ||
      r.cleared.length > maxThreat ||
      r.wins < r.cleared.length ||
      r.cleared.some((level, n) => !whole(level, 1) || level > r.level || (n && r.cleared[n - 1] >= level)) ||
      (r.cleared.at(-1) || 0) !== r.level ||
      r.recovered > r.wins ||
      r.time > rivals[i].seconds * 10 + 1 ||
      (!r.level ? r.wins || r.intact || r.time : !r.time || (i && !h.records[i - 1].level))
    )
      return false
  }
  if (!h.rigs || typeof h.rigs !== 'object' || Array.isArray(h.rigs)) return false
  const slots = new Map()
  for (const c of [...s.cars, ...(s.reserve || [])])
    c.mounts.forEach((m, i) => slots.set(c.id + '-' + i, s.gear.levels[c.id][i]))
  for (const [key, r] of Object.entries(h.rigs)) {
    if (
      !slots.has(key) ||
      !exact(r, ['route', 'parts']) ||
      !whole(r.route) ||
      !routeNames[r.route] ||
      !whole(r.parts) ||
      r.parts > 15 ||
      !(r.route || r.parts) ||
      (r.route && !beaten(s)) ||
      partUsed(r.parts) > partLimit(slots.get(key))
    )
      return false
  }
  return components.every((_, i) => freeParts(s, i) >= 0)
}
