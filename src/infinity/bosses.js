// Plain data so the route picker can preview a duel without loading WebGL.
const roster = {
  eclipse: ['蚀日母体', '主炮打断超新星，集火核心', ['巡弋', '狂暴']],
  furnace: ['熔炉暴君', '抢修扑灭熔岩，主炮拦截炸轨弹', ['点火', '熔毁']],
  leviathan: ['冰晶利维坦', '拦截寒潮，用火焰或主炮破冰墙', ['破冰', '极寒']],
  thunder: ['雷霆主宰', '雷暴干扰炮塔，丢失锁定后重新集火', ['积云', '风眼']],
  decay: ['腐朽之神', '优先击破飞翼，阻止吞噬回血', ['寄生', '饕餮']],
  whale: ['虚空巨鲸', '引力压低火力，集火核心穿透力场', ['洄游', '坍缩']],
  night: ['永夜君王', '三种形态，留主炮打断终夜', ['王座', '裂甲', '终夜']],
}
export function bossId(id) {
  return Object.hasOwn(roster, id) ? id : 'eclipse'
}
export function bossTitle(id) {
  return roster[bossId(id)][0]
}
export function bossHint(id) {
  return roster[bossId(id)][1]
}
export function bossPhase(g) {
  return roster[bossId(g?.boss)][2][(g?.phase || 1) - 1] || ''
}

// The HUD can keep its own countdown, focus and entrance messages when empty.
export function bossStatus(g) {
  if (!g || g.dead || g.stun > 0) return ''
  if (g.attack?.type === 'devour') return '击落飞翼可阻止回血'
  if (g.heat > 0) return '熔岩灼烧 · 抢修灭火'
  if (g.frozen > 0) return '车厢冻结 · 装填暂停'
  if (g.wall > 0) return '冰墙 ' + Math.ceil((100 * g.wall) / g.wallMax) + '% · 火焰破冰'
  if (g.jam > 0) return '雷暴干扰 · 装填减速'
  if (g.gravity > 0) return '引力场 · 集火可穿透'
  if (g.fed && g.age - g.fedAt < 2.2) return '吞噬 ' + g.fed + ' 只 · 恢复生命'
  if (g.boss === 'night' && g.age - g.changed < 1.3) return '形态变换 · ' + bossPhase(g)
  return ''
}
