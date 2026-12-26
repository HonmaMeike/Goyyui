# 沿线补给的验证记录

## 1.0.1 激励广告接口

[独立测试包](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1-adtest.1/Last-Train-1.0.1-AdTest-preview.apk) · [同签名测试包](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1-adtest.1/Last-Train-1.0.1-AdTest.apk) · [预发布与校验文件](https://github.com/HonmaMeike/Goyyui/releases/tag/v1.0.1-adtest.1) · [安卓实测原图](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1-adtest.1/Last-Train-1.0.1-AdTest-Screens.zip) · [配置与隐私入口](ADS.md)

测试对象为 Android 15 和 16 上的 Google 官方示例应用及激励单元。测试设备是临时、无账号的 GitHub 托管模拟器。每个场景均从干净设备开始，覆盖安装用的旧版从原发布页下载并核对校验值与签名。没有接入真实广告、收款或第三方统计。各地区商用授权、真实付款、激励单元独立库存和实体手机表现仍需在正式投放前按实际渠道核对。

<p align="center">
  <a href="adtest/1.0.1/ready.png"><img src="adtest/1.0.1/ready.png" width="30%" alt="每日补给视频已就绪，铆币 1900"></a>
  <a href="adtest/1.0.1/credited.png"><img src="adtest/1.0.1/credited.png" width="30%" alt="收到奖励，铆币 2080"></a>
  <a href="adtest/1.0.1/early.png"><img src="adtest/1.0.1/early.png" width="30%" alt="另一台模拟器提前退出，铆币 1900，仍能领取一次"></a>
</p>

### 安卓验证

[安卓检查程序](../tests/android-rewarded.mjs)先核对模拟器环境、清单中的示例应用 ID 和五处测试单元。程序通过真实游戏按钮启动 SDK，从原生回调、事务确认、库存和次数核对结果。只操作系统导航、游戏按钮和明确的关闭控件，不点击广告素材或安装推广应用。以下各行链接到单项作业。五处补给共享官方测试单元，独立单元之间的缓存隔离由原生契约测试验证。

| 测试场景 | 实际结果 |
| --- | --- |
| [Android 15 · 每日补给](https://github.com/HonmaMeike/Goyyui/actions/runs/51866110005/job/160352131650) | 覆盖 1.0.1 后保留值守设置。领取免费礼包后为 1,900 铆币，测试视频达标后为 2,080，另获燃料 1、维修包 1 和合金 2。切到后台再回来、转屏和重启均没有重复入账。 |
| [Android 16 · 离线加餐](https://github.com/HonmaMeike/Goyyui/actions/runs/51866617092/job/160353749162) | 实际离开游戏超过 70 秒，铆币从 1,650 增至 1,656。之后仍能免费领取原始收益。 |
| [Android 16 · 工坊急件](https://github.com/HonmaMeike/Goyyui/actions/runs/51867128251/job/160355364142) | 在 1 号炮位选择工坊补给，合金增加 2，铆币保持 1,650。首次脚本误触固定底栏，改用滚动后的控件位置并用同一 APK 复测。 |
| [Android 15 · 战后补给](https://github.com/HonmaMeike/Goyyui/actions/runs/51866617092/job/160353749347) | 主线失守后获得维修包 1、铆币 60，余额为 1,710。原站免费重试成功。 |
| [Android 15 · 车内福利](https://github.com/HonmaMeike/Goyyui/actions/runs/51866617092/job/160353749260) | 独立入口获得燃料 1 和 80 铆币，余额从 1,650 增至 1,730。 |
| [Android 15 · 授权和拒绝](https://github.com/HonmaMeike/Goyyui/actions/runs/51866110005/job/160352131285) | 新装时服务关闭。单独查看 Google 隐私选项没有初始化广告。模拟器上的 UMP 表单选择拒绝后，启用请求被阻止。 |
| [Android 16 · 断网及提前返回](https://github.com/HonmaMeike/Goyyui/actions/runs/51866110005/job/160352131517) | 从 0.7.2 覆盖安装后保留值守。飞行模式、准备完成后断网和视频提前返回均未入账，余额 1,900，当日仍可领取一次。 |
| [Android 16 · 加载中断](https://github.com/HonmaMeike/Goyyui/actions/runs/51866617092/job/160353748963) | SDK 加载时切断网络，没有播放或扣次数。联网后能重新准备，玩家未点观看就不会播放。 |
| [Android 16 · 转屏](https://github.com/HonmaMeike/Goyyui/actions/runs/51866617092/job/160353749181) | Google 全屏界面显示时切换旋转设置两次，回到游戏只得到一笔奖励。 |
| [Android 15 · 并存安装](https://github.com/HonmaMeike/Goyyui/actions/runs/51867998232/job/160358116535) | 独立测试包领取后余额为 2,080。回到正式版后值守仍开启，余额为 1,650，免费礼包仍未领取。 |
| [Android 16 · 切回正式版](https://github.com/HonmaMeike/Goyyui/actions/runs/51867998232/job/160358116680) | 收到 SDK 达标通知后中断进程，直接覆盖安装未修改的 1.0.1 无广告原版。连续两次冷启动均为 2,080 铆币，待入仓物资只发放一次。 |
| [Android 15 · 中断后恢复](https://github.com/HonmaMeike/Goyyui/actions/runs/51867998232/job/160358116318) | 从 0.7.2 覆盖安装。真实奖励回调写入后结束进程，首次重启补发一次，第二次重启后余额仍为 2,080，当天次数已用完。 |
| [Android 15 · 两次读旧档](https://github.com/HonmaMeike/Goyyui/actions/runs/51867998232/job/160358116579) | 通过 Android 文件选择器导出观看前的远征存档。领取后先后导入两次，中间重启。按所选备份恢复至 1,900 铆币，保留本机当日次数，未出现第二笔奖励。 |

第一轮中断恢复的第二次重启跨过了设备当地午夜。每日次数已刷新，铆币仍为 2,080 且库存不变。复测脚本读取设备日期，分别核对免费礼包和激励补给，没有修改设备时间。原图包第 20 和 21 张展示这一变化。一次并存测试在上传截图时失败，表内链接指向已留存截图的复测。

### 复核测试包

同签名测试 APK 的证书指纹为 `fb567191cb9c40ad9dc96e2dcbfc917479e9fa0c16044834e016dc9ec8aba276`。独立预览使用临时签名。校验文件和实测包按文件名对应，切勿把稳定版的校验文件用于测试包。

| 文件 | SHA-256 |
| --- | --- |
| [同签名 APK](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1-adtest.1/Last-Train-1.0.1-AdTest.apk) | `442a51c6340915557b5b7fac806c99ffe544d3d5856c3f8f15463ea81034c7c9` |
| [独立预览 APK](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1-adtest.1/Last-Train-1.0.1-AdTest-preview.apk) | `cb820667ed05104e257ca37cd8229e1b598403523256bbadf57c1304508aeec0` |
| [离线网页 ZIP](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1-adtest.1/Last-Train-1.0.1-Offline-Preview.zip) | `9b6d67bee9d54c1b5d32f8b8e71a6f36db2511b8dfb741bd2f81dd68822bb4c1` |

要复核实播，使用带 KVM 的临时 GitHub 托管 Linux 运行器，先从预发布下载测试 APK，再用[校验文件](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1-adtest.1/Last-Train-1.0.1-AdTest-SHA256SUMS.txt)验证。将之前发布的 [1.0.1 正式 APK](https://github.com/HonmaMeike/Goyyui/releases/download/v1.0.1/Last-Train-1.0.1.apk) 放到 `$RUNNER_TEMP/old-signed.apk`。在仓库根目录运行以下命令。

```bash
set -euo pipefail
file=dist/Last-Train-1.0.1-AdTest.apk
echo "442a51c6340915557b5b7fac806c99ffe544d3d5856c3f8f15463ea81034c7c9  $file" | sha256sum --check
echo "49920f0e62d3853499caf23a2a72a622e926ed838d2ed44b9d15b1eb46c7744f  $RUNNER_TEMP/old-signed.apk" | sha256sum --check
for apk in "$file" "$RUNNER_TEMP/old-signed.apk"; do
  "$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --print-certs "$apk" | grep -F "$(cat android/signer.sha256)"
done
API_LEVEL=35 RAIL_RENDERER=mesa RAIL_PREVIOUS=1.0.1 RAIL_AD_CASE=reward bash scripts/test-android.sh --rewarded "$file"
```

每个场景使用一台新模拟器。`RAIL_AD_CASE` 可设为 `fresh`、`reward`、`offline`、`workshop`、`defeat`、`cabin`、`early`、`load`、`turn`、`restore`、`recover` 或 `stable`。`parallel` 单独使用经过校验的 `-AdTest-preview.apk`，只对正式包检查原签名。`stable` 与 `parallel` 均需指定原版 1.0.1。复核从 0.7.2 升级的场景时换成该版本的原 APK、SHA-256 及 `RAIL_PREVIOUS=0.7.2`。

### 源码与离线验证

- `npm run test:ads:ledger` 在 GitHub 与 Play 两个渠道各通过 20 项检查。其中 12 项覆盖本次的单元路由、一次性回调、撤回、缓存失效、超时、重试、故障、跨日冷却和存储恢复。它们只检查事件处理顺序，没有联网播放或产生收入。
- `npm run test:ads:config` 检查关闭模板、缺少文件、仓库内配置、损坏文件、用示例发布商申请正式构建以及互斥构建选项。Android Lint 两个渠道均为零错误。保留了两条原有提示，涉及本地 WebView 开启 JavaScript 和更新器可用空间检查。APK 另核对签名、应用 ID、权限、SDK 类、单元映射和内置 HTML。
- 游戏的 193 项单元测试通过。浏览器验证覆盖五个入口、未配置入口、拒绝脚本触发、免费玩法、计时和音频恢复、旧凭据入库、备份导入、车库养成、更新器、键鼠与触屏。网页没有接入广告 SDK。另在上海和洛杉矶时区复跑了补给与原生账本测试。
- 经济回归按 7 组种子以 2 倍速巡航，未请求广告。两种免费路线均能扩编至 15 节车厢。理论每日视频物资按最大折算为 2,300 铆币，维修包不折算，详见[经济对照](ADS.md#怎么验证平衡)。

## 0.7.3 历史测试

0.7.3 · 2026 年 12 月 22 日 · [预发布](https://github.com/HonmaMeike/Goyyui/releases/tag/v0.7.3-adtest.1) · [安装与备份](../试玩说明.md) · [关键步骤原图包](https://github.com/HonmaMeike/Goyyui/releases/download/v0.7.3-adtest.1/Last-Train-0.7.3-Test-Screens.zip) · [SHA-256](https://github.com/HonmaMeike/Goyyui/releases/download/v0.7.3-adtest.1/Last-Train-0.7.3-SHA256SUMS.txt)

**验证对象是 Google 官方测试单元。** 使用原包名、原证书和版本码 703。安装前请分别导出主线和远征。所有安卓实测都在无玩家账号、无历史数据的临时 Android 模拟器上开始。升级场景先从 GitHub 安装原版 0.7.2，再通过实际游戏操作生成进度。

| 项目 | 校验值 |
| --- | --- |
| 应用 | `io.github.honmameike.lasttrain` |
| 签名证书 SHA-256 | `fb567191cb9c40ad9dc96e2dcbfc917479e9fa0c16044834e016dc9ec8aba276` |
| 同签名测试 APK SHA-256 | `3541e750671598879ca67c6b7c784a688bd1ae02079ddfd6e76858cffed2f40b` |
| 无广告网页 ZIP SHA-256 | `83eaa99f61372943c541528018440729f49bd77ecda5ccdc8c162819e951b762` |

[测试程序](../tests/android-rewarded.mjs)先核对应用、测试 ID 和模拟器。由 Android 输入事件触发游戏内按钮，检测官方 `AdActivity`，等待 `OnUserEarnedRewardListener`，核对储存、库存和回执确认。仅通过系统返回或 SDK 的明确关闭控件退出。没有模拟成功、点击广告内容或安装广告里的应用。广告中出现的品牌和画面属于相应权利人。

### 真实 SDK 与五个补给点

<p align="center">
  <a href="adtest/ready.png"><img src="adtest/ready.png" width="30%" alt="视频准备完毕，等待玩家主动点击"></a>
  <a href="adtest/test-ad.png"><img src="adtest/test-ad.png" width="30%" alt="Google AdActivity 顶部有 Test Ad 标记"></a>
  <a href="adtest/credited.png"><img src="adtest/credited.png" width="30%" alt="每日补给入仓，铆币余额变为 2080"></a>
</p>

以下链接指向单个测试作业。每个场景都在独立的临时模拟器中运行，由测试脚本操作游戏按钮。每笔成功奖励都核对了 SDK 事件和实际到账结果。部分整批运行还包含其他诊断任务，失败项与复测结果在下文单列。

| 系统与入口 | 观察到的结果 |
| --- | --- |
| [Android 15 每日补给箱](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503996) | 先免费领到 1,900 铆币。视频期间回主屏再回到广告，达标后余额 2,080，另加燃料 1、维修包 1、强化合金 2。横竖屏、再次切后台、撤回及重启后仍只有一笔 |
| [Android 16 离线加餐](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503628) | 实际离开超过 70 秒。加餐 +6 铆币，1,650 → 1,656，额外补给之后仍可领基础收益 |
| [Android 15 工坊急件](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503500) | 库存不足时从炮位进入。合金 +2，1,650 铆币未扣减 |
| [Android 16 战后补给](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503575) | 主线战败后维修包 +1、铆币 +60，1,650 → 1,710。仍从原站免费重试并出现整备画面 |
| [Android 15 车内福利](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503937) | 从生活区单独进入。燃料 +1、铆币 +80，1,650 → 1,730 |

### 网络、撤回和进度

<p align="center">
  <a href="adtest/privacy.png"><img src="adtest/privacy.png" width="30%" alt="未启用广告也可以查询 Google 隐私选项"></a>
  <a href="adtest/early.png"><img src="adtest/early.png" width="30%" alt="提前退出，奖励次数未消耗"></a>
  <a href="adtest/recovered.png"><img src="adtest/recovered.png" width="30%" alt="中断后第二次重启，仍为 2080 铆币"></a>
</p>

- [提前退出和断网](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503512)　打开飞行模式，授权请求无法继续。网络恢复后能准备视频。准备完再断网，拒绝展示且不扣次数。恢复网络手动重试，视频启动后通过安卓返回，在达到奖励条件前退出。余额仍为 1,900，免费礼包已领，视频次数还有 1 次。
- [加载失败](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503559)　在 SDK 进入加载状态时关闭模拟器网络。实际接收到加载失败，没有扣次数或播放。恢复后重新准备成功，没有自动展示。
- [回调后终止进程](https://github.com/HonmaMeike/Goyyui/actions/runs/51141315444/job/157937503459)　等到真实奖励写入原生凭据、游戏尚未确认时结束进程。冷启动进入巡航后补记一笔。第二次完整重启后仍为 2,080，当天视频次数仍用完。
- [播放期间旋转](https://github.com/HonmaMeike/Goyyui/actions/runs/51142143981/job/157940404141)　向 Android 16 发送横屏和竖屏指令。这条 Google 素材锁定竖屏，整个过程只结算一次。另在实际游戏页核对了横屏和竖屏布局。
- [导入旧备份两次](https://github.com/HonmaMeike/Goyyui/actions/runs/51143931958/job/157946602611)　先导出余额 1,900 的进度，播放测试视频后增至 2,080。两次通过系统选择器导入这份旧存档，中间重启应用。库存按玩家指定的备份恢复，余额回到 1,900，原生当日限额始终有效。全程只出现一次达标凭据写入。
- 地区隐私选择　[Android 15](https://github.com/HonmaMeike/Goyyui/actions/runs/51143682289/job/157945733933)、[Android 16](https://github.com/HonmaMeike/Goyyui/actions/runs/51143682289/job/157945733266) 打开官方测试应用的 Google 地区表单。选择拒绝出售或共享并保存。再次点游戏内启用后，仍显示未获授权。检查应用事件，未启动广告初始化或加载。仅查询地区选项没有请求广告。[Android 14 另一台模拟器](https://github.com/HonmaMeike/Goyyui/actions/runs/51144930939/job/157950049322)的 UMP 返回当前地区没有可用表单。该设备保持广告关闭，未把这一情形计为表单拒绝。

<p align="center">
  <a href="adtest/opt-out.png"><img src="adtest/opt-out.png" width="30%" alt="Google 测试应用的地区隐私拒绝选项"></a>
  <a href="adtest/declined.png"><img src="adtest/declined.png" width="30%" alt="保留地区拒绝选择，广告服务未启用"></a>
  <a href="adtest/icon.png"><img src="adtest/icon.png" width="30%" alt="系统应用详情页中的装甲列车图标"></a>
</p>

### 安装图标和启动

[在 Android 15 的应用列表里启动游戏](https://github.com/HonmaMeike/Goyyui/actions/runs/51146631613/job/157955945471)。应用列表最下排的红色机车经过系统圆形裁切，点击它会进入主菜单。两张系统原始截图可点击放大。

解包对比 0.7.1、0.7.2 的 GitHub 正式包和 0.7.3 测试包，三个版本都使用同一幅[红色机车原画](artwork/locomotive.png)。已核对 Android 清单引用、自适应图标图层和 512 像素图标资源，网页图标与主菜单都内嵌相同的 128 像素缩略图。只想使用新图标可安装 [0.7.2 正式版](https://github.com/HonmaMeike/Goyyui/releases/tag/v0.7.2)。

<p align="center">
  <a href="adtest/launcher.png"><img src="adtest/launcher.png" width="36%" alt="安卓应用列表最后一排的末日列车图标"></a>
  <a href="adtest/launched.png"><img src="adtest/launched.png" width="36%" alt="从圆形图标启动后显示的主菜单"></a>
</p>

### 覆盖安装和兼容性

[Android 15](https://github.com/HonmaMeike/Goyyui/actions/runs/51142948672/job/157943227345) 和 [Android 16](https://github.com/HonmaMeike/Goyyui/actions/runs/51148893909/job/157963830337) 都用 [系统操作测试](../tests/android-smoke.mjs) 验证了原签名覆盖、旧档值守状态、应用图标、导出和重新导入、屏幕旋转、系统返回、键盘快捷键、试射、车库、视角和主线发车。早期运行有模拟器进程退出、旧版启动缓慢、旧版值守开关未响应和离线弹窗抢先出现的情况。在新的干净模拟器中复测。安装候选包前先检查旧版面板确实已开启值守，恢复巡航前处理已出现的离线收益提示。

原生测试也遇到模拟器图形兼容和授权网络错误。Android 14 的默认 WebView 113 配合部分 SwiftShader 配置会使模拟器退出。改用 Mesa 复测。首次 UMP 网络错误时，授权保持关闭。 [Android 14 车内入口复测](https://github.com/HonmaMeike/Goyyui/actions/runs/51143931958/job/157946603444)在新的可联网模拟器上记录了测试广告和一次入账。

早期的地区表单检查只识别了部分英文标题，部分 WebView 也未报告单选框选中状态。Android 14 有一次点击文字没有改变选项，测试当场中止，未提交表单。复测改为核对表单文字和拒绝标记后再保存。导入回归用独立进程计数，避免长流程覆盖早期的系统日志。

### 代码回归与限制

- `npm test` 包含 125 个 JavaScript 单元测试和键鼠、触屏、离线网页操作。涵盖 12 种尺寸、46 个页面与弹窗、80 人图鉴、装备抽取、车厢和炮塔升星、车头动力、炮位强化、更新、导入导出。另跑七区巡航、两条主线、救援、急援、各章双结局、满编 28 炮和访客测试。修正了一处主线测试时序。手动射击打断蓄力后，现在显式按下放电键，分别验证手动打断和电弧炮放电。两条键鼠路线均已跑通。
- 通过旧版实际游戏文件加载 0.7.0、0.7.1、0.7.2 备份，再在同一浏览器存储切换至 0.7.3。核对车队、乘客、抽取记录、物资初始值和新操作能持续保存。读档样本另覆盖 0.4 到 0.6。
- 两个安卓渠道各执行 8 个 [Java 账本和授权测试](../android/ads/test/RewardBookTest.java)。用重复、迟到和跨日的方法调用检查幂等性，用存储失败、损坏账本和中途重启检查保护行为。没有为制造重复回调而重复播放广告。实际成功场景的 SDK 每次只回调一次。
- [Android 15](https://github.com/HonmaMeike/Goyyui/actions/runs/51147058876/job/157957448347) 与 [Android 16](https://github.com/HonmaMeike/Goyyui/actions/runs/51147058876/job/157957447667) 额外运行了[更新器故障回归](../tests/android-update.mjs)。独立测试包名、临时证书和本机测试下载源。两次都验证了拦截站外跳转、取消下载、拒绝校验值不匹配和签名错误、重启后离线找回已验证文件、系统授权、取消和确认安装、升级保留值守。这不会把预发布推送给正式版。此前 0.7.1 从 GitHub 下载并实际升级 0.7.2 的结果见[正式发行说明](https://github.com/HonmaMeike/Goyyui/releases/tag/v0.7.2)。
- 从暂存的发布源码重新执行 `npm ci` 和构建。同一签名的 APK 与原包逐字节相同。重新打包的离线 ZIP 含有打包时间，解压后的五个文件均与待发布的版本逐字节相同。
- 比对 APK 与 ZIP 的 `Rail.html` 完全一致，离线网页没有广告 SDK 或测试单元 ID。默认无广告、Gradle 无广告、Google 测试广告和 Play 渠道均经过构建检查。未提供外部审核配置时商业构建被拒绝。Play 产物去掉了安装权限、安装服务和更新器。Android Lint 无错误，保留两项提示，分别涉及离线 WebView 所需的 JavaScript 和更新器保守的剩余空间检查。
- [键鼠和触屏界面测试](../tests/reward-controls.mjs)单独输入无库存、连接超时、服务不可用、拒绝授权等错误状态。没有可用视频时不显示观看按钮，不会自动重试展示，不改变库存。仍可操作每日免费礼包并领到全部基础离线铆币，广告事务标识保持空白。该测试还核对了战斗、计时与音频的暂停和恢复。[物资单元测试](../tests/supply.mjs)另核对了外勤剩余时间不变。测试端点不能播放广告或发放奖励。
- 未在实体手机上测温升、耗电、厂商后台限制或全部 Android 版本。无填充属于由 Google 决定的库存状态，本轮没有人为制造或宣称观察到真实无填充。不能用离线失败代替无填充验收。
- 官方测试应用没有真实账户、真实结算和工作室自己的地区授权消息。正式投放仍关闭。Google 政策网页在当前构建网络中受限。上线前需在可访问的环境完成[政策、年龄、隐私、数据安全与发布核对](PLAY-DATA-SAFETY.md)。

### 如何复核

想看原图可以解压测试截图包，在解压目录运行 `sha256sum --check SHA256SUMS.txt`。包内 `README.txt` 逐组列出测试入口、Android 版本和对应作业链接。视频文件为离线游戏逐帧实录。前半段从新档领取免费物资，测试合金抵扣并进场试射。后半段通过游戏导入七节车厢的测试存档，展示自由视角和主线火力。实际广告展示和入账证据见截图包。

开发时先执行 `npm ci`、`npm test`、`npm run test:ads:ledger` 和 `npm run balance:supply`。只看界面失败状态可执行 `npm run test:rewards` 和 `npm run test:rewards:touch`。需要实际验证 SDK 时，使用一次性、未登录的 GitHub 托管 Linux 模拟器，安装 JDK 21、Node 22 或 24、Android SDK 36 并启用 KVM。每个场景从新设备开始。下面是复核每日补给的一次性命令，使用已发布的测试 APK，不需要签名密钥。

```bash
set -euo pipefail
test "$RUNNER_ENVIRONMENT" = github-hosted
base=https://github.com/HonmaMeike/Goyyui/releases/download
file=dist/Last-Train-0.7.3-AdTest.apk
previous="$RUNNER_TEMP/old-signed.apk"
tools="$ANDROID_HOME/build-tools/36.0.0"
curl -fsSL "$base/v0.7.2/Last-Train-0.7.2.apk" -o "$previous"
curl -fsSL "$base/v0.7.3-adtest.1/Last-Train-0.7.3-AdTest.apk" -o "$file"
echo "0b3ea189d2ba083dd0788d2642766bb73ebda3b59e920a59c03bb7308d6bf67a  $previous" | sha256sum --check
echo "3541e750671598879ca67c6b7c784a688bd1ae02079ddfd6e76858cffed2f40b  $file" | sha256sum --check
for apk in "$previous" "$file"; do
  "$tools/apksigner" verify --print-certs "$apk" | grep -F 'Signer #1 certificate SHA-256 digest: fb567191cb9c40ad9dc96e2dcbfc917479e9fa0c16044834e016dc9ec8aba276'
done
"$tools/aapt2" dump xmltree "$file" --file AndroidManifest.xml | grep -F 'ca-app-pub-3940256099942544~3347511713'
API_LEVEL=35 RAIL_AD_CASE=reward bash scripts/test-android.sh --rewarded "$file"
```

测试程序还会核对模拟器、应用未安装及 DEX 内唯一的测试激励单元。可按目的为 `RAIL_AD_CASE` 选择 `early`、`load`、`fresh`、`turn`、`recover`、`restore`、`workshop`、`offline`、`defeat` 或 `cabin`。只在可控的测试设备上按需验证，勿使用生产广告。参与试玩无需运行上述命令。
