// Small painted equipment badges. Each material and cutout is defined once,
// including repeated wallet, score and roster icons on the battle HUD.
const paints = {
  gold: ['fffad2', 'ffda72', 'f49a39', 'b45229'],
  copper: ['ffdc9b', 'ee8956', 'c1513e', '733547'],
  ivory: ['fffef1', 'f7e9c4', 'd8b684', '936346'],
  lacquer: ['fff5ba', 'ffad58', 'eb6324', '932409'],
  carbon: ['958281', '614f56', '382d32', '281d28'],
  red: ['ffba8c', 'fa6654', 'd83646', '78273f'],
  lilac: ['f9ddff', 'da9fff', '9362db', '594691'],
  blue: ['ecffff', '70deff', '4185d2', '344488'],
  green: ['fbffb8', 'b4de69', '84ae45', '516523'],
  steel: ['feffff', 'bcd8e1', '779aaf', '395575'],
}
const ink = '#391d24',
  hot = '#fff4b8',
  pale = '#fcffff',
  glint = '#fff3ce'
const paint = (c) => (paints[c] ? 'url(#rail-' + c + ') #' + paints[c][1] : c)
const style = (c, stroke, w) => `fill="${paint(c)}" stroke="${stroke}" stroke-width="${w}"`
const cut = (d, c = 'gold', edge = ink, w = 1.35) => `<path d="${d}" ${style(c, edge, w)}/>`
const tint = (d, c = hot) => cut(d, c, 'none', 0)
const line = (d, c = pale, w = 1.45) => cut(d, 'none', c, w)
const dot = (cx, cy, r, c = hot, edge = 'none', w = 1.3) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" ${style(c, edge, w)}/>`
const transform = (t, content) => `<g transform="${t}">${content}</g>`
const pair = (content) => content + transform('translate(32 0) scale(-1 1)', content)
const turn = (angle, content) => transform('rotate(' + angle + ' 16 16)', content)
const flash = (x, y, r = 4, c = pale) =>
  transform(`translate(${x} ${y}) scale(${r / 4})`, tint('M0-4Q.6-.6 4 0Q.6.6 0 4Q-.6.6-4 0Q-.6-.6 0-4', c))
const brass = (x, y, r) =>
  dot(x, y, r, 'gold', ink) +
  dot(x, y, r * 0.56, 'carbon', hot, 0.85) +
  dot(x - 0.25 * r, y - 0.24 * r, r * 0.21, pale)
const crystal = (x, y, r, c = 'lacquer') =>
  transform(
    `translate(${x} ${y}) scale(${r / 5})`,
    cut('M0-6 5 0 0 6-5 0Z', c, hot, 1) + tint('M0-5 0 0-4 0Z', pale) + tint('M0 5 0 0 4 0Z', '#1839688c'),
  )
const star = 'M16 1 20.5 10.4 31 12 23.2 19.7 25.2 30 16 25 6.6 30 8.8 19.7 1 12 11.5 10.4Z'
const wheel = pair(dot(9, 24, 3.8, 'carbon', ink) + dot(9, 24, 1.9, 'gold'))
const packet = 'M2 7H30V12Q25 16 30 20V25H2V20Q7 16 2 12Z'
const feather = pair(cut('M15 16Q9 9 1 8L4 15 9 17 5 17 9 22 15 24Z', 'gold') + line('M4 11L11 15', hot))
const gems = {
  car:
    wheel +
    cut('M2 21V10Q2 6 6 6H26Q30 6 30 10V21L27 24H5Z', 'lacquer') +
    cut('M1 10Q1 5 6 4H26Q30 5 31 10Z', 'ivory') +
    cut('M5 11H11V17H5ZM14 11H20V17H14ZM23 11H27V21H23Z', 'gold', ink, 1) +
    tint('M6 12H10L6 16ZM15 12H19L15 16Z', pale) +
    line('M3 19H20', hot, 1.6) +
    line('M4 22H20', '#164867') +
    flash(26, 6),
  train:
    line('M10 23 5 30M22 23 27 30M9 28H23', '#ffcb6a', 2.5) +
    cut('M5 22V9Q5 3 16 3T27 9V22L24 26H8Z', 'lacquer') +
    cut('M7 9H25L26 16H6Z', 'carbon') +
    line('M16 10V16', glint) +
    tint('M8 10H14L8 15ZM18 10H24L18 13Z', glint) +
    cut('M5 18 16 21 27 18V23L24 26H8L5 23Z', 'copper') +
    pair(dot(9, 21, 2.2, hot, ink, 1)) +
    line('M13 6H19', hot, 2.2) +
    flash(22, 7, 3),
  cap:
    cut('M5 16Q-3 10 6 7L16 3 27 7Q35 10 27 16L26 22H6Z', 'lacquer') +
    cut('M4 16Q16 12 28 16L27 22H5Z', 'carbon') +
    cut('M5 21Q16 17 27 21Q26 28 16 28T5 21Z', 'carbon', '#ffc574') +
    line('M6 18Q16 14 26 18', hot, 1.8) +
    tint('M7 9 16 5 24 8 14 7Z', pale) +
    pair(tint('M16 14 7 10 9 14 16 17Z')) +
    brass(16, 13, 4.1) +
    flash(15, 12, 2.7) +
    line('M11 25Q14 26 17 26', '#79bfc4'),
  ticket:
    turn(10, cut(packet, 'red')) +
    turn(
      -18,
      cut(packet, 'gold') +
        line('M4 9H27', hot) +
        line('M21 9V12M21 15V17M21 20V23', '#853829', 1.7) +
        tint('M13 9 15 14 20 16 15 18 13 23 11 18 6 16 11 14Z', '#974133') +
        flash(13, 16, 3),
    ) +
    flash(26, 5),
  shop:
    cut('M5 12H27V28H5Z', 'ivory') +
    cut('M8 19H14V28H8ZM17 19H24V25H17Z', 'lacquer') +
    cut('M1 13 5 4H27L31 13Q31 18 25 16Q22 19 19 16Q16 19 13 16Q10 19 7 16Q1 18 1 13Z', 'red') +
    pair(tint('M10 5H14L13 15Q10 18 7 15Z', 'ivory')) +
    line('M6 5H26', hot, 1.8) +
    line('M3 28H29', '#fcaf5e', 2.3) +
    flash(23, 20, 3),
  trophy:
    pair(cut('M9 7H2Q2 18 12 19L11 15Q6 14 6 10H9Z', 'gold')) +
    cut('M8 4H24Q24 18 18 20L19 24H23L25 28H7L9 24H13L14 20Q8 18 8 4Z', 'gold') +
    line('M7 4H25', hot, 2.6) +
    line('M11 7Q11 13 14 16', pale, 1.5) +
    crystal(17, 12, 4, 'red') +
    line('M11 25H21', hot) +
    flash(23, 4),
  beast:
    pair(cut('M14 15Q2 13 2 2L9 8 14 5Z', 'copper') + tint('M3 4 8 9 6 10Z')) +
    cut('M4 12 10 13 16 4 22 13 28 12 26 21 16 30 6 21Z', 'red') +
    cut('M5 13 16 17 27 13 24 21 16 26 8 21Z', 'carbon') +
    pair(tint('M7 15 14 18 13 21 9 20Z', hot) + tint('M6 20 13 24 11 28Z', 'ivory')) +
    crystal(16, 12, 3.9, 'gold') +
    flash(12, 18, 2),
  chart:
    cut('M2 8 11 4 21 7 29 4 30 25 21 29 11 25 2 29Z', 'ivory') +
    tint('M11 5 20 8 21 28 11 24Z', 'lacquer') +
    line('M4 21 8 15 14 19 25 11', '#ad4837', 2) +
    dot(6, 22, 2.4, 'red', ink, 1) +
    dot(24, 11, 6.9, 'gold', ink) +
    dot(24, 11, 5.1, 'carbon', hot, 0.9) +
    tint('M27 6 26 12 21 16 22 10Z', pale) +
    tint('M27 6 26 12 22 10Z', '#ff6b4d') +
    flash(14, 6),
  turret:
    cut('M9 16 25 3 30 9 15 20Z', 'steel') +
    cut('M21 5 26 1 31 8 26 12Z', 'copper') +
    line('M13 14 22 7', pale, 1.8) +
    cut('M3 24V18Q9 6 18 15L22 24Z', 'lacquer') +
    cut('M4 22H22L26 28H1Z', 'carbon') +
    line('M5 25H21', hot, 1.7) +
    brass(11, 17, 4.6) +
    flash(24, 4),
  formation:
    cut('M3 5H17V15H3ZM15 18H29V28H15Z', 'lacquer') +
    line('M6 8H14M18 21H26', pale, 2.1) +
    line('M20 9H26V14M12 23H6V18', '#ffd67b', 2.8) +
    dot(6, 15, 2, 'gold', ink, 1) +
    dot(14, 15, 2, 'gold', ink, 1) +
    dot(18, 28, 2, 'gold', ink, 1) +
    dot(26, 28, 2, 'gold', ink, 1),
  depart:
    cut('M3 6 17 16 3 26 6 16Z', 'ivory') +
    cut('M12 2 31 16 12 30 17 16Z', 'lacquer') +
    tint('M14 5 28 16H19Z', pale) +
    tint('M14 27 28 16H19Z', '#165374') +
    flash(9, 15, 3.2),
  gear:
    turn(
      -6,
      cut('M3 8 9 11 12 8 8 3Q18 2 17 12L29 23Q31 29 24 30L12 17Q2 18 3 8Z', 'steel') +
        cut('M14 17 17 14 28 24Q29 28 25 28Z', 'lacquer') +
        line('M15 15 24 24', glint) +
        dot(26, 26, 1.5, ink),
    ) +
    cut('M3 24 11 16 16 21 8 29Q1 31 3 24Z', 'copper') +
    line('M12 21 6 27', hot) +
    cut('M16 11 22 5 27 3 29 5 27 10 24 10 19 15Z', 'gold') +
    flash(12, 5, 3),
  settings:
    cut(
      'M13 2H19L20 6 22 7 26 5 29 10 26 14V18L29 22 26 27 22 25 20 26 19 30H13L12 26 10 25 6 27 3 22 6 18V14L3 10 6 5 10 7 12 6Z',
      'gold',
    ) +
    dot(16, 16, 9, 'carbon', hot) +
    dot(16, 16, 5.6, 'lacquer', ink) +
    line('M12 15Q13 11 17 12', pale) +
    flash(23, 7),
  tune:
    line('M3 7H29M3 16H29M3 25H29', '#fff1c8', 2.6) +
    dot(10, 7, 4.5, 'lacquer', ink) +
    dot(22, 16, 4.5, 'gold', ink) +
    dot(10, 25, 4.5, 'lacquer', ink) +
    line('M9 5H11M21 14H23M9 23H11'),
  sound:
    cut('M2 11H9L17 4V28L9 21H2Z', 'gold') +
    tint('M3 12H9V20H3Z', 'lacquer') +
    line('M11 12 15 8V15', pale, 1.8) +
    line('M21 10Q27 16 21 22M25 6Q35 16 25 26', glint, 2.55),
  mute:
    cut('M2 11H8L16 4V28L8 21H2Z', 'steel') +
    tint('M3 12H8V20H3Z', 'carbon') +
    line('M20 11 29 21M20 21 29 11', '#ff9687', 3.3),
  note:
    cut('M9 7 27 3V22Q26 28 19 27C11 24 17 17 23 18V11L13 14V25Q11 31 5 30C-2 27 3 20 9 21Z', 'lacquer') +
    tint('M10 8 26 5V9L10 12Z', 'gold') +
    line('M10 8 25 5', hot) +
    line('M5 25 8 24M19 22 22 21', pale, 2) +
    flash(5, 12, 3),
  photo:
    cut('M2 11Q2 8 5 8H10L13 5H20L23 8H28Q30 8 30 11V24Q30 27 27 27H5Q2 27 2 24Z', 'carbon') +
    cut('M3 9H29V14H3Z', 'ivory', ink, 0.65) +
    line('M4 6H8', '#ffb557', 2.8) +
    brass(16, 18, 8.5) +
    dot(16, 18, 5.7, 'lacquer', ink, 1.5) +
    flash(14, 16, 3.3) +
    dot(25, 11, 1.4, 'red'),
  save:
    cut('M5 3H22L28 9V29H4V4Z', 'lacquer') +
    cut('M10 4H21V13H10Z', 'carbon') +
    line('M18 6V10', hot, 2.7) +
    cut('M8 17H24V29H8Z', 'ivory') +
    line('M11 20H21M11 24H18', '#8f5044', 1.7) +
    flash(26, 11, 3),
  help:
    dot(16, 16, 13, 'gold', ink) +
    dot(16, 16, 10.6, 'carbon', hot, 0.9) +
    line('M11 12C11 5 23 7 21 13Q21 15 18 16Q16 17 16 19', hot, 3.25) +
    dot(16, 23, 1.85, pale) +
    flash(25, 6),
  pause: cut('M6 5H13V27H6ZM19 5H26V27H19Z', 'gold') + line('M8 7H11M21 7H24'),
  play: cut('M6 4Q6 1 9 3L28 14Q31 16 28 18L9 29Q6 31 6 28Z', 'lacquer') + tint('M9 6 24 15 9 12Z', pale),
  journal:
    cut('M6 6Q6 3 9 3H26V29H8Q5 28 5 26Z', 'copper') +
    cut('M6 25H25V28H7Z', 'ivory') +
    line('M10 5V22', '#f6ad6d', 1.8) +
    cut('M18 3H23V15L20 12 18 15Z', 'lacquer') +
    line('M14 18H21M14 21H18', hot),
  award:
    cut('M11 15 5 30 12 27 16 30 20 27 27 30 21 15Z', 'red') +
    dot(16, 13, 10.7, 'gold', ink) +
    dot(16, 13, 7.8, 'copper', hot, 1) +
    transform('translate(7 4) scale(.56)', tint(star, hot)) +
    flash(22, 5),
  coins:
    dot(16, 17, 13.5, 'copper', ink) +
    dot(16, 14, 12.5, 'gold', '#ffec96', 0.95) +
    dot(16, 14, 9, 'copper', hot, 1.6) +
    cut('M15 6 23 14 16 22 9 14Z', 'gold', '#984322', 0.8) +
    tint('M15 7 15 14 10 14Z', pale) +
    flash(7, 6, 4.6) +
    flash(24, 22, 2.6),
  stars:
    cut('M2 12 9 4H23L30 12 16 30Z', 'blue', ink) +
    tint('M3 12 9 5H23L29 12Z', 'lacquer') +
    tint('M10 5H22L16 12Z', pale) +
    tint('M3 12H11L16 28Z', glint) +
    tint('M29 12H21L16 28Z', '#345190') +
    tint('M11 12 16 6 21 12 16 27Z', 'blue') +
    line('M4 12H28', glint, 1.15) +
    flash(25, 6, 4.5),
  tickets:
    turn(
      -17,
      cut(packet, 'lilac', ink) +
        line('M5 9H27M5 23H27', '#ffe6ff', 1.3) +
        line('M22 10V13M22 16V18M22 21V22', '#593788', 2) +
        crystal(13, 16, 5.8, 'gold'),
    ) + flash(7, 9),
  medals:
    cut('M5 2H27L21 14H11Z', 'lacquer') +
    pair(line('M9 4 13 13', hot, 2)) +
    cut('M16 10 27 16 25 25 16 31 7 25 5 16Z', 'gold') +
    crystal(16, 20, 7) +
    flash(23, 15, 3),
  vouchers:
    turn(-15, cut(packet, 'lacquer') + line('M4 10H28M4 22H28', glint)) + brass(16, 16, 7) + flash(16, 16),
  route:
    line('M7 25 25 16 8 7', '#fdeabb', 3) +
    dot(7, 25, 4.6, 'lacquer', ink) +
    dot(25, 16, 4, 'gold', ink) +
    dot(8, 7, 5, 'red', ink) +
    dot(8, 7, 2, hot),
  flag:
    cut('M6 25V3H9V28H6Z', 'gold') +
    cut('M9 5Q14 1 20 5Q25 7 29 4V18Q26 21 20 19Q13 16 9 20Z', 'red') +
    tint('M10 6Q15 3 19 6L16 16Q13 16 10 17Z', '#ffb460') +
    flash(14, 10, 3.5),
  switch: tint('M2 8H21V3L30 10 21 16V12H2Z', 'gold') + tint('M30 20H11V16L2 22 11 29V24H30Z', 'lacquer'),
  star:
    cut(star, 'gold') +
    tint('M16 4V17L4 13 12 12Z', hot) +
    tint('M16 17 22 26 16 23 9 27Z', '#cc7430') +
    flash(15, 11, 3.3),
  cup:
    cut('M20 12H26Q34 12 28 21L22 23V19Q30 18 25 15H20Z', 'gold') +
    cut('M4 11H23V18Q23 26 14 26T4 18Z', 'lacquer') +
    line('M4 12H23', hot, 2) +
    line('M3 27H26', '#ffcb77', 2.4) +
    line('M10 8Q7 5 10 2M17 8Q14 5 17 2', pale, 1.8) +
    flash(9, 17, 3),
  wing: feather + crystal(16, 18, 5),
  heart:
    cut('M16 29Q-4 15 4 6Q10 1 16 8Q22 1 28 6Q36 15 16 29Z', 'red') +
    tint('M6 16Q17 20 26 12Q25 18 16 26Z', '#ad273d8e') +
    line('M6 12Q6 7 10 7', hot, 2) +
    flash(20, 12, 3),
  user:
    cut('M4 27Q4 17 16 16Q28 17 28 27L16 30Z', 'lacquer') +
    cut('M10 18 16 25 22 18', 'gold') +
    dot(16, 10, 7.7, 'ivory', ink) +
    line('M12 10Q12 6 17 6'),
  people:
    pair(cut('M1 23Q2 15 8 15Q16 15 16 23L8 25Z', 'lacquer') + dot(7, 10, 5, 'ivory', ink)) +
    cut('M6 28Q7 19 16 19Q25 19 26 28L16 30Z', 'gold') +
    dot(16, 14, 6.4, 'gold', ink) +
    flash(14, 12, 2.8),
  home:
    cut('M6 13V28H26V13Z', 'ivory') +
    cut('M11 28V17H21V28Z', 'lacquer') +
    dot(18, 23, 1.1, hot) +
    cut('M2 13 16 2 30 13 27 17 16 9 5 17Z', 'copper') +
    line('M6 12 16 5 22 9', hot),
  shield:
    cut('M16 2Q9 6 3 6Q3 25 16 31Q29 25 29 6Q23 6 16 2Z', 'gold') +
    cut('M16 6 7 9Q7 21 16 27Q25 21 25 9Z', 'lacquer') +
    tint('M16 7 8 10Q9 19 16 25Z', '#b2fffe74') +
    flash(16, 15, 6, hot),
  pilot:
    line('M16 9V5', glint, 2) +
    dot(16, 4, 2.7, 'gold', ink) +
    pair(cut('M1 15H6V23H1Z', 'gold')) +
    cut('M4 15Q4 8 16 8Q28 8 28 15V22Q28 28 16 28Q4 28 4 22Z', 'ivory') +
    cut('M7 18Q7 14 11 14H21Q25 14 25 18Q25 24 21 24H11Q7 24 7 18Z', 'carbon') +
    pair(line('M12 18V20', glint, 2.5)) +
    flash(25, 9, 3.5),
  chest:
    cut('M2 13Q2 6 7 6H25Q30 6 30 13V27H2Z', 'copper') +
    cut('M2 15H30V19H2Z') +
    pair(cut('M6 6H9V27H6Z', 'gold', ink, 1)) +
    cut('M12 14H20V21L16 23 12 21Z', 'gold') +
    dot(16, 18, 1.6, ink) +
    flash(24, 7, 5),
  gift:
    pair(cut('M16 11Q2 11 7 4Q12 0 16 11Z', 'gold') + line('M10 6L14 9', hot, 1)) +
    cut('M5 13H27V29H5Z', 'lacquer') +
    cut('M3 10H29V16H3Z', 'red') +
    cut('M13 10H19V29H13Z') +
    line('M7 18V26', glint) +
    flash(25, 11, 4),
  metal:
    cut('M1 20 10 13H25L31 23 22 29H6Z', 'steel') +
    cut('M2 21H17L22 29H6Z', 'carbon', ink, 0.9) +
    cut('M5 11 14 4H23L28 13 19 20H9Z', 'steel') +
    cut('M5 11H16L19 20H9Z', 'carbon', ink, 0.9) +
    line('M16 11 23 5M6 11H16', pale) +
    flash(14, 9),
  shot:
    turn(
      36,
      cut('M10 17Q10 5 16 1Q22 5 22 17Z', 'copper') +
        cut('M9 14H23V26H9ZM8 26H24V30H8Z') +
        line('M13 17V23M14 8V11', hot, 2),
    ) + flash(25, 7, 4),
  pulse:
    dot(16, 16, 13, 'carbon', ink) +
    line('M8 7Q15 1 24 7M8 25Q16 31 24 25', hot, 2) +
    line('M2 16H9L13 9 18 23 22 16H30', glint, 3),
  speed: ['steel', 'lacquer', 'gold']
    .map((c, i) => transform('translate(' + 8 * i + ' 0)', cut('M1 6H8L15 16 8 26H1L8 16Z', c)))
    .join(''),
  power: cut('M18 1 4 19H14L11 31 28 11H18L23 1Z') + tint('M19 3 8 17H16L18 14H14Z', hot) + flash(23, 11, 4),
  timer:
    cut('M12 2H20V8H12ZM22 9L26 5 29 8 25 12Z') +
    dot(16, 18, 12.5, 'gold', ink) +
    dot(16, 18, 9.5, 'carbon', ink) +
    tint('M16 18V10A8 8 0 0 1 24 18Z', 'lacquer') +
    line('M16 11V18L21 20', hot, 2) +
    dot(16, 18, 2, 'ivory') +
    flash(8, 10),
  radio:
    pair(line('M6 5Q-2 15 6 24M10 9Q5 15 10 20', glint, 2.6)) +
    cut('M10 30 16 14 22 30Z') +
    dot(16, 14, 5.7, 'red', ink) +
    flash(15, 13, 3),
  drum:
    cut('M4 10V23Q16 32 28 23V10Z', 'red') +
    line('M5 13 10 24 16 16 22 24 27 13', hot, 1.6) +
    cut('M4 10C4 3 28 3 28 10S4 17 4 10Z', 'ivory') +
    line('M2 2L14 10M30 2L21 9', '#a65937', 2.4) +
    dot(14, 10, 2.4, 'gold', ink) +
    dot(21, 9, 2.4, 'gold', ink),
  flower:
    Array.from({ length: 6 }, (_, i) =>
      turn(60 * i, cut('M16 16Q6 5 16 1Q26 5 16 16Z', 'lilac', ink, 0.95)),
    ).join('') +
    dot(16, 16, 5, 'gold', ink) +
    flash(15, 15, 3),
  rocket: turn(
    36,
    cut('M11 13 5 20V27L16 22 27 27V20L21 13Z', 'red') +
      cut('M13 21 16 31 19 21Z') +
      cut('M11 23Q7 9 16 1Q25 9 21 23Z', 'ivory') +
      dot(16, 13, 3.5, 'lacquer', ink) +
      flash(15, 12, 2.3),
  ),
  drone:
    pair(
      cut('M6 9V15L14 17 11 21 3 17V9Z', 'copper') + line('M1 8H11', glint, 2.5) + dot(6, 8, 2, 'gold', ink),
    ) +
    cut('M9 12H23L25 20 20 25H12L7 20Z', 'steel') +
    brass(16, 20, 5) +
    flash(22, 11),
  herb:
    cut('M6 24Q-1 6 18 6Q25 6 29 2Q29 31 6 24Z', 'green') +
    line('M2 30 10 20 22 12M11 19 12 13M16 16 22 17', hot, 1.8) +
    flash(22, 7),
  flame:
    cut('M15 1Q14 8 9 11Q0 18 7 26Q14 34 24 27Q31 20 23 8L21 14Q21 5 15 1Z', 'red') +
    cut('M16 12Q16 15 11 20Q7 28 16 29Q28 26 16 12Z', 'gold', '#ff9940', 0.8) +
    flash(16, 23, 4, hot),
  ice:
    Array.from({ length: 6 }, (_, i) => turn(60 * i, line('M16 16V2M11 5 16 9 21 5', '#8ee7ff', 2.25))).join(
      '',
    ) + crystal(16, 16, 5, 'blue'),
  lamp:
    cut('M11 9Q11 1 16 1Q21 1 21 9', 'none', hot, 2) +
    cut('M9 10H23V25H9Z') +
    cut('M5 11 12 5H20L27 11ZM6 29 9 24H23L26 29Z', 'lacquer') +
    line('M10 12V23M22 12V23', ink, 2) +
    flash(16, 18, 5.5),
  wave:
    cut('M2 24C10 21 9 5 20 5Q27 4 30 14Q21 9 20 18Q20 23 30 24Q25 32 16 27Q10 31 2 24Z', 'blue') +
    line('M8 21C16 17 11 9 23 7', glint, 2.5) +
    flash(9, 11),
  moon:
    cut('M20 3A13 13 0 1 0 29 21Q12 23 20 3Z') +
    line('M6 17Q6 9 13 7', hot, 2) +
    flash(24, 11, 5) +
    flash(17, 27, 2.8),
  sun:
    Array.from({ length: 8 }, (_, i) => turn(45 * i, cut('M13 6 16 1 19 6Z'))).join('') +
    dot(16, 16, 9, 'gold', ink) +
    line('M11 16Q11 11 16 11', hot, 2.2),
  paw:
    pair(dot(4.7, 14, 3.5, 'ivory', ink) + dot(11.4, 7.2, 4.2, 'gold', ink)) +
    cut('M6 25Q7 21 11 17Q16 10 21 17Q31 27 23 29Q16 27 9 29Q5 29 6 25Z', 'gold') +
    flash(14, 20, 3),
  cloud:
    cut('M8 26Q-4 25 3 15L8 13Q13 1 22 9L24 13Q32 12 30 21Q29 26 23 26Z', 'steel') +
    line('M10 14Q16 4 21 13', pale, 2) +
    flash(8, 19),
  rain:
    cut('M7 19Q-3 18 4 10L8 9Q14-2 22 6L24 9Q31 9 30 15Q29 19 23 19Z', 'steel') +
    line('M10 10Q16 3 21 10', pale, 2) +
    line('M9 22 6 27M17 22 13 30M25 22 22 27', '#7de8ff', 2.5),
  sand:
    line(
      'M2 11H21Q27 11 25 6Q24 3 20 5M7 17H25Q31 17 29 13M2 23H17Q22 23 21 27Q20 30 16 28',
      '#ffca72',
      2.8,
    ) +
    dot(11, 5, 2, hot) +
    dot(3, 17, 1.3, hot) +
    flash(27, 24, 3),
  hex:
    cut('M16 1 29 9V23L16 31 3 23V9Z', 'lilac') +
    cut('M16 6 25 11V21L16 26 7 21V11Z', 'carbon') +
    crystal(16, 16, 6, 'lilac') +
    flash(6, 10),
  bell:
    dot(16, 27, 4, 'copper', ink) +
    dot(16, 5, 3, 'gold', ink) +
    cut('M4 25V22Q8 20 8 12Q9 5 16 5Q23 5 24 12Q24 20 28 22V25Z') +
    line('M11 16Q11 10 15 9M7 22H25', hot, 2) +
    flash(23, 8),
  cable: turn(
    28,
    cut('M9 13V3H13V13ZM19 13V3H23V13Z', 'steel') +
      cut('M6 11H26V16Q24 24 16 24Q8 24 6 16Z', 'copper') +
      line('M9 14H23', hot, 2) +
      line('M16 24V27Q16 31 12 31', glint, 3) +
      dot(16, 18, 2.5, 'gold'),
  ),
  search:
    cut('M16 20 20 16 31 26 26 31Z', 'copper') +
    dot(13, 13, 11.5, 'gold', ink) +
    dot(13, 13, 8.5, 'lacquer', ink) +
    line('M8 13Q8 8 14 8', pale, 2) +
    flash(17, 17, 3),
  pad:
    cut('M2 24 5 10Q7 5 13 8H19Q25 5 27 10L30 24Q28 30 20 22H12Q4 30 2 24Z', 'lacquer') +
    line('M7 16H15M11 12V20', ink, 3) +
    dot(21, 17, 2.4, 'gold', ink, 1) +
    dot(24, 13, 2.4, 'red', ink, 1) +
    flash(9, 9, 3),
  lock:
    cut('M8 16V11C8 0 24 0 24 11V16H20V11C20 5 12 5 12 11V16Z', 'steel') +
    cut('M5 13H27V29H5Z') +
    dot(16, 20, 3, ink) +
    line('M16 20V25', ink, 3) +
    flash(8, 14),
  orbit:
    dot(16, 16, 10.6, 'lilac', ink) +
    turn(-34, line('M6 11C-6 13 0 23 16 22S37 12 26 11', hot, 2.45)) +
    flash(11, 13) +
    dot(25, 5, 2, 'gold'),
}
const fileBase = cut('M3 19H8V23H24V19H29V28H3Z', 'lacquer') + line('M6 25H24', glint, 1)
const down = cut('M13 3H19V13H26L16 23 6 13H13Z', 'gold') + line('M15 5V14H11', hot)
gems.exportFile = fileBase + down
gems.importFile = fileBase + transform('translate(0 25) scale(1 -1)', down)
gems.clock = gems.timer
gems.cannon = gems.turret
gems['full'] = pair(line('M3 12V4H11M3 20V28H11', hot, 3))
gems.restore = pair(line('M3 12H11V4M3 20H11V28', glint, 3))

let mounted = false
function mount() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', 0)
  svg.setAttribute('height', 0)
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none'
  const gradients = Object.entries(paints)
    .map(
      ([name, colors]) =>
        `<linearGradient id="rail-${name}" x2="24%" y2="96%">${colors.map((c, i) => `<stop offset="${[0, 0.35, 0.68, 1][i]}" stop-color="#${c}"${name === 'lacquer' ? ` style="stop-color:var(--paint-${['milk', 'hot', 'light', 'dark'][i]})"` : ''}/>`).join('')}</linearGradient>`,
    )
    .join('')
  const cuts = Object.entries(gems)
    .map(([id, body]) => `<g id="rail-ink-${id}">${body}</g>`)
    .join('')
  svg.innerHTML = '<defs>' + gradients + cuts + '</defs>'
  document.body.append(svg)
  mounted = true
}
export function enamel(name, size, label) {
  if (!Object.hasOwn(gems, name) || !gems[name]) return ''
  if (!mounted && typeof document !== 'undefined' && document.body) mount()
  const art = mounted ? `<use href="#rail-ink-${name}"/>` : gems[name]
  const role = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'
  return `<svg class="enamel" width="${size}" height="${size}" ${role} viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`
}
