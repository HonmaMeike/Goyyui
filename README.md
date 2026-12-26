# 末日列车 · 钢轨回响

<a href="https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Preview.mp4">
  <picture>
    <source media="(prefers-reduced-motion: no-preference)" srcset="docs/preview/forge-live.webp">
    <img alt="中央车站的星火号。点开有声实录，看主炮试射、并轨交火和环轨追击" width="100%" src="docs/preview/forge-station.jpg">
  </picture>
</a>

<p align="center">
  <strong><a href="https://honmameike.github.io/play/">在线试玩</a></strong>　·
  <strong><a href="https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0.apk">下载 Android 正式版</a></strong>　·
  <strong><a href="https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Play.zip">下载离线网页版</a></strong>　·
  <a href="https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Preview.mp4">有声实录</a><br>
  <a href="https://github.com/HonmaMeike/Goyyui/releases/tag/v1.1.0">1.1.0 更新说明</a>　·
  <a href="试玩说明.md">玩法指南</a>　·
  <a href="docs/CREW.md">乘客手册</a>　·
  <a href="docs/FOUNDRY.md">制作与实测</a>　·
  <a href="https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Test-Screens.zip">游戏截图</a>　·
  <a href="https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Android-15.zip">安卓实测截图</a>　·
  <a href="https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-SHA256SUMS.txt">SHA-256</a>　·
  <a href="docs/ROADMAP.md">后续计划</a>
</p>

《末日列车》是一款可以放置的 3D 列车塔防游戏。从三节车厢、六名乘客出发，招募炮手，改装列车，带着同一支车队探索铁路、巡航、追猎和闯关。支持触屏和键鼠。正式版无需账号，可离线玩，无广告，模拟商城不会扣款。

## 先听一声汽笛

[打开 3D 新旧对照](https://honmameike.github.io/trials/compare/)，拖动模型让两版在同一角度转动。选「依次试听」，可以听到同一门主炮从蓄力到命中的变化。对照页独立加载，不读写游戏进度。

在车站点 **编组 → 检阅**，拖动星火号看侧面的连杆，点「行车」和「制动」听轮轨声，再试射贯星电磁炮。换上雷霆号，听听线圈蓄力和闪电落下的区别。还没抽到的装备也能检阅，试射不消耗资源。

[![雷霆号在检阅台试射雷狱线圈炮](docs/preview/forge-inspection.jpg)](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Engine-Room.mp3)

**[45 秒音效试听](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Engine-Room.mp3)**　·　[四页图鉴 PDF](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Field-Guide.pdf)　·　[8 种车头](docs/preview/forge-heads.jpg)　·　[主炮开火瞬间](docs/FOUNDRY.md#八款车头与专属主炮)　·　[18 种车厢](docs/preview/forge-cars.jpg)　·　[16 款炮塔](docs/preview/forge-guns.jpg)　·　[17 个敌方单位](docs/preview/forge-foes.jpg)　·　[Blender 工程、GLB 与无损音效](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Workshop.zip)

本次还重制了 17 个敌方单位。近看有装甲铆钉、轮组、雷达和炮管后坐，远景会切换到轻量模型。87 条立体声音效随游戏提供，音量在「列车电台」里单独调整。制作资料包只供查看和编辑素材，游玩无需下载。

> **升级请先备份，再覆盖安装。** 1.0.1 的进度可以直接沿用。安卓在车站点「存档 → 完整备份」，再点右上角「更新」或安装新版 APK，请勿先卸载。离线网页版解压到新目录后打开 `Rail.html`，换目录或设备时可导入备份。0.8 和 0.9 系列从主菜单导出完整备份，0.7.x 分别导出主线和远征。[旧版升级步骤](试玩说明.md#完整备份与旧档)

## 先开出第一班车

[看 24 秒竖屏操作演示](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-First-Ride.mp4)　·　[按步骤试一次](试玩说明.md#在车站整备)　·　[看八款车头和专属主炮](docs/FOUNDRY.md#八款车头与专属主炮)

在车站点 **编组 → 机车升级 → 完成 → 出发**。列车驶出站棚，炮手自动迎敌。点车身或左右箭头选车厢。想换个顺序，拖动车厢图，或用前移、后移按钮。编组很长时，按住车厢图拖到左右边缘就能继续移动。选中车头，打开「车头库」就能换车头和专属主炮。

| 站台整备 | 编组与升级 | 驶出站棚 |
| :---: | :---: | :---: |
| ![竖屏车站和功能入口](docs/preview/forge-yard.jpg) | ![在站台直接管理列车](docs/preview/forge-work.jpg) | ![列车加速驶向荒原](docs/preview/forge-depart.jpg) |

## 竞技场的两条铁轨

**并轨排位**里可以免费试用 8 种车头、16 种炮塔和 80 位车长。对面是本机生成的 AI 车队，段位和战绩只存本机。拖动卡片重排车厢，试试把霜冻和磁轨放在相邻位置。敌方每节完好的战斗车会替车头减伤 35%，先拆掉两门副炮，再集火车头。

[![两列装甲列车互射。点敌车集火或让车长接管](docs/preview/forge-duel.jpg)](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Preview.mp4)

**巅峰争霸**和**世界 BOSS**带上自己的车头、乘客和武器。排位 28 天一季，巅峰每周结算。前两场正常完赛各给一次免费图纸抽取，之后每周还能拿 3 次。重复图纸自动进阶。竞技编组里每个车头有一门专属主炮，两节战斗车按定位装炮，一节辅助车只负责支援。

## 60 秒环轨挑战

熔炉巨像的耐久无限，攻击随车头等级增强。等预警进入「现在加速」区间再冲刺。闪过追踪弹雨、重锤震荡或熔炉射线后，抓住炉心暴露的 2.69 秒窗口，命中伤害提高到 **1.85 倍**。击坏车头会损失 3 秒火力，修好后继续挑战。

[![世界 BOSS 熔炉巨像，从高架环轨看向炉心](docs/preview/forge-titan.jpg)](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Preview.mp4)

伤害越高、车头等级越高，铆币奖励越多。每日首次完赛领取当次奖励，之后超越当天已领额度才补发差额。中途可以保存离开，回站点 **续战**。

**第一场怎么打？** 保持自动开火，倒计时剩约 0.8 秒时点加速。用 1 级星火号做[对照模拟](docs/ARENA_TESTS.md#加速能多打多少伤害)，躲开全部八次攻击后，总伤害从 6,846 提高到 8,535。

点车站右上角的音符打开**列车电台**，可试听《末班车的灯》《荒原回声》《并轨追逐》《熔炉之心》等 7 首原创配乐，分别调整音乐和音效音量。所有曲目随游戏离线提供。也可以单独下载 [1.0.1 原声包和播放列表](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1/Last-Train-1.0.1-Soundtrack.zip)。

## 先去餐车吃点热的

「小蜂从水沟里捡回半枚校徽，背面写着『要回家』。校车早停运了，咱们去哪儿还呢？」

**你会让小蜂沿旧路去找，还是在车尾挂一张失物牌？** 乔禾会记住你的回答。下一次在餐车见面，她有新的消息要告诉你。

[![车厢生活实录。从乔禾的同乘手记，到接应战场和装点星河卧铺](docs/preview/home-life.webp)](docs/preview/home-life.webp)

车站按 **5**，或者点 **车厢 → 同乘手记**。选乔禾，送她一只发条小鸟。第一份礼物免费，送最喜欢的物品就有 8 点好感，足够打开《失物箱里的太阳》。

| 送一件喜欢的礼物 | 选择自己的回答 | 带她上阵 |
| :---: | :---: | :---: |
| [![车窗前的乔禾和六种礼物](docs/preview/home-gift.png)](docs/preview/home-gift.png) | [![失物箱里的太阳，两条故事分支](docs/preview/home-choice.png)](docs/preview/home-choice.png) | [![萤石小扳手和乔禾的支援绝招](docs/preview/home-lead.png)](docs/preview/home-lead.png) |

[**查看乘客手册**](docs/CREW.md) · [80 人立绘总览](docs/preview/passengers.jpg) · [按礼物找人](docs/CREW.md#送出第一份礼物) · [找一位能抢修的帮手](docs/CREW.md#巡回检修)

解压离线版，打开 **乘务图鉴**，按「喜爱礼物」和「支援类型」筛选。也可以直接搜故事名或专属装备。

**80 人，80 件专属装备，160 种后续。** 每个人都有一件想要的东西、一段有两个走向的故事和一招支援绝技。好感达到 5 时选一次回答，拿到专属物品。好感达到 20 再回来，就知道当初的选择带来了什么。

| 想试试 | 从这里开始 |
| --- | --- |
| 叫小蜂来帮忙 | 读过第一段后，选「支援 → 任命为支援」。主线每程、巡航每关和追猎每场各能用一次。默认自动，也可以手动点头像或按 **G**。 |
| 培养常用乘客 | 安排岗位、支援或外勤。巡航获胜积累经验，追猎双倍。乘客 30 级，5、15、25 级手动突破。值守照样攒经验，突破用的铆币由你决定何时花。 |
| 逛一逛车里 | 点人看近景、换座。去餐车吃饭和端菜，到工坊检修炮塔或散步，回卧铺看书、小睡。点手记里的 3D 小人打招呼，也能切回原画。 |
| 布置一间宿舍 | 点「布置宿舍」，拖动家具到窗台和地毯，或点下方格子。四种配色、十八个位置，八件家具随手用。珍藏 1、2、4、6 篇故事，再摆上鱼缸、猫窝、星轨仪和蛋糕。 |

| 布置卧铺 | 关灯前的小睡 |
| :---: | :---: |
| [![宿舍布置界面，支持拖放和撤销](docs/preview/home-decor.jpg)](docs/preview/home-decor.jpg) | [![小乘客在星河卧铺睡着了](docs/preview/home-night.jpg)](docs/preview/home-night.jpg) |

[查看 1.1.0 试玩步骤和突破表](试玩说明.md#车厢生活) · [1.0.1 车厢生活与竞技场测试记录](docs/ARENA_TESTS.md)

## 第一班车开往哪里

这段[铁路实录](docs/FRONTIER_TESTS.md)录自 0.9.0「荒原新生」。在 1.1.0 里可以带上刚任命的支援乘客走同一条线。下方的雨雪、雷暴截图来自 1.1.0。

[![游戏实录。选择线路、雨中牵引客车、穿过暴风雪，夜战归零日轮](docs/preview/frontier.webp)](https://github.com/HonmaMeike/Goyyui/releases/download/v0.9.0/Last-Train-0.9.0-Preview.mp4)

车站点 **铁路 → 幸存者都市 → 发车**，保持手动应答。收到「红色信号弹」后点「牵引救援」，留意列尾多出来的一排暖黄车窗。安全到站后，打开「手记」读幸存者的回信。

| 选一条线 | 接听沿途电台 | 带他们进站 |
| :---: | :---: | :---: |
| [![安卓铁路行车图](docs/preview/frontier-chart.png)](docs/preview/frontier-chart.png) | [![幸存者的求救信号](docs/preview/frontier-radio.png)](docs/preview/frontier-radio.png) | [![幸存者都市的来信和车站印记](docs/preview/frontier-letter.png)](docs/preview/frontier-letter.png) |

**8 座车站，13 条双向线。** 直接点终点自动寻路，或用「自选经停」逐站连接。先抵达灰线两端的车站，就能开通近路。每一段打当前巡航关卡，可选逐关前进或原地练级。一条线路首次通行送 1 份合金，一座新站送 1 张招募券。

| 想怎么玩 | 发车前的选择 | 沿途会遇到什么 |
| --- | --- | --- |
| 轻松开图 | 安全巡航，额外 8% 铆币 | 求援、商人、军火库、地下实验室、塌桥和风暴中继站 |
| 并轨反击 | 高风险 → 荒原要塞 | 追猎获胜后回到原路段，炮伤提高 25%，到站另得 2 信章 |
| 挑战隐藏首领 | 高风险 → 终焉之城 | 先拆两只翼卫，解除归零日轮的护盾。第 12 秒雷暴会重新充满脉冲 |
| 放置收获 | 列车长托管 → 往返运行 | 电台只选免费方案。再开值守和离线战斗，离开后每 5 分钟结算一战，最多 12 小时 |

**新档怎么找到归零日轮？** 我们在 Android 16 上用初始三节车跑通了这条路线。先选火山隧道，把「逐关前进」切成「留在第 1 关」，安全发车，收到电台后选「接通地线」。到站把车头升到 2 级，开启智能值守。再选终焉之城、高风险、手动应答，收到信号后点「迎战日轮」。值守可以代放技能，电台仍由你决定。[看两条高风险线的安卓实测](docs/FRONTIER_TESTS.md#从初始列车挑战高风险线)

高风险线的敌人多 28% 耐久和 20% 攻击，到站额外获得 45% 铆币。可以按预报换装。雨天带电弧或电磁炮穿过积水，沙尘里带雷达或直接点敌人集火，暴风雪中留意炮塔射速。手动来电会暂停，重启也保留选择。[查看八类电台和六种天气的具体效果](试玩说明.md#荒原铁路)

| 雨中驶上高架 | 风雪中的冰封矿区 | 雷暴下的归零日轮 |
| :---: | :---: | :---: |
| [![星火号在雨中开火](docs/preview/forge-rain.jpg)](docs/preview/forge-rain.jpg) | [![迎着暴风雪前往冰封矿区](docs/preview/forge-snow.jpg)](docs/preview/forge-snow.jpg) | [![终焉之城的首领和翼卫](docs/preview/forge-eye.jpg)](docs/preview/forge-eye.jpg) |

## 两条铁轨，六列敌车

从「荒原铁路」的伏击切入，或在车站直接挑战。下图是新模型在追猎战中的表现。下方另附 [0.8.0「钢铁追猎」的历史记录](docs/preview/pursuit.webp)。

[![星火号从侧后方追上荒原掠夺号，瞄准敌方车厢](docs/preview/forge-pursuit.jpg)](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Preview.mp4)

车站点 **追猎 → 荒原掠夺号 → 夺货 → 开始追猎**。点车身或下方红色车厢牌集火，再点一次交回列车长。击毁敌方所有战斗车厢、保住自己的车头就能获胜。首战可用初始列车直接挑战。

| 目标 | 编组 | 第一次遇到它时 |
| --- | :---: | --- |
| 荒原掠夺号 | 6 节 | 集火动力车切断绞索，避开物资车 |
| 铁甲巨兽号 | 7 节 | 集中穿甲火力打穿同一处装甲 |
| 蜂巢母舰号 | 8 节 | 带上猎空双联，拆掉前后两座机库 |
| 极寒幽灵号 | 8 节 | 冻结炮位时，用脉冲为全列解冻 |
| 天启歼灭号 | 9 节 | 打断轨道炮蓄力，来不及时开屏障 |
| 终焉方舟号 | 12 节 | 先拆两节护盾车，削弱跨阶段补盾，再应对机库和轨道炮 |

- **保货还是速攻**　击破维修车阻止回血，打掉指挥车扰乱敌军。让货箱幸存，战后多拿 45% 铆币和可拆装组件。小心炮火溅射到物资车。
- **救哪一节**　失能的车厢会停火，乘客和支援装置也会停工。点己方车厢再点「抢修」就能让它重返战场。战后自动修复，撤退和落败都保留养成成果。
- **提高威胁**　每列敌车有 99 档威胁，车头等级越高，起步时可选的档位越多。每档首胜给 8 工程经验，合计多一张装备补给券。跳过的档位可以回来补打。

| 车头视角 · 紧追掠夺号 | 满编夜战 · 终焉方舟号 |
| :---: | :---: |
| [![车头视角下与荒原掠夺号并行](docs/preview/forge-driver.jpg)](docs/preview/forge-driver.jpg) | [![高架夜战，15 节满编列车迎战 12 节终焉方舟号](docs/preview/forge-ark.jpg)](docs/preview/forge-ark.jpg) |

**打不过方舟时，试试换顺序。** 我们用同一份七节车旧档打威胁 9。选「压制」交给列车长时，车头在 36.6 秒失去动力。手动点掉两节护盾车，再打指挥车和轨道炮，31.5 秒就赢了，全列没有一节失能。[查看这组战术对照](docs/STEEL_TESTS.md#战术对照)

## 让两门相同的炮打出不同效果

在车站点 **试射**，也可以从巡航的车库进入试射场。16 种武器全部可试，没抽到也能开火。切到 0.4 倍慢放，观察黑洞的覆盖范围，再试试多管火箭巢、卫星轨道炮、无人机蜂群、等离子重炮、锯刃发射器、腐蚀毒雾炮和超大型电磁主炮。

| 拖动车厢调整顺序 | 蜂群机炮的三条进化路线 |
| :---: | :---: |
| [![从车库编排列表拖动车厢或用箭头移动](docs/preview/forge-order.jpg)](docs/preview/forge-order.jpg) | [![蜂群机炮选择了穿甲路线，已安装扩容弹匣](docs/preview/forge-rig.jpg)](docs/preview/forge-rig.jpg) |

1. **先提动力。** 车头等级决定车厢升星上限。车头达到 1、3、6、10 级，或车厢达到对应星级，分别开放一至四个炮位。满编 15 节、60 个可装配炮位、75 个岗位。
2. **拖动车厢。** 在「编排车厢」把能量护盾车放在两节主力车之间。切到「装炮」或「换岗」拖放调整，也可点选后再点目标。导弹发射车和无人机航母车另有独立火力。战地维修车、核心反应车、生物实验车、雷达侦察车和装甲运输车各有用途。
3. **分开改装。** 击败 1、3、6 种敌车，同时炮塔达到 1、3、6 星，逐阶解锁进化。蜂群机炮可走速射、穿甲、爆裂三条路线，最终进化为无限弹链、装甲粉碎者或毁灭蜂群。同种炮能在不同炮位选不同路线，免费切换。
4. **把缴获的组件用起来。** 炮位强化到 1、3、6、10 级，分别能装一至四件。扩容弹匣、精锻炮管、火控芯片和能源核心可以拆下换装。换炮前可预览火力变化。

## 让乘客接手巡航

| 心愿招募 | 乘务档案 | 车内日常 |
| :---: | :---: | :---: |
| [![心愿乘客和保底进度](docs/preview/wish.jpg)](docs/preview/wish.jpg) | [![朝歌的立绘、岗位和专属天赋](docs/preview/crew.jpg)](docs/preview/crew.jpg) | [![小满食堂里给乔禾递一份便当](docs/preview/dining.jpg)](docs/preview/dining.jpg) |

80 位乘客各有立绘、专长和来信。外勤带回的第一封信会唤醒天赋。招募前可从 20 位 SSR 中选一位心愿乘客。乘客、炮塔和车厢各有保底，装备池用补给券，重复装备可以升星。

- **出发前**　打开追猎委托的「配装建议」，按对手挑选已经拥有的武器和乘客。也可以点车库的「免费整备」补齐空岗和空炮位。
- **离开时**　巡航有 7 个地区，每圈 35 关。值守可以按优先级升级车头和炮位，保留指定比例的铆币。离线作战每 5 分钟结算 1 场，最多 12 小时。值守不会自动抽卡。
- **回来后**　点「主线」带上自己的车队。收齐补给，瞄准巨兽的弱点，抛缆接回乔禾、程野和白榆。只有一分钟也能开固定列车挑战「60 秒急援」。

## 操作速查

| 操作 | 手机 | 键鼠 |
| --- | --- | --- |
| 切换玩法 | 车站点主线、出发、追猎、铁路、车厢或竞技场 | `1` 主线，`2` 巡航，`3` 追猎，`4` 铁路，`5` 车厢生活，`6` 竞技场 |
| 车站整备 | 拖场景旋转，捏合缩放，点车厢、编组或出发 | 拖动、滚轮、`[` `]` 换车、`X` 观景、`Z` 回正 |
| 竞技场 | 点敌车集火，切手动后点主炮，环轨点加速 | `1` 至 `4` 选敌，`A` 自动，空格开火，`F` 加速，`H` 切镜头 |
| 同乘手记 | 点人打招呼、翻页换人，点页签选陪伴、培养或支援 | 左右键换人，`1` 至 `3` 选页签，对话中 `1` 或 `2` 选回答 |
| 支援绝招 | 点战场上的支援头像 | `G` 发动 |
| 铁路行程 | 巡航左上点「铁路图」或时钟，等待时点「接听电台」 | `N` 行车图，`F` 接听，`M` 七区选关 |
| 追猎集火 | 点车身或敌车牌，横滑查看车尾 | `1` 至 `9` 指定前九节，鼠标可点任意一节 |
| 追猎指挥 | 点技能、托管、暂停看战报 | `Q` 脉冲，`W` 屏障，`E` 抢修，`A` 托管，`P` 暂停 |
| 四种镜头 | 追猎点右上角镜头名，其他战斗先打开「视角」 | 追猎 `C`，主线行驶和巡航 `H` |
| 自由视角 | 双指拖动和捏合，或开「视角」后单指拖动 | 右键拖动、滚轮缩放，`X` 切换，`Z` 回正 |
| 主线救援 | 长按直瞄，绿区抛缆 | `A` 自动开火，`Q` 震荡，`W` 提速，`E` 电弧炮，`F` 抛缆 |

<details>
<summary>查看安卓竖屏实测 · 从缴获货箱到改装车队</summary>

| 夺回货箱 | 改装机炮 | 拖动车厢 |
| :---: | :---: | :---: |
| [![初始列车缴获扩容弹匣](docs/preview/phone-loot.png)](docs/preview/phone-loot.png) | [![选择穿甲路线并装入弹匣](docs/preview/phone-fit.png)](docs/preview/phone-fit.png) | [![拾荒货仓移到第二节](docs/preview/phone-cars.png)](docs/preview/phone-cars.png) |

画面录自安装 0.8.0 正式 APK 的 Android 15 模拟器。[查看横屏、自动保货与存档实测](docs/STEEL_TESTS.md)

</details>

低配手机可在设置中选「流畅」画质，长时间值守可开省电模式。切到后台再回来，追猎会暂停等你继续。完全关闭应用后，未结算的追猎要从头挑战。

## 安装和更新

- **Android**　[正式签名 APK](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0.apk) · [SHA-256](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0.apk.sha256)。需要 Android 8 或更高版本、较新的系统 WebView 和 WebGL 2。沿用 `io.github.honmameike.lasttrain` 和原签名。已有更新入口的版本可点「检查更新」，游戏校验后由安卓系统确认安装。
- **浏览器**　[离线 ZIP](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Play.zip) · [SHA-256](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Play.zip.sha256)。解压后用支持 WebGL 2 的新版 Chrome 或 Edge 打开 `Rail.html`。换文件路径前先备份，包内的 `试玩说明.html` 可离线查阅。
- **单独下载**　[游戏本体](https://github.com/HonmaMeike/Goyyui/raw/refs/tags/v1.1.0/dist/Rail.html) · [80 人乘务图鉴](https://github.com/HonmaMeike/Goyyui/raw/refs/tags/v1.1.0/dist/Crew-80.html) · [角色表](dist/Crew-80.csv)。
- **从 0.7.3 测试版升级**　保留燃料、合金、维修包与原有进度。1.1.0 正式包不含广告 SDK。Google 测试广告的验证资料保留在[测试记录](docs/AD_TESTS.md)和[接入说明](docs/ADS.md)。

## 本地开发

建议使用 Node.js 24。在仓库根目录执行以下命令，构建后可打开 `dist/Rail.html`。模型和音效已经烘焙进仓库。需要修改素材时，参见 [Blender、音效与制作包构建说明](docs/FOUNDRY.md#重新制作素材)。

```sh
npm ci
npm run build
npx playwright install chromium
npm test
npm run test:home:support
npm run test:home:portraits
npm run test:home:sizes
npm run test:home:fallback
npm run balance:home
npm run test:weather
npm run test:network:seed
```

[1.0.1 AdTest 预发布](https://github.com/HonmaMeike/Goyyui/releases/tag/v1.0.1-adtest.1)提供与正式版并存的独立测试包。五处视频补给均需玩家主动选择，Google 测试广告不产生收入。正式版和离线网页保持无广告。开发者可用 `npm run apk:ads` 构建，详见[接入说明](docs/ADS.md)和[测试记录](docs/AD_TESTS.md)。

[构建与回归测试](接续开发.md) · [玩法与存档指南](试玩说明.md) · [隐私说明](docs/PRIVACY.md) · [Google Play 发布核对单](docs/PLAY-DATA-SAFETY.md)

## HonmaMeike Studio

<a href="docs/artwork/locomotive.png"><img alt="末日列车红色装甲机车图标" src="docs/app-icon.png" width="92" height="92" align="left"></a>

[机车图标原画](docs/artwork/locomotive.png)　·　[512 像素应用图标](docs/app-icon.png)　·　[安卓应用列表](docs/preview/launcher.png)

© 2026 HonmaMeike Studio。游戏使用 Three.js，离线包保留库和字体的许可声明。[第三方许可](docs/OPEN_SOURCE.md)

<br clear="left">
