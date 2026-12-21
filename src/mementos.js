import { completeTeam } from './railRescue.js'
// Commemorate the routes taken and companion choices across different clears.
// These records never change combat stats or gate a player's next chapter.
export const designs = {
  'rail.fleet': [],
  rail: [
    ['lake', 'ice', '冰湖', '经过冰封湖，带着增援的电工抵达曙光城。'],
    ['forge', 'flame', '熔炉', '从赤焰熔炉带回烈焰弹，护送列车抵达终点。'],
    ['wind', 'wing', '高架', '穿越长风高架，带着余电回收装置进城。'],
    ['marsh', 'herb', '沼泽', '让苔甲护送你离开荆棘沼泽，驶入曙光城。'],
    ['beacon', 'power', '火种', '接下末站委托，护送火种入城，点亮万家灯火。'],
    ['reunion', 'radio', '重逢', '同一局接回乔禾、程野、白榆三位队友，再抵达曙光城。'],
  ],
}
export function awardsFor(game, state) {
  const marks = [...state.path, state.beacon ? 'beacon' : '', completeTeam(state) ? 'reunion' : '']
  return designs[game].filter(([key]) => marks.includes(key)).map(([key]) => key)
}
export function validMarks(game, marks) {
  return (
    Array.isArray(marks) &&
    marks.length <= designs[game].length &&
    new Set(marks).size === marks.length &&
    marks.every((k) => designs[game].some(([id]) => id === k))
  )
}
