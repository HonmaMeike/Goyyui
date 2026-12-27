import { allowedGuns, gunCar } from './loadout.js'
import { upgradeMarkup, upgradeLink } from './quickUpgradeUI.js'
import { pictureSettings } from './graphics.js'
import { rigDialog } from './fleetRigUI.js'
import { fieldAdvice, couplerGuide } from './cataclysm/briefing.js'
import { autoOptions, effectOptions } from './cataclysm/preferences.js'
import { settingsEntry, supplyDialog } from './fleetSupplyUI.js'
import { activePlacement } from './gameRewards.js'
import { offerFor } from './fleetSupply.js'
import { gearDialog } from './fleetGearUI.js'
import { partCost, slotLevel, gearTickets, supplyXP } from './fleetGear.js'
import { carName } from './equipmentArt.js'
import { icon } from './icons.js'
import {
  ranks,
  experience,
  rankOf,
  ceiling,
  upgradeRank,
  gunRank,
  workshops,
  designList,
  storyCredit,
} from './fleetProgress.js'
import { stats } from './fleetState.js'
import { audio } from './audio.js'
import { portrait, shortButton, profile, tile, talentCard } from './fleetCards.js'
import { passengers, byGrade } from './fleetCast.js'
import { letters } from './fleetLetters.js'
import { errands, tripOf, errandPay } from './fleetState.js'
import {
  aims,
  gunAppearance,
  starPerks,
  starBonus,
  weapons,
  grades,
  compact,
  chassis,
  exchangeCost,
  lineIndex,
  tint,
} from './fleetCatalog.js'
import {
  carPrice,
  slotPrice,
  units,
  posts,
  countCrew,
  goalState,
  goals,
  specialty,
  efficiency,
  capacity,
  bundles,
  charges,
  packReward,
  canPay,
  lineCounts,
  postAt,
  dutyOf,
  drawChances,
  carOf,
  bought,
} from './fleetState.js'
import { mapView, formationView, detailPlan, writePlan } from './fleetMap.js'
import { doctrines, pairPlan } from './fleetFormations.js'
import { combinations, readyPair } from './fleetCombos.js'
import { pilotPanel, awayCard, pilotSummary } from './fleetPilotUI.js'
import { chapterBoard } from './fleetChronicle.js'
import { episodes, readyStory } from './fleetEpisodes.js'
import {
  action,
  currency,
  code,
  infoRow,
  numberLabel,
  labelCar,
  labelGun,
  money,
  pairList,
  slotPanel,
  carIndex,
} from './fleetPanels.js'
const slotLabel = (t) => chassis[t.car].name + ' · ' + (t.slot < 0 ? t.name : t.slot + 1 + ' 号炮')
function face(id) {
  return id === null ? `<span class="fEmpty">${icon('plus')}</span>` : portrait(id)
}
const titleRow = (a, b) => `<div class="fHeading fH3"><span>${a}</span><small>${b}</small></div>`
const actions = (...a) => `<div class="fActions">${a.join('')}</div>`
const notice = (t) => `<p class="fNote">${t}</p>`
function traction(s, { car, target, index }) {
  const engine = s.cars[0],
    current = carOf(s, car),
    cost = carPrice(engine, target - engine.lv)
  const slot = index !== undefined
  const lv = slot ? slotLevel(s, car, index) : current.lv
  const more = slot
    ? `${index + 1} 号炮位升至 Lv.${target} 另需 ${compact(slotPrice(lv, target - lv))} 铆币。`
    : `${chassis[car].name} 升至 ★${target} 另需 ${partCost(lv, target - lv)} 张同名卡。`
  const enough = s.coins >= cost
  return `<div class="fPowerQuote">
    <div>${icon('train', 24)}<b>${heads[s.arena.owned.head].name}</b><span>Lv.${engine.lv} → Lv.${target}</span></div>
    <div>${icon(chassis[car].icon, 24)}<b>${slot ? index + 1 + ' 号炮位' : chassis[car].name}</b><span>${slot ? 'Lv.' : '★'}${lv} · 保持不变</span></div>
  </div>
  ${notice(`这次只升级车头，牵引上限将提高到 Lv.${target}。${more}`)}
  ${titleRow('车头升级费用', currency('coins', cost))}
  ${notice(enough ? '升级后剩余 ' + compact(s.coins - cost) + ' 铆币。' : '还差 ' + compact(cost - s.coins) + ' 铆币，可领取巡航收益。')}
  ${actions(action('back', '返回', 'back'), action('raiseEngine', '车头升至 Lv.' + target, 'train', 'fGold', '', !enough))}`
}
function engineering(s) {
  const rank = rankOf(s),
    xp = experience(s),
    next = ranks[rank + 1]
  return `<div class="fRankInfo"><strong>工程 ${ranks[rank].name} · ${xp} 经验</strong>
  <span>${next ? '距下一阶段还差 ' + (next.xp - xp) : '全部工程阶段已解锁'}</span>
  <div><i style="width:${next ? (100 * xp) / next.xp : 100}%"></i></div></div>
  ${notice(`车头 Lv.${s.cars[0].lv}。车厢星级与炮位等级不能超过车头。工程阶段决定可抽取的装备、车头等级与装备星级上限。`)}
  ${notice('追猎每档首胜 +8。巡航首通 +5，重打获胜 +1，离线值守同样累计。领取五程护送任务 +35，重逢车票和急援任务各 +10。工程经验不会被消耗。')}
  <div class="fRankPath">${ranks
    .map(
      (r, i) => `<div class="${rank === i ? 'current' : rank > i ? 'done' : ''}">
  <i>${i <= rank ? icon('check', 19) : icon('lock', 17)}</i>
  <span><b>工程 ${r.name} <small>${i ? r.xp + ' 经验' : '初始开放'}</small></b>${r.unlock}
    ${i === 3 ? '' : `<small>车头 Lv.${r.car} · 车厢 ★${r.car} · 炮塔 ★${r.gun}</small>`}</span></div>`,
    )
    .join('')}</div>
  ${actions(action('goals', '领取任务', 'journal'), action('close', '知道了', 'check', 'fGold'))}`
}
function comboCards(s, car) {
  return (
    couplerGuide(s, car) +
    notice('两节战斗车相邻，至少一节达到 6 星，指定炮塔各有炮手即可联动。同组效果不叠加。') +
    `<div class="fComboCards">${combinations
      .map((pair, index) => {
        const active = readyPair(car, pair, s.cars)
        const missing = [pair.source, pair.gun].find((gun) => !s.lab[gun])
        const plan = pairPlan(s, car.id, index)
        let button,
          detail = ''
        if (active) button = `<strong>${icon('check', 16)} 已联动</strong>`
        else if (!plan && !missing) button = '<small>需相邻、★6 与炮手</small>'
        else if (missing) {
          const rank = gunRank(missing)
          if (rankOf(s) < rank) button = action('engineering', '工程 ' + ranks[rank].name, 'lock', 'fSmall')
          else
            button = action(
              'gearGo',
              '定向 ' + weapons[missing].name.slice(-2),
              'ticket',
              'fSmall',
              code(missing) + ' data-pool="gun"',
            )
        } else if (!plan) button = action('toCrew', '缺少炮手', 'user', 'fSmall')
        else {
          detail =
            '<div class="fComboPlan">' +
            plan.slots
              .map(({ key, n }) => {
                const b = plan.cars.find((c) => c.id === key).mounts[n]
                return `<span>${chassis[key].name} ${n + 1} 号 · ${passengers[b.op].name}</span>`
              })
              .join('') +
            '</div>'
          button = action('fitPair', '免费换装', 'gear', 'fSmall fMint', code(index))
        }
        return `<article data-ready="${active}"><div class="fRow"><b>${pair.name}</b>${button}</div>
      <div class="fDuo">${labelGun(pair.source)} ＋ ${labelGun(pair.gun)}</div>
      <p>${chassis[gunCar(pair.source)].name} + ${chassis[gunCar(pair.gun)].name} · ${pair.when}，伤害 +${pair.boost}%。</p>${detail}</article>`
      })
      .join('')}</div>` +
    notice('换装仅调整上面列出的炮位，保留原炮手，缺人时从待命乘客中选。换完可在车库撤销。')
  )
}
function refitPanel(s, { item, kind }) {
  const car = kind === 'car'
  const lv = car ? carOf(s, item).lv : s.lab[item]
  const active = car ? s.engineering.refits[item] : s.engineering.mods[item]
  const choices = car
    ? allowedGuns(item).length
      ? workshops
      : workshops.map((w, i) =>
          i === 1 ? { ...w, name: '增效', desc: '本车工作效果提高 25%，不额外增加炮位。' } : w,
        )
    : designList(item).map(([name, desc], i) => ({ name, desc, icon: i === 2 ? 'shot' : weapons[item].icon }))
  const title = car ? carName(s, item) : weapons[item].name
  const prefix = car && item === 'engine' ? 'Lv.' : '★'
  return `<div class="rhRefit"><strong>${title} · ${prefix}${lv}</strong>
    <b>${lv < 3 ? prefix + '3 可选' : '随时免费切换'}</b>
    <span>${car ? '本节生效，切换编组保留改装。' : '同型炮塔共享专精，更换炮手或编组后保留。'}</span></div>
    <div class="fSpecs">${choices
      .map((choice, i) => {
        let metric = ''
        if (car) {
          const engineering = { ...s.engineering, refits: { ...s.engineering.refits, [item]: i } }
          const { dps, hp } = stats({ ...s, engineering })
          metric = `<small>全列基础秒伤 ${compact(dps)} · 耐久 ${compact(hp)}</small>`
        }
        return `<button data-f="specialize" data-id="${i}" aria-pressed="${i === active}" ${i === active || lv < 3 ? 'disabled' : ''}>
      ${icon(choice.icon, 25)}<span><b>${choice.name}</b>${choice.desc}${metric}</span>${i === active ? icon('check', 21) : lv < 3 ? icon('lock', 19) : icon('arrow', 18)}</button>`
      })
      .join('')}</div>
    ${actions(action('back', lv < 3 ? '返回整备' : '返回', 'back'))}`
}
function gunStars(s, id) {
  const stars = s.lab[id],
    need = partCost(stars),
    count = s.gear.gun.parts[id]
  const mod = s.engineering.mods[id],
    data = code(id) + ' data-pool="gun"'
  const raise =
    stars >= ceiling(s, 'gun', stars)
      ? action('engineering', '工程 ' + ranks[upgradeRank('gun', stars + 1)].name, 'lock', 'fCap fSmall')
      : count >= need
        ? action('gearRise', '升至 ★' + (stars + 1), 'star', 'fGold fSmall', data)
        : ''
  return `<div class="geGunStats"><b>${gunAppearance(stars)} · ★${stars}</b> <span>同名卡 ${compact(count)} / ${need}</span>
  ${raise}${upgradeLink('gun', '一键升星', id)}${action('gearGo', '定向补给', 'ticket', 'fSmall', data)}</div>
  ${notice(`每星基础伤害 +11%。★2、5、8 各强化一次 · ${starPerks[id]}（已生效 ${starBonus(stars)} 次）。`)}
  ${action('tune', stars < 3 ? '★3 可选炮塔专精' : mod ? '专精 · ' + designList(id)[mod][0] + '　更换' : '选择炮塔专精', stars < 3 ? 'lock' : 'gear', 'fRefit ' + (stars >= 3 && !mod ? 'fReady' : ''), code(id))}`
}
function gunList(s, { car, index }) {
  const c = carOf(s, car),
    slot = c.mounts[index],
    chosen = slot.gun
  const t = postAt(s, car, index)
  const base = stats(s).dps
  const estimate = (gun) => {
    if (gun === chosen) return `<small>当前全列 ${compact(Math.round(base))} / 秒</small>`
    const mounts = c.mounts.map((m, i) => (i === index ? { ...m, gun } : m))
    const draft = { ...s, cars: s.cars.map((a) => (a === c ? { ...c, mounts } : a)) }
    const dps = stats(draft).dps
    const diff = Math.round(dps) - Math.round(base)
    return `<small class="rigDelta" data-gain="${Math.sign(diff)}">全列 ${compact(Math.round(dps))} / 秒（${diff > 0 ? '+' : ''}${compact(diff)}）</small>`
  }
  const top = chosen
    ? `<div class="fGunNow">
 <div class="fRow">${labelGun(chosen)}
 ${action('removeGun', '卸下', '', 'fSmall fGhost', '', posts(s).filter((a) => a.gun).length === 1)}</div>
 ${notice(weapons[chosen].text)}
 <div class="fRow">${action('pick', t.person === null ? '分配炮手' : `${passengers[t.person].name} · ${efficiency(s, t)}%`, 'user', 'fSmall', code(index))}
 <label>索敌 <select id="fAim" aria-label="索敌策略">${Object.entries(aims)
   .map(([v, n]) => `<option value="${v}" ${slot.aim === v ? 'selected' : ''}>${n}</option>`)
   .join('')}</select></label></div>
 ${gunStars(s, chosen)}
 </div>`
    : ''
  return `${titleRow(chassis[car].name + ' · ' + (index + 1) + ' 号位', currency('coins', s.coins))}
 ${slotPanel(s, car, index, true)}${top}${notice('每升 1 级，炮位伤害加成提高 7%。换炮保留等级和炮手，卸下让炮手休息。已获得的炮塔可在对应车型复用。下方按当前炮手和装配对比全列基础秒伤，未计入溅射、克制和联动。')}
 <div class="fGunGrid">${allowedGuns(car)
   .map((id) => {
     const w = weapons[id],
       owned = s.lab[id],
       equipped = id === chosen,
       locked = !owned && rankOf(s) < gunRank(id)
     return `<button data-f="${locked ? 'engineering' : owned ? 'install' : 'gearGo'}" data-pool="gun" ${code(id)} aria-pressed="${equipped}" style="--hue:${tint(w.paint)}" ${equipped ? 'disabled' : ''}>
  <span>${icon(w.icon, 23)} <b>${w.name}</b></span>
  <small>${w.text}</small>
  ${owned ? estimate(id) : ''}
  <span>${owned ? '★' + owned : locked ? '未入池' : '未获得'}<strong>${equipped ? '已安装' : owned ? '免费安装' : locked ? '工程 ' + ranks[gunRank(id)].name + ' 开放' : '定向补给'}</strong></span></button>`
   })
   .join('')}</div>`
}
function picker(s, m) {
  const to = postAt(s, m.car, m.index)
  const workers = new Map(
    posts(s)
      .filter((t) => t.person !== null)
      .map((t) => [t.person, t]),
  )
  const ids = passengers
    .filter(
      (p) => s.copies[p.id] && p.id !== to.person && !tripOf(s, p.id) && (!m.free || !workers.has(p.id)),
    )
    .sort(
      (a, b) =>
        Number(workers.has(a.id)) - Number(workers.has(b.id)) ||
        efficiency(s, to, b.id) - efficiency(s, to, a.id),
    )
  const name = to.person === null ? '当前空岗' : passengers[to.person].name + ' · ' + efficiency(s, to) + '%'
  return `${titleRow(labelCar(m.car), to.name)}
 <div class="fListItem">${face(to.person)}<span><b>${name}</b><small>岗位效能 · ${to.gun ? '炮塔伤害' : chassis[m.car].trait}</small></span>${to.person === null ? '' : action('rest', '休息', 'back', 'fSmall')}</div>
 <div class="fRow fSort"><small>待命优先 · 同组按效能排序</small>
 ${action('free', m.free ? '显示全部' : '只看待命', '', 'fSmall')}</div>
 <div class="fList">${
   ids
     .map((p) => {
       const duty = workers.get(p.id),
         match = specialty(p, to)
       return `<button class="fListItem" data-f="assign" data-id="${p.id}">
    ${portrait(p.id)}<span><b>${p.name} ${match ? ' · 专长' : ''}</b><small>${duty ? slotLabel(duty) : '待命 · ' + p.job}</small>${s.mail.includes(p.id) ? `<small>★ ${p.talent}</small>` : ''}</span>
    <strong>${efficiency(s, to, p.id)}%</strong><em>${duty ? '调岗' : '上岗'}</em></button>`
     })
     .join('') || '<p class="fNothing">暂无可用乘客，去招募更多伙伴吧。</p>'
 }</div>
  ${actions(action('toDraw', '招募乘客', 'ticket', 'fGhost'))}`
}
function choosePost(s, id) {
  const p = passengers[id],
    duty = dutyOf(s, id)
  return `${titleRow(p.name, p.job + ' · ' + p.talent)}
 ${notice('每人只可负责一处。两个在岗成员换位，待命成员接替工作后原乘客休息。')}
 <div class="fList">${s.cars
   .map((c) => {
     return (
       `<p>${labelCar(c.id)}</p>` +
       posts(s)
         .filter((t) => t.car === c.id)
         .map(
           (
             t,
           ) => `<button class="fListItem" data-f="moveTo" data-car="${t.car}" data-id="${t.slot}" ${t.person === id ? 'disabled' : ''}>
   ${face(t.person)}<span><b>${t.name}</b><small>${t.person === null ? '空岗' : passengers[t.person].name} · ${efficiency(s, t)}%</small></span>
   <strong>${efficiency(s, t, id)}%</strong><em>${t.person === id ? '当前' : duty && t.person !== null ? '换岗' : '上岗'}</em></button>`,
         )
         .join('')
     )
   })
   .join('')}</div>`
}
function profilePanel(s, id) {
  const p = passengers[id],
    t = dutyOf(s, id),
    away = tripOf(s, id)
  const base = memberBonus(s, id, false)
  return `${s.copies[id] ? homeLine(s, id) : ''}
  ${profile(p, s.copies[id], lineCounts(s)[lineIndex(id)], s.mail.includes(id), { base, special: memberBonus(s, id, true) - base, quick: quickMind(s, id) })}
 ${t ? `<div class="fAssigned">${icon('check', 16)} ${slotLabel(t)} · 效能 ${efficiency(s, t)}% ${action('rest', '休息', '', 'fSmall')}</div>` : ''}
 ${!s.copies[id] ? notice(`尚未招募 · 已有 ${s.medals} 信章，也可以用信章直接邀请。`) : ''}
 ${s.mail.includes(id) ? `<button class="fReadLink" data-f="letter" ${code(id)}>${icon('journal', 17)} 来信《${letters[id][0]}》</button>` : ''}
 ${actions(
   shortButton('prev', 'back', '上一位'),
   shortButton('art', 'exportFile', '保存立绘'),
   away
     ? action('trips', '查看外勤', 'route', 'fMint')
     : s.copies[id]
       ? action('place', t ? '调整岗位' : '安排工作', 'user', 'fGold')
       : action('invite', '定向邀请 ' + currency('medals', exchangeCost(p)), '', 'fGold'),
   shortButton('next', 'arrow', '下一位'),
 )}`
}
function tasks(s, records) {
  return `${notice('任务奖励只领取一次。旧版的通关、重逢和急援纪录继续有效。')}
 <div class="fList">${goals
   .map((g) => ({ ...g, ...goalState(s, g, records) }))
   .sort((a, b) => Number(b.ready) - Number(a.ready) || Number(a.done) - Number(b.done))
   .map((g) => {
     const target = {
       rush: 'netMap',
       story: 'story',
       saved: 'story',
       dozen: 'toDraw',
       family: 'inviteBook',
       crew: 'toCrew',
       boss: 'routes',
       second: 'fitNext',
       engine: 'fitNext',
       branch: 'hangNext',
       full: 'hangNext',
       arsenal: 'hangNext',
       traverse: 'netMap',
       siding: 'netMap',
       letters: 'netMap',
       eclipse: 'netMap',
       rivals: 'htBoard',
       spoils: 'htBoard',
       ark: 'htBoard',
       unbroken: 'htBoard',
     }[g.id]
     return `<div class="fListItem fGoal"><span><b>${g.name}${storyCredit[g.id] ? ' · 工程 +' + storyCredit[g.id] : ''}</b><small>${g.desc} ${g.value}/${g.target}</small><span class="fRewards">${money(g.reward)}</span></span>
   ${g.done ? '<small>已领</small>' : g.ready ? action('goal', '领取', '', 'fGold fSmall', code(g.id)) : action(target, '前往', 'arrow', 'fSmall', code(g.id))}</div>`
   })
   .join('')}</div>`
}
import { heads, types, cruiseTips } from './arena/catalog.js'
import { rankOfHead } from './arena/league.js'
function report(s, b) {
  const id = s.arena.owned.head,
    rank = rankOfHead(s.arena.engines[id])
  let k = b.kit
  return `<div class="fNumbers">${infoRow('列车耐久', compact(k.hp))}${infoRow('预计秒伤', compact(k.dps))}${infoRow('巡航每分', currency('coins', k.perMin))}</div>
 <div class="fNumbers">${infoRow('装填速度', numberLabel(k.haste))}${infoRow('途中修复', k.regen.toFixed(1) + '/秒')}${infoRow('主炮伤害', compact(Math.round(k.pulse * (1 + 0.05 * rank))))}</div>
 <p class="fNote">${types[id].name} · 进阶 ${rank}　${cruiseTips[id]}。每次进阶提高 5% 铁路与并轨主炮伤害。</p>
 ${b.shield ? titleRow('当前护盾', compact(Math.ceil(b.shield))) : ''}
 ${notice('预计秒伤按单体基础伤害计算，未计入天赋、范围伤害、集火和克制效果。')}
 <div class="fList">${k.turrets
   .map(
     (t) => `<button class="fListItem" data-f="seeGun" data-car="${t.car}" data-id="${t.slot}">
 ${face(t.person)}<span><b>${t.name}</b><small>${chassis[t.car].name} · ${t.aux ? '工作岗 · ' : ''}${passengers[t.person]?.name || '机械托管'}</small>
 ${t.talents.length ? `<small>★ ${t.talents.map((id) => passengers[id].talent).join(' · ')}</small>` : ''}</span><strong>${compact(t.hit / t.cd)}/秒</strong>${icon('arrow', 18)}</button>`,
   )
   .join('')}</div>
 ${actions(action('pairs', '同乡加成', 'people'), action('toGarage', '车库整备', 'gear', 'fGold'))}`
}
function idle(s, m) {
  return `${m.report ? awayCard(m.report, true) : ''}<div class="fIdlePrize">${icon('chest', 53)}<small>可领取的巡航收益</small><span id="fIncome"></span>
 <b id="fElapsed"></b><span class="fBar"><i id="fStorage"></i></span></div>
 <div class="fNumbers">${infoRow('每分钟', '<span id="fRate"></span>')}${infoRow('下一张券', '<span id="fNextTicket"></span>')}</div>
 ${notice('在线与离线都能积攒，最多储存 ' + capacity / 3600000 + ' 小时。累计每小时获得 1 张招募券，提前领取会保留零头。升级前的收益按原速率结算。')}
 ${notice(s.pilot.on && s.pilot.offline ? '离线值守已开启。每 5 分钟结算 1 场，战斗与自动接站奖励直接到账。' : '离线时仅积攒巡航收益。开启智能值守和离线作战后，还能自动战斗。')}
 ${activePlacement('offline') && offerFor(s, 'offline') ? `<button class="spEntry" data-f="supply" data-id="offline">${icon('chest', 24)}<span><b>额外铆币 +${offerFor(s, 'offline').reward.coins}</b><small>可选视频奖励 · 可先领取免费收益</small></span>${icon('arrow', 18)}</button>` : ''}
 ${actions(action('pilot', s.pilot.away ? '值守战报' : '智能值守', 'pilot', '', code(s.pilot.away ? 'report' : 'tactics')), action('collect', '领取收益', 'chest', 'fGold'))}`
}
function instructions() {
  return `<div class="fHelp">${[
    [
      'train',
      '列车巡航',
      '列车自动迎战。点敌人集火，伤害提高 22%。点「战术」查看编组或打开值班牌，点牌子整备车厢。Q 发射主炮，E 紧急抢修。可以开双倍速或固定难度巡航。',
    ],
    [
      'route',
      '整备与行车',
      '站台点「出发」连续开车。点「到站停」在这一程结束后回站。车库、乘务、招募和商城会暂停沿途战斗。每次改装同时用于铁路、世界 BOSS 和竞技场。',
    ],
    [
      'shot',
      '钢铁追猎',
      '沿途遇敌可迎击或避让。在铁路图里也能追踪特定敌车。点敌车集火，Q 主炮打断，W 屏障减伤，E 抢修。战后带着当前耐久、主炮冷却和乘客支援状态回到原路。',
    ],
    [
      'formation',
      '编排与进化',
      '在车库拖动车厢或用箭头调位。击破 1、3、6 种敌车并达到对应炮塔星级，解锁三阶进化。保住物资车缴获组件。路线与组件留在炮位上，换炮保留。',
    ],
    [
      'orbit',
      '自由视角',
      '双指拖动、捏合缩放，点「视角」后可单指旋转。电脑右键拖动，滚轮缩放，Z 回正。按 H 换镜头，追猎中按 C。',
    ],
    [
      'route',
      '铁路图 · N',
      '在铁路图选下一站，天气和敌群随路线变化。难度可以随胜利提升，也能固定在熟悉的强度反复巡航。',
    ],
    [
      'formation',
      '编组与演练 · B',
      '用清群、防空或首领队一键换装。点配置保存当前列车，或免费试打比较。外勤保留原任务，撤回能恢复上次搭配。',
    ],
    [
      'cup',
      '车内生活 · 6',
      '去餐车、宿舍和工坊邀请伙伴。轮休期间原岗位效能不变。每位乘客在每个房间首次互动有礼物。',
    ],
    [
      'journal',
      '车站故事 · J',
      '序章发车就能读。其他章节要经过对应车站并收齐指定来信。完成两个结局可以收两件挂饰。抛缆可按 F 或开慢速。',
    ],
    [
      'gear',
      '抽装备',
      '招募里有车厢和炮塔两个补给池。工程每积累 8 点经验得 1 券，开局另有 10 券。每池首抽优先新品，选定后最多 5 抽必得。重复装备变成同名卡。',
    ],
    [
      'gear',
      '第一次升级',
      '车头升到 3 级，车厢才可用同名卡升到 3 星。选改装并免费补炮。工程 II、III 开放 6 级和 10 级炮位，工程 IV 后车头可无限升级。',
    ],
    [
      'cannon',
      '炮塔专精与试射',
      '同型炮塔共用星级，炮位等级留在原位。3 星可选专属弹药或狙击，免费切换。车库试射场可免费试用全部 16 种炮塔。',
    ],
    [
      'people',
      '给每一座炮找人',
      '工作岗强化车厢特性。基础托管只有 50% 伤害，派炮手可超过 100%。优先安排擅长该车或该炮的乘客。补齐空岗不会改动已有安排。',
    ],
    [
      'route',
      '待命乘客也能出发',
      '在乘务页打开外勤，选择委托和待命乘客。派同乡回家可多拿一半铆币。每位乘客首次完成委托都会寄回一封独家来信。',
    ],
    [
      'star',
      '天赋觉醒',
      '接到首封来信后，乘客的天赋会自动发动。工作岗照顾整节车厢，炮手只负责自己的炮塔。冷却从 4 秒随默契降到 3 秒，调岗保留冷却。',
    ],
    [
      'ticket',
      '招募与邀请',
      '心愿可选一位 SSR，抽到其他 SSR 后下次 SSR 必得心愿乘客。点乘务图鉴里的未招募乘客，可用信章定向邀请。',
    ],
    ['chest', '离线巡航', '在线与离线都能累计铆币和招募券。领取前最多积攒 12 小时，双倍速只影响战斗。'],
    [
      'pilot',
      '挂机值守 · I',
      '开启后可自动换队、释放技能和重试前线。整备页可另选自动升级、外勤与省电模式。战报保留上次离线记录和最近一次失利。',
    ],
    [
      'save',
      '自动存档',
      '列车、线路、车票和竞技共用列车存档。行驶中退出，下次从当前路段出发。已结算的并轨和电台交易不会重发。',
    ],
  ]
    .map(
      ([i, title, detail]) => `<article>${icon(i, 23)}<div><b>${title}</b><p>${detail}</p></div></article>`,
    )
    .join('')}</div>
 ${actions(action('toGarage', '去车库', 'gear', 'fGold'))}`
}
function settings(s, slot, issue, view) {
  const warn = issue || slot.message
  return `<div class="fSettings">
 <div>${action('help', '玩法说明', 'help')}${action('sound', audio.on ? '声音开' : '声音关', audio.on ? 'sound' : 'mute')}${document.fullscreenEnabled ? action('full', '全屏切换', 'full') : ''}</div>
 <div><button class="fBtn" data-ui="mix">${icon('note', 18)} 列车电台与音量</button></div>
 ${pictureSettings(view)}
 ${effectOptions(s)}
 ${titleRow('列车巡航 · 本机存档', slot.protected || slot.localOnly || slot.status === 'conflict' ? '仅暂存' : '自动保存')}
 <div class="fNumbers">${infoRow('已通关', s.best)}${infoRow('累计胜场', s.wins)}${infoRow('乘客', countCrew(s) + '/80')}</div>
 ${warn ? `<p class="fWarn">${warn}</p>` : notice('这里导出列车和行程。换设备时可从车站的行车日志导出完整备份，包含旧版回忆。')}
 <div>${action('export', '导出列车', 'exportFile')}${action('import', '导入列车', 'importFile', '', '', !slot.playable || slot.status === 'conflict')}</div>
 <div>${action('pilot', '智能值守 · ' + (s.pilot.on ? '已开启' : '已关闭'), 'pilot')}${action('pilot', '作战分析', 'journal', '', code('report'))}</div>
 ${titleRow('驾驶列车', '保留远征进度')}
 <div>${action('netMap', '铁路行程', 'route')}${action('htBoard', '指定敌车', 'shot')}</div>
 <div>${action('updates', '检查更新', 'exportFile')}${action('supply', '物资仓', 'chest', '', code('daily'))}</div>
 ${settingsEntry()}
 </div>${actions(action('home', '返回车站', 'home'), action('close', '返回列车', 'play', 'fGold'))}`
}
function wallet(s) {
  return `<div class="fList">${Object.entries(units)
    .map(
      ([k, label], i) => `<div class="fListItem">
 ${currency(k, '', 30)}<span><b>${label} ${compact(s[k])}</b><small>${
   [
     '战斗与巡航获得，用于升级车头和每个炮位。',
     '首通、任务和每日补给可得。可换装备补给券、礼包和招募券。',
     '每累计一小时巡航获得 1 张，也可在商城兑换。用于招募。',
     '通过招募、任务或铆币兑换获得，去图鉴直接邀请指定乘客。',
   ][i]
 }</small></span></div>`,
    )
    .join(
      '',
    )}<button class="fListItem" data-f="gearInfo">${icon('ticket', 30)}<span><b>补给券 ${compact(gearTickets(s))}</b><small>每 ${supplyXP} 点工程经验获得 1 张，用于抽取炮塔和车厢。点这里看概率。</small></span>${icon('arrow', 18)}</button></div>${actions(action('idle', '巡航收益', 'chest'), action('toMarket', '前往商城', 'shop', 'fGold'))}`
}
function rateTable(s) {
  const next = drawChances(s)
  const { wish, guaranteed } = s.engineering
  const share = guaranteed ? 1 : 0.5
  const odds = (group, i) =>
    i === 2 && wish !== null
      ? `${passengers[wish].name} ${next[i] * share}%，其他每位约 ${Number((((1 - share) * next[i]) / (group.length - 1)).toFixed(4))}%`
      : `下次每位 ${next[i] / group.length}%`
  return `<div class="fList">${byGrade
    .map(
      (group, i) => `<div class="fListItem" data-rank="${i}"><strong class="fTag">${grades[i]}</strong>
 <span><b>基础 ${[65, 30, 5][i]}% · ${group.length} 人</b><small>${odds(group, i)}</small></span><strong>下次 ${next[i]}%</strong></div>`,
    )
    .join('')}</div>
 <div class="fSpec"><b>双保底 · 单抽十连共享</b><span>连续 9 次未获 SR 或以上，下次 SR 95%、SSR 5%。连续 39 次未获 SSR，下次必得 SSR。获得对应稀有度即重新计数，十连按顺序逐次计算。</span></div>
 <div class="fSpec"><b>心愿 · ${wish === null ? '未设置' : passengers[wish].name}</b><span>未设置时同稀有度等概率。设置后，每次抽到 SSR 有 50% 概率为心愿乘客，其余 19 人平分另外 50%。未命中则下个 SSR 必得当前心愿，命中后重新按 50% 计算。改选保留保底。</span></div>
 <div class="fSpec"><b>乘客默契</b><span>首次招募获得 1 信章。重复 R / SR / SSR 分别获得 2 / 4 / 8 信章，默契 +1，强化岗位效能。默契达到 2、4、7、11、16 时分别缩短天赋冷却 0.2 秒。信章邀请不改变保底。</span></div>
 ${actions(action('history', '查看记录', 'journal'), action('inviteBook', '定向邀请', 'user', 'fGold'))}`
}
function history(s) {
  return `${titleRow('累计 ' + s.draws + ' 次', '最近 40 次')}
 <div class="fList">${
   s.log
     .map((a, i) => {
       const p = passengers[a.id]
       return `<button class="fListItem" data-rank="${p.rank}" data-f="person" ${code(a.id)}>${portrait(a.id)}
   <span><b>${p.name} · ${p.grade}</b><small>第 ${s.draws - i} 次 · ${a.first ? '新伙伴' : '提升默契'}</small></span>${currency('medals', a.medals)}</button>`
     })
     .join('') || '<p class="fNothing">还没有招募记录。</p>'
 }</div>`
}
function wishlist(s) {
  const { wish, guaranteed } = s.engineering
  const list = [...byGrade[2]].sort((a, b) => Number(!!s.copies[a.id]) - Number(!!s.copies[b.id]))
  return `<div class="fWishRules"><b>${wish === null ? '从 20 位 SSR 中选择一人' : '心愿乘客 · ' + passengers[wish].name}</b>
  <span>${guaranteed ? '下一个 SSR 必得心愿乘客，可改选，命中前不可取消。' : '抽到 SSR 时有 50% 概率遇见心愿乘客。若未遇见，下一个 SSR 必得。'}</span>
  <small>SSR 基础概率 5% · 选择免费，保底次数保留</small></div>
  <div class="fWishGrid">${list
    .map(
      (p) => `<button data-f="wish" ${code(p.id)} aria-pressed="${p.id === wish}">
    ${portrait(p.id)}<b>${p.name}</b><small>${weapons[p.gun].name}</small>
    ${p.id === wish ? icon('star', 21) : s.copies[p.id] ? icon('check', 16) : ''}</button>`,
    )
    .join('')}</div>
  ${actions(wish !== null && !guaranteed ? action('unwish', '取消心愿', 'reset') : '', action('close', '返回招募', 'back', 'fGold'))}`
}
function results(s, m) {
  const pending = m.drawn.length - m.seen.size
  return `<div class="rrWelcome"><b>站台检票</b><span>${m.drawn.length} 张车票 · 星火号</span></div><div class="fPicks ${m.drawn.length === 1 ? 'fOnly' : ''}">${m.drawn
    .map((item, i) => {
      const revealed = m.seen.has(i)
      return `<div class="fLetterCard ${revealed ? '' : 'wrapped'}" style="--order:${i}">
    ${tile(passengers[item.id], item.first ? '新伙伴' : '默契 +1')}
    ${
      revealed
        ? ''
        : `<button type="button" class="fTicketBack" data-f="reveal" ${code(i)} aria-label="揭晓第 ${i + 1} 位乘客">
      <small>星火号</small><span>${icon('train', 34)}</span><b>NO. ${String(i + 1).padStart(2, '0')}</b></button>`
    }
    </div>`
    })
    .join('')}</div>
  <div class="fRareWave" aria-live="polite">
    ${m.drawn
      .map((item, i) => {
        const p = passengers[item.id]
        if (p.rank !== 2) return ''
        return `<button type="button" data-f="person" ${code(p.id)} data-wave="${i}" ${m.seen.has(i) ? '' : 'hidden'}>
        ${portrait(p.id)}<span><b>SSR · ${p.name}\u3000${p.job}</b><small>${p.quote}</small></span>${icon('star', 23)}
      </button>`
      })
      .join('')}
  </div>
  <div class="fOpenTickets" ${pending ? '' : 'hidden'}>
    <span>轻点车票，逐张揭晓</span>${action('revealAll', `全部揭晓 · ${pending}`, 'ticket', 'fGold')}</div>
  <div class="fGatherResults" ${pending ? 'hidden' : ''}>
   <div class="fRow fEarned"><span>新乘客 ${m.drawn.filter((a) => a.first).length} · 信章 +${m.drawn.reduce((a, b) => a + b.medals, 0)}</span>${currency('tickets', s.tickets)}</div>
   ${actions(action('close', '收下', 'check'), action('toCrew', '去排班', 'people', 'fGold'))}</div>`
}
function offer(s, id) {
  const item = bundles.find((b) => b.id === id)
  return `<div class="fOfferInfo"><h2>${item.name}</h2><div class="fRewards">${money(item.reward)}</div></div>
 ${titleRow('需要消耗', money(item.cost))}${titleRow('当前持有', money(Object.fromEntries(Object.keys(item.cost).map((k) => [k, s[k]]))))}
 ${actions(action('close', '取消'), action('buy', canPay(s, item.cost) ? '确认兑换' : '余额不足', 'check', 'fGold', code(id), !canPay(s, item.cost) || bought(s, item)))}`
}
function tactics(f) {
  const { s, battle, showDuty } = f
  const command = (name, symbol, label, detail) =>
    `<button data-f="${name}">${icon(symbol, 22)}<span><b>${label}</b><small>${detail}</small></span>${icon('arrow', 16)}</button>`
  // The giant sight fills the quick controls on a phone. Keep the stop
  // order reachable here throughout a warning, with no time pressure.
  const stop = battle.ride && !f.hunt && f.page === 'fight'
  const parked = s.line.standby
  const route = stop
    ? `<div class="fRow"><p class="fNote">难度 ${battle.stage} · 战斗已暂停<br>${parked ? '本程结束后回站' : '连续行驶中'}</p>
        ${action('ride', parked ? '取消停车' : '到站停车', parked ? 'play' : 'train', '', code('park'))}</div>`
    : `<p class="fNote">难度 ${battle.stage} · 调整战术时战斗暂停</p>`
  return `${route}
   ${fieldAdvice(battle)}
   ${autoOptions(s)}
   <div class="battleCommands">
    ${command('formations', 'formation', '编组与演练', '切换整列装备，试打当前路程')}
    ${command('duty', 'people', showDuty ? '隐藏值班牌' : '显示值班牌', '点值班牌可直接改装对应车厢')}
    ${command('push', s.auto ? 'reset' : 'speed', s.auto ? '固定当前难度' : '胜利后提升难度', s.auto ? '沿线前行，逐步提升难度' : s.pilot.retryIn ? `当前再胜 ${s.pilot.retryIn} 场挑战前线` : '保持当前难度，照常沿铁路前行')}
    ${command('report', 'pulse', '查看全列属性', '炮塔、乘客天赋与伤害加成')}
   </div>
   ${actions(action('close', '返回巡航', 'back', 'fGold'))}`
}
import { finishedNotes, finishes } from './dormPlan.js'
import { journal, homeLine } from './companionUI.js'
import { memberBonus, quickMind } from './companions.js'
import { networkDialog, netTools } from './networkUI.js'
import { huntDialog } from './huntUI.js'
function board(f, m) {
  if (m.kind === 'rapid') return ['一键升级', upgradeMarkup(f.s, m)]
  if (m.kind.startsWith('cm')) return journal(f.s, m)
  if (m.kind.startsWith('net')) return networkDialog(f, m)
  if (m.kind.startsWith('ht')) return huntDialog(f, m)
  const { s, battle: b, host, slot } = f,
    p = passengers[m.id]
  switch (m.kind) {
    case 'supply':
    case 'privacy':
    case 'notice':
      return supplyDialog(f, m)
    case 'rigs':
    case 'order':
      return rigDialog(f, m)
    case 'gearEquip':
    case 'gearResults':
    case 'gearLog':
    case 'gearInfo':
      return gearDialog(f, m)
    case 'combos':
      return ['相邻联动 · ' + chassis[m.car].name, comboCards(s, carOf(s, m.car))]
    case 'carIndex':
      return ['车辆一览', carIndex(s, f.car)]
    case 'engineering':
      return ['工程手册', engineering(s)]
    case 'traction':
      return ['提升车头动力', traction(s, m)]
    case 'refit':
      return [m.kindKey === 'car' ? '车体改装' : '炮塔专精', refitPanel(s, { item: m.item, kind: m.kindKey })]
    case 'tactics':
      return ['战术指挥', tactics(f)]
    case 'route':
      return ['铁路难度', mapView(s, m, b)]
    case 'formations':
      return ['编组与演练', formationView(s, m)]
    case 'inspectPlan':
      return [doctrines[m.id]?.name || '切换前的编组', detailPlan(s, m.id)]
    case 'writePlan':
      return ['保存与重置', writePlan(s, m)]
    case 'report':
      return ['全列属性', report(s, b)]
    case 'idle':
      return ['巡航收益', idle(s, m)]
    case 'pilot':
      return ['智能值守', pilotPanel(s, m)]
    case 'goals':
      return ['远征任务', tasks(s, host.records)]
    case 'wallet':
      return ['货币一览', wallet(s)]
    case 'settings':
      return ['设置与存档', settings(s, slot, f.issue, f.view)]
    case 'help':
      return ['乘车手册', instructions()]
    case 'pairs':
      return ['同乡搭档', pairList(s)]
    case 'trips':
      return ['外勤委托', trips(s)]
    case 'mail':
      return ['乘客来信', mailbox(s)]
    case 'routeJob':
      return ['选择外勤乘客', travelers(s, m.id)]
    case 'letter':
      return ['乘客来信', letter(s, m)]
    case 'recall':
      return [
        '提前召回' + p.name + '？',
        notice('提前召回会放弃这次委托的进度和奖励，乘客立即回到待命状态。') +
          actions(action('back', '继续任务'), action('recallNow', '确认召回', 'back')),
      ]
    case 'gun':
      return ['炮塔工坊', gunList(s, m)]
    case 'pick':
      return ['安排乘客', picker(s, m)]
    case 'place':
      return ['选择岗位', choosePost(s, m.id)]
    case 'confirmMove': {
      const to = postAt(s, m.car, m.index),
        from = dutyOf(s, m.id)
      return [
        '确认调岗',
        `<div class="fListItem">${portrait(m.id)}<span><b>${p.name}</b><small>${from ? slotLabel(from) : '待命'} → ${slotLabel(to)}</small></span><strong>${efficiency(s, to, m.id)}%</strong></div>
     ${to.person === null ? '' : `<div class="fListItem">${portrait(to.person)}<span><b>${passengers[to.person].name}</b><small>${slotLabel(to)} → ${from ? slotLabel(from) : '待命'}</small></span>${from ? `<strong>${efficiency(s, from, to.person)}%</strong>` : ''}</div>`}
     ${actions(action('back', '取消'), action('confirmMove', '确认调岗', 'switch', 'fGold'))}`,
      ]
    }
    case 'person':
      return ['乘务档案', profilePanel(s, m.id)]
    case 'invite':
      return [
        '定向邀请',
        `<div class="fListItem">${portrait(m.id)}<span><b>${p.name} · ${p.grade}</b><small>${p.job} · ${p.line}</small></span></div>
    ${titleRow('已有信章', currency('medals', s.medals))}
    ${notice('直接获得这位乘客，不影响招募保底。')}
    ${actions(action('back', '取消'), action('join', '邀请 ' + currency('medals', exchangeCost(p)), '', 'fGold'))}`,
      ]
    case 'rates':
      return ['招募概率', rateTable(s)]
    case 'history':
      return ['招募记录', history(s)]
    case 'wishlist':
      return ['心愿乘客', wishlist(s)]
    case 'results':
      return ['到站欢迎礼', results(s, m)]
    case 'offer':
      return ['确认兑换', offer(s, m.id)]
    case 'charge':
      return [
        '模拟充值 · 不扣费',
        `<div class="fOfferInfo"><h2>试玩物资</h2>${money(packReward(m.id))}</div>
    ${notice('每档限领一次。星晶和装备补给券仅供本机试玩，无需输入账号或支付信息。')}
    ${actions(action('close', '取消'), action('simulate', '确认模拟领取', 'check', 'fMint'))}`,
      ]
    case 'receipt':
      return [
        '模拟已完成',
        `<div class="fOfferInfo"><h2>${money(packReward(charges.indexOf(s.lastPack)))}</h2>本机体验记录 #${s.orders} · 实付 0 元</div>
    ${titleRow('当前余额', currency('stars', s.stars))}${actions(action('close', '完成', 'check', 'fGold'))}`,
      ]
    case 'import':
      return [
        '导入列车存档？',
        `${notice(m.migrated && m.sourceFormat >= 9 ? `旧列车将按 8 节上限重编，超出部分待命。不兼容炮塔保留图纸，取消的炮位返还基础强化费用和组件，原乘客保留，覆盖本机当前列车。出发、世界首领与竞技场共用这列车。请先备份本机进度。` : m.sourceFormat === 8 ? '这是 0.9.0 荒原新生存档。导入会替换当前巡航，铁路路线、车队、物资和追猎战绩都会保留。手记从已有来信与小聚开始，宿舍恢复默认布置。请先备份本机进度。' : m.sourceFormat === 7 ? '这是 0.8.0 钢铁追猎存档。导入会替换当前巡航，保留车序、炮位、追猎战绩与物资，从中央车站开始探索铁路。请保留旧文件。' : m.sourceFormat === 6 ? '这是 0.7.3 沿线补给存档。导入会替换当前远征，保留物资、队伍和抽取记录。追猎档案从首次出击开始。请保留旧文件。' : m.sourceFormat === 5 ? '这是 0.7.2 星轨工坊存档。导入将保留车厢、炮塔星级、炮位强化、值守与招募保底。新增物资从零开始。请保留旧文件。' : m.migrated ? `这是 0.${m.sourceFormat + 3} 版的远征存档。导入会替换当前远征。车厢和炮塔原等级等额转为星级，车头保留等级。${m.sourceFormat < 3 ? '智能值守默认关闭。' : '保留值守设置和招募保底。'}请保留旧文件。` : '确认后会替换当前列车进度、手记、宿舍和自动设置。旧线回忆与急援分数保留。')}
   ${m.sourceFormat < 3 ? '' : notice(pilotSummary(m.data.pilot, m.data.tempest?.order))}
   ${titleRow('文件中的乘客', countCrew(m.data) + ' 位')}
   ${titleRow('机车等级', m.data.cars[0].lv)}${titleRow('最高通关', m.data.best)}
   ${titleRow('乘客来信', m.data.mail.length + ' 封 · 外勤 ' + m.data.trips.length + ' 人')}
   ${titleRow('同乘手记', '阅读 ' + m.data.home.crew.filter((r) => r?.story).length + ' 篇 · 珍藏 ' + finishedNotes(m.data) + ' 篇')}
   ${titleRow('宿舍', finishes[m.data.home.room.finish][0])}
   ${titleRow('车站故事', m.data.endings.filter(Boolean).length + ' 章 · 已存编组 ' + m.data.plans.filter(Boolean).length + ' 队')}
   ${actions(action('back', '取消'), action('accept', '确认导入', 'importFile', 'fGold'))}`,
      ]
    default:
      return chapterBoard(f, m)
  }
}
export function content(f, m) {
  const [title, body] = board(f, m)
  return `<div class="fDialogTop">${f.stack.length > 1 ? shortButton('back', 'back', '返回上页') : ''}<strong id="fTitle">${title}</strong>${netTools(m.kind)}${shortButton('close', 'close', '关闭')}</div>${body}<div class="fToast" role="status" hidden></div>`
}
function trips(s) {
  return `<div class="fRow"><b>已派出 ${s.trips.length} / 3</b>${action('mail', '来信 ' + s.mail.length + ' / 80', 'journal', 'fSmall')}</div>
 ${notice('只派待命乘客。首次完成外勤会收到私人来信并觉醒天赋。派回故乡多得 50% 铆币。离线也计时。')}
 <div class="fList">${s.trips
   .map((t) => {
     const p = passengers[t.id],
       route = errands[t.route]
     return `<div class="fListItem fTraveling" data-trip="${t.id}">${portrait(t.id)}
    <span><b>${p.name} · ${route.line}</b><small>${route.title}</small><span class="fRewards">${money(errandPay(t.route, t.id))}</span></span>
    <div><small></small>${action('recall', '召回', '', 'fSmall', code(t.id))}${action('return', '接站', '', 'fSmall fMint', code(t.id))}</div>
    </div>`
   })
   .join('')}</div>
 ${
   s.trips.length < 3
     ? `<div class="fList">${errands
         .map((r, i) => {
           if (s.trips.some((t) => t.route === i)) return ''
           return `<button class="fListItem" data-f="routeJob" data-id="${i}">${portrait(i * 8 + 6)}
    <span><b>${r.line} · ${r.title}</b><span class="fRewards">${money(r.reward)}</span></span>
    <strong>${r.minutes % 60 ? r.minutes + ' 分钟' : r.minutes / 60 + ' 小时'}</strong>${icon('arrow', 17)}</button>`
         })
         .join('')}</div>`
     : ''
 }`
}
function travelers(s, index) {
  const r = errands[index]
  const people = passengers
    .filter((p) => s.copies[p.id] && !dutyOf(s, p.id) && !tripOf(s, p.id))
    .sort(
      (a, b) =>
        Number(b.line === r.line) - Number(a.line === r.line) ||
        Number(s.mail.includes(a.id)) - Number(s.mail.includes(b.id)),
    )
  return `${titleRow(r.line + ' · ' + r.title, r.minutes + ' 分钟')}
 ${notice('选择一名待命乘客立即出发。时间到后接站即可获得奖励。')}
 <div class="fList">${
   people
     .map(
       (p) => `<button class="fListItem" data-f="sendTrip" ${code(p.id)}>${portrait(p.id)}
  <span><b>${p.name}${p.line === r.line ? ' · 回乡' : ''}</b><span class="fRewards">${money(errandPay(index, p.id))}</span></span>
  <strong>${s.mail.includes(p.id) ? '派出' : '首次来信'}</strong>${icon('arrow', 15)}</button>`,
     )
     .join('') || '<p class="fNothing">没有待命乘客。可以让在岗成员休息或招募新伙伴。</p>'
 }</div>
  ${actions(action('toCrew', '查看乘务', 'people'), action('toDraw', '招募', 'ticket', 'fGold'))}`
}
function mailbox(s) {
  return `${titleRow('车站邮局 · ' + s.mail.length + '/80', action('episodes', '车站故事', 'journal', 'fSmall'))}
 <div class="fList">${
   s.mail
     .map(
       (id) => `<button data-f="letter" class="fListItem" ${code(id)}>${portrait(id)}
 <span><b>${letters[id][0]}</b><small>${passengers[id].name} · ${passengers[id].line}</small></span>${icon('journal', 18)}</button>`,
     )
     .join('') || '<p class="fNothing">派一位待命乘客完成外勤，就能收到第一封信。</p>'
 }</div>
 ${actions(action('trips', '查看外勤', 'route', 'fGold'))}`
}
function letter(s, m) {
  const id = m.id,
    p = passengers[id],
    [title, body] = letters[id]
  const chapter = episodes.find((e) => e.needs.includes(id))
  return `${m.reward ? titleRow('外勤完成', money(m.reward)) : ''}<article class="fPostcard">
 <div>${portrait(id)}<div><small>寄给列车长 · ${p.line}</small><h2>${title}</h2></div>${icon('train', 36)}</div>
 <p>${body}</p><b>你的乘客 ${p.name}</b></article>
 ${talentCard(p, true, s.copies[id])}
 ${notice('在工作岗时可由本节任意炮塔触发。担任炮手时由自己的炮塔触发。')}
 ${m.reward ? actions(action('place', '安排' + p.name + '上岗', 'user', 'fMint')) : ''}
 ${chapter && !m.story ? actions(action('episodeDetail', chapter.title + ' · ' + (readyStory(s, chapter.id) ? '已解锁' : '查看故事'), 'journal', '', code(chapter.id))) : ''}
 ${actions(m.story ? action('back', '回到故事', 'journal', 'fGold') : action('close', '收好来信', 'journal', 'fGold'), action('trips', '外勤委托', 'route'))}`
}
