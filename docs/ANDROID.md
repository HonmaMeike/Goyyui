# 末日列车 · 安卓安装和存档迁移

[下载 2.0.0 正式版](https://github.com/HonmaMeike/Goyyui/releases/download/v2.0.0/Last-Train-2.0.0-Android.apk)　·　[并装预览版](https://github.com/HonmaMeike/Goyyui/releases/download/v2.0.0/Last-Train-2.0.0-preview.apk)　·　[离线网页版](https://github.com/HonmaMeike/Goyyui/releases/download/v2.0.0/Last-Train-2.0.0-Play.zip)

安卓正式版从 **1.6.1** 起改用新签名，包名仍为 `io.github.honmameike.lasttrain`。打开正式版时，图标下写着「末日列车」。首次游玩，直接安装正式版即可。需要 Android 8 及以上、较新的系统 WebView 和 WebGL 2。游戏可离线玩，无账号、云存档或广告 SDK。

**有进度时先备份。** 卸载应用会删除该应用的本机数据。恢复会替换备份内包含的进度，不能合并两个车队。如果目标应用也有进度，先单独导出，给文件加上能区分的名字。保留各版本的原始文件，旧版读不了新版的部分存档。

## 我正在玩 1.9.0、1.8.0、1.7.0 或 1.6.1 安卓正式版

2.0.0 沿用原有车队、乘客、线路和无尽进度。图形选项只保存在当前设备上。升级后在整备站点「鸣钟归航」即可接到旧港的求救信号。可以继续原有的万怪无尽战局。旧港和无尽各有独立的续战记录。更新前请先保留一份完整备份，旧版无法导入更新后写回的新版存档。

在车站点「更新 → 下载更新」，校验完成后选择「安装更新」。也可以从本页直接下载 2.0.0 正式包，使用系统安装器覆盖。这些版本的包名、签名一致，**保留原应用，无需卸载**。如果系统提示冲突，请先核对正在使用的版本，切勿清除数据。

1.7.0 起，游戏会在跳转安装授权和系统安装器前检查本机存档。如果未能确认进度写入，先检查剩余空间，点「重试保存」或「导出备份」。导出的内容以通过校验的进度为准。游戏内更新以外的手动安装由系统直接处理，建议安装前先在游戏里备份。

## 我正在玩预览版

2.0.0 的并装预览包名为 `io.github.honmameike.lasttrain.v20000.preview`。它与正式版、1.9.0 预览版分开安装。每个应用单独保存进度。

1. 先保留预览版。在车站点存档图标进入「行车日志」，选择「完整备份」。用安卓文件选择器保存在「下载」或其他应用外的位置。不要只导出列车或旧线。
2. 安装正式版，它能与预览版同时保留。若手机已装 1.3.3 或更早的正式版，先按下节保护旧进度。
3. 打开图标下没有「预览」的《末日列车》，进入「行车日志 → 导入存档」，选择刚才保存的文件，核对摘要后点「确认恢复」。
4. 退出再打开，检查关卡、车厢、乘客和物资。确认无误前保留原应用和备份文件。新手课程是否跳过只保存在当前应用，可以自行跳过或重看。

## 我正在玩 1.3.3 或更早的正式版

旧签名和新签名不同，安卓会拒绝直接覆盖安装。出现「应用未安装」或「与现有软件包冲突」时，**先别卸载，也别清除数据**。

1. 在旧版「行车日志」里导出完整备份，保存到应用外，再留一份副本。0.7.x 的主线与远征要分开导出，参见[旧档说明](../试玩说明.md#完整备份与旧档)。
2. 安装上方的 **2.0.0 并装预览版**。选择「导入存档」，用副本恢复。重开预览版，核对关卡、乘客、车队和物资。已有预览进度的玩家也可在电脑解压离线网页版，在独立浏览器配置中核对。
3. 如果无法打开文件、数据不全或找不到备份，停在这一步，保留旧应用。确认副本可用且原备份仍在应用外，才可以卸载旧正式版。
4. 安装 2.0.0 正式版，再导入已验证的备份，重开并核对。旧版分开导入的进度请先在预览版内做一次新的完整备份。等核对完毕再决定是否移除预览版。

## 以后怎么更新

1. 在 1.6.1 或之后的正式版点车站的「更新」，也可进「设置与存档 → 检查更新」。启动检查默认关闭，开启后每 24 小时最多自动检查一次。断网不影响游戏。
2. 有新版本时，点「下载更新」。可以取消。游戏会校验大小、SHA-256、包名、版本和签名。
3. 安装时若安卓要求授权，可只给《末日列车》允许此来源安装的权限，再返回游戏点「安装更新」，由安卓系统确认。完成后可以关闭这项权限。直接覆盖安装同签名后续正式版即可，保留备份，无需卸载。

1.3.3 及以前的更新器可能显示「新版附件尚未就绪」，旧签名包不能直接换签。并装预览包的存档和更新渠道也独立。

## 游戏内更新实测

### 1.9.0 升至 2.0.0「鸣钟归航」

**从游戏里更新**　[Android 15](https://github.com/HonmaMeike/Goyyui/actions/runs/53113862690)　·　[Android 16](https://github.com/HonmaMeike/Goyyui/actions/runs/53113865705)

两台模拟器都从 GitHub 安装了 1.9.0 正式版，在无尽第 1 波中途保存。回到车站点「检查更新」，下载 2.0.0。显示「安装包已校验」后允许这个来源安装应用，回游戏点「安装更新」，最后在安卓系统窗口确认。安装后的 APK 与[正式版 SHA-256](https://github.com/HonmaMeike/Goyyui/releases/download/v2.0.0/Last-Train-2.0.0-Android.apk.sha256) 一致。

重启后保留了第 2 关和自动推关设置。从第 1 波继续，把「天火坠击」和「熔核点火」融合成「灭世陨星」。在命运岔道再次重启，选择极寒冻土、看战报并撤离。接着回站，跑完旧港五程。以下四张来自 Android 16 模拟器，英文系统里的「Update」对应中文系统里的「更新」。

| 下载完成 | 系统确认 | 续战时选择战术 | 旧港归航 |
| :---: | :---: | :---: | :---: |
| [![游戏内下载后校验安装包](preview/bell-live-02-verified.png)](preview/bell-live-02-verified.png) | [![系统确认更新](preview/bell-live-04-confirm.png)](preview/bell-live-04-confirm.png) | [![从旧进度继续，选中「熔核点火」可融合出「灭世陨星」](preview/bell-live-15-fusion.png)](preview/bell-live-15-fusion.png) | [![首次旧港归航](preview/bell-live-38-receipt.png)](preview/bell-live-38-receipt.png) |

**正式版断网覆盖安装**　[Android 15](https://github.com/HonmaMeike/Goyyui/actions/runs/53109639082/job/164460478004)　·　[Android 16](https://github.com/HonmaMeike/Goyyui/actions/runs/53109639082/job/164460478334)　·　[并装预览版](https://github.com/HonmaMeike/Goyyui/actions/runs/53109639082/job/164460478175)

两台模拟器先安装 GitHub 正式发行的 1.9.0，选第 2 关、自动推关，在「万怪无尽」第 1 波中途保存。用同签名 2.0.0 正式包断网覆盖安装，确认重启后保留选关和自动推关设置，能续战、融合、选择岔道、看战报并撤离。站台相机能分别保存 PNG 和 WebP。

回到整备站，开「鸣钟归航」看机车变形，出发后暂停、翻手册、恢复，再守站、撤离、击退噬钟者。两次都是原装星火号，自动应变接回 20 人，首次归航领取 304 铆币、30 星晶和 2 合金。回站重开航海日志，能查到本趟战果。

| 接到求救信号 | 驻防等候乘客 | 噬钟者 | 归航战报 |
| :---: | :---: | :---: | :---: |
| [![Android 15 选海况](preview/bell-android15-orders.jpg)](preview/bell-android15-orders.jpg) | [![Android 15 旧港登车](preview/bell-android15-platform.jpg)](preview/bell-android15-platform.jpg) | [![Android 16 钟楼之心](preview/bell-android16-clock.jpg)](preview/bell-android16-clock.jpg) | [![Android 16 首航结算](preview/bell-android16-landing.jpg)](preview/bell-android16-landing.jpg) |

截图来自 GitHub 托管的安卓模拟器和系统 WebView。[完整验收包](https://github.com/HonmaMeike/Goyyui/releases/download/v2.0.0/Last-Train-2.0.0-Checks.zip)包含原始截图与复测记录。实体机的发热、耗电和各厂商安装器仍需另测。

### 1.8.0 升至 1.9.0

**游戏内更新**　[Android 15](https://github.com/HonmaMeike/Goyyui/actions/runs/52746550678)　·　[Android 16](https://github.com/HonmaMeike/Goyyui/actions/runs/52744520010)

两台模拟器都从 GitHub 安装了 1.8.0 正式版，选好第 2 关，开启自动推关，在「万怪无尽」第 1 波中途保存。回到车站检查更新，下载并校验 1.9.0。允许此来源安装后，由安卓系统确认更新。安装后的 APK 与 GitHub 发布的原包 SHA-256 一致。

重启后，第 2 关和自动推关设置都在。继续原来的第 1 波，打到第 3 波完成融合，在岔道重启后选择极寒冻土，查看战报并撤离。回站后能保存人像照片和透明手办图。

下图来自 Android 16 模拟器。第二张图中的「Update」对应中文系统里的「更新」。点图可查看原始截图。

| 游戏内校验 | 系统确认安装 | 汐月的站台人像 | 乔禾的手办与立绘 |
| :---: | :---: | :---: | :---: |
| [![游戏内校验通过](preview/light-update-02-verified.png)](preview/light-update-02-verified.png) | [![安卓系统确认安装](preview/light-update-04-confirm.png)](preview/light-update-04-confirm.png) | [![汐月站在列车旁向车长敬礼](preview/light-update-22-camera.png)](preview/light-update-22-camera.png) | [![乔禾手持小机器人，旁边是角色立绘](preview/light-update-23-art.png)](preview/light-update-23-art.png) |

[Android 15 首次测试](https://github.com/HonmaMeike/Goyyui/actions/runs/52744445713)已完成更新和续战，在随后进入手办展台的流程中找不到控件。日志无法确定具体原因。同一脚本在全新模拟器上复测通过。车站入口和车厢里的按钮都含有「同乘手记」，测试脚本现会等车厢里的「邀请」按钮同时出现，再点手记。这项检查在 [Android 15](https://github.com/HonmaMeike/Goyyui/actions/runs/52747525474) 和 [Android 16](https://github.com/HonmaMeike/Goyyui/actions/runs/52747549774) 均通过。

**断网覆盖安装**　[Android 15 离线升级](https://github.com/HonmaMeike/Goyyui/actions/runs/52679321895/job/163029330018)　·　[Android 16 离线升级](https://github.com/HonmaMeike/Goyyui/actions/runs/52679321895/job/163029330174)　·　[并装预览版](https://github.com/HonmaMeike/Goyyui/actions/runs/52679321895/job/163029330080)　·　[下载离线测试原图与记录](https://github.com/HonmaMeike/Goyyui/releases/download/v1.9.0/Last-Train-1.9.0-Checks.zip)

两台模拟器也分别试过先备好 1.9.0 正式包，再断网覆盖安装。都从 1.8.0 保存的无尽战局继续，完成了同样的融合、重启、选路和撤离。

随后在车站切换到电影画质，进入人像机位，调用系统文件选择器保存 WebP。在同乘手记打开手办展台，导出带透明通道的 PNG。两种照片都从安卓下载目录重新读取，验证了文件格式。并装预览版也单独跑过这套操作。测试环境使用模拟器，各实体机型的图形表现、内存和发热情况有差异。

### 1.7.0 升至 1.8.0

[Android 15 和 16 模拟器的测试记录](https://github.com/HonmaMeike/Goyyui/actions/runs/52436532463)　·　[断网覆盖安装](https://github.com/HonmaMeike/Goyyui/actions/runs/52432236881)　·　[手机中文网页实测](https://github.com/HonmaMeike/Goyyui/actions/runs/52438691190)

两台模拟器先安装 GitHub 上的 1.7.0 正式版，选择第 2 关、开启自动推进，并在万怪无尽的第 1 波中途保存。游戏内检查更新，下载并校验 1.8.0，经安卓系统确认安装。重开后核对关卡和设置，再从原来的第一波继续。拿到「灭世陨星」后，在岔道保存并重启，走极寒冻土路线，打开战报并撤离。

以下截图来自 Android 16 模拟器。不同系统的安装面板和按钮位置可能不同。尚未验证实体手机。

| 游戏内校验通过 | 安卓确认安装 | 旧战局到达岔道 | 恢复后查看融合 |
| :---: | :---: | :---: | :---: |
| [![游戏内校验通过](preview/fate-update-02-verified.png)](preview/fate-update-02-verified.png) | [![安卓确认安装](preview/fate-update-04-confirm.png)](preview/fate-update-04-confirm.png) | [![旧战局到达岔道](preview/fate-update-16-points.png)](preview/fate-update-16-points.png) | [![恢复后查看融合](preview/fate-update-20-bonds.png)](preview/fate-update-20-bonds.png) |

## 核对下载

| 项目 | 2.0.0 正式版 |
| --- | --- |
| 文件名 | `Last-Train-2.0.0-Android.apk` |
| 版本码 | `20000` |
| 安装包 SHA-256 | `c1f180bcf0cc1521eb14bf87928eee1d1e323c6916e85921977b731094596c1d` |
| 签名证书 SHA-256 | `e7464a82bc441df64e7d835fd177ee62c7a4e2ce4606abf0b6bf66ba462fe16c` |

[APK 校验文件](https://github.com/HonmaMeike/Goyyui/releases/download/v2.0.0/Last-Train-2.0.0-Android.apk.sha256)　·　[完整校验表](https://github.com/HonmaMeike/Goyyui/releases/download/v2.0.0/Last-Train-2.0.0-SHA256SUMS.txt)　·　[本版源码](https://github.com/HonmaMeike/Goyyui/tree/v2.0.0)　·　[隐私说明](PRIVACY.md)

安装包摘要每版都会改变，证书指纹应与[仓库记录](../android/signer.sha256)相符。电脑安装了 Android SDK Build Tools 后，可以在下载目录执行以下命令。

```sh
sha256sum -c Last-Train-2.0.0-Android.apk.sha256
apksigner verify --verbose --print-certs Last-Train-2.0.0-Android.apk
```
