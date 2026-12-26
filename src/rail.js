import { supportButton, updateSupport, castFlash } from './supportUI.js'
import { callSupport } from './crewSupport.js'
import { View, PI, clamp, mix, rand, random, vec, ring, group, T } from './scene.js'
import { mountTrain, attachSupport, pointSupport, rescueCar } from './storyArt.js'
import { pointMain } from './arena/convoy.js'
import { types } from './arena/catalog.js'
import { cameraTools } from './trainCamera.js'
import { launch, landShots, supportImpact } from './ballistics.js'
import { bug, loot, depot, TILE } from './railArt.js'
import {
  $,
  text,
  show,
  setField,
  setAttr,
  meter,
  makeMark,
  makeAction,
  notice,
  harm,
  cooldown,
} from './ui.js'
import { icon } from './icons.js'
import { audio } from './audio.js'

import {
  routes,
  legs,
  upgrades,
  uniforms,
  crewNames,
  stationName,
  maxTier,
  initial,
  rewards,
  checkpoint,
  validSave,
  restoreState,
} from './railJourney.js'
import { Rush, storm, rushTrain } from './railRush.js'
import { Convoy } from './railConvoy.js'
import { radioPanel, radioControls } from './railRadio.js'
import { completeTeam } from './railRescue.js'
import { corridor, removeScenery, weather } from './railScenery.js'
import { titan, animateTitan, arcCoil, lightning } from './railTitan.js'
const kindHP = { bug: 37, brute: 96, fly: 28, queen: 1500, titan: 4950 }
const size = { bug: 0.74, brute: 1.12, fly: 0.76, queen: 2.05, titan: 3.45 }
const newEnemyPool = () => ({ bug: [], fly: [], brute: [], queen: [], titan: [] })
const crewEffect = (jobs, k) => jobs.filter((j) => j === k).length
export class Rail {
  id = 'rail'
  view = new View()
  cars = []
  roofMounts = new Map()
  enemies = []
  inFlight = []
  loot = []
  pool = newEnemyPool()
  shots = 0
  phase = 'stop'
  elapsed = 0
  scroll = 0
  velocity = 0
  turn = 0
  spawn = 0
  smoke = 0
  crateIn = 3
  shock = 0
  turbo = 0
  boost = 0
  step = 0
  auto = true
  locked = null
  enemyId = 0
  aiming = false
  cursor = null
  cameraDist = 1
  hudTimer = 0
  static validSave(data) {
    return validSave(data)
  }
  charge = 0
  arcs = 0
  interrupts = 0
  skyTimer = 0
  slotsOpen = false
  bossPan = 0
  constructor(host, save, rushMode = false, fleet = null) {
    this.rush = rushMode ? new Rush() : null
    this.host = host
    const loaded = save && validSave(save) ? save : undefined
    const s = (this.state = this.rush
      ? rushTrain()
      : loaded
        ? restoreState(loaded)
        : initial(Math.floor(rand(1, 900000))))
    this.station = depot(this.view.scene)
    if (this.rush) {
      this.cars = s.cars.map((type) => rescueCar(this.view.scene, type))
      this.support = this.cars.slice(2)
    } else {
      this.train = mountTrain(this, fleet)
    }
    const coach = this.cars[1].body
    const coil = this.rush ? coach : group(coach, 0, 0.02, -1.32)
    if (!this.rush) coil.scale.setScalar(0.76)
    this.coil = arcCoil(coil)
    this.makeHud()
    this.convoy = new Convoy(this)
    if (this.rush) {
      this.convoy.reset()
      this.updateJobs()
      this.depart()
    } else {
      this.stop(true, loaded?.supplies)
      this.deferredChoice = s.pending.length > 0
    }
  }
  get route() {
    const s = this.state
    return this.rush ? storm : routes[s.path[s.stage]]
  }
  get briefing() {
    const s = this.state
    return s.path[s.stage] ? this.route.dest : '选择岔路'
  }
  savePoint() {
    if (this.rush || this.victory !== undefined) return null
    const data = this.phase === 'stop' ? checkpoint(this.state, this.loot) : this.checkpoint
    if (!data) return null
    const s = data.state
    return {
      data,
      label: `第${s.stage + 1}程 · ${stationName(s)}`,
      detail: `${s.cars.length - 2} 门支援炮 · ${s.team} 名随行队员${s.escorts.length ? ' · ' + s.escorts.length + ' 人归队' : ''} · 车体 ${s.hp}/${s.maxHp}`,
    }
  }
  configure(key) {
    if (this.biome === key) return
    this.biome = key
    const v = this.view,
      m = this.rush ? storm : routes[key]
    this.tiles?.forEach(removeScenery)
    this.tiles = corridor(v.scene, key, this.state.seed)
    this.scroll = 0
    v.scene.background.set(m.mist)
    v.scene.fog.color.set(m.mist)
    v.scene.fog.density = 0.016
    v.key.position.set(-19, 25, -13)
    v.key.color.set(m.light)
    v.key.intensity = m.sun
    v.ambient.color.set(m.sky)
    v.ambient.groundColor.set(m.ground)
    v.ambient.intensity = m.ambient
  }
  makeHud() {
    const kit = this.train?.kit
    $('#hud').innerHTML = `
      <div class="healthbox railhp">
        <div class="portrait">${icon('train', 27)}</div>
        <div class="vitals"><div class="hpRow"><strong>车体</strong><span id="guardNum" hidden>${icon('shield', 13)}<b></b></span><b id="hpnum"></b></div><div class="meter"><i id="hpbar"></i></div></div>
        <div class="stores"><span title="${this.rush ? '倒计时' : '废铁'}">${icon(this.rush ? 'timer' : 'metal')}<b id="scrap"></b></span><span title="${this.rush ? '救援' : '幸存者'}">${icon(this.rush ? 'radio' : 'user')}<b id="crew"></b></span></div>
      </div>
      <button class="railRoute" data-act="route" aria-label="查看路线与改装"><div class="routeText"><span id="station"></span><b id="leg"></b></div>
        <div id="track"><i></i>${Array.from({ length: 6 }, (_, i) => `<b class="${[1, 3].includes(i) ? 'fork' : ''}"></b>`).join('')}</div>
      </button>
      <button id="crewBadge" data-act="crew" hidden aria-label="随行分工">
        <span>${icon('user', 16)} 随行分工 <kbd>C</kbd></span>
        <span id="crewStats"></span>
      </button>
      <button id="railBeacon" data-act="beacon" hidden>${icon('flame', 18)} <span>火种委托</span><kbd>R</kbd></button>
      ${radioControls()}
      <div id="raid" class="bossbar" hidden><span>荒原母巢</span><div class="meter"><i></i></div></div>
      <div id="railAlert" role="status" hidden></div>
      <div class="hintRail" id="objective"></div>
      ${
        kit
          ? `<div id="stationDock" class="railbar">
        <button data-ui="workshop" class="stationGarage" aria-label="进车库改装列车">${icon('gear', 20)}<span><b>车库 · Lv.${kit.level}</b><small>${kit.count} 节 · ${kit.turrets.length} 炮 · ${kit.staff} 人</small></span></button>
        <button data-ui="sail">${icon('train', 18)}去巡航</button>
        <button data-act="gather">${icon('chest', 18)}<b>收齐补给</b></button>
        <span class="stationReady" hidden>${icon('check', 17)}已收齐</span>
      </div>`
          : ''
      }
      <div class="railbar" id="shop">
        ${makeAction('gun', '1', 'cannon', '机炮支援', '14 废铁')}
        ${makeAction('ice', '2', 'ice', '霜冻支援', '12 废铁')}
        ${makeAction('up', '3', 'power', '强化主炮', '10 废铁')}
        ${makeAction('fix', '4', 'gear', '修复车体', '6 废铁')}
        ${makeAction('depart', '↵', 'speed', '发车')}
      </div>
      <div class="railbar" id="fight" hidden>
        ${kit ? supportButton(true) : ''}
        ${makeAction('turbo', 'W', 'speed', '提速')}
        ${makeAction('shock', 'Q', 'pulse', '震荡波')}
        ${makeAction('arc', 'E', 'power', '电弧炮', '0%')}
        ${makeAction('auto', 'A', 'shot', '自动开火')}
      </div>
      <div id="cross" hidden>${icon('shot', 36)}</div>
      ${cameraTools()}
      <div id="railPanel" hidden></div>`
    for (const [a, d] of Object.entries({
      gun: '自动单体攻击，每 0.68 秒开火',
      ice: '范围攻击并减速 54%',
      up: '本次旅程主炮增加 5 点伤害',
      fix: '恢复 32 点车体',
      auto: '切换主炮自动开火，点敌人锁定集火',
      shock: '震退全场敌人并造成伤害',
      turbo: '5 秒加速，甩开部分敌人',
      arc: '击退敌人可充能。充满后放电，可打断铁脊巨兽重击',
      route: '沿途路线、车厢与改装',
    }))
      $(`[data-act="${a}"]`).title = d
  }
  objective() {
    const s = this.state
    if (this.phase === 'stop') {
      if (this.slotsOpen === 'radio') return '车队电台'
      if (this.slotsOpen) return this.slotsOpen === 'crew' ? '点选岗位可自由换班' : '这里记录本局路线与改装'
      if (this.loot.length) return '收齐补给和幸存者，再用废铁强化本次旅程'
      if (!s.built && s.scrap >= 12) return '每站可加装一门支援炮 · 本次旅程有效'
      if (!this.route) return '前方道岔 · 发车前选择一条路线'
      if (s.stage === 4 && s.beacon) return '火种已装车 · 击败强化巨兽，点亮曙光城'
      return '整备完毕，发车前往' + this.briefing
    }
    if (this.victory !== undefined) return '抵达曙光城'
    if (this.convoy.call?.phase === 'aim')
      return '指针进入绿区时按 F 或点「抛缆」。暂停时救援倒计时也会停止。'
    if (this.rush) return '点敌人集火，绿区抛缆 · 物资箱可修车'
    if (this.boss?.windup > 0) return '打断重击 · 放电或集中射击'
    if (this.barrage) return '提速甩开落弹，或用震荡波拦截'
    if (this.boss)
      return this.boss.kind === 'queen' ? '击败母巢，击退蜂拥而至的虫群' : '击败铁脊巨兽，守住最后一段路'
    if (this.state.stage > 0) return this.route.brief
    return this.auto ? '主炮自动开火 · 点敌人集火，按住瞄准增伤' : '点敌人集火，或长按战场手动瞄准'
  }
  assignments() {
    const s = this.state
    return uniforms.map((_, i) => crewEffect(s.jobs, i))
  }
  updateJobs() {
    const [gun, repair, electric] = this.assignments()
    this.rpm = (1 + gun * 0.08) * (this.state.perks.includes('speed') ? 1.25 : 1)
    this.autoHeal = repair * 3
    this.generator = electric * 2
    $('#crewStats').innerHTML = uniforms
      .map(
        (u, i) =>
          `<strong style="color:${u.color}">${icon(u.icon, 15)}${[gun, repair, electric][i]}</strong>`,
      )
      .join('')
  }
  recruit(role) {
    const s = this.state
    if (s.team >= crewNames.length) return
    s.jobs.push(role)
    s.team++
    this.heal(6)
    this.updateJobs()
  }
  panel(name) {
    const s = this.state,
      crew = name === 'crew',
      title = crew ? '随行分工' : name === 'radio' ? '车队电台' : '行车记录'
    this.slotsOpen = name
    const el = $('#railPanel')
    const visible = !!name
    el.hidden = !visible
    $('#shop').inert = visible
    $('#stationDock').inert = visible
    $('#marks').inert = visible
    $('#crewBadge').inert = visible
    $('#railBeacon').inert = visible
    $('#radioBadge').inert = visible
    $('.railRoute').inert = visible
    if (!visible) {
      el.replaceChildren()
      this.refresh()
      return
    }
    const header = `<header><div><small>${stationName(s)} / 0${s.stage + 1}</small><h2>${title}</h2></div>
      <button data-act="closePanel" class="rpClose" aria-label="返回整备">${icon('close', 21)}</button></header>`
    let body
    if (name === 'radio') {
      body = radioPanel(s)
    } else if (crew) {
      body = `<p class="rpTip">随行队员仅在本次旅程工作。常驻乘客在车库排班。</p>
        <div class="rpRoles">${uniforms.map((u) => `<div style="color:${u.color}"><b>${icon(u.icon, 18)} ${u.name}</b><span>${u.desc}</span></div>`).join('')}</div>
        <div class="rpRoster">${s.jobs
          .map(
            (
              role,
              i,
            ) => `<div><span class="rpCrewName" style="color:${uniforms[role].color}"><kbd>${i + 1}</kbd> ${crewNames[i]}</span>
          ${uniforms.map((u, j) => `<button aria-label="${crewNames[i]}担任${u.name}" data-act="job-${i}-${j}" aria-pressed="${role === j}" style="--role:${u.color}">${role === j ? icon('check', 14) : ''}${u.name}</button>`).join('')}</div>`,
          )
          .join('')}</div>
        <div class="rpSummary"><span>射速 +${8 * crewEffect(s.jobs, 0)}%</span><span>每 6 秒 +${this.autoHeal} 车体</span><span>每秒 +${this.generator}% 电量</span></div>`
    } else {
      const parts = s.perks.map((id) => upgrades.find((u) => u.id === id))
      if (s.stage > 1)
        parts.push({
          name: s.path[1] === 'lake' ? '冰湖增援' : '烈焰弹',
          desc: routes[s.path[1]].reward,
          icon: routes[s.path[1]].icon,
        })
      if (s.stage > 3)
        parts.push({
          name: s.path[3] === 'wind' ? '余电回收' : '苔甲',
          desc: routes[s.path[3]].reward,
          icon: routes[s.path[3]].icon,
        })
      body = `<div class="rpPath">${legs
        .map((choices, i) => {
          const id = s.path[i],
            label = id ? routes[id].dest : choices.map((c) => routes[c].title).join(' / ')
          return `<div class="${i < s.stage ? 'done' : i === s.stage ? 'now' : ''}"><span>${i < s.stage ? icon('check', 14) : i + 1}</span><b>${label}</b><small>${i < s.stage ? '已抵达' : i === s.stage ? '下一站' : choices.length === 2 ? '岔路' : '待通行'}</small></div>`
        })
        .join('')}</div>
      <p class="rpStatus">随车 · ${this.train.kit.count} 节车厢 · ${this.train.kit.turrets.length} 门炮 · ${this.train.kit.staff} 人值班</p>
      <p class="rpTip">车库改装和排班在主线与巡航间共用。主线每程获得 ${this.train.kit.armor} 点装甲，随车炮塔基础秒伤约 ${this.train.kit.dps.toFixed(1)}，随升级逐渐接近 54。</p>
      <p class="rpStatus">本次旅程 · 主炮 Lv.${s.level + 1} · 机炮 ${s.cars.filter((c) => c === 'gun').length} · 霜冻 ${s.cars.filter((c) => c === 'ice').length}</p>
      ${parts.length ? `<div class="rpMods">${parts.map((p) => `<div><b>${icon(p.icon, 15)} ${p.name}</b><span>${p.desc}</span></div>`).join('')}</div>` : '<p class="rpTip">每到一座中途车站可免费选择一项改装。</p>'}
      ${legs[s.stage].length === 2 ? '<button data-act="chooseRoute" class="rpBranch">选择岔路</button>' : ''}`
    }
    el.innerHTML = `<button data-act="closePanel" class="rpBackdrop" tabindex="-1" aria-label="收起"></button>
      <section role="dialog" aria-label="${title}" class="rpSheet" data-act="ignore">
       ${header}${body}<button class="rpDone" data-act="closePanel">返回整备 ${icon('arrow', 16)}</button>
      </section>`
  }
  assign(i, job) {
    const s = this.state
    if (!Number.isInteger(i) || i < 0 || i >= s.team || !uniforms[job]) return
    s.jobs[i] = job
    this.updateJobs()
    audio.fx('ding')
    this.panel('crew')
  }
  // Opening a modal is deferred on reload until the host has registered this scene.
  openUpgrade() {
    const s = this.state,
      items = s.pending.map((id) => upgrades.find((o) => o.id === id))
    const prev = routes[s.path[s.stage - 1]]
    const tag =
      '抵达' + stationName(s) + (prev.reward ? ' · ' + prev.reward.replace('。', '') : ' · 免费改装')
    this.host.choose(tag, '选择一项改装', items, (i) => {
      const item = items[i]
      s.perks.push(item.id)
      s.pending = []
      if (item.id === 'wall') {
        s.maxHp += 45
        this.heal(60)
      }
      this.updateJobs()
      this.refresh()
      notice(item.name + '已安装' + (this.repairAtStop ? ' · 抵站修复 ' + this.repairAtStop : ''))
    })
  }
  fork(depart) {
    const s = this.state,
      choices = legs[s.stage]
    if (choices.length !== 2) return
    const options = choices.map((k) => {
      const r = routes[k]
      return {
        name: r.title + (s.path[s.stage] === k ? ' · 已选' : ''),
        icon: r.icon,
        desc: r.brief.split('，')[0] + '。' + r.reward,
      }
    })
    this.host.choose(
      '第' + (s.stage + 1) + '程 · 抵站后领取奖励',
      depart ? '选择路线并发车' : '选择路线',
      options,
      (i) => {
        s.path[s.stage] = choices[i]
        this.refresh()
        if (depart) this.depart()
        else notice('已选 ' + this.route.title + ' · 发车后生效')
      },
    )
  }
  stop(first = false, supplies) {
    const s = this.state
    this.phase = 'stop'
    this.locked = null
    this.convoy.reset()
    this.station.visible = true
    this.elapsed = this.turn = 0
    this.boost = this.turbo = this.shock = 0
    this.cancelBarrage()
    this.release()
    this.velocity = 0
    this.configure(s.path[s.stage - 1] || 'rust')
    this.clearLoot()
    this.updateJobs()
    if (supplies) {
      for (const { kind, value, slot } of supplies) this.addLoot(kind, 0, 0, value, slot)
    } else {
      const r = random(s.seed + s.stage * 3791)
      this.addLoot('box', -5, 4.45, 6 + Math.floor(r(0, 5)))
      this.addLoot('box', 6.9, -5.5, 5 + Math.floor(r(0, 5)))
      this.addLoot('help', 5.2, 3.52, 1)
    }
    show('#shop', true)
    show('#fight', false)
    show('#cross', false)
    show('#railAlert', false)
    if (!first) {
      this.repairAtStop = Math.min(s.maxHp - s.hp, s.team * 6)
      this.heal(this.repairAtStop)
      const previous = s.path[s.stage - 1]
      if (previous === 'marsh') {
        s.maxHp += 55
        this.heal(55)
      }
      if (previous === 'lake') this.recruit(2)
      s.pending = rewards(s, random(s.seed + s.stage * 7331))
      audio.fx('level')
      this.openUpgrade()
    }
    this.refresh()
  }
  addLoot(kind, x, z, value, slot = this.loot.length) {
    const isHelp = kind === 'help',
      model = loot(this.view.scene, isHelp)
    model.position.set(x, 0.05, z)
    const item = { kind, x, z, value, model, slot, id: 'loot' + this.step++ }
    item.el = makeMark(
      `${icon(isHelp ? 'user' : 'chest', 17)}${isHelp ? '救援' : this.phase === 'run' ? (this.rush ? '补给' : '+' + value) : '搜刮'}`,
      'reward ' + (isHelp ? 'rescue' : '') + (this.phase === 'run' ? ' railCrate' : ' stationMark'),
      item.id,
    )
    this.loot.push(item)
  }
  removeLoot(item) {
    item.el.remove()
    item.model.removeFromParent()
    item.model.traverse((m) => m.geometry?.dispose())
    this.loot.splice(this.loot.indexOf(item), 1)
  }
  clearLoot() {
    while (this.loot.length) this.removeLoot(this.loot[0])
  }
  collect(item) {
    if (!item) return
    const isHelp = item.kind === 'help',
      s = this.state
    if (isHelp) this.recruit(s.team % 3)
    else if (this.rush) {
      this.rush.collect()
      this.heal(8)
    } else s.scrap += item.value
    this.view.number(
      item.x,
      1.9,
      item.z,
      isHelp ? '乘员 +1' : this.rush ? '补给 +30 分' : '废铁 +' + item.value,
      isHelp ? '#a4ffdb' : '#ffe28b',
      true,
    )
    this.view.burst(item.x, 1, item.z, isHelp ? 0x91ffca : 0xffeb6c, 16, 0.8)
    this.removeLoot(item)
    audio.fx('ding')
    if (isHelp)
      notice(crewNames[s.team - 1] + '加入' + uniforms[s.jobs.at(-1)].name + '组 · 点随行分工可换岗')
    this.refresh()
  }
  heal(n) {
    const s = this.state
    s.hp = Math.min(s.maxHp, s.hp + n)
  }
  beacon() {
    const s = this.state
    if (s.stage !== 4) return
    if (s.beacon) {
      s.scrap += 36
      delete s.beacon
      audio.fx('ding')
      notice('已卸下火种 · 退还 36 废铁')
      this.refresh()
      return
    }
    if (s.scrap < 36) return notice('重燃火种还需 ' + (36 - s.scrap) + ' 废铁')
    this.host.choose(
      '曙光城 · 可选挑战',
      '护送火种？',
      [
        {
          name: '护送火种 · 36 废铁',
          icon: 'flame',
          desc: '强化巨兽会加快重击。护送成功可点亮全城，发车前可退。',
        },
        { name: '按原计划突围', icon: 'train', desc: '保留废铁，正常难度前往曙光城。' },
      ],
      (i) => {
        if (i !== 0) return
        s.scrap -= 36
        s.beacon = true
        audio.fx('level')
        this.refresh()
        notice('火种已装车 · 危险升级')
      },
    )
  }
  shop(name) {
    const s = this.state
    if (name === 'depart') {
      if (!this.route) this.fork(true)
      else this.depart()
      return
    }
    const build = name === 'gun' || name === 'ice'
    if (build && s.built) return notice('本站已加装支援炮')
    if (name === 'fix' && s.hp >= s.maxHp) return notice('车体完好')
    if (name === 'up' && s.level >= maxTier) return notice('主炮已升至满级')
    const price = { gun: 14, ice: 12, up: 10, fix: 6 }[name]
    if (!price) return
    if (price > s.scrap) return notice('还差 ' + (price - s.scrap) + ' 废铁')
    s.scrap -= price
    if (build) {
      s.built = true
      s.cars.push(name)
      this.support.push(attachSupport(this.cars, name, this.support.length))
      notice(name === 'gun' ? '机炮就绪 · 自动追击近敌' : '霜冻炮就绪 · 范围减速')
    } else if (name === 'up') {
      s.level++
      notice('主炮 Lv.' + (1 + s.level) + ' · 单发伤害 +5')
    } else if (name === 'fix') {
      const old = s.hp
      this.heal(32)
      notice('车体修复 +' + (s.hp - old))
    }
    audio.fx('load')
    this.refresh()
  }
  depart() {
    const s = this.state
    if (s.pending.length || !this.route || this.phase !== 'stop') return
    if (!this.rush) this.checkpoint = checkpoint(s, this.loot)
    this.clearLoot()
    this.phase = 'run'
    this.inFlight.length = 0
    this.view.ordnance.clear()
    this.train?.depart()
    this.convoy.depart()
    this.configure(s.path[s.stage])
    this.rng = random(s.seed + 13337 * s.stage)
    this.spawn = 0.42
    this.turn = 0
    this.crateIn = 4
    this.nextStrike = this.route.first
    this.charge = 35 + (s.perks.includes('arc') ? 25 : 0)
    this.arcHint = false
    this.healTimer = 6
    this.bossOut = false
    this.boss = null
    this.elapsed = 0
    this.station.position.x = 0
    this.velocity = 0.25
    this.release()
    show('#shop', false)
    show('#fight', true)
    audio.fx('go')
    notice(this.rush ? '急援开始 · 坚持 60 秒' : this.route.title + ' · ' + this.route.dest, 2200)
    this.refresh()
  }
  refresh() {
    const s = this.state,
      stop = this.phase === 'stop'
    const f = this.route ? clamp(this.elapsed / this.route.length, 0, 1) : 0
    text('#scrap', this.rush ? Math.ceil(Math.max(0, storm.length - this.elapsed)) + 's' : s.scrap)
    if (this.train) updateSupport(this.train, this.phase !== 'run')
    text('#crew', this.rush ? s.escorts.length : s.team)
    text('#hpnum', Math.max(0, s.hp) + ' / ' + s.maxHp)
    meter('#hpbar', s.hp / s.maxHp)
    $('.railhp').classList.toggle('critical', s.hp / s.maxHp < 0.32)
    show('#crewBadge', stop && s.team > 0)
    show('#railBeacon', stop && s.stage === 4)
    this.convoy.refresh(stop)
    show('#stationDock', stop)
    if (stop && s.stage === 4) {
      text('#railBeacon span', s.beacon ? '卸下火种 +36' : '火种委托 · 36')
      $('#railBeacon').classList.toggle('loaded', !!s.beacon)
    }
    if (this.rush) {
      text('#station', this.rush.score(s) + ' 分')
      const next = this.convoy.next
      text(
        '#leg',
        next
          ? '信号 ' + Math.max(0, Math.ceil(next.at - this.elapsed)) + 's'
          : '归队 ' + s.escorts.length + '/3',
      )
      $('#scrap').classList.toggle('lastTen', storm.length - this.elapsed <= 10)
    } else {
      text('#station', stop ? stationName(s) : s.beacon ? '火种 · 曙光城' : '驶往 ' + this.briefing)
      text('#leg', stop ? `主线 ${s.stage + 1}/5 ›` : Math.floor(f * 100) + '%')
    }
    $('.railRoute').classList.toggle('readOnly', !stop)
    setField($('.railRoute'), 'tabIndex', stop ? 0 : -1)
    const t = this.rush ? f : (s.stage + f) / legs.length
    meter('#track i', t)
    document
      .querySelectorAll('#track b')
      .forEach((el, i) => el.classList.toggle('reached', i <= t * legs.length + 0.00001))
    if (stop) {
      show('[data-act="gather"]', this.loot.length > 0)
      show('.stationReady', this.loot.length === 0)
      text('[data-act="gather"] b', '收齐补给 ×' + this.loot.length)
      for (const id of ['gun', 'ice']) {
        const b = $(`[data-act="${id}"]`)
        setField(b, 'disabled', s.built)
        const price = (id === 'gun' ? 14 : 12) + ' 废铁'
        const status = s.cars.at(-1) === id ? '已加装' : '本站已满'
        setField(b.querySelector('small'), 'textContent', s.built ? status : price)
      }
      setField($('[data-act="up"]'), 'disabled', s.level >= maxTier)
      text('[data-act="up"] small', s.level === maxTier ? '已满级' : '10 废铁')
      setField($('[data-act="fix"]'), 'disabled', s.hp >= s.maxHp)
      text('[data-act="depart"] b', this.route ? '发车' : '选路')
      text('[data-act="up"] b', s.level ? '主炮 Lv.' + (s.level + 1) : '强化主炮')
    }
    text('#objective', this.objective())
    show('#objective', stop || this.elapsed < (this.rush ? 3 : 6))
    show('#raid', !!this.boss)
    if (this.boss) {
      const boss = this.boss
      meter('#raid i', boss.hp / boss.max)
      text(
        '#raid span',
        (boss.kind === 'queen' ? '荒原母巢' : s.beacon ? '铁脊巨兽 · 狂暴' : '铁脊巨兽') +
          (boss.stun > 0 ? ' · 瘫痪' : ''),
      )
      $('#raid').classList.toggle('weak', boss.stun > 0)
    }
    const windup = this.boss?.windup
    show('#railAlert', windup > 0)
    if (windup > 0) {
      text(
        '#railAlert',
        `重击 ${windup.toFixed(1)}s · ${this.charge >= 100 ? '放电或' : ''}集火红心 ${this.boss.direct}/4`,
      )
    }
    if (!stop) {
      const arc = $('[data-act="arc"]'),
        charged = this.charge >= 100
      arc.classList.toggle('charged', charged)
      text('[data-act="arc"] small', charged ? '就绪' : Math.floor(this.charge) + '%')
      arc.style.setProperty('--volt', this.charge + '%')
      cooldown('shock', this.shock, s.perks.includes('battery') ? 5 : 9)
      cooldown('turbo', this.turbo, 13)
      const auto = $('[data-act="auto"]')
      auto.classList.toggle('active', this.auto)
      setAttr(auto, 'aria-pressed', String(this.auto))
      setAttr(auto, 'aria-label', this.auto ? '主炮自动开火，点击切换为手动' : '主炮手动开火，点击切换为自动')
      text('[data-act="auto"] b', this.auto ? '自动开火' : '手动开火')
      $('[data-act="turbo"]').classList.toggle('active', this.boost > 0)
    }
  }
  castSupport(data) {
    castFlash(this.view, data)
  }
  key(k) {
    if (this.slotsOpen) {
      if (k === 'KeyC' || k === 'KeyM' || k === 'KeyV' || k === 'Enter') this.panel(false)
      else if (this.slotsOpen === 'crew' && /^Digit[1-6]$/.test(k)) {
        const i = Number(k.slice(-1)) - 1
        if (i < this.state.team) this.assign(i, (this.state.jobs[i] + 1) % 3)
      }
      return
    }
    const act =
      this.phase === 'stop'
        ? {
            KeyF: 'salvage',
            Digit1: 'gun',
            Digit2: 'ice',
            Digit3: 'up',
            Digit4: 'fix',
            Enter: 'depart',
            KeyC: 'crew',
            KeyM: 'route',
            KeyV: 'radio',
            KeyR: 'beacon',
          }[k]
        : {
            KeyG: 'callCrew',
            KeyQ: 'shock',
            KeyW: 'turbo',
            KeyE: 'arc',
            KeyF: 'cable',
            Space: 'fire',
            KeyA: 'auto',
          }[k]
    if (act) this.action(act, true)
  }
  action(name, on) {
    if (this.victory !== undefined || this.phase === 'over') return
    if (!on) return
    if (this.slotsOpen) {
      if (name === 'closePanel') this.panel(false)
      if (name === 'chooseRoute') {
        this.panel(false)
        this.fork(false)
      }
      if (name.startsWith('job-')) {
        const [, i, job] = name.split('-')
        this.assign(Number(i), Number(job))
      }
      return
    }
    if (this.state.pending.length) return
    if (name.startsWith('loot')) return this.collect(this.loot.find((i) => i.id === name))
    if (this.phase === 'stop') {
      if (name === 'gather') {
        for (const item of [...this.loot]) this.collect(item)
        return
      }
      if (name === 'salvage') return this.collect(this.loot[0])
      if (name === 'crew') {
        if (!this.state.team) return notice('先救援幸存者，再安排岗位')
        return this.panel('crew')
      }
      if (name === 'route') return this.panel('path')
      if (name === 'radio') return this.panel('radio')
      if (name === 'beacon') return this.beacon()
      return this.shop(name)
    }
    if (name === 'arc') return this.discharge()
    if (name === 'cable') return this.convoy.latch()
    if (name === 'auto') {
      this.auto = !this.auto
      if (!this.auto) this.locked = null
      this.refresh()
      return notice(
        this.auto ? '主炮自动开火 · 点击敌人集火' : '主炮手动 · 点敌人锁定，随车炮塔仍会开火',
        1450,
      )
    }
    if (name === 'callCrew' && this.train && this.phase === 'run') {
      callSupport(this.train)
      return this.refresh()
    }
    if (name === 'fire') this.manual()
    if ((name === 'shock' || name === 'turbo') && this[name] > 0)
      return notice((name === 'shock' ? '震荡波' : '提速') + '还需 ' + Math.ceil(this[name]) + ' 秒', 800)
    if (name === 'turbo' && this.turbo <= 0) {
      this.turbo = 13
      this.boost = 5
      this.cancelBarrage()
      if (this.state.perks.includes('fuel')) this.heal(16)
      this.view.kick(0.09)
      audio.fx('go')
      notice('加速行驶 · 5 秒', 1000)
    }
    if (name === 'shock' && this.shock <= 0) {
      const v = this.view,
        up = this.state.perks.includes('battery')
      this.shock = up ? 5 : 9
      this.cancelBarrage()
      audio.fx('pulse')
      v.kick(0.16)
      v.wave(0, 0.38, 0, 0x95ffff, 21, 0.61, 0.093)
      v.wave(0, 0.39, 0, 0xe8ffff, 20, 0.78, 0.015)
      for (const e of [...this.enemies]) {
        if (e.kind !== 'titan') e.z += Math.sign(e.z) * (e === this.boss ? 0.8 : 3.7)
        e.slow = 1.8
        this.hit(e, up ? 89 : 44, true)
      }
    }
  }
  gain(n) {
    this.charge = Math.min(100, this.charge + n)
    if (this.charge >= 100 && !this.arcHint) {
      this.arcHint = true
      audio.fx('ding')
      if (!this.boss && !this.barrage && this.arcs === 0)
        notice(
          matchMedia('(pointer:coarse)').matches ? '电弧炮已满 · 点击放电' : '电弧炮已满 · 点击放电或按 E',
          1750,
        )
    }
  }
  discharge() {
    if (this.charge < 100) return notice('击退敌人、安排电工可加速充能', 1200)
    if (!this.enemies.length) return notice('等待目标靠近', 900)
    const v = this.view,
      s = this.state
    this.charge = s.path[3] === 'wind' && s.stage === 4 ? 30 : 0
    this.arcs++
    this.arcHint = false
    const o = this.cars[1].body.position
    const origin = vec(o.x, 4.43, o.z)
    v.kick(0.17)
    audio.fx('storm')
    v.wave(o.x, 0.42, o.z, 0x67efff, 17, 0.49, 0.12)
    v.wave(o.x, 0.34, o.z, 0xffffff, 11, 0.38, 0.065)
    const mult = s.perks.includes('arc') ? 1.5 : 1
    const focus = this.boss || this.enemies[0]
    const target = vec(focus.x, focus.y, focus.z)
    lightning(v, origin, target)
    lightning(v, vec(focus.x + 1.28, 14, focus.z), target, 0xa9caff)
    for (const e of [...this.enemies]) {
      if (e !== focus) v.streak(origin, vec(e.x, e.y, e.z), 0x69d9fb, 0.089, 0.21)
      e.slow = 2.2
      if (e.kind === 'titan' && e.windup > 0) this.cancelHeavy(e)
      this.hit(e, Math.round((e === this.boss ? 335 : 83) * mult), true)
    }
    this.refresh()
  }
  pointer(state, e) {
    if (this.victory !== undefined || this.slotsOpen || this.state.pending.length) return
    if (this.phase === 'stop') {
      if (state === 'start') {
        const obj = this.closestLoot(e.clientX, e.clientY, 57)
        if (obj) this.collect(obj)
      }
      return
    }
    if (state === 'start' && e.button === 2) {
      this.action('shock', true)
      return
    }
    if (state === 'start' && this.aiming) return
    if (state !== 'start' && state !== 'hover' && e.pointerId !== this.aimPointer) return
    if (state === 'hover' && this.aiming) return
    if (
      state === 'hover' &&
      (e.target.closest('button,[data-act],[data-ui]') ||
        Math.min(e.clientX, e.clientY, this.view.w - e.clientX, this.view.h - e.clientY) < 18)
    ) {
      this.cursor = null
      return
    }
    if (state === 'end') {
      this.release()
      return
    }
    this.cursor = { x: e.clientX, y: e.clientY }
    if (state === 'hover') return
    if (state === 'start') {
      const crate = this.closestLoot(e.clientX, e.clientY, 38)
      if (crate && !this.onCore()) return this.collect(crate)
      this.aiming = true
      this.aimPointer = e.pointerId
    }
    if (this.aiming) {
      this.locked = this.pickTarget()
      if (state === 'start') this.manual()
    }
  }
  release() {
    this.aiming = false
    this.aimPointer = null
    this.cursor = null
  }
  pickTarget() {
    if (this.onCore()) return this.boss
    let best = Infinity,
      pick = null
    for (const e of this.enemies) {
      const p = this.view.project(e.x, e.y, e.z)
      const d = Math.hypot(p.x - this.cursor.x, p.y - this.cursor.y)
      if (d < Math.min(best, 32 + size[e.kind] * 13)) {
        pick = e
        best = d
      }
    }
    return pick
  }
  closestLoot(x, y, rad) {
    return this.loot.find((o) => {
      if (o.el.hidden) return false
      const p = this.view.project(o.x, 1, o.z)
      return Math.hypot(p.x - x, p.y - y) < rad
    })
  }
  target(car) {
    let best = Infinity,
      pick = null
    for (const e of this.enemies) {
      if (e.hp <= 0) continue
      const d = Math.hypot(e.x - car.body.position.x, e.z) + (e.incoming >= e.hp ? 1000 : 0)
      if (Math.abs(e.z) > (car.type === 'loco' ? 12.5 : 8.48)) continue
      if (d < best) {
        best = d
        pick = e
      }
    }
    return pick
  }
  onCore() {
    if (!this.cursor || !(this.boss?.windup > 0)) return false
    const p = this.boss.corePoint
    return p && Math.hypot(this.cursor.x - p.x, this.cursor.y - p.y) < clamp(this.view.h * 0.105, 42, 88)
  }
  manual() {
    const car = this.cars[0]
    if (car.t > 0) return
    if (this.aiming && this.onCore()) return this.fire(car, this.boss, true)
    if (this.aiming && this.cursor) {
      const c = this.cursor,
        loot = this.closestLoot(c.x, c.y, 46)
      if (loot) return this.collect(loot)
    }
    const target = this.locked || (!this.aiming && this.target(car))
    if (target) this.fire(car, target, true)
    else if (this.aiming && this.cursor) {
      const b = this.view.ground(this.cursor.x, this.cursor.y, 0.24)
      if (!b) return
      car.t = 0.24
      this.view.ordnance.fire('cannon', pointMain(car.main, b), [b], types[car.main.index].beam)
      this.soundMain(car)
    }
  }
  soundMain(car) {
    car.lastShot = this.view.clock
    audio.cannon('launch', car.main.index, { level: 0.641, gap: 0.222 })
  }
  fire(car, e, primary = false) {
    const s = this.state,
      v = this.view,
      ice = car.type === 'ice'
    const manual = primary && this.aiming
    const forge = s.path[1] === 'forge' && s.stage > 1
    const base = primary ? (13 + s.level * 5 + (forge ? 7 : 0)) * (manual ? 1.32 : 1) : ice ? 8 : 13
    const brittle = !ice && e.slow > 0 && s.perks.includes('cryo')
    const dmg = Math.ceil(base * (s.perks.includes('split') ? 1.25 : 1) * (brittle ? 1.6 : 1))
    car.t = (primary ? 0.24 : ice ? 0.99 : 0.68) / this.rpm
    const b = e.kind === 'titan' ? e.model.core.getWorldPosition(vec()) : vec(e.x, e.y, e.z)
    const color = ice ? 0x7affff : primary ? (forge ? 0xff5525 : types[car.main.index].beam) : 0xff902a
    const from = primary ? pointMain(car.main, b) : pointSupport(car.mount, b, v.clock)
    const gun = ice ? 'frost' : primary ? 'cannon' : 'burst'
    const core = manual && e.kind === 'titan' && this.onCore()
    launch(this, { gun, manual, core }, [{ e, power: dmg }])
    v.ordnance.fire(gun, from, [e.kind === 'titan' ? b : e], color)
    if (primary) {
      this.soundMain(car)
      v.kick(0.038)
      this.shots++
    } else {
      const pan = clamp(from.clone().project(v.camera).x * 0.57, -0.67, 0.67)
      audio.fx('gun-' + gun, { pan, level: 0.78 })
    }
  }
  hit(e, damage, special) {
    if (e.hp <= 0) return
    if (e.kind === 'titan') damage = Math.ceil(damage * (e.stun > 0 ? 1.35 : 0.84))
    e.hp -= damage
    e.ouch = 0.14
    const v = this.view
    v.number(e.x, e.y + 0.51, e.z, damage, special ? '#ffea84' : '#fff')
    if (e.hp > 0) return
    this.state.kills++
    this.gain(4)
    if (!this.rush && this.state.kills % 3 === 0) this.state.scrap++
    const boss = e === this.boss
    if (boss) {
      this.boss = null
      audio.fx('boom')
      notice(e.kind === 'queen' ? '荒原母巢已击败' : '铁脊巨兽已击败 · 驶向曙光城')
    }
    v.burst(e.x, e.y, e.z, 0xff7022, boss ? 74 : 18, boss ? 2.3 : 1)
    v.wave(e.x, 0.2, e.z, 0xffb141, boss ? 4 : 1.35, 0.36)
    this.recycle(e)
  }
  recycle(e) {
    if (e === this.locked) this.locked = null
    e.el.remove()
    e.focus?.remove()
    e.model.root.visible = false
    this.pool[e.kind].push(e.model)
    this.enemies.splice(this.enemies.indexOf(e), 1)
  }
  spawnEnemy(kind) {
    const s = this.state,
      r = this.rng
    const model =
      this.pool[kind].pop() || (kind === 'titan' ? titan(this.view.scene) : bug(this.view.scene, kind))
    model.root.visible = true
    model.root.scale.setScalar(kind === 'titan' ? 1 : size[kind])
    const hp =
      kind === 'titan' && s.beacon
        ? 7600
        : kindHP[kind] + (['queen', 'titan'].includes(kind) ? 0 : s.stage * 6)
    const x = r(-this.span - 0.4, this.span + 2),
      side = r() > 0.48 ? -1 : 1
    const el = makeMark('<i></i>', 'enemyhp')
    const e = {
      id: ++this.enemyId,
      age: 0,
      side: kind === 'queen' || kind === 'titan' ? -1 : side,
      wait: 0,
      exposed: 0,
      embers: [],
      model,
      el,
      kind,
      x,
      z: (side === 1 ? 11 : 16) * side,
      attack: 0.6,
      ouch: 0,
      slow: 0,
      hp,
      max: hp,
      y: 0.9,
      target: Math.floor(r(0, this.cars.length)),
      t: r(0, 5),
      speed:
        r(0.85, 1.16) * (kind === 'brute' ? 1.81 : kind === 'fly' ? 4.3 : kind === 'queen' ? 1.82 : 2.74),
    }
    if (kind === 'queen') {
      this.boss = e
      e.x = 2
      e.z = -14
      e.brood = 0
    }
    if (kind === 'titan') {
      this.boss = e
      e.x = -1
      e.z = -12
      e.t = 0
      e.y = 3.1
      e.puff = 0
      e.attack = 3.4
      e.windup = e.stun = 0
      e.chargeIn = 4.8
      e.direct = 0
      e.focus = makeMark('', 'titanTarget')
    }
    this.enemies.push(e)
    return e
  }
  damage(amount, x, shake, sound) {
    const afterArmor = this.train ? this.train.absorb(amount) : amount
    if (afterArmor < amount) this.view.number(x, 3.8, 0, '装甲 −' + (amount - afterArmor), '#a3efff')
    const lost = this.convoy.absorb(afterArmor, x)
    if (!lost) return
    this.state.hp -= lost
    audio.fx(sound)
    harm()
    this.view.kick(shake)
    this.view.number(x, 3.8, 0, '−' + lost, '#ff8265', true)
  }
  hurt(e) {
    const v = this.view
    const car = this.cars[e.target].body.position
    const h = { bug: 4, fly: 3, brute: 9, queen: 14, titan: 9 }[e.kind]
    this.damage(h, car.x, 0.119, 'impact')
    v.streak(vec(e.x, e.y, e.z), vec(car.x, 1.5, 0), 0xff452b, 0.096, 0.16)
    v.burst(car.x, 2, 0, 0xff6220, 12, 0.86)
  }
  cancelHeavy(e) {
    e.direct = 0
    e.windup = 0
    e.chargeIn = this.state.beacon ? 5.3 : 8.33
    e.stun = 2.6
    this.interrupts++
    audio.fx('boom')
    this.view.kick(0.17)
    this.view.wave(e.x, 0.32, e.z, 0x88ffff, 6, 0.5)
    this.view.burst(e.x, 2, e.z, 0x8dffff, 28, 1.84)
    notice('重击中断 · 巨兽短暂瘫痪', 1350)
  }
  titanAI(e, dt) {
    const v = this.view,
      s = this.state
    e.t += dt
    e.z = mix(e.z, -6.85 + Math.sin(e.t * 0.76) * 0.52, dt * 2)
    e.x = Math.sin(e.t * 0.52) * Math.min(4.7, this.span)
    e.y = 3.03
    e.puff -= dt
    e.ouch = Math.max(0, e.ouch - dt)
    e.stun = Math.max(0, e.stun - dt)
    if (e.stun) return
    if (e.windup > 0) {
      e.windup -= dt
      if (e.windup > 0) return
      e.windup = 0
      e.chargeIn = s.beacon ? 5.12 : 7.41
      const car = this.cars[e.target].body.position
      const strike = s.perks.includes('guard') ? 23 : 46
      this.damage(strike, car.x, 0.43, 'boom')
      v.streak(vec(e.x, 2.98, e.z + 1), vec(car.x, 1.7, 0), 0xff522a, 0.85, 0.43)
      v.wave(car.x, 0.34, 0, 0xff671e, 3.76, 0.59)
      v.burst(car.x, 1.91, 0, 0xff6e41, 64, 2.29)
      return
    }
    e.chargeIn -= dt
    e.attack -= dt
    if (e.chargeIn <= 0) {
      e.direct = 0
      e.windup = 4
      this.cancelBarrage()
      this.nextStrike = Math.max(this.nextStrike, this.elapsed + 8)
      audio.fx('impact')
      return
    }
    if (e.attack <= 0) {
      e.attack = s.beacon ? 2.1 : 3.1
      e.target = Math.floor(this.rng(0, this.cars.length))
      this.hurt(e)
    }
  }
  cancelBarrage() {
    const attack = this.barrage
    if (!attack) return
    for (const el of [attack.mark, attack.zone]) {
      el.removeFromParent()
      el.geometry.dispose()
      el.material.dispose()
    }
    attack.hint.remove()
    this.barrage = null
  }
  strike(dt) {
    const s = this.state,
      v = this.view
    // Let the first signal teach timing before introducing incoming shells.
    if (s.stage === 0 && this.convoy.call) return
    if (!this.barrage && this.elapsed > this.nextStrike) {
      this.nextStrike += this.route.interval
      const index = Math.floor(this.rng(0, this.cars.length)),
        x = this.cars[index].body.position.x
      const mark = ring(v.scene, 0xff3120, 2.78, 0.14)
      const zone = ring(v.scene, 0xfa251a, 2.78, 2.78, 0.3)
      mark.position.set(x, 0.34, 0)
      zone.position.set(x, 0.32, 0)
      const hint = makeMark('', 'warning')
      this.barrage = { x, mark, zone, hint, index, sec: 3 }
      audio.fx('impact')
    }
    const hit = this.barrage
    if (!hit) return
    hit.sec -= dt
    if (this.boost > 0) {
      this.cancelBarrage()
      return
    }
    if (hit.sec <= 0) {
      const { x } = hit
      this.cancelBarrage()
      v.streak(vec(x - 6, 19, -10), vec(x, 2, 0), 0xff632d, 0.29, 0.24)
      v.burst(x, 2.7, 0, 0xff6d24, 44, 1.46)
      const strike = s.perks.includes('guard') ? 9 : 18
      this.damage(strike, x, 0.29, 'boom')
    }
  }
  waves(dt) {
    const s = this.state,
      level = s.stage,
      f = this.elapsed / this.route.length
    this.spawn -= dt
    this.crateIn -= dt
    this.gain((2 + this.generator) * dt)
    this.healTimer -= dt
    if (this.healTimer <= 0) {
      this.healTimer += 6
      if (this.autoHeal && s.hp < s.maxHp) {
        const old = s.hp
        this.heal(this.autoHeal)
        this.view.number(this.cars[1].body.position.x, 4, 0, '+' + (s.hp - old), '#79f9ca')
      }
    }
    if (this.crateIn <= 0 && f < 0.92) {
      this.addLoot('box', Math.max(17, this.span + 8), -3 - this.rng(0, 3), 4 + Math.floor(this.rng(0, 4)))
      this.crateIn = this.rng(6, 9)
    }
    if (this.spawn <= 0 && f < 0.95 && this.enemies.length < 24) {
      const route = s.path[level]
      const n =
        1 +
        (this.turn % 3 === 2 ? 1 : 0) +
        (level > 0 && this.turn % 3 !== 1 ? 1 : 0) +
        (level >= 2 && this.turn % 2 === 1 ? 1 : 0) +
        (level >= 3 && this.turn % 3 === 0 ? 1 : 0) +
        (level === 4 && !this.boss && this.turn % 2 === 0 ? 1 : 0)
      const brute =
        route === 'marsh' ? 0.37 : route === 'wind' ? 0.07 : route === 'lake' ? 0.09 : 0.125 + level * 0.038
      const fly =
        route === 'wind' ? 0.64 : route === 'lake' ? 0.46 : route === 'marsh' ? 0.065 : 0.083 + level * 0.048
      for (let i = 0; i < n; i++) {
        const roll = this.rng()
        this.spawnEnemy(
          this.turn < 3 && level === 0 ? 'bug' : roll < brute ? 'brute' : roll < brute + fly ? 'fly' : 'bug',
        )
      }
      this.turn++
      const pace = this.rush ? mix(1.48, 0.89, f) : [1.31, 1.08, 1.05, 0.91, 0.91][level]
      this.spawn = this.rng(0.88, 1.15) * pace * (f > 0.72 ? 0.84 : 1) * (this.boss ? 1.4 : 1)
    }
    if (!this.bossOut && ((level === 2 && f > 0.47) || (level === 4 && f > 0.45))) {
      this.bossOut = true
      this.spawnEnemy(level === 2 ? 'queen' : 'titan')
      audio.fx('boom')
      notice(level === 2 ? '危险 · 荒原母巢正在接近' : '铁脊巨兽 · 留电打断重击')
    }
    const boss = this.boss
    if (boss?.kind === 'queen' && boss.brood < 2 && boss.hp / boss.max < (boss.brood === 0 ? 0.75 : 0.36)) {
      boss.brood++
      this.view.wave(boss.x, 0.22, boss.z, 0xff9b33, 4, 0.38)
      for (let j = 0; j < 5; j++) {
        const child = this.spawnEnemy(j % 3 ? 'bug' : 'fly')
        child.x = boss.x + this.rng(-3.2, 3.2)
        child.z = boss.z - 1.3 - this.rng(0.81, 2.3)
      }
      notice('母巢孵化 · 震荡波可清理幼虫', 1300)
    }
    landShots(this, dt, supportImpact)
    const head = this.cars[0]
    head.t = Math.max(0, head.t - dt)
    if (head.main) {
      const decay = Math.max(0, 1 - (this.view.clock - (head.lastShot ?? -1)) / 0.179)
      head.main.slide.position.x = -0.217 * decay
      head.main.rig.pressure = decay * 0.73
    }
    if (this.host.keys.has('Space') || this.auto || this.aiming || this.locked) this.manual()
    this.train?.tick(dt)
    for (const car of this.support) {
      car.t = Math.max(0, car.t - dt)
      car.mount.kick.position.x = -0.232 * Math.max(0, 1 - (this.view.clock - car.mount.last) / 0.178)
      const e = this.target(car)
      if (e && car.t <= 0) this.fire(car, e)
    }
    for (const e of this.enemies) {
      if (e.kind === 'titan') {
        this.titanAI(e, dt)
        continue
      }
      e.ouch = Math.max(0, e.ouch - dt)
      e.slow = Math.max(0, e.slow - dt)
      e.t += dt * (e.slow > 0 ? 0.46 : 1)
      const dx = this.cars[e.target].body.position.x - e.x
      const d = Math.hypot(dx, e.z)
      const stand = e.kind === 'fly' ? 4.4 : e.kind === 'queen' ? 3.6 : e.kind === 'brute' ? 2.41 : 2.05
      e.dist = d
      e.face = Math.atan2(e.z, dx)
      if (d > stand) {
        const step = e.speed * (e.slow > 0 ? 0.46 : 1) * (this.boost > 0 ? 0.76 : 1) * dt
        e.x += (dx / d) * step
        e.z -= (e.z / d) * step
      } else {
        e.attack -= dt * (e.slow > 0 ? 0.46 : 1)
        if (e.attack <= 0) {
          this.hurt(e)
          e.attack = e.kind === 'queen' ? 1.4 : 1.22
        }
      }
      e.y = e.kind === 'fly' ? 2.48 + Math.sin(e.t * 5) * 0.26 : 0.79 * size[e.kind]
    }
    if (!(this.boss?.windup > 0)) this.strike(dt)
    if (s.hp <= 0) {
      s.hp = 0
      this.end(false)
      return
    }
    if (f >= 1 && !this.boss) {
      if (this.rush) return this.end(true)
      if (level === legs.length - 1) {
        this.arrive()
        return
      }
      for (const e of [...this.enemies]) this.recycle(e)
      s.stage++
      s.built = false
      this.stop()
    }
  }
  arrive() {
    this.phase = 'arrival'
    audio.fx('brake')
    this.victory = 0
    this.cancelBarrage()
    this.convoy.reset()
    this.clearLoot()
    for (const e of [...this.enemies]) this.recycle(e)
    show('#hud', false)
    show('#marks', false)
    this.release()
    this.station.visible = true
    this.station.position.x = 13.6
    audio.fx('go')
    notice(this.state.beacon ? '火种送达 · 城市电网重启' : '破晓 · 曙光城到了', 2180)
    this.nextLight = 0.23
    this.bursts = 0
  }
  end(success) {
    this.phase = 'over'
    this.refresh()
    const s = this.state
    if (this.rush) return this.host.rushOutcome(this.rush.report(s, success))
    const reunited = success && s.beacon && completeTeam(s)
    this.host.outcome(
      success,
      reunited ? '全员归队' : success ? (s.beacon ? '万家灯火' : '抵达曙光城') : '列车失守',
      reunited
        ? '火种点亮了整座城。乔禾放飞小蜂，程野把电台交给白榆。她按下通话键：“呼叫锈湾。三辆车，三个人，一个没落下。”'
        : success && s.beacon
          ? '火种接入电网，沉寂许久的楼群亮起一扇扇窗。电台里终于传来回应：“曙光城已通电。欢迎回家。”'
          : success
            ? `列车驶过${routes[s.path[1]].title}与${routes[s.path[3]].title}，穿越长夜。${this.interrupts ? '打断巨兽重击 ' + this.interrupts + ' 次。' : '车窗映出曙光城的灯火。'}`
            : s.stage === 4
              ? '巨兽蓄力时用电弧炮打断，或按住发亮的红心直瞄连射。重试将保留发车时的装备。'
              : '优先升级主炮，敌人包围车厢时用震荡波。可在整备站调整分工，本段重试会保留发车时的装备。',
      [
        ['击退', s.kills],
        ['营救', s.team + s.escorts.length],
        ['车体', s.hp],
      ],
      !success,
    )
  }
  update(dt) {
    const v = this.view
    if (this.deferredChoice) {
      this.deferredChoice = false
      this.openUpgrade()
    }
    v.update(dt)
    for (const tower of this.roofMounts.values()) {
      tower.kick.position.x = -0.24 * Math.max(0, 1 - (v.clock - tower.last) / 0.21)
    }
    weather(this, dt)
    if (this.phase === 'arrival') {
      this.victory += dt
      const t = clamp(this.victory / (this.state.beacon ? 3.71 : 2.3), 0, 1)
      if (this.state.beacon && this.nextLight <= this.victory) {
        const x = [-14, -8, 0, 7, 13, 2, -6][this.bursts % 7],
          z = -10
        v.burst(x, 6.48, z, this.bursts % 2 ? 0xffdd75 : 0x8bffff, 56, 1.46)
        v.wave(x, 0.36, z, 0xffdf7b, 8, 1.44, 0.18)
        audio.fx(this.bursts % 3 === 0 ? 'ding' : 'tap')
        this.nextLight += 0.421
        this.bursts++
      }
      this.velocity = 11.83 * (1 - t)
      this.scroll += this.velocity * dt
      this.station.position.x = 13.6 * (1 - t) ** 2
      const dawn = routes.rust
      v.key.color.lerp(new T.Color(dawn.light), dt * 2)
      v.key.intensity = mix(routes.city.sun, dawn.sun, t)
      v.ambient.intensity = mix(routes.city.ambient, dawn.ambient, t)
      v.ambient.groundColor.lerp(new T.Color(dawn.ground), dt * 1.85)
      v.ambient.color.lerp(new T.Color(dawn.sky), dt * 1.8)
      v.scene.background.lerp(new T.Color(dawn.mist), dt * 2)
      v.scene.fog.color.copy(v.scene.background)
      if (t === 1) {
        this.end(true)
        return
      }
    }
    this.boost = Math.max(0, this.boost - dt)
    this.shock = Math.max(0, this.shock - dt)
    this.turbo = Math.max(0, this.turbo - dt)
    this.span = (this.cars.length - 1) * 2.43
    this.cars.forEach(({ body }, i) => {
      body.position.set(
        this.span - i * 4.75 - (i > 0 ? 0.62 : 0),
        0.128 + 0.027 * Math.sin(i + v.clock * 16),
        0,
      )
    })
    if (this.phase === 'run') {
      const boost = this.boost > 0
      const f = this.elapsed / this.route.length
      this.velocity = mix(
        this.velocity,
        (boost ? 15 : 8.5) * (f > 0.936 && !this.boss ? Math.max(0.16, (1 - f) * 15) : 1),
        dt * 2.1,
      )
      const advance = dt * this.velocity
      this.scroll += advance
      this.station.position.x -= advance
      if (this.station.position.x < -35) this.station.visible = false
      for (const item of [...this.loot]) {
        item.x -= advance
        item.model.position.x = item.x
        if (item.x < -21) this.removeLoot(item)
      }
      this.elapsed += dt * (boost && !this.rush ? 1.56 : 1)
      this.convoy.update(dt)
      this.waves(dt)
    }
    this.smoke -= dt
    if (this.smoke <= 0) {
      this.smoke = this.phase === 'run' && !this.boss ? 0.064 : 0.12
      for (let j of [-1, 1])
        v.particle(
          this.span - 2.28,
          3.44,
          0.64 * j,
          -this.velocity - 1.3,
          1.75,
          rand(-0.24, 0.25),
          Math.random() > 0.5 ? 0x48373a : 0x685151,
          this.boss ? rand(0.18, 0.42) : rand(0.39, 0.83),
          this.boss ? 0.61 : 1.56,
          0,
          true,
        )
      if (this.velocity > 3) {
        for (const i of [-1, 1]) {
          v.particle(
            -this.span - 1,
            0.31,
            i,
            -this.velocity,
            0.75,
            i * rand(0.22, 1.32),
            0xd99871,
            0.53,
            0.63,
            0,
            true,
          )
          v.particle(this.span, 0.53, i, -this.velocity, 1.5, i, 0xffb150, 0.086, 0.47, 3)
        }
      }
    }
    this.hudTimer -= dt
    if (this.hudTimer <= 0 && this.victory === undefined) {
      this.refresh()
      this.hudTimer = 0.07
    }
  }
  // Frame the train in the space between the station controls. Also cache
  // the buttons the pickup labels have to avoid. Remeasure only when the
  // layout or the number of camera controls changes.
  frameStation(stopped) {
    const { camera, w, h } = this.view
    if (!stopped || (camera.aspect < 1 && this.cars.length <= 7)) {
      if (camera.view?.enabled) camera.clearViewOffset()
      this.stationFrame = null
      return
    }
    const tools = this.host.camera.free ? 3 : this.host.camera.changed ? 2 : 1
    if (this.stationFrame?.tools === tools) return
    const top = $('.railRoute').getBoundingClientRect().bottom + 4
    const bottom =
      ($('#objective').getBoundingClientRect().top || $('#stationDock').getBoundingClientRect().top) - 5
    if (bottom <= top) return
    const blocked = [
      ...document.querySelectorAll('#radioBadge,#railBeacon,#crewBadge,.cameraTools,.railhp,.tools'),
    ]
      .filter((el) => el.getClientRects().length)
      .map((el) => el.getBoundingClientRect())
    this.stationFrame = { top, bottom, tools, blocked, height: Math.max(0.15, (bottom - top) / h) }
    camera.setViewOffset(w, h, 0, (h - top - bottom) / 2, w, h)
  }
  // At high zoom-out the three supplies project into a few pixels. Choose
  // callout positions near their crates without masking the train or each
  // other, even when the cars line up behind the locomotive.
  arrangeCallouts(marks) {
    const { w } = this.view
    const { blocked, top, bottom } = this.stationFrame
    const a = this.view.project(this.cars[0].body.position.x + 3.1, 2, 0)
    const b = this.view.project(this.cars.at(-1).body.position.x - 2.2, 2, 0)
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = dx * dx + dy * dy || 1
    const slots = []
    const first = top + 44,
      last = bottom - 2
    for (const m of marks) {
      let score = Infinity
      const xs = [clamp(m.left, 37, w - 37), 37, w - 37]
      const ys = [clamp(m.top, first, last), first, last]
      for (let j = -4; j <= 4; j++) xs.push(w / 2 + j * 68)
      for (let j = -2; j <= 2; j++) ys.push((first + last) / 2 + j * 49)
      for (const x of xs)
        for (const y of ys) {
          if (x < 35 || x > w - 35 || y < first || y > last) continue
          if (slots.some((p) => Math.abs(p.x - x) < 67 && Math.abs(p.y - y) < 48)) continue
          if (blocked.some((p) => x - 34 < p.right && x + 34 > p.left && y - 46 < p.bottom && y + 4 > p.top))
            continue
          const t = clamp(((x - a.x) * dx + (y - 21 - a.y) * dy) / len, 0, 1)
          const away = Math.hypot(x - a.x - t * dx, y - 21 - a.y - t * dy)
          const cost = Math.hypot(x - m.left, y - m.top) + 5 * Math.max(0, 51 - away)
          if (cost < score) {
            score = cost
            m.x = x
            m.y = y
          }
        }
      slots.push(m)
    }
  }
  placeStationMarks() {
    const { w, h } = this.view
    const frame = this.stationFrame
    // At head-on angles two crates may project onto the same spot. Separate
    // the buttons and leave a leader pointing to the item on the platform.
    const space = 68
    const inset = frame && w >= h && h <= 425 ? Math.min(148, (w - 2 * space) / 2) : 37
    const ceiling = frame ? frame.top + 49 : Math.min(h * 0.67, Math.max(h * 0.32, 270))
    const marks = this.loot
      .filter((item) => !item.el.hidden)
      .map(({ el }) => {
        const left = parseFloat(el.style.left),
          top = parseFloat(el.style.top)
        const y = clamp(top, ceiling, frame ? frame.bottom - 6 : h * 0.67)
        return { el, left, top, y, x: clamp(left, inset, w - inset) }
      })
      .sort((a, b) => a.x - b.x)
    for (const [i, m] of marks.entries()) {
      for (let j = 0; j < i; j++) if (Math.abs(m.y - marks[j].y) < 51) m.x = Math.max(m.x, marks[j].x + space)
    }
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i]
      m.x = Math.min(m.x, w - inset)
      for (let j = i + 1; j < marks.length; j++)
        if (Math.abs(m.y - marks[j].y) < 51) m.x = Math.min(m.x, marks[j].x - space)
    }
    if (frame && this.cars.length > 7) this.arrangeCallouts(marks)
    for (const m of marks) {
      const dx = m.left - m.x,
        dy = m.top - m.y + 12
      const shifted = Math.abs(dx) > 5 || Math.abs(dy - 12) > 5
      m.el.style.left = m.x + 'px'
      m.el.style.top = m.y + 'px'
      m.el.classList.toggle('shifted', shifted)
      if (shifted) {
        // Leave the card from its closest edge, never through its label.
        const y = dy + 21
        const length = Math.hypot(dx, y)
        const edge = length / Math.max(Math.abs(dx) / 31, Math.abs(y) / 21, 1)
        m.el.style.setProperty('--pointer-angle', Math.atan2(y, dx) + 'rad')
        m.el.style.setProperty('--pointer-offset', edge + 'px')
        m.el.style.setProperty('--pointer-length', length - edge + 'px')
      }
    }
  }
  draw(dt) {
    if (this.span === undefined) this.update(0)
    const v = this.view,
      stop = this.phase === 'stop'
    this.frameStation(stop && !!this.train)
    this.coil(this.charge, v.clock, this.state.jobs, this.state.beacon)
    this.bossPan = mix(this.bossPan, this.boss?.kind === 'titan' ? 1 : 0, 1 - Math.exp(-dt * 3.83))
    const wanted = clamp(1.59 / v.camera.aspect, 0.86, 2.1)
    const longitudinal = v.camera.aspect < 1
    const zoom = longitudinal
      ? Math.max(1.05, 0.659 / v.camera.aspect) + (this.cars.length - 2) * 0.103
      : Math.max(wanted * (0.85 + (this.cars.length - 2) * 0.112), stop ? 0.89 : 1.09)
    if (stop) {
      const spots = longitudinal
        ? [
            [-1.2, 3.98],
            [2.1, -3.9],
            [6.24, 3.04],
          ]
        : [
            [-5, 4.45],
            [6.9, -5.5],
            [5.2, 3.52],
          ]
      for (const item of this.loot) {
        const [x, z] = spots[item.slot]
        item.x = x
        item.z = z
        item.model.position.set(x, 0.05, z)
      }
    }
    this.cameraDist = dt && this.cameraDist ? mix(this.cameraDist, zoom, 1 - Math.exp(-dt * 4)) : zoom
    const k = this.cameraDist
    const arrival = this.victory ? clamp(this.victory / (this.state.beacon ? 3.71 : 2.3), 0, 1) : 0
    const dx = longitudinal ? 20.3 : 8.59 + arrival * 5.6,
      dz = longitudinal ? 10.83 : 20.2 - arrival * 3.9
    this.host.camera.aim(
      v,
      this.cars.length,
      0,
      0.82,
      -this.bossPan * (longitudinal ? 2.27 : 2.45),
      dx * k,
      (stop ? 13.8 : 18.8 - arrival * 6.5) * k,
      dz * k,
      this.stationFrame?.height,
    )
    const len = TILE * this.tiles.length
    this.tiles.forEach(
      (tile, i) =>
        (tile.position.x = (((((i - 3) * TILE - this.scroll + len / 2) % len) + len) % len) - len / 2),
    )
    if (stop) this.station.position.x = 0
    for (const item of this.loot) {
      v.stamp(item.el, item.x, item.kind === 'help' ? 2.59 : 1.94, item.z)
      if (!stop && this.boss?.windup > 0 && this.boss.corePoint) {
        const p = this.boss.corePoint
        if (Math.hypot(p.x - parseFloat(item.el.style.left), p.y - parseFloat(item.el.style.top)) < 74)
          item.el.hidden = true
      }
    }
    if (stop && this.loot.length) this.placeStationMarks()
    for (const e of this.enemies) {
      if (e.kind === 'titan') {
        animateTitan(e, v, dt)
        e.el.hidden = true
        const core = e.model.core.getWorldPosition(vec())
        e.corePoint = v.project(core.x, core.y + 0.28, core.z + 0.39)
        v.stamp(e.focus, core.x, core.y + 0.28, core.z + 0.39, e.windup > 0)
        continue
      }
      const { root, limbs, torso } = e.model
      const fly = e.kind === 'fly'
      root.position.set(e.x, fly ? e.y - 0.62 : 0.05 + e.ouch, e.z)
      root.rotation.y = e.face
      torso.position.y = Math.sin(e.t * 13) * 0.079
      torso.rotation.z = e.ouch * 2.7
      limbs.forEach((limb, j) => {
        limb.rotation.x = fly ? (j === 0 ? -1 : 1) * Math.sin(e.t * 25) * 0.45 : 0
        limb.rotation.y = fly ? 0 : Math.sin(e.t * 18 + j * PI) * 0.23
      })
      v.stamp(e.el, e.x, e.y + 1.21 * size[e.kind], e.z, e.kind !== 'queen')
      e.el.firstChild.style.transform = `scaleX(${Math.max(0, e.hp / e.max)})`
      e.el.classList.toggle('frost', e.slow > 0)
    }
    if (this.barrage) {
      const { x, sec, hint, zone } = this.barrage
      zone.scale.setScalar(1 - sec / 3)
      hint.textContent = '落弹 ' + sec.toFixed(1) + 's · 立即提速或震荡'
      v.stamp(hint, x, 4.4, 0)
      hint.style.left = clamp(parseFloat(hint.style.left), 115, v.w - 115) + 'px'
      hint.style.top = Math.max(parseFloat(hint.style.top), v.h * 0.34) + 'px'
    }
    const focus = this.locked
    const c = focus && !this.aiming ? v.project(focus.x, focus.y, focus.z) : this.cursor
    show('#cross', this.phase === 'run' && !!c)
    if (c) {
      const cross = $('#cross')
      cross.classList.toggle('locked', !!focus)
      cross.style.left = c.x + 'px'
      cross.style.top = c.y + 'px'
    }
    this.convoy.draw()
    v.odometer = this.scroll
    v.draw(dt)
  }
  resize() {
    this.view.resize()
    this.cameraDist = 0
    this.stationFrame = null
  }
  destroy() {
    this.view.destroy()
  }
  snapshot() {
    const s = this.state
    return {
      id: this.id,
      phase: this.phase,
      ...s,
      ...this.convoy.snapshot(),
      rush: this.rush?.report(s, this.phase === 'over' && s.hp > 0),
      elapsed: this.elapsed,
      shots: this.shots,
      auto: this.auto,
      locked: this.locked?.id ?? null,
      train: this.train?.summary(),
      ends: [this.cars[0].body.position.x + 3.1, this.cars.at(-1).body.position.x - 2.2].map((x) =>
        this.view.project(x, 2, 0),
      ),
      barrage: this.barrage?.sec,
      loot: this.loot.length,
      enemies: this.enemies.length,
      boss: this.boss?.hp,
      bossKind: this.boss?.kind,
      windup: this.boss?.windup,
      charge: this.charge,
      arcs: this.arcs,
      interrupts: this.interrupts,
      biome: this.biome,
      slotsOpen: this.slotsOpen,
      destination: this.briefing,
      shock: this.shock,
      boost: this.boost,
      turbo: this.turbo,
      core: this.boss?.corePoint,
      near: this.enemies.map((e) => ({
        ...this.view.project(e.x, e.y, e.z),
        id: e.id,
        hp: e.hp,
        kind: e.kind,
      })),
    }
  }
}
