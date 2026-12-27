import { expressNames, expressRoutes, stations } from './railNetwork.js'
import { icon } from './icons.js'
import { adjustTable, startTable, traceTable } from './trackTable.js'

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const use = (id, attrs = '') => `<use href="#tie-${id}" ${attrs}/>`
const svg = (view, body, cls = '') => `<svg aria-hidden="true" class="${cls}" viewBox="${view}">${body}</svg>`

// Each tile spans 100 units. The curve is a quarter circle, including
// concentric rails and sleepers perpendicular to the running surface.
function trackArt(curved) {
  const sleepers = curved
    ? repeat(4, (i) => use('timber', `transform="rotate(${-(i + 0.5) * 22.5} 100 0)"`))
    : repeat(5, (i) => use('timber', `y="${10 + i * 20}"`))
  const line = (x) => (curved ? `M${x} 0A${100 - x} ${100 - x} 0 0 0 100 ${100 - x}` : `M${x} 0V100`)
  const rails = line(38) + line(62)
  return `<g id="tie-${curved ? 'curve' : 'straight'}" fill="none">
    <path d="${line(50)}" stroke="var(--bed)" stroke-width="54"/>
    ${sleepers}
    <path d="${rails}" stroke="var(--steel)" stroke-width="9"/>
    <path d="${rails}" stroke="var(--shine)" stroke-width="4"/>
    <path d="${line(50)}" stroke="var(--live)" stroke-width="7"/>
  </g>`
}

const scenery = [
  // Clock tower, sea, ice ridge, furnace, sky viaduct.
  'M23 84h54M30 84V38h40v46m-49-46h58L50 16ZM50 16V5M35 32h30M39 84V72h22v12M50 44a11 11 0 1 0 .1 0M50 49v6l4 3',
  'M10 62q10-10 20 0t20 0t20 0t20 0M10 77q10-10 20 0t20 0t20 0t20 0M31 50h38l10-10H21ZM48 33V9l22 24ZM40 33H26l14-18Z',
  'M7 77 37 21l32 56ZM23 47l10-4 6 9 6-10 5 4M55 51l9-17 27 43H69M72 13v12m-6-6h12M11 27h10',
  'M9 62h82M19 56a31 31 0 0 1 62 0M50 5v13M17 18l9 10M83 18 74 28M7 43l9 2M93 43l-9 2M14 77h20l9-9 8 18 7-9h28',
  'M5 45h90M7 56h86M11 45q39-61 78 0M27 45V27m46 18V27M50 45V15M9 80V56h11v24m60-1V56h11v23M20 79q30-41 60 0',
  'M30 82V65H10L25 45H15L33 15l19 30H41l15 20H35v17ZM61 68h27L75 48h8L68 24 55 43M66 69v12M13 83h68',
  'M10 44h27m-14 14h48m-60 14h22M26 34q9-14 22-5c15-23 31-11 30 2q18-1 9 13H51m0 28h30',
  'M9 80 32 27v-9h36v9L91 80ZM21 55l18-10 19 16 15-15M45 29 29 68m26-41 7 10M32 10h38',
]

const parts = svg(
  '0 0 1 1',
  `<defs>
  <linearGradient id="tie-gold" x2="40%" y2="100%">
    <stop stop-color="#99531e"/><stop offset=".26" stop-color="#fff4b8"/><stop offset=".5" stop-color="#df922e"/>
    <stop offset=".77" stop-color="#ffdb79"/><stop offset="1" stop-color="#af6125"/>
  </linearGradient>
  <g id="tie-timber">
    <rect x="26" y="-5" width="48" height="11" rx="2" fill="var(--wood)" stroke="#643723" stroke-width="1.5"/>
    <path d="M28-3H72" stroke="#ffe0a0" stroke-width="1.6"/>
    <path d="M30 0h4m32 0h4" stroke="#492a22" stroke-width="4"/>
    <path d="M30-1h3m33 0h3" stroke="#ffd98d" stroke-width="1.6"/>
  </g>
  ${trackArt(true)}${trackArt(false)}
  <g id="tie-train" stroke="#49221b" stroke-width="2" stroke-linejoin="round">
    <path d="M18-10 58-22V22L18 10" fill="#ffdf6780" stroke="none"/>
    <rect x="-28" y="-18" width="47" height="36" rx="5" fill="#62301e"/>
    <path d="M-29-14H15Q29-14 29 0T15 14H-29Z" fill="#eb4e19"/>
    <path d="M-22-10H15Q25-10 25 0T15 10H-22" stroke="#ffe566" stroke-width="4" fill="none"/>
    <rect x="-13" y="-9" width="34" height="18" rx="8" fill="#462f2c"/>
    <path d="M-8-5H13" stroke="#eb9d64"/>
    <circle cx="10" r="6" fill="url(#tie-gold)"/><circle cx="10" r="3" fill="#483026"/>
    <rect x="-28" y="-15" width="21" height="30" rx="3" fill="#fcf1c1"/>
    <path d="M-24-11h12v22h-12Z" fill="#b62e13"/><path d="M-22-8v16" stroke="#ffbc75"/>
    <circle cx="28" r="4" fill="#fffbc1"/>
  </g>
</defs>`,
  'tieParts',
)

const portAngles = { 3: 0, 6: 90, 12: 180, 9: 270, 5: 0, 10: 90 }
function tile(t, id, ports, path, ready) {
  const n = t.plan.n
  if (!ports) {
    const motifs = [
      [0, 5, 6, 3],
      [0, 5, 3, 2],
      [1, 6, 4, 3],
      [2, 5, 6, 2],
      [3, 7, 2, 3],
      [4, 6, 5, 2],
    ]
    const motif = motifs[t.route + 1][((id % n) + Math.floor(id / n) * 3) % 4]
    return svg(
      '0 0 100 100',
      `<path d="${scenery[motif]}" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="4" fill="none"/>`,
      'tieMap',
    )
  }
  const linked = path.filter((step) => step.id === id)
  if (ports === 15) {
    const lit = (axis) => (linked.some(({ exit }) => exit % 2 === axis) ? 'tieLit' : '')
    return `<span class="tieCross" role="img" aria-label="立交，只能直行">${svg(
      '0 0 100 100',
      use('straight', `class="${lit(1)}" transform="rotate(90 50 50)"`) +
        '<path d="M21 7H79V93H21Z" stroke="#58392c" stroke-width="3" fill="#d49155"/>' +
        use('straight', `class="${lit(0)}"`),
    )}</span>`
  }
  const kind = ports === 5 || ports === 10 ? 'straight' : 'curve'
  const hint = t.hint?.id === id
  const points = ['上', '右', '下', '左'].filter((_, i) => ports & (1 << i)).join('接')
  const label = `${Math.floor(id / n) + 1} 行 ${(id % n) + 1} 列，${points}${linked.length ? '，已亮' : ''}${hint ? '，再转' + t.hint.count + '次' : ''}`
  return `<button class="tieTile${linked.length ? ' tieLit' : ''}${hint ? ' tieMark' : ''}" data-f="tieTurn" data-id="${id}" aria-label="${label}" ${ready ? 'disabled' : ''}>
    ${svg('0 0 100 100', use(kind, `transform="rotate(${portAngles[ports]} 50 50)"`), 'tieRail')}
    ${hint ? '<i>↻ ' + t.hint.count + '</i>' : ''}</button>`
}

function train(n, start, end, path) {
  const size = n * 100
  const y = (id) => 100 * Math.floor(id / n) + 50
  let d = `M0 ${y(start)}`
  let stop
  for (const { id, entry, exit } of path) {
    const x = (id % n) * 100 + 50
    const move = (exit - entry + 4) % 4
    const segment = move === 2 ? 'L' : 'A50 50 0 0 ' + (move === 3 ? 1 : 0) + ' '
    // Stop one half-engine before the platform sign. On a bend, the
    // 30-40-50 triangle gives the new endpoint and the tangent at that point.
    if (id === end && exit === 1) {
      const side = move - 2
      const point = size - 30 + ' ' + (y(id) + 10 * side)
      stop = `translate(${point}) rotate(${-side * 36.87})`
      d += segment + point
    } else d += segment + (x + [0, 50, 0, -50][exit]) + ' ' + (y(id) + [-50, 0, 50, 0][exit])
  }
  const duration = Math.min(4.5, 0.85 + 0.17 * path.length)
  return svg(
    `0 0 ${size} ${size}`,
    `
    <g class="tieRun">${use('train')}
      <animateMotion path="${d}" dur="${duration}s" rotate="auto" fill="freeze"/>
    </g>
    ${use('train', `class="tieStill" transform="${stop}"`)}`,
    'tieRide',
  )
}

function dial(lit, total) {
  const angle = -120 + (240 * lit) / total
  return svg(
    '0 0 110 110',
    `
    <circle cx="55" cy="55" r="53" fill="url(#tie-gold)" stroke="#6f3d1d" stroke-width="3"/>
    <circle cx="55" cy="55" r="44" fill="#fff4d5" stroke="#713e29" stroke-width="4"/>
    <path d="M23 74a37 37 0 1 1 64 0" stroke="#e9c285" stroke-width="7" fill="none"/>
    ${repeat(25, (i) => `<path transform="rotate(${10 * i - 120} 55 55)" d="M55 15v${i % 4 ? 6 : 11}" stroke="${i > 20 ? '#1b7c4b' : '#623624'}" stroke-width="${i % 4 ? 2 : 4}"/>`)}
    <path class="tieNeedle" d="M55 18 61 68H49Z" style="transform-origin:center;transform:rotate(${angle}deg)" fill="#dd330d" stroke="#701800"/>
    <circle cx="55" cy="55" r="7" fill="url(#tie-gold)" stroke="#78361c" stroke-width="2"/>
    <rect x="34" y="73" width="42" height="16" rx="4" fill="#51261a"/>
    <circle cx="45" cy="81" r="5" fill="${lit === total ? '#95625a' : '#ff572a'}"/>
    <circle cx="65" cy="81" r="5" fill="${lit === total ? '#6dff8b' : '#927460'}"/>`,
    'tieDial',
  )
}

// Printed skyline on the large ticket, kept clear of the station names.
const skyline = svg(
  '0 0 320 65',
  `
  <circle cx="217" cy="34" r="30" fill="#ef952a"/>
  <path d="M0 34 20 18 31 23 51 13 87 36 125 21 153 39 180 24 232 47 276 9 291 21 320 6V65H0" fill="currentColor" opacity=".4"/>
  <path d="M0 53 74 32 132 47 185 35 232 54 266 39 290 48 320 31V65H0" fill="currentColor" opacity=".5"/>
  <g stroke="currentColor" fill="none">
    <path d="M0 32H320" stroke-width="5"/>
    ${repeat(8, (i) => `<path d="M${40 * i} 65V32m0 20q20-34 40 0" stroke-width="6"/>`)}
    <path d="M15 29V9m-8 4h16m-8 0q26 7 52 0m0-4v20m-8-16h16m-8 0q26 7 52 0m0-4v20m-8-16h16" stroke-width="2"/>
  </g>
  <g fill="currentColor">
    <path d="M150 20h21v9h-21zm24 0h21v9h-21zm24-3h11v3h11v-5h5v6l4 7h-31Z"/>
    <path d="M220 14q-5-7-16-5c-11 4-13-6-25-4q7-6 20-2c6 2 23-1 21 11"/>
  </g>`,
  'tieSky',
)
function board(t, path, ready) {
  const { n, start, end } = t.plan
  const marker = (id, cls, label) =>
    `<b class="tieStation ${cls}" style="top:${((Math.floor(id / n) + 0.5) / n) * 100}%">${label}</b>`
  return `<div class="tieFrame"><div class="tieGrid" style="--n:${n}">
    ${t.tiles.map((ports, id) => tile(t, id, ports, path, ready)).join('')}
    ${marker(start, 'tieStart', '起')}${marker(end, 'tieEnd', '终')}
    ${ready ? train(n, start, end, path) : ''}
  </div></div>`
}

export function tableReady(m) {
  return !!(m?.kind === 'rrTable' && m.table && m.table.route === m.route && traceTable(m.table).ready)
}

export function tableView(f, m) {
  if (m.table?.route !== m.route) {
    m.table = startTable(m.route, !!m.replay)
  }
  const t = m.table
  const { path, ready } = traceTable(t)
  const tutorial = m.route === -1
  const name = tutorial ? '中央车站' : expressNames[m.route]
  const [from, to] = tutorial
    ? ['发电房', '中央车站']
    : expressRoutes[m.route].slice(0, 2).map((i) => stations[i].name)
  const tip = ready
    ? '全线接通，信号已放行'
    : t.hint
      ? `点标记的轨道，转 ${t.hint.count} 次`
      : m.route >= 2
        ? '点按转轨，立交只能直行'
        : '点按旋转轨道，连通两站'
  const label = m.replay ? '完成试车' : tutorial ? '送电' : '通车'
  return `<div class="fDialogTop tieHead">
      <button class="fCircle" data-f="back" aria-label="返回上页">${icon('back')}</button>
      <strong id="fTitle">接轨台 · ${name}</strong>
      <button class="fCircle" data-f="close" aria-label="关闭">${icon('close')}</button>
    </div>
    <div class="tieDesk${ready ? ' tieReady' : ''}">${parts}
      ${board(t, path, ready)}
      <div class="tieSlip">
        <div class="tieRoute">${skyline}<span>${m.replay ? '复驶' : tutorial ? '教学' : '专线'}　№ 0${m.route + 1}</span>
          <b>${from} ${icon('arrow', 16)} ${to}</b></div>
        <div class="tieMeter">${dial(path.length, t.plan.order.length)}
          <div class="tieRead"><span>亮轨 <strong>${path.length}</strong> / ${t.plan.order.length}</span>
            <span>旋转 <strong>${t.moves}</strong> 次</span></div>
        </div>
      </div>
      <div class="tieTip" role="status">${tip}</div>
      <div class="tieTools">
        <button data-f="tieUndo" aria-keyshortcuts="Z" title="撤回（Z）" ${t.history.length ? '' : 'disabled'}>${icon('back', 16)}撤回</button>
        <button data-f="tieHint" ${ready ? 'disabled' : ''}>${icon('lamp', 16)}提示</button>
        <button data-f="tieReset">${icon('reset', 16)}重置</button>
      </div>
      ${
        ready
          ? `<button class="tieGo" data-f="rrLight">${icon('check')}${label}</button>`
          : '<button class="tieGo" data-f="tieAuto">交给工程队 · 免费</button>'
      }
    </div><div class="fToast" role="status" hidden></div>`
}

export function tableCommand(f, cmd, id, button) {
  const m = f.modal
  if (m?.kind !== 'rrTable' || m.table?.route !== m.route) return
  const needle = f.box.querySelector('.tieNeedle')?.style.transform
  if (!adjustTable(m.table, cmd, Number(id))) return
  const keep = button?.matches(':focus-visible')
  f.box.innerHTML = tableView(f, m)
  const q = cmd === 'tieTurn' ? `[data-f="tieTurn"][data-id="${Number(id)}"]` : `[data-f="${cmd}"]`
  const next = f.box.querySelector(q)
  if (keep) {
    // A held activation key must never release the train or reset a finished board.
    const target = next && !next.disabled ? next : f.box.querySelector('.tieTip')
    target.tabIndex = target === next ? 0 : -1
    target.focus({ preventScroll: true })
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const dial = f.box.querySelector('.tieNeedle')
  if (needle && needle !== dial.style.transform)
    dial.animate([{ transform: needle }, { transform: dial.style.transform }], {
      duration: 310,
      easing: 'cubic-bezier(.2,.9,.4,1.18)',
    })
  if (cmd === 'tieTurn')
    next.querySelector('.tieRail').animate([{ transform: 'rotate(-90deg)' }, { transform: 'rotate(0)' }], {
      duration: 160,
      easing: 'ease-out',
    })
}

export function tableKey(f, e, code) {
  const t = f.modal?.table
  if (!t) return
  if (!e.repeat && code === 'KeyZ') {
    e.preventDefault()
    return tableCommand(f, 'tieUndo', null, e.target)
  }
  const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(code)
  if (dir < 0) return
  e.preventDefault()
  const n = t.plan.n
  const buttons = Array.from(f.box.querySelectorAll('[data-f="tieTurn"]:enabled'))
  if (e.target.dataset?.f !== 'tieTurn') {
    const start = t.hint?.id ?? t.plan.start
    return buttons.find((b) => +b.dataset.id === start)?.focus()
  }
  const score = (b) => {
    const a = +e.target.dataset.id,
      id = +b.dataset.id
    const dx = (id % n) - (a % n),
      dy = Math.floor(id / n) - Math.floor(a / n)
    const ahead = [-dy, dx, dy, -dx][dir]
    return ahead > 0 ? ahead + n * Math.abs(dir % 2 ? dy : dx) : Infinity
  }
  buttons.sort((a, b) => score(a) - score(b))
  if (buttons.length && isFinite(score(buttons[0]))) buttons[0].focus()
}
