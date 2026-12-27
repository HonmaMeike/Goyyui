// The plan starts at the west marker. Each letter is a hop to the next
// square. A second pass through a square makes a fixed, grade-separated X.
// The numbers are clockwise corrections at successive stops along the plan.
const plans = [
  [3, 2, 'ENNE', '01010'],
  [4, 2, 'ENNESSSE', '011200010'],
  [5, 3, 'ENNESSENNNE', '010210120110'],
  [5, 2, 'EEENNWSSSSEE', '0102123010110'],
  [5, 1, 'EEEESWWWSSENNNNEE', '010031102131010210'],
  [6, 2, 'EEEENWWWSSSSEENNNNNEESSSS', '00102101201130201003121013'],
]

const directions = 'NESW'
const dx = [0, 1, 0, -1]
const dy = [-1, 0, 1, 0]
function next(n, id, dir) {
  const x = (id % n) + dx[dir]
  const y = Math.floor(id / n) + dy[dir]
  return x < 0 || x >= n || y < 0 || y >= n ? -1 : y * n + x
}

// Ports are bits in compass order N E S W.
export function turnTrack(ports) {
  return ((ports << 1) & 15) | (ports >> 3)
}
function makePlan([n, row, path, turns]) {
  const start = row * n
  const goal = Array(n * n).fill(0)
  const order = []
  let id = start
  let entry = 3
  for (const hop of path + 'E') {
    const exit = directions.indexOf(hop)
    order.push(id)
    goal[id] |= (1 << entry) | (1 << exit)
    id = next(n, id, exit)
    entry = exit ^ 2
  }
  const initial = goal.slice()
  order.forEach((cell, i) => {
    for (let j = Number(turns[i]); j < 4; j++) initial[cell] = turnTrack(initial[cell])
  })
  return { n, start, end: order.at(-1), order, goal, initial }
}
const tables = plans.map(makePlan)
// Return service takes the mirrored alignment. Preserve the authored number
// of turns so a replay can be solved at the same pace as its outward trip.
const returns = plans.map(([n, row, path, turns]) =>
  makePlan([n, n - 1 - row, path.replace(/[NS]/g, (d) => (d === 'N' ? 'S' : 'N')), turns]),
)

export function startTable(route, replay = false) {
  const plan = (replay ? returns : tables)[route + 1]
  if (!Number.isInteger(route) || !plan) return null
  const table = { route, replay, plan, tiles: plan.initial.slice(), history: [], moves: 0, hint: null }
  if (route === -1) table.hint = correction(table)
  return table
}

export function traceTable({ plan, tiles }) {
  let id = plan.start
  let entry = 3
  const path = []
  // Only a crossing can occur twice. Never turn onto the other deck.
  while (id !== -1 && path.length < 2 * tiles.length) {
    const ports = tiles[id]
    if (!(ports & (1 << entry))) break
    const exit = ports === 15 ? entry ^ 2 : Math.log2(ports ^ (1 << entry))
    path.push({ id, entry, exit })
    if (id === plan.end && exit === 1) return { path, ready: true }
    entry = exit ^ 2
    id = next(plan.n, id, exit)
  }
  return { path, ready: false }
}

function correction({ plan, tiles }) {
  const id = plan.order.find((i) => plan.goal[i] !== tiles[i])
  if (id === undefined) return null
  let count = 1
  for (let t = turnTrack(tiles[id]); t !== plan.goal[id]; t = turnTrack(t)) count++
  return { id, count }
}

export function adjustTable(table, command, id) {
  const { plan, tiles, history } = table
  if (command === 'tieReset') {
    Object.assign(table, startTable(table.route, table.replay))
    return true
  }
  if (command === 'tieUndo') {
    if (!history.length) return false
    Object.assign(table, history.pop())
    return true
  }
  if (traceTable(table).ready) return false
  if (command === 'tieHint') {
    table.hint = correction(table)
    return true
  }
  if (
    command !== 'tieAuto' &&
    (command !== 'tieTurn' || !Number.isInteger(id) || !tiles[id] || tiles[id] === 15)
  )
    return false

  history.push({ tiles: tiles.slice(), moves: table.moves, hint: table.hint })
  if (command === 'tieAuto') {
    table.tiles = plan.goal.slice()
    table.hint = null
  } else {
    tiles[id] = turnTrack(tiles[id])
    table.moves++
    table.hint = table.hint?.id === id || table.route === -1 ? correction(table) : null
  }
  return true
}
