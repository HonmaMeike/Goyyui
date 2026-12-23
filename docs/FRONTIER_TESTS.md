# 荒原新生 · 0.9.0 验证记录

[下载正式版](https://github.com/HonmaMeike/Goyyui/releases/tag/v0.9.0) · [逐张核验的原始截图](https://github.com/HonmaMeike/Goyyui/releases/download/v0.9.0/Last-Train-0.9.0-Test-Screens.zip) · [有声实录](https://github.com/HonmaMeike/Goyyui/releases/download/v0.9.0/Last-Train-0.9.0-Preview.mp4) · [玩法指南](../试玩说明.md#荒原铁路)

## 从雨中求援到第一封回信

| 中央车站出发 | 雨中接收求援 | 到站收信 |
| :---: | :---: | :---: |
| [![车站和路线](preview/frontier-chart.png)](preview/frontier-chart.png) | [![收到红色信号弹](preview/frontier-radio.png)](preview/frontier-radio.png) | [![到站手记](preview/frontier-letter.png)](preview/frontier-letter.png) |

上图来自 Android 16 模拟器。测试从主菜单点进「荒原铁路」，横竖屏切换后发车，收到求援时退回桌面并结束进程。重开游戏后重新接到同一通电台，选择牵引救援。进站手记显示救援成功 1 次，再次关闭重开，车站仍是幸存者都市。手动线路从当前区间开头重跑，已经确认的选择和交易保留。

**核验对象**　正式 APK 使用 `io.github.honmameike.lasttrain`，版本码 900，沿用原证书。解包后逐字节比对 `assets/Rail.html`、网页 ZIP 中的 `Rail.html` 和仓库的 [离线成品](../dist/Rail.html)。正式包不含 Google 广告与 UMP SDK。单独的测试构建只用于回归。

| 文件 | SHA-256 |
| --- | --- |
| [安卓签名证书](../android/signer.sha256) | `fb567191cb9c40ad9dc96e2dcbfc917479e9fa0c16044834e016dc9ec8aba276` |
| Last-Train-0.9.0.apk | `611d48f1ed143f54410c6441cd0e7d564df9a59865f4d29ec9f5c8478a276bd1` |
| Last-Train-0.9.0-Play.zip | `fd32ae833b814b7f6aee3ce851e17850a64aff7bfa1d415677e96a8ae638ee56` |

## 安卓安装和操作

以下链接指向各项通过的独立作业。Android 14、15、16 分别对应 API 34、35、36。模拟器由 GitHub 托管，使用系统 WebView、KVM 和 Mesa 软件渲染。每个作业从独立的空白模拟器开始。覆盖安装先下载对应的旧正式包或旧测试包，核对摘要和签名，安装后开启值守，再覆盖安装本次 APK。

| 系统 | 测试起点 | 验证内容 |
| --- | --- | --- |
| Android 14 | 0.8.0 覆盖 | [保留值守、文件导入、炮塔试射、主线发车](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381170230) |
| Android 14 | 全新安装 | [首战、横竖屏、后台恢复和完整备份](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381170393) |
| Android 14 | 全新安装 | [横竖选线、强停重启、救援、到站手记、触屏切镜头、追猎](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381170483) |
| Android 14 | 全新安装 | [新建模拟器复测手记、镜头和追猎](https://github.com/HonmaMeike/Goyyui/actions/runs/51268473834/job/158367273669) |
| Android 14 | 全新安装 | [救援后用 H 和 X 切换镜头，保留追猎入口](https://github.com/HonmaMeike/Goyyui/actions/runs/51268473834/job/158367273512) |
| Android 15 | 全新安装 | [初始车经火山隧道，升级车头，触发并轨反击后进荒原要塞](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381169903) |
| Android 15 | 全新安装 | [通过安卓应用列表中的图标进入游戏](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895460) |
| Android 15 | 全新安装 | [横竖选线、强停重启、救援、到站手记、触屏切镜头、追猎](https://github.com/HonmaMeike/Goyyui/actions/runs/51271617059/job/158377516541) |
| Android 15 | 0.8.0 覆盖 | [保留值守、选线、救援、查看手记、切换镜头](https://github.com/HonmaMeike/Goyyui/actions/runs/51269750265/job/158371468714) |
| Android 15 | 全新安装 | [救援后用 H 和 X 切换镜头，保留追猎入口](https://github.com/HonmaMeike/Goyyui/actions/runs/51269750265/job/158371468835) |
| Android 15 | 隔离测试包 | [下载、坏包拒绝和系统安装确认](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895660) |
| Android 15 | 0.7.2 覆盖 | [值守、文件导入、炮塔试射、主线操作](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895683) |
| Android 15 | 0.8.0 覆盖 | [保留值守、首战、旋转、胜利、重启和完整备份](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895574) |
| Android 15 | 全新安装 | [自动保货、装弹匣、进化、拖动、重启和拆卸](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362897917) |
| Android 16 | 全新安装 | [初始车经火山隧道，升级车头，前往终焉之城迎战归零日轮](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381170259) |
| Android 16 | 全新安装 | [首战、横竖屏、后台恢复和完整备份](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895445) |
| Android 16 | 全新安装 | [通过安卓应用列表中的图标进入游戏](https://github.com/HonmaMeike/Goyyui/actions/runs/51269750265/job/158371468647) |
| Android 16 | 0.8.0 覆盖 | [保留值守、文件导入、炮塔试射、主线发车](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895535) |
| Android 16 | 全新安装 | [横竖选线、强停重启、救援、到站手记、触屏切镜头、追猎](https://github.com/HonmaMeike/Goyyui/actions/runs/51271617059/job/158377516500) |
| Android 16 | 隔离测试包 | [下载、坏包拒绝和系统安装确认](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895504) |
| Android 16 | 0.7.3 测试版覆盖 | [值守、文件导入、炮塔试射、主线操作](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362895431) |
| Android 16 | 全新安装 | [自动保货、装弹匣、进化、拖动、重启和拆卸](https://github.com/HonmaMeike/Goyyui/actions/runs/51267142125/job/158362898208) |

隔离更新测试使用独立包名、测试密钥和本机下载地址，覆盖损坏文件拒绝、下载成功、来源授权、系统确认和更新后保存进度。通过正式 GitHub 渠道的更新结果见[发布说明](https://github.com/HonmaMeike/Goyyui/releases/tag/v0.9.0)。

**回归中遇到的情况**

- Android 14 的 WebView 113 初期有几次退回桌面。[一次覆盖安装日志](https://github.com/HonmaMeike/Goyyui/actions/runs/51271617059/job/158377516141)显示值守保留后，系统记录了依赖进程退出。另一次是在启动 0.8.0 时无法获取战斗中的无障碍界面。测试脚本改为先暂停旧版战斗，再读取控件。模拟器关闭了未成功初始化的 Vulkan 后端。同一 APK 随后通过了 [0.8.0 覆盖、重启、文件导入和主线发车](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381170230)、[铁路救援](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381170483)和[追猎](https://github.com/HonmaMeike/Goyyui/actions/runs/51272715064/job/158381170393)。 还没有证据能确定早期退出由哪一项引起。
- Android 15 的 WebView 124 在暂停时出现[画面与 UI Automator 按钮列表不同步](https://github.com/HonmaMeike/Goyyui/actions/runs/51268473834/job/158367273554)。按 H 后画面已显示车头与回正，列表仍只有原来的视角按钮。复测分别用触摸和键盘切镜头，保留横竖屏、回正和进入追猎的截图。没有在游戏里自动切屏。
- Android 16 的应用列表在首次加载时会加入一排推荐应用。早期模拟点击误入其他应用。脚本现在连续两次确认图标位置不变再点击，复测进入游戏。
- 隐藏首领和并轨反击从新档出发，先安全前往火山隧道，留在第 1 关，接通地线。抵达后把车头升到 2 级，开启智能值守，手动接听高风险线路的电台。早期有一次测试在地图尚未确认选中火山隧道时就发车，实际去了默认的幸存者都市。现在先核对经停站，再发车。

**适用范围**　模拟器可以验证包名签名、系统文件选择器、WebView、触控输入和后台恢复。尚未在实体手机上测量帧率、温度和续航，也未覆盖每一款定制系统。正式包未启用真实支付或广告。

## 从初始列车挑战高风险线

两次实测均用正式版新档，没有导入存档或调整时间。从中央车站出发，点火山隧道，将「逐关前进」切换成「留在第 1 关」。首段走安全线，选择「接通地线」。到站把车头升至 2 级，开启智能值守，保留手动应答。电台由玩家接听，乘务员继续操炮和释放技能。

| 路段 | 切入战斗 | 交战 | 到站记录 |
| --- | :---: | :---: | :---: |
| Android 16<br>终焉之城 | [![迎战归零日轮](preview/frontier-offer.png)](preview/frontier-offer.png) | [![击破两翼](preview/frontier-guard.png)](preview/frontier-guard.png) | [![击落日轮并完成到站结算](preview/frontier-reward.png)](preview/frontier-reward.png) |
| Android 15<br>荒原要塞 | [![并轨反击](preview/frontier-duel.png)](preview/frontier-duel.png) | [![保住物资车后返回原线路](preview/frontier-return.png)](preview/frontier-return.png) | [![反击成功且收到两枚信章](preview/frontier-medal.png)](preview/frontier-medal.png) |

## 离线网页和旧存档

[直接打开 ZIP 内容的测试](https://github.com/HonmaMeike/Goyyui/actions/runs/51267383978/job/158363695505)在离线浏览器从 `file://` 打开说明和游戏。来电后刷新，救援到站，再用原车完成追猎并保货，安装弹匣、选穿甲路线。冷启动后导出 JSON，在另一个浏览器配置里导入，核对路线、战绩、装备、资源和招募，打开 80 位乘务员图鉴。没有 HTTP 或 HTTPS 请求，也没有页面错误。

[Chrome 158](https://github.com/HonmaMeike/Goyyui/actions/runs/51274375301/job/158386572839)、[Firefox 153](https://github.com/HonmaMeike/Goyyui/actions/runs/51274375301/job/158386573208) 和 [WebKit 26.5](https://github.com/HonmaMeike/Goyyui/actions/runs/51274375301/job/158386573625) 在 Linux 上分别通过了[整包离线复测](../tests/archive-play.mjs)。每个引擎使用两个全新的浏览器配置，备份的导出和恢复在同一个引擎内进行。Chrome 和 Firefox 用离线模式。WebKit 的离线模拟首次在加载本地说明页时出错，复测允许读取本地文件并拦截 HTTP、HTTPS 和 WebSocket。三组均未请求外部资源。这里使用 Playwright WebKit，未在 iPhone Safari 上实测。

从六个历史版本标签读取真实的 `Rail.html`，运行旧版后把产生的车队存档交给新版。检查迁移后车库顺序、招募记录、物资和战绩，保存后再次重开。下表每行对应一份测试档。

| 旧版本 | 车体 | 既有招募次数 | 装备券 |
| --- | ---: | ---: | ---: |
| 0.6.0 | 7 节 | 18 | 10 |
| 0.7.0 | 3 节 | 10 | 10 |
| 0.7.1 | 7 节 | 770 | 121 |
| 0.7.2 | 4 节 | 10 | 3 |
| 0.7.3 测试版 | 4 节 | 10 | 3 |
| 0.8.0 | 3 节 | 0 | 11 |

另用 [0.8.0 导出样例](../tests/fixtures/rail-fleet-0.8.0.json) 验证进化路线、组件和追猎记录。完整备份覆盖路线、已回复的电台、主线和远征，测试取消导入、拒绝坏档、确认恢复和再次重启。

## 线路和战斗

- **线路生成**　在两个独立进程中，用相同 256 个种子各检查 41,940 条备选路径和 10,728 次区间预报。逐条验证双向连通、近路条件、气候、事件和高风险终点。两次输出一致，摘要固定在[单元测试](../tests/network.mjs)中。
- **经济与恢复**　实际逐段跑通 13 条线路，验证首通只结算一次。商店、电台和塌桥选项覆盖余额不足、取消、重开与重复回复。对照前台运行与离线往返，手动应答时验证等待、关卡和余额。
- **连续游玩**　[48 份存档](../tests/network-series.mjs)各跑 80 个区间，共完成 3,429 次胜利、98 次战败和 313 次中途取消，含 2,286 次序列化后恢复、208 次交易及 273 条自动往返计划。八类电台的每一种答复均被选到。逐次核对当前位置、日志长度、扣费和首通，验证不能重复结算。并轨在此压力测试里传入胜负回调，实战另测。
- **反击与首领**　键鼠和触屏均完成并轨反击并回到原行程。检查追猎胜负、回线加成与到站奖励。完成归零日轮战，检查两只翼卫、护盾和雷暴脉冲充能。
- **天气与镜头**　覆盖晴朗、阵雨、暴风雪、沙尘暴、雷暴、浓雾，验证暂停时战斗与天气时钟都停下。模拟离线十分钟结算两站，重启检查折返及奖励。
- **触控布局**　从 320 × 568 到 1440 × 900 共 12 种窗口，检查地图、手记、指南、电台、战斗、到站、驻留、车头和自由视角，共 108 组。另测满编 15 节车体、60 门炮、两套辅助系统和 75 个岗位。

## 放置收益对照

[对照脚本](../scripts/balance-network.mjs)使用 7 个起始种子，每个种子跑 3 种模式和 2 个时段，共 42 组。保留初始三节车，无升级、消费、礼包和广告。数字为战斗与行程新增铆币，不含初始余额和另领的离线收益。路线从中央车站经废弃工厂、感染禁区、火山隧道、荒原要塞至冰封矿区，列车长按原路往返。

| 模式 | 留在第一关 12 小时 | 首访招募券 / 首通合金 | 自动推关 1 小时最高关 | 自动推关 1 小时铆币 |
| --- | ---: | ---: | ---: | ---: |
| 普通巡航 | 7,250 | 0 / 0 | 4 | 850 |
| 安全线 | 7,830 | 5 / 5 | 4–7 | 885–1,326 |
| 高风险线 | 10,441 | 5 / 5 | 4 | 1,056 |

固定第一关时，三组各赢 144 次。自动推关的所有样本均有 10 胜 2 败，战败会结束当前行程。高风险单站收益更高，安全线有机会推进更远。换车、换乘客、选其他路线后结果会变。

### 满编列车的一周

[满编测试](../tests/network-capacity.mjs)接着 600 场追猎的压力测试跑，使用额外建造经费，只验证结算与存档。列车有 15 节车体、60 门炮、两套辅助系统和 240 个已装组件，75 个岗位满员。固定在第一关，由列车长接手高风险往返。

- 同样的 12 小时，分别一次结算、每小时和每 5 分钟结算。每次都导出并重读存档，再用相同时间重试。三组各赢 144 次。除记录最后一次离线时段的简报外，三份进度完全相同。
- 连续离线 48 小时，战斗结算仍为 12 小时的 144 次。模拟一周，每天结算两次，共到站 2,016 次，首次探索的 5 张招募券和 5 份合金只发了一次。车厢、装备和追猎记录保持不变。

## 本地复测

安装 Node.js 和 Chromium，准备保留历史标签的完整仓库。详见[接续开发](../接续开发.md)。

```sh
npm ci
npm test
npm run test:history
npm run test:network:seed
node tests/network-series.mjs
npm run test:weather
npm run balance:network
npm run test:hunt:limits
```

本轮通过 164 项游戏单元测试与 8 项 Android 奖励账本测试。网页版使用 Playwright 离线键鼠与模拟触屏操作。视频录制使用游戏时间步进和实际游戏音效，片段有剪辑，录制帧率不代表设备实测帧率。
