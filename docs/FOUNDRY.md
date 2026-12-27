# 《末日列车》1.1.0 · 钢轨回响

[在线试玩](https://honmameike.github.io/play/)　·　[60 秒有声实录](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Preview.mp4)　·　[24 秒竖屏操作](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-First-Ride.mp4)　·　[四页中文图鉴](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Field-Guide.pdf)　·　[45 秒纯音效](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Engine-Room.mp3)

![站台上的星火号。车头前方是防撞板，上方为贯星电磁炮](preview/forge-station.jpg)

## 1.3.0 新增制作资料

[下载 1.3.0 制作包](https://github.com/HonmaMeike/Goyyui/releases/download/v1.3.0/Last-Train-1.3.0-Workshop.zip)　·　[七页战术与装备图鉴 PDF](https://github.com/HonmaMeike/Goyyui/releases/download/v1.3.0/Last-Train-1.3.0-Field-Guide.pdf)　·　[打开巨兽拆解图鉴](https://honmameike.github.io/trials/giants/)　·　[机械天灾实测](CATACLYSM.md)

在下文的 59 种机械之外，本版新增了六台[机械巨兽](../scripts/foundry/leviathan.py)。在「编组 → 检阅 → 巨兽」中转动模型、看动作、听预警。其余六个[传奇组件](../scripts/foundry/relics.py)用来制作战利品卡片。制作包里合计 71 份 Blender 工程、对应 GLB 和 121 个立体声 WAV。检阅台可查看前 65 个模型。卡片只把渲染好的图像打进游戏。

[新增音效](../scripts/effects/colossus.py)共 34 个。每台巨兽有一声登场音和三招攻击，八款机车各增加一段觉醒音。其余两段用于凤凰反应炉复苏和完美闪避。图鉴独立打包巨兽的 24 段声音。换目标或切到后台会停止试听。

## 怎么看、怎么听

1. 在车站选中一节车，点 **编组 → 检阅**。也可从右上角的音符进入 **列车电台 → 列车检阅**。两处都能查看尚未解锁的装备。检阅只展示模型和声音，战力对比仍在车库试射场。
2. 选星火号，按「行车」，拖到侧面看轮轴和连杆，再按「制动」。试射时注意炮口线圈、炮管回缩和命中时刻。切到远航号，信标飞行到落点要多等一会儿。
3. 切到车厢看无人机航母车、雷达侦察车和能量护盾车。选炮塔可单听试射、装填、命中和装配。选敌方单位可试听预警、护盾、受击和击破。带炮的敌车还可以试射。
4. 拖动旋转，滚轮、双指或加减按钮缩放。键盘左右换型号，上下调俯仰，`Z` 复位，空格触发当前型号的第一项操作，`Esc` 返回。再点同一试听按钮可停止。调低音效至零仍能看试射。

检阅不扣弹药、货币或图纸，不换装，不写入养成记录。音效滑杆与列车电台共用设置。游戏保留原有 7 首配乐，首次触摸或按键后才解锁播放。

## 在同一角度看两版模型

[![同一镜头下的两代星火号。点图进入在线对照](preview/forge-compare.jpg)](https://honmameike.github.io/trials/compare/)

[打开新旧对照](https://honmameike.github.io/trials/compare/)。A 为 1.0.1，B 为 1.1.0。两边共用灯光和缩放比例。横屏左右排列，竖屏上下排列。拖动任一边即可一起旋转，双指或滚轮可缩放。点「侧视」和「行驶」看车轮与连杆。「依次试听」先播旧版，再播新版。选择车头后还可以只听蓄力、开火或命中。

对照页直接调用两个版本的模型代码和竞技场音效，统一输出音量并关闭配乐。战斗车使用第一种适配炮塔，辅助车演示行车，敌方单位演示击破声。对照页仅用于试听和观察模型，和正式游戏分开加载。

[构建脚本](../scripts/compare/build.mjs)从本地 Git 历史读取 1.0.1 的模型和音效代码。仓库需要包含 `v1.0.1` 对应的提交。先执行 `npm run build`，再运行 `npm run art:compare` 生成离线文件 `dist/Rail-Compare.html`。`npm run test:compare` 验证两侧绘制、分段音效、横竖屏、键盘以及停止播放。

## 八款车头与专属主炮

点车头名查看站台上的实测截图，点主炮名看开火时的画面。这 16 张图来自同一次巡航测试，每台车都从站台出发，开炮后再返回车站。

试听文件前 5 秒是汽笛、车轮和制动。以下秒数为每台车开始蓄力的位置。最后一列为「蓄力 + 飞行」，逐项取自[主炮参数](../src/arena/catalog.js)，未计入装填时间。

| 试听 | 车头 | 主炮 | 特点 | 时间（秒） |
| --- | --- | --- | --- | ---: |
| 00:05 | [星火号](preview/forge/head-0.jpg) | [贯星电磁炮](preview/forge/fire-0.jpg) | 穿磁环发射 | 0.34 + 0.29 |
| 00:08 | [磐石号](preview/forge/head-1.jpg) | [壁垒震荡炮](preview/forge/fire-1.jpg) | 重弹与展开的护盾 | 0.36 + 0.72 |
| 00:11 | [雷霆号](preview/forge/head-2.jpg) | [雷狱线圈炮](preview/forge/fire-2.jpg) | 连锁电弧 | 0.39 + 0.25 |
| 00:14 | [霜狼号](preview/forge/head-3.jpg) | [霜牙裂冰炮](preview/forge/fire-3.jpg) | 冰棱碎裂 | 0.32 + 0.52 |
| 00:17 | [赤炉号](preview/forge/head-4.jpg) | [熔日重炮](preview/forge/fire-4.jpg) | 熔核爆燃 | 0.45 + 0.69 |
| 00:20 | [蜂后号](preview/forge/head-5.jpg) | [蜂巢追猎炮](preview/forge/fire-5.jpg) | 追踪弹分散齐射 | 0.26 + 0.66 |
| 00:23 | [曙光号](preview/forge/head-6.jpg) | [晨曦脉冲炮](preview/forge/fire-6.jpg) | 双环脉冲回流 | 0.37 + 0.59 |
| 00:26 | [远航号](preview/forge/head-7.jpg) | [北辰引星炮](preview/forge/fire-7.jpg) | 信标与天基轰击 | 0.31 + 1.03 |

00:29 起依次是蜂群机炮、猎空双联、日冕激光、锯刃发射器、多管火箭巢、黑洞发生器、超大型电磁主炮。00:39 起是巨像预警、加速、冲击与进站。试听文件使用固定音高，并在导出时增加 6 dB，方便对比。游戏中远近、方位、齐射密度和音量滑杆都会影响听感。

| 车头与主炮 | 车厢 | 炮塔 | 追猎目标 |
| :---: | :---: | :---: | :---: |
| [![8 款车头](preview/forge-heads.jpg)](preview/forge-heads.jpg) | [![8 种战斗车与 10 种辅助车](preview/forge-cars.jpg)](preview/forge-cars.jpg) | [![16 种炮塔及竞技场适配车厢](preview/forge-guns.jpg)](preview/forge-guns.jpg) | [![6 台敌方机车、9 节功能车和 2 个机群单位](preview/forge-foes.jpg)](preview/forge-foes.jpg) |

上表按检阅目录统计，共 59 个独立模型。8 门专属主炮随车头制作。8 种战斗车和 10 种辅助车的分工、炮塔适配说明针对竞技编组，原有巡航炮位和存档保持兼容。

## 模型怎样进入游戏

- [Blender 制作脚本](../scripts/foundry/build.py)分别生成近景和远景几何体。通过独立节点驱动车轮、连杆、舱门、雷达、回转座和炮管。两级模型共用炮口位置与朝向，镜头切换不会改变瞄准和攻击判定。
- [装载与材质](../src/foundry.js)按需展开顶点数据，在同一场景内共享几何缓冲。金属、涂装和发光面使用同一套顶点数据。每个型号可单独变化充能亮度。车头、车厢、炮塔和敌方单位共有 118 个运行时文件，压缩后共 5,199,986 字节。
- 模型占屏尺寸决定细节。高清、自动、流畅和省电四档采用不同阈值。拉远时低于切入阈值的 87% 才切回低面数，减少反复跳变。检阅静止时的普通模型只在需要时重绘，活动雷达等有空闲帧率限制。
- [检阅台](../src/showroom.js)沿用实战中的 [主炮特效](../src/arena/salvos.js)与[炮塔特效](../src/weaponFx.js)。关闭时释放自己的图形资源，保留后面的车站。设备无法创建第二个图形上下文时显示模型缩略图，仍能切换和试听。

## 声音怎样进入游戏

[制作脚本](../scripts/effects/bake.py)从星火号样片的分层合成方式继续制作，利用 NumPy、SciPy 和 FFmpeg 生成原创音效。未调用 Sound 插件。游戏内的 87 条音效由 10 组 44.1 kHz 立体声 MP3 承载，共 2,546,184 字节，单个音效在[采样位置表](../assets/effects/cues.json)中定位。无需外接音频服务。

- [混音器](../src/effectDeck.js)按需解码，利用片头校准脉冲修正 MP3 编码偏移，校准段不播放。轨道与气流分层循环，速度分别控制音高和强度。单次声部同时最多 14 个，其中战斗副炮最多 5 个。额外两条循环用于行驶。
- [行车与主炮](../src/railSound.js)跟随当前场景的行驶速度和弹道进度。主炮蓄力、发射、命中分开触发。星火号轮换三条撞击样本，其他七种主炮各有独立命中音。暂停和转动相机不会重播命中。
- 炮塔齐射会限制同类音效密度。熔炉巨像的三种预警优先播放，同时压低轨道和副炮声。静音、退出和切后台会中断试听。离线网页与安卓包内均保留原有的合成声音降级路径。

![追上荒原掠夺号，从侧后方看星火号与敌方物资车](preview/forge-pursuit.jpg)

## 绘制开销

用同一组相机参数分别运行 1.0.1 和 1.1.0 的列车模型。关卡、地图和界面不参与测试。测试给每个车体放入四个武器挂点，专门观察密集编组的开销，不改动玩家装备规则。数据来自 Chromium 156、SwiftShader 和 540 × 300 画布。三次独立进入都得到相同的几何计数。

| 镜头 | 1.0.1 绘制调用 | 1.1.0 绘制调用 | 1.0.1 三角面 | 1.1.0 三角面 |
| --- | ---: | ---: | ---: | ---: |
| 15 节全景 | 260 | 168 | 87,160 | 45,272 |
| 6 节中景 | 116 | 69 | 36,044 | 20,978 |
| 车头特写 | 36 | 28 | 9,312 | 23,700 |

长编组全景的绘制调用下降约 35%，三角面下降约 48%。车头近看时几何量增加，轮组和炮身细节更完整。`npm run bench:foundry` 可复测，另一个已安装依赖并构建好的本地版本可用 `npm run bench:foundry -- /path/to/checkout`。脚本预热 3 帧，每轮测 9 帧并回读像素。计时受软件渲染和同期任务影响，不能推算手机帧率。中低端设备可在设置里试试流畅画质。

## 重新制作素材

[下载制作资料](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Workshop.zip)可单独打开 59 份 Blender 工程、59 个静态 GLB 和 87 条 WAV。压缩包内有中文索引 `Models.csv`、`Audio.csv` 及逐文件校验值。只构建游戏时，直接在仓库根目录运行 `npm ci` 和 `npm run build` 即可。

- 用 Blender 4.3.2 打开 `Studio/head-0.blend`，空格播放轮组和连杆，跳到第 37 帧看后坐。镜头、灯光和材质随工程保存，时间轴为 120 帧、每秒 30 帧。
- 同名 GLB 供其他软件导入，保留关节节点和 `COLOR_0` 顶点色，导入时请开启顶点色。机械运动在 Blender 工程里用关键帧展示，在游戏里由行驶距离、时间和射击事件驱动。
- 改正式模型时修改 [scripts/foundry](../scripts/foundry/) 内的脚本再烘焙。直接修改导出的 Blender 副本不会反写脚本。运行时的 `.near.gz` 与 `.far.gz` 包含游戏专用节点信息，GLB 只用于交换。
- 生成音效需 Python 3、NumPy、SciPy、Node.js 和带 libmp3lame 的 FFmpeg。原始 WAV 为 44.1 kHz、16 位立体声。项目内 MP3 为 192 kbps。图鉴需要支持 WebGL 2 的 Chromium，以及简体中文字体。本次使用 Noto Sans CJK SC。

以下命令将重做资源。只想看制作资料时可以跳过。

```sh
npm ci
npx playwright install chromium
blender -b --factory-startup -t 2 -noaudio --python-exit-code 1 \
  --python scripts/foundry/build.py -- --studio "$PWD/dist/workshop/Studio"
blender -b --factory-startup -t 2 -noaudio --python-exit-code 1 \
  --python scripts/foundry/build.py -- --relics --out "$PWD/dist/relics" --studio "$PWD/dist/workshop/Studio"
blender -b --factory-startup --disable-autoexec -t 1 -noaudio --python-exit-code 1 \
  --python tests/studio.py -- "$PWD/dist/workshop/Studio" --relics
python3 scripts/effects/bake.py --wav "$PWD/dist/workshop/Sounds"
npm run art:gear
npm run art:giants
npm run art:relics
npm run build
npm run test:guide
npm run art:catalog
npm run audio:reel
npm run pack:workshop
```

只改一台车时，在 Blender 命令的 `--` 后添加 `--only head-0`。额外指定 `--out` 可把模型或音效输出到临时目录，便于与正式资源比对。`art:catalog` 从已构建的游戏读取模型，结合[巨兽、传奇和联动表](../scripts/field-tactics.mjs)生成七页 PDF 和七张 JPG。第一页的每台巨兽都能点开对应的 3D 拆解图鉴。`pack:workshop` 核对顶点色、包围盒、WAV 声道和采样长度后，用 `zip` 与 `unzip` 打包并测试。

## 实测记录

[Android 15 的 19 张图](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Android-15.zip)　·　[桌面与触屏的 72 张图](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Test-Screens.zip)　·　[校验文件](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-SHA256SUMS.txt)

| 平台 | 验证内容 |
| --- | --- |
| [Blender 制作包](../tests/studio.py) | 在 Blender 4.3.2 中重新打开压缩包内的 59 份工程，检查 7,080 帧。所有工程都有机械运动，26 份含滑轨的工程在第 37 帧显示后坐并能复位。整个动画中模型与画面边缘的最小间距为画面对应宽或高的 8.2%。 |
| [Android 15 签名包](https://github.com/HonmaMeike/Goyyui/actions/runs/51890512410) | API 35 模拟器，WebView 124。在飞行模式下安装 1.0.1，开启值守，再覆盖安装 1.1.0，核对包名、证书、图标和原值守状态。检阅、鸣笛音效加载、试射、切换车头、车厢、炮塔和敌车，横竖屏与前后台切换，环轨开战、暂停、终止进程、续战、结算、回站。 |
| [Android 16 独立预览包](https://github.com/HonmaMeike/Goyyui/actions/runs/51890511558) | API 36 模拟器，WebView 133。全新安装，检查站台与检阅、旋转、后台恢复和系统返回键。安卓验证使用模拟器，未测实体手机的帧率、扬声器、功耗或温升。 |
| [直接打开离线 ZIP](https://github.com/HonmaMeike/Goyyui/actions/runs/51890511558) | 在 Linux 的 Chromium、Firefox 和 WebKit 上分别解压并从本地说明页进入游戏。覆盖检阅、车头、赠礼、宿舍、铁路、追猎、环轨、刷新读档及 JSON 备份。浏览器环境与手机原生浏览器有差异。 |
| 键鼠和触屏 | 触屏用浏览器触摸事件模拟。检查车站 380 种布局与状态组合、拖拽换位、检阅台旋转和缩放、59 个型号轮换、切换声音和试射后进度不变。连续开关检阅台 20 次，手动令图形上下文丢失并恢复，再拒绝第二个上下文，确认静态预览可试听且站台仍会绘制。 |
| 旧版存档 | 从 `v1.0.1` 的游戏导出测试存档，在全新的 1.1.0 浏览器环境里依次取消导入、尝试导入损坏文件、正式恢复、刷新、进入检阅并试射。再次导出，逐项核对全部列车和主线数据及急援纪录。 |
| Web Audio | 在 44.1 和 48 kHz 下解码十个音效组，逐条检查音量、转单声道、片段间隔和循环。每轮同时请求 60 次炮塔发射并叠加主炮和其他声音，9 次预警均进入混音。两种采样率下的样本绝对峰值分别为 0.9040 和 0.9275，最大声部数为 16。另测实时播放、中断、静音、恢复和音量为零。 |

视听片段来自实际游戏界面。浏览器按固定步长采集画面和 Web Audio 输出，以每秒 25 帧封装。时间轴包含剪辑，不用于测量设备性能。车站检查与音频测试分别见 [inspection-play](../tests/inspection-play.mjs)、[inspection-lifecycle](../tests/inspection-lifecycle.mjs) 和 [effects-play](../tests/effects-play.mjs)。

```sh
npm run build
npm run test:unit
npm run test:inspection
node tests/station-links.mjs --all-heads
npm test
```

复测跨版本存档需要当前仓库带有 `v1.0.1` 标签。执行 `npm run test:station:backup` 时，脚本只会在 Playwright 临时环境中读写存档。要连续开关检阅台 20 次并测试图形上下文恢复，可单独运行 `node tests/inspection-lifecycle.mjs --soak`。

## 安装与校验

正式版包名为 `io.github.honmameike.lasttrain`，版本码为 `10100`。沿用旧签名。请先完整备份，直接覆盖安装。正式版与网页版不含广告 SDK。游戏内容在 [APK](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0.apk)、[离线 ZIP](https://github.com/HonmaMeike/Goyyui/releases/download/v1.1.0/Last-Train-1.1.0-Play.zip) 和 `dist/Rail.html` 中逐字节一致。

| 文件 | SHA-256 |
| --- | --- |
| Android 正式版 | `470efd7ff7a79a0b63ed08ddc48d99c6ad235a288662e3fce7f69d7b689db695` |
| 离线网页版 ZIP | `974af1489620637a4e7f50ecf59de8cf9fb9c082eb0d429bef7e598ad56d2503` |
| 游戏单文件 Rail.html | `cc5c2c3e8373844b4352f8157374a697e1fe9c3f99e8654e228a613bb677abcd` |

单独下载 APK 或 ZIP 时可以只取同名的 `.sha256` 文件。下载整套附件后，在同一个目录执行 `sha256sum -c Last-Train-1.1.0-SHA256SUMS.txt`。签名证书指纹见 [android/signer.sha256](../android/signer.sha256)。

[返回游戏首页](../README.md)　·　[试玩说明](../试玩说明.md)　·　[开源许可](OPEN_SOURCE.md)　·　[隐私说明](PRIVACY.md)
