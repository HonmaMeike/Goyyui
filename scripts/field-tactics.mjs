// The printable edition shares names, attack slots and adjacency rules with
// the game. Keep the models large enough to identify a target on a phone.
import { giants, relics, awakenings, tone } from '../src/cataclysm/catalog.js'
import { couplers } from '../src/cataclysm/links.js'
import { chassis } from '../src/fleetCatalog.js'
const guide = 'https://honmameike.github.io/trials/giants/'

export const tactics = [
  {
    id: 'giants',
    title: '第三程拆甲，第五程决战',
    sub: '车站选「机械天灾 → 追踪这只巨兽」。打坏一处就能迫退它，再见时只剩 80% 耐久。',
    tag: 'GIANTS',
    cols: 2,
    cards: giants.map((g) => [
      { photo: 'giant-' + g.id, color: tone(g.color) },
      g.name,
      g.parts.map((p, k) => `<p><strong>${k + 7}</strong><b>${p}</b>${g.effect[k]}</p>`).join(''),
      g.class,
    ]),
    tip: '点巨兽名打开 3D 图鉴　/　选部件按 7 或 8　/　决战集火核心按 9',
  },
  {
    id: 'legends',
    title: '传奇组件',
    sub: '首次决战必得一件。之后连续两胜没有掉落，第三胜必得。沿途与追猎共用一个传奇槽。',
    tag: 'RELICS',
    cols: 2,
    cards: relics.map(([name, text, id], i) => [
      { photo: 'relic-' + id, color: tone(giants[i].color) },
      name,
      `<p>${text}</p>`,
      '优先掉落　' + giants[i].name,
    ]),
    tip: '在「机械天灾 → 传奇」免费换装。锁定后，领取新装备不会改变当前选择。',
  },
  {
    id: 'links',
    title: '紧挨着的两节车',
    sub: '在「编组」拖动车厢。相邻就能触发，不限先后。追猎中有一节停机时，对应联动中断。',
    tag: 'LINKS',
    cols: 1,
    cards: couplers.map(({ a, b, name, color, text }) => [
      { pair: [a, b], color: tone(color) },
      name,
      `<p>${text}</p>`,
      chassis[a].name + '　+　' + chassis[b].name,
    ]),
    tip: '在「机械天灾 → 联动」试四套车序，先看增益再应用。可撤回上次调整。',
  },
]

export function caption(sheet, i, title, note) {
  if (sheet.id === 'heads') {
    const [name, desc] = awakenings[i]
    return `<h2>${title} <small>${note}</small></h2><p><b>${name}</b>　${desc}</p>`
  }
  if (sheet.id === 'giants') {
    const g = giants[i]
    return `<h2><a href="${guide}#${g.id}">${title} ↗</a><small>留意　${g.skills[2]}</small></h2>${note}`
  }
  if (sheet.id === 'legends' || sheet.id === 'links') return `<h2>${title}</h2>${note}`
  return `<h2>${title}</h2><p>${note}</p>`
}
export const sheetStyle = `
  .giants { --key:#ff9b69 } .legends { --key:#ffcd6c } .links { --key:#88dfed }
  .heads h2 small{color:#c2d5ec;font-size:16px;margin-left:6px}
  .heads .caption p{font-size:14px;color:#c3d6e7}
  .heads .caption b{color:var(--key)}
  .giants section, .legends section, .links section { --key:var(--light);border-color:#3f566f }
  .giants figure, .legends figure { margin-top:20px; margin-bottom:0;
    background:radial-gradient(ellipse 60% 65%,color-mix(in srgb,var(--light) 17%, transparent),transparent) }
  .giants img, .legends img { object-position:50% 56% }
  .giants .caption { padding:3px 20px 14px;text-align:left }
  .giants .caption p { font-size:15px;display:flex;align-items:baseline;gap:9px;padding-top:3px;color:#c6ddf2 }
  .giants .caption p b{min-width:90px;color:#eff6fa}
  .giants .caption p strong{font:700 15px/1.3 monospace;padding:0 5px;color:var(--light);border:1px solid currentColor;border-radius:4px}
  .giants h2 { display:flex;gap:6px;align-items:baseline;justify-content:space-between;margin-bottom:6px }
  .giants h2 small { font-size:13px;letter-spacing:.03em;color:var(--key);font-weight:500 }
  .giants a { color:inherit;text-decoration:none }
  .giants h2, .legends h2, .links h2 {font-size:22px}
  .legends .caption { padding-bottom:19px }
  .legends .caption p {font-size:15px;color:#c6ddf2;margin-top:8px}
  .links section { grid-template-rows:auto;grid-template-columns:46% auto;align-items:center }
  .links .key { right:auto;width:38px;justify-content:center;left:0 }
  .links .key span { display:none }
  .links figure { margin:0 0 0 28px;height:112px;display:flex;align-items:center;justify-content:space-between }
  .links img { position:relative;width:46% }
  .links figure::before { position:absolute; content:''; left:47%;top:48%;width:6%;height:5px;background:var(--key) }
  .links h2 { color:var(--light);margin-block:4px }
  .links .caption {text-align:left;padding:0 20px 0 32px}
  .links .caption::before {content:attr(data-pair);font-size:14px;font-weight:600;color:#e1eeff}
  .links .caption p {font-size:15px;line-height:1.5;color:#bdd7ef}
`
