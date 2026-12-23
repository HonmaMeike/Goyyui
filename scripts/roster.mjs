import { passengers } from '../src/fleetCast.js'
import { letters } from '../src/fleetLetters.js'
import { talents, talentDelay } from '../src/fleetTalents.js'
import {
  chassis,
  weapons,
  links,
  lineIndex,
  idLabel,
  personBonus,
  exchangeCost,
} from '../src/fleetCatalog.js'
import { memories } from '../src/personalLines.js'
import { gifts } from '../src/companions.js'
import { styles, moveText } from '../src/crewSupport.js'
import { artFrame } from '../src/fleetCards.js'

// A spreadsheet for the designers. Keep full letters as in-game discoveries.
export function rosterCsv() {
  const rows = [
    [
      '编号',
      '姓名',
      '职业',
      '稀有度',
      '故乡',
      '擅长车厢',
      '工作岗',
      '擅长炮塔',
      '基础效能加成',
      '天赋',
      '觉醒条件',
      '触发条件',
      '效果',
      '冷却秒数',
      '同乡加成',
      '每两人效果',
      '邀请信章',
      '来信标题',
      '初见台词',
      '立绘图版',
      '行',
      '列',
      '喜爱礼物',
      '个人故事',
      '专属装备',
      '支援类型',
      '支援绝招',
      '支援效果',
    ],
  ]
  for (const p of passengers) {
    const { id, car, gun } = p,
      a = talents[id],
      link = links[lineIndex(id)]
    const m = memories[id]
    const { sheet, x, y } = artFrame(id)
    rows.push([
      idLabel(id),
      p.name,
      p.job,
      p.grade,
      p.line,
      chassis[car].name,
      chassis[car].role,
      weapons[gun].name,
      personBonus(p) + '%',
      p.talent,
      '首次外勤接站',
      a.when,
      a.what,
      talentDelay,
      link.name,
      link.stat + ' +' + link.buff + '%',
      exchangeCost(p),
      letters[id][0],
      p.quote,
      sheet ? 'rail-crew-' + sheet + '.webp' : 'crew.webp',
      y + 1,
      x + 1,
      gifts[m.likes][0],
      m.title,
      m.item,
      styles[m.style][0],
      m.call,
      moveText(id),
    ])
  }
  const escape = (value) => '"' + String(value).replaceAll('"', '""') + '"'
  return '\ufeff' + rows.map((row) => row.map(escape).join(',')).join('\n') + '\n'
}
