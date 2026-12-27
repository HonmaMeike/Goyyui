import { stations } from './railNetwork.js'
import { heads, types } from './arena/catalog.js'
import { powerKey, castBanner, updateDrive } from './cataclysm/hud.js'
import { supportButton, updateSupport } from './supportUI.js'
import { pictureSettings } from './graphics.js'
import { rivals, beaten, eligible, tactics, targetTypes, threatLimit, recovered } from './huntData.js'
import { components } from './fleetArsenal.js'
import { gunCar } from './loadout.js'
import { recommendedThreat, threat } from './huntBattle.js'
import { stats } from './fleetState.js'
import { advise, dutyReport } from './huntCrew.js'
import { portrait } from './fleetCards.js'
import { chassis, weapons, compact, tint } from './fleetCatalog.js'
import { passengers } from './fleetCast.js'
import { icon } from './icons.js'
import { cameraTools } from './trainCamera.js'
import { action, code } from './fleetPanels.js'
import { supplyText } from './fleetSupply.js'

const pct = (x, y) => Math.max(0, Math.min(100, (x * 100) / (y || 1)))
const tag = (i) => String(i + 1).padStart(2, '0')
const info = (key, value) => `<span><small>${key}</small><b>${value}</b></span>`
const paint = (i) => `--enemy:${tint(rivals[i].accent)}`
export const huntArt = (i) =>
  `<i class="htArt" aria-hidden="true" style="background-position:${(i % 2) * 100}% ${Math.floor(i / 2) * 50}%"></i>`
export const huntButton = (name, symbol, title, id = '', selected = false, disabled = false, extra = '') =>
  `<button data-f="ht${name}" ${code(id)} ${selected ? 'aria-pressed="true"' : ''} ${disabled ? 'disabled' : ''} ${extra}>${symbol ? icon(symbol, 18) : ''}<span>${title}</span></button>`
export function contract(s, index, level) {
  const i = index ?? Math.min(5, beaten(s))
  return { id: i, level: level ?? recommendedThreat(s, i) }
}
function strategy(s) {
  return `<div class="htStrategy">${tactics.map(([name, detail], i) => huntButton('Tactic', ['formation', 'chest', 'shot'][i], name, i, s.hunt.tactic === i, false, `title="${detail}"`)).join('')}</div>`
}
function recommendations(s, i) {
  const report = advise(s, i)
  if (!report) return ''
  const { gun, installed, route, why, candidate } = report
  const p = candidate?.p,
    work = candidate?.post
  const current = work
    ? chassis[work.car].name + ' · ' + (work.slot === -1 ? work.name : work.slot + 1 + ' 号炮')
    : '待命'
  return `<details class="htAdvise">
    <summary>配装建议 · ${weapons[gun].name}${p ? ' × ' + p.name : ''}</summary>
    <p>${why}。${beaten(s) ? '建议选用' + route + '进化。' : ''}点下方按钮选择炮位，返回后再发车。</p>
    <div>${icon(weapons[gun].icon, 24)}<span>${weapons[gun].name} ★${s.lab[gun]}<small>${installed ? '已装配' : '已拥有'} · 仅限${chassis[gunCar(gun)].name}</small></span>${action('htSuggest', '装炮', 'gear', 'fSmall', code('gun'))}</div>
    ${p ? `<div>${portrait(p.id)}<span>${p.name} · 炮手效率 ${candidate.rate}%<small>${current}${candidate.matched ? ' · 天赋契合' : ''}</small></span>${action('htSuggest', '调岗', 'people', 'fSmall', code('crew'))}</div>` : ''}
  </details>`
}
function dossier(f, m) {
  const s = f.s,
    i = m.id,
    d = rivals[i],
    r = s.hunt.records[i],
    level = m.level
  const allowed = eligible(s, i, level)
  const kit = stats(s),
    max = threatLimit(s, i),
    rating = threat(i, level)
  const suggested = recommendedThreat(s, i)
  const part = components[recovered(s) % 4]
  const fresh = !r.cleared.includes(level)
  return `<section class="htBoard" style="${paint(i)}">
    <div class="htRailList fScroll" aria-label="追猎目标">
      ${rivals
        .map((a, j) => {
          const done = s.hunt.records[j].wins > 0,
            locked = j > beaten(s)
          return `<button data-f="htSelect" data-id="${j}" aria-pressed="${i === j}" style="${paint(j)}">
        <em>${tag(j)}</em><span>${a.name}<small>${s.hunt.records[j].intact ? '无损 · ' : ''}${a.threat}</small></span>${icon(locked ? 'lock' : done ? 'check' : a.icon, 18)}</button>`
        })
        .join('')}
    </div>
    <div class="htRecord">
      <div class="htPanorama">
        <div class="htTracks"></div>${huntArt(i)}
        <div class="htCaption"><small>${d.subtitle}</small><h2>${d.name}</h2></div>
        <div class="htStamp">${icon(d.icon, 18)}${d.order.length} 节</div>
      </div>
      <p class="htIntel"><b>${icon('shot', 17)}${d.counter}</b>${d.intel}</p>
      <div class="htSetup">
        <div class="htThreat">
          <div class="htLevel">${huntButton('Level', 'minus', '降低威胁', -1, false, level <= 1)}
          <strong>威胁 ${level}${max > 1 ? `<span aria-hidden="true"> ▾</span><select id="htThreatPick" aria-label="选择威胁等级">${Array.from({ length: max }, (_, j) => `<option value="${j + 1}" ${j + 1 === level ? 'selected' : ''}>威胁 ${j + 1}${j + 1 === suggested ? ' · 推荐' : ''}${r.cleared.includes(j + 1) ? ' · 已胜' : ' · 首胜奖励'}</option>`).join('')}</select>` : ''}</strong>${huntButton('Level', 'plus', '提高威胁', 1, false, level >= max)}</div>
          <div>${
            max === 1
              ? '<small>升级车头或击破敌车可提高威胁</small>'
              : (suggested !== 1 ? huntButton('Level', '', '入门', 0, level === 1) : '') +
                huntButton('Level', '', '推荐 ' + suggested, 'rec', level === suggested) +
                (suggested !== max ? huntButton('Level', '', '最高 ' + max, 'max', level === max) : '')
          }</div>
        </div>
        <div class="htFacts">
         ${info('敌车耐久', compact(rating.armor))}${info('并轨时限', rating.seconds + ' 秒')}${info('我方火力', compact(Math.round(kit.dps)) + '/秒')}${info('最高纪录', r.level ? 'Lv.' + r.level + ' · ' + (r.time / 10).toFixed(1) + 's' : '未击破')}
        </div>
      </div>
      <div class="htOrder"><b>列车长战术</b>${strategy(s)}</div>
      <p class="htSpoils">${icon('chest', 18)}<span>${fresh ? '首胜得装备券、合金和维修包。' : '已首胜，可重复缴获。'}${recovered(s) < 240 ? '保住物资车可得' + part.name + '。' : '组件已集齐。'}</span></p>
      ${recommendations(s, i)}
    </div>
    <div class="htBoardFoot">
      ${huntButton('Guide', 'help', '战术说明')}
      ${huntButton('Garage', 'gear', '整备')}
      ${huntButton('Start', allowed ? 'play' : 'lock', allowed ? '并轨拦截' : '先击败' + rivals[i - 1]?.name, '', false, !allowed)}
    </div>
  </section>`
}
function guide() {
  return `<article class="htGuide"><h2>先拆威胁，留住货箱</h2>
  <p>在时限内摧毁所有战斗车厢，并保住我方车头。点敌车或红色作战牌集火，再点一次交回指挥。爆炸、火箭和贯穿弹也会波及附近货箱。</p>
  <div class="htLegend">${Object.entries(targetTypes)
    .slice(0, 10)
    .map(
      ([k, [name, symbol, text]]) =>
        `<div>${icon(symbol, 23)}<span><b>${name}</b><small>${text}</small></span></div>`,
    )
    .join('')}</div>
  <p>点下方己方车厢，再点抢修可指定复原。未选时优先救急。失能会暂时停用炮塔、乘客和支援系统，结束后全列自动修复，撤退或失败都不扣仓库物资。</p>
  <h3>列车长接管</h3>${tactics.map(([name, t]) => `<p><b>${name}</b> ${t}</p>`).join('')}
  <p>自动模式会释放技能，手动仍可随时接管。蓄力中用主炮打断，屏障可在 3.4 秒内减伤 78%。暂停能查看炮塔和乘客贡献。</p>
  <h3>威胁与战利品</h3><p>点威胁数字直接选档。每升一级车头开放三个威胁等级，刷新最高等级也能继续挑战，上限 99。首次击破每个档位得 8 工程经验，合计增加 1 张装备券。跳过的档位仍可回头领取首胜奖励。</p>
  <p>敌人耐久由威胁决定。并轨时过高的瞬间火力会被装甲削减，较强车队仍会打得更快。保住货箱可按顺序获得可拆装组件，每种最多 60 件。即使失败也不会失去已有装备。</p>
  <p>键鼠可用 Q 主炮、W 屏障、E 抢修、A 切换自动、C 切换镜头、P 暂停。自由视角用 X 开关，Z 回正。</p>
  ${action('back', '明白了', 'check', 'fGold')}</article>`
}
function dutyBoard(b) {
  const rows = dutyReport(b)
  if (!rows.length) return ''
  return `<details class="htCrew"><summary>乘客贡献 · ${rows.length} 人在岗</summary>
  <p>显示对应岗位的实际输出或支援时间。护盾和维修统计生效量，天赋按触发次数计算。</p>
  ${rows
    .map((r) => {
      const p = passengers[r.person],
        c = chassis[r.car]
      let detail = r.volleys + ' 轮 · 伤害 ' + compact(Math.round(r.damage))
      if (r.support) {
        if (r.car === 'aegis') detail = '吸收 ' + compact(Math.round(r.repairs))
        else if (['medic', 'forge'].includes(r.car)) detail = '修复 ' + compact(Math.round(r.repairs))
        else if (!r.volleys) detail = c.trait + ' ' + r.seconds + ' 秒'
      }
      return `<div>${portrait(p.id)}
    <span><b>${p.name} · ${r.efficiency}%</b><small>${c.name} · ${r.support ? r.name : r.slot + 1 + ' 号炮'}</small></span>
    <span>${detail}<small>${b.s.mail.includes(p.id) ? p.talent + ' × ' + r.talents : '天赋未觉醒'}</small></span></div>`
    })
    .join('')}</details>`
}
function scoreboard(f) {
  const b = f.hunt.battle,
    kit = stats(f.s)
  const rows = kit.turrets.map((t) => ({ ...t, n: b.damage.get(t.key) || 0 })).sort((a, b) => b.n - a.n)
  const total = rows.reduce((n, t) => n + t.n, 0)
  return `<div class="htBreakdown"><h3>炮击贡献 <small>不计持续伤害、主炮和殉爆</small></h3>
   ${rows
     .map(
       (t) => `<div style="--dmg:${pct(t.n, total)}%;--hue:${tint(weapons[t.gun].paint)}">
   ${icon(weapons[t.gun].icon, 19)}<span>${t.aux ? t.name : weapons[t.gun].name}<small>${chassis[t.car].name} ${t.aux ? '机组' : t.slot + 1 + ' 号'} · ${passengers[t.person]?.name || '自动'}</small></span><strong>${compact(Math.round(t.n))}</strong></div>`,
     )
     .join('')}</div>`
}
function pausePanel(f) {
  const b = f.hunt.battle
  return `<div class="htBreak"><div class="htPlayRow">${action('close', '继续战斗', 'play', 'fGold')}${action('htGuide', '战术说明', 'journal')}${action('htRetreat', '撤退', 'back')}</div>
  <div class="htOrder">更改战术${strategy(f.s)}</div>
  <p>${tactics[f.s.hunt.tactic][1]}</p>
  <div class="htFacts">${info('交战时间', Math.floor(b.time) + ' 秒')}${info('累计伤害', compact(Math.round(b.dealt)))}${info('打断', b.interrupts + ' 次')}${info('货箱', b.cargo ? '完好' : '失去')}</div>
  ${pictureSettings(f.view)}
  ${dutyBoard(b)}
  ${scoreboard(f)}</div>`
}
function results(f) {
  const b = f.hunt.battle,
    r = b.result,
    d = b.rival,
    loot = r.loot
  const final = b.index === rivals.length - 1
  const next = loot?.first && !final && b.s.hunt.records[b.index].wins === 1
  const part = components[loot?.part]
  const amount = loot && Object.fromEntries(Object.entries(loot.amount).filter(([, n]) => n))
  return `<section class="htScore" style="${paint(b.index)}">
    <div class="htSummary rrPanorama${r.win ? '' : ' rrRain'}">
      <span><small>${d.name} · 威胁 ${b.level}</small><h2>${r.win ? (final ? '方舟陨落' : '追猎成功') : r.reason}</h2>
      <p>${r.win ? (loot.cargo ? '物资车缴获成功' : '货箱未能保住') : '免费重试，仓库物资未受损失'} · 全列已修复</p></span>
    </div>
    <div class="htFacts">${info('用时', r.time + ' 秒')}${info('伤害', compact(r.dealt))}${info('打断', r.interrupts + ' 次')}${info('失能', r.lost ? r.lost + ' 次' : '无损')}</div>
    ${
      loot
        ? `<div class="htLoot">
       ${part ? `<h3>${icon(part.icon, 23)} 缴获${part.name} <small>${part.text}</small></h3>` : ''}
       ${loot.duty?.people ? `<p>${loot.duty.people} 人随车作战 · 每人经验 +${loot.duty.earned}${loot.duty.levels.length ? ' · ' + loot.duty.levels.length + ' 人升级' : ''}</p>` : ''}
       ${loot.first ? '<b>首胜 · 工程经验 +8 装备券 +1</b>' : ''}
       <p>${supplyText(amount)}</p>${loot.first && [1, 3, 6].includes(beaten(f.s)) && f.s.hunt.records[b.index].wins === 1 ? `<p>已击败 ${beaten(f.s)} 种敌车，车库开放新的炮位进化阶段。</p>` : ''}</div>`
        : `<p class="htIntel"><b>${d.counter}</b>${d.intel}</p>`
    }
    ${f.hunt.intercept ? `<p class="htIntel">${r.win ? '敌车已撤离 · 本段炮伤 +25%，到站另获 2 信章' : '已脱离交火，继续原定行程。可从追猎委托免费再战。'}</p><div class="htPlayRow">${action('htReturn', '返回原线路', 'train', 'fGold')}</div>` : `<div class="htPlayRow">${action('htReturn', '委托', 'route')}${action('htGarage', r.win ? '进化改装' : '车库整备', 'gear')}${action(next ? 'htNext' : 'htRetry', next ? '下一列' : r.win ? '再战' : '免费重试', 'play', 'fGold')}</div>`}
    ${dutyBoard(b)}
    <details><summary>查看炮击贡献</summary>${scoreboard(f)}</details>
  </section>`
}
export function huntDialog(f, m) {
  switch (m.kind) {
    case 'htBoard':
      return ['钢铁追猎 · ' + beaten(f.s) + ' / 6', dossier(f, m)]
    case 'htGuide':
      return ['并轨作战手册', guide()]
    case 'htPause':
      return ['作战暂停 · ' + f.hunt.battle.rival.name, pausePanel(f)]
    case 'htEnd':
      return ['追猎战报', results(f)]
    case 'htRetreat':
      return [
        '结束本次追猎？',
        `<p class="fNote">本次未完成的委托不发奖励。已有物资、车厢、炮塔和乘客全部保留。退出后回到${f.hunt.intercept ? '原线路' : '追猎委托'}。</p><div class="htPlayRow">${action('close', '继续战斗', 'play', 'fGold')}${action('htReturn', '确认撤退', 'back')}</div>`,
      ]
  }
}

export const cameras = ['侧追', '车头', '俯瞰', '电影']
const gauge = (name, symbol, side) => `<div class="htGauge ht${side}">
  ${icon(symbol, 26)}<span><strong>${name}</strong><small id="ht${side}HP"></small><i><em></em><em></em></i></span>
</div>`
const meter = (
  p,
  own,
) => `<div class="htMark ${own ? 'htFriend' : ''}" data-label="${own ? 'p' + p.index : 'e' + p.id}" hidden>
  <b>${own ? '' : targetTypes[p.section][0]}</b><span><i></i></span></div>`
function quickTarget(e) {
  const [name, sym, tip] = targetTypes[e.section]
  return `<button class="htChip" data-f="htTarget" data-id="${e.id}" data-type="${e.section}" title="${tip}" aria-label="集火第 ${e.id} 节${name}">${icon(sym, 19)}
    <span>${name.slice(0, 2)}</span><i><em></em></i><small></small></button>`
}
const skill = (id, iconName, label, key) =>
  `<button data-f="htSkill" data-id="${id}" aria-label="${label}"><i>${icon(iconName, 25)}<em></em></i><span>${label}</span><kbd>${key}</kbd></button>`
export function cockpit(run) {
  const b = run.battle,
    d = b.rival,
    head = b.s.arena.owned.head,
    leg = run.f.battle.leg
  return `<div class="htStage" style="${paint(b.index)}">
    ${castBanner()}<div class="htSpace"></div><div class="htRejoin" hidden role="status"></div>
    <div class="fSceneInput" data-f="htAim"></div>
    <div class="htMarks">${b.parts.map((p) => meter(p, false)).join('')}${b.hull.map((p) => meter(p, true)).join('')}</div>
    <div class="htTop">
      ${huntButton('Retreat', 'back', '撤退', '', false, false, 'aria-label="撤退"')}
      ${gauge(heads[head].name, 'train', 'Ally')}
      <button data-f="htPause" id="htClock"><small>${run.rolling && leg ? `第${leg.serial + 1}程` : `威胁 ${b.level}`}</small><strong></strong></button>
      ${gauge(d.name, d.icon, 'Rival')}
      ${huntButton('Speed', 'speed', '1×', '', false, false, 'title="切换战斗倍速"')}${huntButton('Pause', 'pause', '暂停', '', false, false, 'aria-label="暂停"')}
    </div>
    <div class="htSignals">
      <div><span class="htCargo">${icon('chest', 16)}<b></b></span>${b.index === 5 ? '<strong class="htPhase"></strong>' : ''}</div>
      <div id="htMessage" role="status" hidden></div>
      <div class="htViews">${huntButton('Camera', 'photo', '侧追')}${cameraTools(false)}</div>
    </div>
    <div class="htBottom">
      <div class="htStatus">
        <button data-f="htUnlock">${icon('shot', 17)}<span></span></button>
        <div class="htVitals" aria-label="指定抢修车厢">${b.hull
          .map(
            (
              p,
              i,
            ) => `<button data-f="htCar" data-id="${i}" aria-label="选择${chassis[p.id].name}抢修" title="${chassis[p.id].name}">
          ${icon(chassis[p.id].icon, 15)}<span>${chassis[p.id].name.slice(0, 2)}</span><em></em></button>`,
          )
          .join('')}</div>
        ${huntButton('Assist', 'pilot', '自动')}
      </div>
      <div class="htTargetBar"><div class="htTargets">${b.parts.map(quickTarget).join('')}</div>
        <div class="htSkills" title="${types[head].name} · ${types[head].tip}">${supportButton()}${powerKey(head, 'htSkill')}${skill('pulse', 'pulse', '主炮', 'Q')}${skill('brace', 'shield', '屏障', 'W')}${skill('repair', 'gear', '抢修', 'E')}</div>
      </div>
    </div>
    <div class="htIntro" ${run.intro ? '' : 'hidden'}>
      <div><small>${run.rolling && leg ? `驶向${stations[leg.to].short} · 并轨拦截　/　威胁 ${b.level}` : d.subtitle}</small><h2>${d.name}</h2><p>${d.counter} · 保住物资车</p></div>
      ${huntButton('Skip', 'speed', '跳过')}
    </div>
  </div>`
}
function text(el, value) {
  if (el.textContent !== value) el.textContent = value
}
function progress(el, value) {
  const n = Math.round(Math.max(0, Math.min(100, value))) + '%'
  if (el.style.width !== n) el.style.width = n
}
function health(f, side, hp, max, shield) {
  const root = f.querySelector('.ht' + side)
  const meter = root.querySelector('small')
  const label =
    compact(Math.ceil(hp)) +
    ' / ' +
    compact(Math.round(max)) +
    (shield ? '  +' + compact(Math.ceil(shield)) : '')
  const mobile = innerWidth < 960
  if (mobile) meter.title = label
  const brief = (v) => (v >= 1e4 ? Number((v / 1e4).toFixed(1)) + '万' : Math.ceil(v))
  text(
    meter,
    mobile
      ? (innerWidth < 365 && shield ? Math.ceil(pct(hp, max)) + '%' : brief(hp)) +
          (shield ? ' +' + brief(shield) : ' / ' + brief(max))
      : label,
  )
  const [a, b] = root.querySelectorAll('em')
  progress(a, pct(hp, max))
  progress(b, pct(shield, max))
}
function selected(el, yes) {
  const v = String(yes)
  if (el.getAttribute('aria-pressed') !== v) el.setAttribute('aria-pressed', v)
}
export function instruments(run) {
  updateSupport(run.battle, run.intro > 0 || !!run.f.modal)
  const b = run.battle,
    root = run.f.main
  const get = (sel) => root.querySelector(sel)
  if (!get('.htStage')) return
  updateDrive(root, b, run.intro > 0 || !!run.f.modal)
  const mode = b.lock || b.enemies.find((p) => p.id === b.autoTarget && p.hp)
  health(root, 'Ally', b.hp, b.maxHp, b.shield + b.hull.reduce((n, c) => n + c.shield, 0))
  health(root, 'Rival', b.enemyHp, b.max, b.barrier)
  const time = Math.max(0, Math.ceil(b.limit - b.time))
  text(get('#htClock strong'), Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0'))
  get('#htClock').classList.toggle('danger', time < 10)
  text(get('.htCargo b'), b.cargo ? '保住物资车' : b.stolen ? '货箱被抢' : '货箱损毁')
  get('.htCargo').classList.toggle('lost', !b.cargo)
  if (b.index === 5)
    text(
      get('.htPhase'),
      ['', 'Ⅰ 盾阵', 'Ⅱ 突袭', 'Ⅲ 决战'][b.phase] +
        (b.barrier > 0 ? ' · 盾 ' + compact(Math.ceil(b.barrier)) : ''),
    )
  const alert = b.danger
  const msg = get('#htMessage')
  const countdown = alert ? Math.max(1, Math.ceil(alert.wait / b.pace / (alert.slow > 0 ? 0.65 : 1))) : 0
  const warning = alert
    ? `${{ railgun: '轨道炮', frost: '冻结', drive: '夺货' }[alert.section]} · ${countdown}秒 ${b.cool.pulse <= 0 ? '主炮打断' : alert.section === 'railgun' ? '开启屏障' : '集火打断'}`
    : ''
  const note = warning || (run.before > b.time ? run.message : '')
  if (note) text(msg, note)
  msg.hidden = !note || !!run.intro
  msg.classList.toggle('danger', !!warning)
  text(get('[data-f="htSpeed"] span'), run.speed + '×')
  text(get('[data-f="htCamera"] span'), cameras[run.camera])
  const bot = get('[data-f="htAssist"]')
  selected(bot, b.assist)
  text(bot.querySelector('span'), b.assist ? '自动技能' : '手动技能')
  const target = mode ? targetTypes[mode.section][0] : '索敌中'
  const ship = b.hull[b.repairTarget]
  text(
    get('[data-f="htUnlock"] span'),
    ship
      ? '待修 · ' + chassis[ship.id].name
      : (b.lock ? '集火 · ' : tactics[b.s.hunt.tactic][0] + ' · ') + target,
  )
  for (const p of b.parts) {
    const chip = run.chips[p.index],
      mark = run.labels.get('e' + p.id),
      active = p === mode
    chip.disabled = !p.hp
    selected(chip, active)
    chip.classList.toggle('danger', p.mark)
    chip.classList.toggle('plated', p.plate > 0)
    progress(chip.querySelector('em'), p.plate ? pct(p.plate, p.maxPlate) : pct(p.hp, p.max))
    text(chip.querySelector('small'), p.plate ? '甲' : p.mark ? '!' : p.hp ? '' : '×')
    if (!p.hp) continue
    mark.classList.toggle('target', active)
    mark.classList.toggle('danger', p.mark)
    mark.classList.toggle('plated', p.plate > 0)
    progress(mark.querySelector('i'), p.plate ? pct(p.plate, p.maxPlate) : pct(p.hp, p.max))
  }
  for (const p of b.hull) {
    const btn = run.cars[p.index],
      mark = run.labels.get('p' + p.index)
    selected(btn, p === ship)
    const n = pct(p.hp, p.max)
    for (const node of [btn, mark]) {
      node.classList.toggle('danger', n < 35)
      node.classList.toggle('iced', p.freeze > 0)
      node.classList.toggle('out', p.disabled)
    }
    text(mark.querySelector('b'), p.disabled ? '失能' : p.freeze ? '冻结' : p === ship ? '待修' : '')
    mark.classList.toggle('target', p === ship || p.disabled || p.freeze > 0)
    progress(mark.querySelector('i'), n)
    progress(btn.querySelector('em'), n)
  }
  for (const button of run.skills) {
    const id = button.dataset.id,
      left = b.cool[id]
    button.disabled = left > 0 || (id === 'repair' && !b.worst())
    button.classList.toggle('on', id === 'brace' && !!b.brace)
    text(button.querySelector('em'), left > 0 ? String(Math.ceil(left)) : '')
  }
}
