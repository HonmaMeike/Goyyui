# 安卓自选视频补给

0.7.3「沿线补给」· HonmaMeike Studio

**正式投放关闭。** [安卓测试包](https://github.com/HonmaMeike/Goyyui/releases/tag/v0.7.3-adtest.1)使用 Google 官方测试应用和激励广告单元。画面带测试标记，播放由真实 SDK 处理。满足条件后得到本机游戏物资，没有可结算的广告收入。无需也不应点击广告内容。稳定版 1.0.1 和[离线网页版](../dist/Rail.html)都可以全程离线玩。

[玩法与备份](../试玩说明.md) · [实测记录](AD_TESTS.md) · [隐私说明](PRIVACY.md) · [Play 数据安全工作稿](PLAY-DATA-SAFETY.md) · [第三方许可](OPEN_SOURCE.md)

## 从测试包升到 1.0.1

可在原机覆盖安装同签名的 [1.0.1 正式包](https://github.com/HonmaMeike/Goyyui/releases/tag/v1.0.1)。这个版本不带移动广告或授权 SDK，不启用正式投放。若 0.7.3 上次已获奖但未确认，原设备会通过只读状态和确认接口 `RailCargo` 将待入库物资交给巡航存档。这个接口不能请求广告、创建交易、修改限额或读取其他设备数据。网页完全没有原生桥。不可通过导入文件生成新的广告奖励。

## 试玩 0.7.3

1. **先备份两份进度。** 主菜单「存档」导出主线，再在「列车巡航 → 设置与存档」导出远征。测试包沿用 `io.github.honmameike.lasttrain` 和[原签名证书](../android/signer.sha256)，`versionCode` 为 703。可覆盖安装 0.7.2。安卓一般不允许直接降级，0.7.2 也不能读取格式 6。请保留升级前的文件。已经安装 0.8.0 或后续正式版的设备请勿卸载或降级。可使用独立包名的本地测试构建。
2. 在「列车巡航 → 设置与存档 → 物资仓」先领每日免费礼包。断网也能领。合金可用于单级炮位强化的铆币折扣，维修包可在巡航车体受损时使用，燃料可以折算成铆币。
3. 在「广告与隐私」阅读说明。达到当地独立同意年龄且希望测试时，手动启用本次广告。根据地区完成 Google 授权。也可以单独查询 Google 隐私选项，查询不会开启广告。
4. 返回补给站。确认奖励后点「观看测试广告」。视频就绪、倒计时结束、触碰素材、关闭视频本身都不会发奖。游戏只接受 SDK 达到奖励条件的回调。返回后核对「补给已入仓」和库存。
5. 退出时可在「广告与隐私」撤回。修改可用的 Google 地区选项后，需主动重新启用才会再准备视频。每次冷启动默认关闭。

## 配置与免费路线

[`src/rewardPolicy.json`](../src/rewardPolicy.json) 是统一配置。前端读取同一份规则预告物资，原生端从 APK 内的同名文件独立计算与限额。修改后要重新构建、检查 APK 并更新经济回归。没有远程广告脚本或下发任意奖励的接口。

| 键与入口 | 每次奖励 | 每日次数 | 冷却 | 条件 |
| --- | --- | ---: | ---: | --- |
| `offline` 巡航收益 | 实际新增铆币 × 20%，向下取整，上限 600 | 2 | 1,800 秒 | 离开至少 1 分钟，新增收益足以折算至少 1 铆币。每次离线结算只奖一次 |
| `daily` 每日补给箱 | 燃料 1、铆币 180、维修包 1、强化合金 2 | 1 | 0 秒 | 与每日免费礼包分开计数 |
| `workshop` 炮位工坊 | 强化合金 2 | 2 | 900 秒 | 现有合金不足一次折扣。保留纯铆币升级 |
| `defeat` 战后补给 | 维修包 1、铆币 60 | 2 | 900 秒 | 主线失守或值守战报有失利记录，每次失利仅一次，保留免费重试 |
| `cabin` 车内补给站 | 燃料 1、铆币 80 | 1 | 0 秒 | 从车内福利入口进入 |

- 根级和各 `placements` 项的 `enabled`、`dailyLimit`、`cooldownSeconds` 控制开关、次数和间隔。全站每天最多 5 次，间隔至少 90 秒。频次同时满足全局和单入口规则，达到奖励条件才占次数。资格以打开视频时的本地日期判断，间隔从回调时计算。
- `reward` 中的正整数对应 `fuel`、`coins`、`repair` 和 `alloy`。离线项单独按 `percent` 和 `coinCap` 计算，战利品和已经积攒的本金不计入。
- `supplies.morning` 与 `firstBoss` 都固定赠送燃料 1、维修包 1、合金 2。`fuelMinutes` 和 `fuelCoinCap` 控制每桶折算 3 分钟收入、上限 300。`repairPercent` 为最大耐久的 25%。`alloyCost`、`alloyDiscount` 和 `alloyCoinCap` 控制消耗 2 合金抵扣单次升级 25% 费用、最多 120 铆币。无需广告即可获取这三种物资。
- 广告奖励不含招募券、补给券、星晶、装备或角色，不改变概率、保底、车头牵引或关卡难度。物资仅供游戏内使用，不能交易、转让或提现。

## 怎么验证平衡

以下是 1.0.1 当前代码的对照测试。正式安装包不含广告 SDK，补给上限按测试配置计算。运行 `npm run balance:supply`。按 60 Hz 运行实际巡航，固定 7 个随机种子、战斗 2 倍速、开启值守、每战后立即投资。两组都不点视频、不领模拟充值。读菜单和排班不耗现实时间，这是可重复比较的条件，不能据此推算每位玩家的通关时间。

| 路线 | 60 分钟最高关区间 | 60 分钟炮塔数 | 60 分钟总资金 | 75 分钟车体数 |
| --- | ---: | ---: | ---: | ---: |
| 只用铆币强化，不用库存物资 | 134–240 | 30–37 | 249,624 起 | 15 |
| 使用免费燃料、合金、手动维修 | 165–333 | 32–40 | 315,014 起 | 15 |

总资金含初始余额及已投入升级的铆币。取最大折算、两次长离线、五次最有价值的补给，理论日上限折合 2,300 铆币，约为上表最低首小时总资金的 0.92%。维修包没有铆币兑换价，未计入。该比较不能衡量首分钟、慢速玩家或所有流派的体验。调整规则时也要检查免费开局、首领重试和长期挂机。

## 构建和渠道

需要 Node.js 22 或 24、JDK 21、Android SDK Platform 36、Build Tools 36.0.0、zip、unzip。设置 `JAVA_HOME` 和 `ANDROID_HOME`，执行 `npm ci`。普通 APK 保留原有 SDK 工具链。涉及 Google 依赖或 Play 渠道时使用仓库的 Gradle Wrapper 9.9.4、AGP 9.5.3、Google Maven 和 Maven Central。首次构建需下载依赖。

| 命令 | 产物与权限 |
| --- | --- |
| `npm run pack:web` | 离线网页和图鉴、角色表、两份指南。无原生 SDK |
| `npm run apk` / `npm run apk:release` | 无广告模块的独立预览 / 正式签名 GitHub 版 |
| `npm run apk:ads` | 带测试模块的 `.preview` 包，临时签名。适合与正式版并存 |
| `npm run apk:ads:release` | 正式签名 `Last-Train-版本-AdTest.apk`，**只用测试 ID** |
| `npm run apk:play:preview` | Play 渠道的本地测试 APK。移除 GitHub 更新实现、文件提供器及 `REQUEST_INSTALL_PACKAGES`。未上架 |

`--release` 只选择原包名和证书。正式签名配置方法见[接续开发](../接续开发.md)。构建脚本比对实际签名、版本、权限、渠道类、SDK 是否存在、广告 ID、内置规则、许可和游戏文件。GitHub 游戏更新只识别正式发布的 `v主.次.修` 和 `Last-Train-主.次.修.apk`，跳过本次预发布。

测试依赖按 Google 的[官方示例](https://github.com/googleads/googleads-mobile-android-examples/tree/4237528a2f538f5a7b6549ba973232a468b4d6e6/java/admob/RewardedVideoExample/app)和 Maven 产物锁定为 `play-services-ads:25.6.0` 及 `user-messaging-platform:4.0.0`。示例应用为 `ca-app-pub-3940256099942544~3347511713`，激励视频为 `ca-app-pub-3940256099942544/5224354917`。测试包不会读取正式 ID。

## 数据流与故障处理

- [TrainActivity](../android/src/TrainActivity.java) 只为固定的本地游戏响应主文档请求。禁止网络加载、文件访问、子框架、弹窗和外部页面导航。Google SDK 在安卓原生层管理自己的界面。
- [RewardSession](../src/gameRewards.js) 检查可信点击、前台、当前弹窗、可写存档和资格，短暂停止输入、计时及声音。原生 [RewardPort](../android/ads/src/sdk/RewardPort.java) 只提供状态、请求取走一次性操作和确认入账三项能力。页面无法传入任意网址、原生指令、广告 ID 或自定奖励金额。
- [PrivacyGate](../android/ads/src/sdk/PrivacyGate.java) 先向 UMP 刷新状态，需要时由 Google 展示表单。同时检查本次明确启用、UMP 可请求状态及适用的存储、供应商和拒绝信号。已有的 GPP 地区拒绝信号由 IAB Tech Lab 编解码库 3.2.5 在本机解析，禁止出售、共享或定向广告等选择会阻止投放。要求显示隐私入口与拒绝是两个独立状态。未知或未获授权则不投放。查询地区选项本身不会启用广告。上线前必须实测自有应用的地区选择和受众配置。
- [AdsRuntime](../android/ads/src/sdk/AdsRuntime.java) 按进程合并初始化，禁用发布商第一方 ID 和个性化，素材上限 G。仅准备一条广告，50 分钟后弃用。授权信息请求、初始化、预加载和未能打开界面的等待上限分别为 25、45、35 和 15 秒。SDK 窗口正常展示时不会按计时发奖。网络错误或无库存仅在前台、仍获授权时最多追加两次预加载，分别等待 30、120 秒。重试不会自动播放。
- [RewardBook](../android/src/RewardBook.java) 为每次尝试创建 UUID。只有官方 `OnUserEarnedRewardListener` 能把一次奖励及次数一起写入 [AtomicFile 私有记录](../android/src/DeviceLedger.java)。提前关闭、加载失败、重复通知和结束后的迟到通知不新增奖励。关闭后 [游戏端](../src/fleetSupply.js) 写入物资与 `freight.lastTx`，回读成功才确认清除原生待入账项。
- 若进程在回调后中断，下次进入巡航继续入账。若中断发生在本地存档写完之后，相同标识只重试确认。待入账时暂停导入和下一次领取。旧档导入不会重置本机广告限额、离线或战败的防重时间。存储不足或冲突时不覆盖玩家的文件。
- 这些保障针对**同一安装的正常重启、重复回调和读档**。纯本机系统不具备跨设备、卸载清零或篡改系统时钟后的服务器防作弊能力。若未来引入账号同步或可交易经济，需要先设计可信的服务端校验与账本。

## 审核配置

默认 `adMode=off`。测试模式硬编码官方示例 ID。只有 `--ads-reviewed --release` 才会尝试从 `RAIL_ADMOB_CONFIG` 指向的仓库外绝对路径读取真实配置。示例保持全部关闭。

```json
{
  "enabled": false,
  "accountApproved": false,
  "appApproved": false,
  "consentReviewed": false,
  "ageReviewed": false,
  "policiesReviewed": false,
  "dataSafetyReviewed": false,
  "appId": "",
  "rewardedId": ""
}
```

构建会拒绝缺项、未审核、示例发布商、格式错误或非同一发布商的真实 ID 组合。标记只记录维护者核对结果，无法代替 Google 审核。完成[上线核对单](PLAY-DATA-SAFETY.md)并获得用户授权之前，不要启用。广告 ID 会包含在对应应用内，付款凭证、密钥和账号访问令牌永远不应写入这个文件。
