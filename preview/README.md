# 末日列车 · 星火号试车场

**[进入试车场](https://honmameike.github.io/trials/spark/)**　·　[离线试玩包](showcase/Spark-offline.zip)　·　[实机短片](showcase/Spark-preview.mp4)　·　[新旧音效对比](showcase/Spark-AB.mp3)

![夕阳下的星火号与贯星电磁炮](showcase/Spark-yard.jpg)

这是 HonmaMeike Studio 为《末日列车》制作的独立试玩样片，基于 `Goyyui` 的 `6390cee`。试车场复用原版车头、武器参数和合成音源，新的峡谷试车线只用于体验外观、手感和音效。它与正式版的存档、经济、广告和更新通道相互独立。

## 先听，再开车

1. 轻点「鸣笛」启用声音。建议先把播放设备音量调低。顶部的两组开关可以分别比较车头和音效。
2. 点「启动」「加速」「制动」，听轮轨声如何随车速变化。拖动画面旋转，滚轮或双指缩放。右侧镜头键可切到侧面、主炮或动轮。
3. 点「试射」看电磁炮蓄能、发射和后坐。想听命中差别，可在「音效台」轮流点原版和新版。主音量影响全部声音，环境声滑杆只控制试车线上的轮轨和风声。
4. 点「拦截挑战」驶入战斗。45 秒内共有三波 19 架无人机。点敌机指定目标，点「开火」优先打最近的敌机。金色装甲需要两发。红色预警时冲刺可保住连击。装填最后 0.33 秒允许提前锁定下一发。

| 操作 | 键盘 |
| --- | --- |
| 鸣笛、切换速度或冲刺、开火 | H、W、空格 |
| 切换镜头、隐藏界面、全屏 | C、V、F |
| 静音、暂停挑战 | M、Esc 或 P |

手机也能直接轻触操作。隐藏界面后点一下空白处即可恢复。可在「试车指南」勾选减少震屏和粒子特效。横竖屏切换不重置战局，打开音效台时战斗暂停。支持 WebGL 2、Web Audio 和 MP3 解码的现代浏览器可完整运行。设备无法启动 3D 时仍可打开音效台。

<p align="center">
  <img src="showcase/Spark-phone.jpg" width="23%" alt="手机竖屏试车">
  <img src="showcase/Spark-fight.jpg" width="74%" alt="三波无人机拦截战">
</p>

## 用自己的短音效试车

在「音效台 → 本机音效」选择汽笛、主炮发射、增压、制动、装填、预警、受击或击破，再点「选文件试听」。一次可临时替换新版的一个效果。关掉面板，在上方选「音效 · 新版」，就能听到它随游戏动作触发。可随时比较原版，点「还原」或刷新页面即可撤销。

建议选单声道或立体声 WAV、MP3，时长 0.04 至 6 秒，文件不超过 2 MiB。浏览器需支持对应编码。只在本页内存中解码，不保存文件名，不上传。只使用自己有权使用的声音。页面的内容安全策略禁用了网络连接。

## 交付文件

| 文件 | 内容 |
| --- | --- |
| [离线版](showcase/Spark-offline.zip) | 解压后用浏览器打开 `Spark.html`，资源已全部内嵌 |
| [实机短片](showcase/Spark-preview.mp4) | 24.5 秒，先看原版，再切改装版，随后展示连杆、主炮和拦截 |
| [19.7 秒试听](showcase/Spark-AB.mp3) | 0 秒起原版，10 秒起新版，使用相同事件顺序 |
| [16 个新版音效](showcase/Spark-FX.zip) | 44.1 kHz、16 位、立体声 PCM WAV 和文件说明 |
| [Blender 源文件](showcase/Spark.blend) | 车体、炮座、滑架、轮组、连杆、摄影机和布光，附 120 帧动轮动画 |
| [Blender 渲染图](showcase/Spark.png) | 1440 × 920 静帧 |
| [游戏近景](art/spark.glb) · [远景](art/spark-far.glb) | GLB 2.0，顶点色，炮口节点和可转动炮座 |
| [SHA-256](showcase/SHA256SUMS.txt) | 在 `preview/showcase` 运行 `sha256sum -c SHA256SUMS.txt` |

![音效台中的听感对比与波形](showcase/Spark-desk.jpg)

## 设计与实现

### 车头

`art/spark.py` 生成车体和独立部件，烘焙顶点遮蔽，导出供 Three.js 驱动的 GLB。试车时由行驶距离计算轮轴角度，偏心销驱动侧连杆和活塞杆。炮座分别驱动横向瞄准、俯仰、旋转线圈、上下导轨和后坐滑架。发射点跟随实际炮口。

| 单个车头 | 三角面 | 网格和灯光精灵的绘制次数 |
| --- | ---: | ---: |
| 原版 | 6,604 | 21 |
| 改装近景 | 22,564 | 24 |
| 改装远景 | 5,848 | 8 |

以上只统计车头，不含桥梁、背景、无人机和共用战斗特效。近景专为细节展示增加面数。远景合并轮组，保留主炮瞄准与后坐，在小屏追尾镜头和远距离观察时启用。场景还根据帧耗时调整 3D 分辨率，文字界面保持原分辨率。这些数据不能代替安卓真机帧率测试。

### 音效

- 原版参考来自 `src/arena/pcm.js` 和 `src/audio.js`。增压、制动和装填分别取旧版 `pulse`、`winch`、`load` 等相近事件。单独渲染后做响度匹配，便于 A/B 比较。
- 新版是离线合成的原创音效，包含汽笛泛音、轮轨与风声循环、制动泄压、炮声分层、三种撞击、预警和装填等。本次制作使用 NumPy、SciPy 与 Web Audio，未调用 Sound 插件，未改动正式版配乐。
- 运行时通过一个内嵌的立体声音库定位片段。轮轨声随车速变化，命中声按目标位置左右偏移，鸣笛、发射和爆炸期间适度压低环境声。音效台显示从实际解码数据提取的波形。
- 贯星电磁炮沿用正式版的 0.34 秒蓄能和 0.29 秒飞行时间。试车场使用 1.55 秒装填周期。短片采用逐帧驱动的游戏画面与同一 Web Audio 混音图同步导出，视频帧率并非设备实测帧率。

### 构建和验证

以下命令均在仓库根目录运行。已提交 GLB 和音库，构建网页只需要 Node.js 20 或更高版本。

```sh
npm ci
node preview/build.mjs
node --test preview/tests/trial.mjs
```

`preview/out/Spark.html` 是交付网页。`--inspect` 只生成供测试和录制使用的 `preview/out/inspect.html`。后者有调试接口，测试脚本不会写入正式存档。

```sh
npx playwright install chromium
node preview/build.mjs --inspect
node preview/tests/browser.mjs
npm run test:unit
```

浏览器脚本优先使用 `CHROME_PATH` 或 `/usr/bin/chromium`。它会断开外网，用真实浏览器验证键鼠、模拟触屏、音频输出、静音、临时音效、后台暂停、重试、离线运行和缺少图形或音频支持的降级操作。

### 重新制作素材

使用 Blender 4.3.2 或兼容版本、Python 3、NumPy、SciPy 与带 MP3/AAC/H.264 编码器的 FFmpeg。以下步骤会重新生成素材，正常试玩无需执行。

```sh
blender -b --factory-startup --python-exit-code 1 --python preview/art/spark.py -- preview/out/Spark.blend --render
blender -b --factory-startup --python-exit-code 1 --python preview/art/spark.py -- preview/out/Spark.blend --far
node preview/sound/classic.mjs
python3 preview/sound/forge.py
python3 preview/sound/compare.py
node preview/build.mjs
node preview/build.mjs --inspect
node preview/tests/capture.mjs
python3 preview/pack.py preview/out/package
```

`pack.py` 打包离线网页、音效 WAV 和对比 MP3，并计算目标目录的校验值。GLB、Blender 工程、视频及截图可分别取用。若需永久替换单个新音效，可把自己有使用权的 WAV 置于 `preview/sound/overrides/<音效名>.wav` 后重建音库与网页。此方式会把音频写入构建产物。轮轨、风声和蓄能的长度必须匹配原定时序。

© HonmaMeike Studio。项目字标来自工作室官网，晚霞背景使用图像生成工具制作。网页内嵌 Three.js 与 [fflate](FFLATE-LICENSE.txt) 的 MIT 许可。
