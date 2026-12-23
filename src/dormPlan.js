// Two rows of snap points follow the window ledge and the front carpet.
// Decorations are reusable. Nothing is charged when moving or removing them.
export const finishes = [
  ['藤花夜', '#b79df3', 0x9d8bd4, 0x6662ac, 0x504780, 0xbab5ee, 0x7562a4],
  ['松林晨雾', '#62dbc0', 0x7adac0, 0x257777, 0x174c55, 0xaff6de, 0x238f84],
  ['焦糖日落', '#ffb060', 0xffb36e, 0xb45639, 0x7c413c, 0xffdf8d, 0xbf5636],
  ['樱花汽水', '#fd97bc', 0xf994b3, 0xd35582, 0x854166, 0xffdfdd, 0xcd6896],
]
// Stable numeric ids. [name, drawing, color, required completed keepsakes].
export const furnishings = [
  ['收起', 'clear', '#a8bed6', 0],
  ['窗台月季', 'rose', '#ee7b94', 0],
  ['随身书架', 'books', '#78b2ff', 0],
  ['桌边暖灯', 'lamp', '#ffa55f', 0],
  ['青瓷茶桌', 'table', '#62ded0', 0],
  ['布偶小熊', 'bear', '#d99961', 0],
  ['折叠躺椅', 'chair', '#8e9def', 0],
  ['迷你星火号', 'train', '#ee6041', 0],
  ['老留声机', 'gramophone', '#f4c25a', 0],
  ['月光鱼缸', 'aquarium', '#66dafb', 1],
  ['蜂巢猫窝', 'cat', '#ffb166', 2],
  ['星轨仪', 'orbit', '#c4a0ff', 4],
  ['晚安蛋糕', 'cake', '#ffabc2', 6],
]
export const berths = () => ({
  finish: 0,
  slots: [0, 1, 0, 2, 0, 3, 0, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 5],
})
export const finishedNotes = (s) => s.home.crew.reduce((n, m) => n + Number(m?.story >= 3), 0)
export const openItem = (s, id) =>
  Number.isInteger(id) && !!furnishings[id] && finishedNotes(s) >= furnishings[id][3]
export const roomCopy = (r) => ({ finish: r.finish, slots: r.slots.slice() })
export const validRoom = (s, room, exact) =>
  exact(room, ['finish', 'slots']) &&
  Number.isInteger(room.finish) &&
  !!finishes[room.finish] &&
  Array.isArray(room.slots) &&
  room.slots.length === 18 &&
  room.slots.every((n) => openItem(s, n))
const index = (i) => Number.isInteger(i) && i >= 0 && i < 18

export class DormPlan {
  constructor(s) {
    this.room = roomCopy(s.home.room)
    this.past = []
    this.future = []
    this.tool = 1
    this.origin = null
    this.people = false
  }
  change(next) {
    if (JSON.stringify(this.room) === JSON.stringify(next)) return false
    this.past.push(this.room)
    if (this.past.length > 50) this.past.shift()
    this.future = []
    this.room = next
    return true
  }
  step(redo) {
    const [from, to] = redo ? [this.future, this.past] : [this.past, this.future]
    if (!from.length) return false
    this.origin = null
    to.push(this.room)
    this.room = from.pop()
    return true
  }
  tint(id) {
    if (!Number.isInteger(id) || !finishes[id]) return false
    return this.change({ ...this.room, finish: id })
  }
  arrange(s, dest, tool = this.tool, origin = this.origin) {
    if (!index(dest)) return false
    const next = roomCopy(this.room)
    const row = next.slots
    if (origin != null) {
      if (!index(origin) || !row[origin]) return false
      ;[row[dest], row[origin]] = [row[origin], row[dest]]
    } else {
      if (!openItem(s, tool)) return false
      row[dest] = tool
    }
    this.origin = null
    return this.change(next)
  }
  commit(s) {
    if (!validRoom(s, this.room, (r, keys) => !!r && Object.keys(r).length === keys.length)) return false
    s.home.room = roomCopy(this.room)
    return true
  }
}
