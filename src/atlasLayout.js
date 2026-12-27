import { allTracks } from './railNetwork.js'
// All coordinates are percentages of the painted 1600 × 960 plate. The
// printable atlas and the interactive one use the same locations and curves.
export const points = [
  [51, 43],
  [45, 30],
  [33, 39],
  [64, 32],
  [33, 55],
  [48, 55],
  [65, 48],
  [53, 65],
  [24, 38],
  [18, 50],
  [6, 55],
  [6, 41],
  [14, 32],
  [6, 22],
  [13, 10],
  [24, 15],
  [55, 21],
  [44, 18],
  [32, 25],
  [33, 7],
  [45, 6],
  [58, 8],
  [68, 17],
  [78, 9],
  [75, 35],
  [85, 24],
  [94, 33],
  [93, 46],
  [83, 46],
  [75, 56],
  [90, 61],
  [83, 71],
  [43, 74],
  [31, 69],
  [19, 68],
  [18, 83],
  [34, 88],
  [51, 88],
  [62, 76],
  [73, 85],
]
export function railPath(index) {
  const [a, b] = allTracks[index]
  const [x, y] = points[a],
    [u, v] = points[b]
  const bends = {
    0: 6,
    1: -6,
    2: 5,
    3: 4,
    4: 4,
    7: -1,
    10: -3,
    11: 3,
    12: -1,
    45: 2,
    46: -3,
    47: -2,
    48: -1,
    49: -2,
    50: 10,
    51: 2,
    52: 8,
    53: -5,
    54: 18,
    55: 1,
    56: 5,
  }
  const bend = bends[index] ?? (index % 2 === 0 ? 2.8 : -2.8)
  const angle = Math.atan2((v - y) * 9.6, (u - x) * 16)
  return (
    'M' +
    x * 16 +
    ' ' +
    (y * 9.6).toFixed(2) +
    'Q' +
    ((x + u) * 8 - Math.sin(angle) * bend * 11).toFixed(2) +
    ' ' +
    ((y + v) * 4.8 + Math.cos(angle) * bend * 11).toFixed(2) +
    ' ' +
    u * 16 +
    ' ' +
    (v * 9.6).toFixed(2)
  )
}
