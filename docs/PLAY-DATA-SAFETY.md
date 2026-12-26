# 正式投放前的核对单

**当前状态为关闭商业投放。** 1.0.1 的 AdTest 开发包与 0.7.3 的安卓公开测试包只使用 Google 示例应用与激励单元。测试模式不监听广告价值。原生层预留的价值回调没有接入统计服务。未配置真实应用、广告单元、收款资料或 Play 商店条目。这里列出需核对的项目，不构成已经通过审核的声明。

## 先核对构建渠道

| 版本 | SDK 和外部请求 | 需要确认 |
| --- | --- | --- |
| 离线网页 | 无广告 SDK。玩家主动检查更新或开启启动检查时访问 GitHub | 导出的文件由玩家管理，浏览器存储与安卓隔离 |
| GitHub 默认 APK | 不含 Google 广告模块。保留 GitHub 更新和安卓安装确认 | 独立分发。不得把带自行安装功能的 APK 直接提交商店 |
| GitHub AdTest | Google Mobile Ads 25.6.0、UMP 4.0.0，正式包名与签名，只有官方测试 ID | 仍然会产生真实的测试网络请求。没有生产广告展示、点击收入或结算 |
| Play 构建 | 删除安装权限、安装文件提供器和 GitHub 更新实现。广告按构建模式决定 | 测试了本地 APK 构建。尚未上传 Play、建立商店受众声明、完成签名托管或验证实际 AAB |

## 数据安全表工作稿

针对**实际拟提交的产物**，按发行地区、用户选项、依赖清单及最新 SDK 披露核实收集、共享、临时处理、加密、是否可选和处理目的。Google 提供的广告功能在关闭时仍有 SDK 组件存在。不能只根据网页离线或游戏无账号选择“无数据收集”。

| 数据类别 | 对应路径或 SDK | 发布前应确认 |
| --- | --- | --- |
| 粗略位置、IP 地址 | UMP 和 Google Mobile Ads 的联网请求，单独分发的更新请求 | IP 推断位置、地区授权、广告展示、防欺诈以及所在地处理要求，游戏未申请 GPS |
| 设备或其他标识符 | Google 服务、可能的应用实例或 App Set 标识 | 已移除广告 ID 和广告服务相关清单权限，并关闭发布商第一方 ID。仍需核实 SDK 对其他标识符的处理和商店广告 ID 声明 |
| 应用活动、应用互动 | 广告请求、展示及用户主动互动，Google 的授权选择 | 广告、衡量、合规和反作弊目的，是否共享以及可选性。项目没有自行上传角色、闯关、抽卡或购买记录 |
| 应用信息与性能 | Google SDK 的诊断、设备与版本信息 | 崩溃日志、诊断和性能等分类，保留期限和跨境处理。测试日志只含本机事件码，正式模式不写此日志 |
| 游戏进度和导出文件 | WebView 本地存储、私有奖励账本及用户选择的系统文件位置 | 核对没有经网络上传。用户主动选择的网盘由相应服务商处理。卸载、清除应用数据和删除备份是不同操作 |
| 财务、账号和支付 | 当前无游戏账号，没有真实交易或收款 SDK | 模拟充值只修改本机试玩星晶。若将来接入真实支付或账号，先重新评估支付、删除、退款和披露要求 |

## 上线前需逐项完成

- [ ] 在 AdMob 核对正确的开发者、应用包名 `io.github.honmameike.lasttrain`、商店绑定、应用和账号审核、广告单元类型、政策中心、地区限制与收款条件。收款账户操作由账户持有人在官方控制台进行。密钥、密码、证件和收款资料不进入仓库或应用。
- [ ] 根据实际受众完成目标年龄、内容分级、家庭政策、是否含广告等声明。当前主动确认按当地独立同意年龄设计，广告素材分级上限为 G。若涉及儿童、混龄或年龄不明受众，需要先确定年龄筛选、儿童适用处理和可用 SDK，再决定是否开放。仅限制素材分级不足以解决这些问题。
- [ ] 在 AdMob 的隐私与消息中配置所有适用地区的消息、供应商和语言。核对 EEA、英国、瑞士、美国适用州及其他发行地区要求。用正式应用关联的测试设备验证授权、拒绝、撤回、地区变化和重新启动。未能确认授权时应关闭投放。官方示例应用的 UMP 返回值不能替代对自有表单的验证。
- [ ] 逐一核对五个激励入口。奖励、达成条件和可用次数在观看前可见，玩家自行选择，关闭和点击素材本身都不发奖，奖励不可交易、不可转让或提现。确认没有自动展示、虚假倒计时、诱导点击、强制跳转或绕过系统安装确认的行为。
- [ ] 发布持续可访问的隐私政策网页和有效的隐私联系渠道，覆盖工作室、应用和最终 SDK 的行为、共享、保留、撤回、删除与未成年人处理。可从[当前说明](PRIVACY.md)开始。确保商店与应用内信息一致。
- [ ] 在商店开发者网站使用自己控制的域名。从 AdMob 复制经核对的授权行，按 [app-ads.txt 模板](app-ads.txt.example) 放在该域名根路径的 `/app-ads.txt`，允许公开读取并在 AdMob 检查抓取结果。使用发布商 ID，应用 ID 和单元 ID 不能代替它。本仓库的示例文件没有授权效力。
- [ ] 对 Play 产物检查依赖、最终合并清单、字节码、网络行为、签名方案、版本号和存档迁移。不得在 Play 版本内从 GitHub 下载 APK 更新。若采用 Play App Signing，先确认与现有安装证书和迁移计划的兼容性。
- [ ] 记录本次核对日期、SDK 版本、受众、地区、控制台审核状态和最终商店表单。配置变动或升级 SDK 后重新检查。全部完成、用户提供真实 ID 并明确同意后，才可在私有构建环境中使用 [审核配置](ADS.md)。

## 需要复核的官方资料

- [Android 快速入门](https://developers.google.com/admob/android/quick-start) · [激励广告](https://developers.google.com/admob/android/rewarded) · [测试广告](https://developers.google.com/admob/android/test-ads) · [UMP](https://developers.google.com/admob/android/privacy)
- [Mobile Ads SDK 数据披露](https://developers.google.com/admob/android/privacy/play-data-disclosure) · [Play 数据安全表](https://support.google.com/googleplay/android-developer/answer/10787469) · [用户数据政策](https://support.google.com/googleplay/android-developer/answer/10144311)
- [提供奖励的广告单元政策](https://support.google.com/admob/answer/7313578) · [AdMob 政策中心](https://support.google.com/admob/answer/6128543) · [配置 app-ads.txt](https://support.google.com/admob/answer/9363762)
- [欧盟用户同意政策](https://www.google.com/about/company/user-consent-policy/) · [Play 家庭政策](https://support.google.com/googleplay/android-developer/answer/9893335) · [安装权限政策](https://support.google.com/googleplay/android-developer/answer/12085295)

开发阶段通过 Google Maven 和[官方 Android 示例](https://github.com/googleads/googleads-mobile-android-examples/tree/4237528a2f538f5a7b6549ba973232a468b4d6e6/java/admob/RewardedVideoExample/app)核对依赖与测试 ID。当前构建环境未能访问 Google 的政策和开发文档网页，最新政策逐条复核仍待完成，所有正式审核标记保持关闭。
