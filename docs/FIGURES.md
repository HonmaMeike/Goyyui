# 流光铁道 · 乘客手办与站台摄影

[看站台写真](https://honmameike.github.io/play/portraits/#13-front)　·　[从汐月开始对照](https://honmameike.github.io/play/crew/#compare-13)　·　[打开车站](https://honmameike.github.io/play/)　·　[80 人乘务手册](CREW.md)　·　[试玩说明](../试玩说明.md)

## 先看细节

在**车站 → 相机 → 机位 → 人像**选汐月。左右拖动，先看水手帽上的锚、金绳和帽檐落在刘海上的阴影，再转到背面看两束辫子的交叠。双指捏合或滚轮推近，焦点会从全身移向眼睛。点「拍照」保存当前构图，照片中没有菜单。回到「乘务」机位可以拍两人的合照。

人像模式可以借用任何一位乘客。切换人物沿用当前镜头，退出时还原站台上的乘务员。试拍不消耗招募券，也不会把访客加入车队或调动岗位。

| 想看什么 | 从哪里看 |
| --- | --- |
| 与原画核对神态、发饰和服装 | 打开乘务图鉴，点「立绘对照」。放大后上下拖动，看胸针、腰带和靴扣 |
| 观察转身时的材质 | 在图鉴按 A 或 D 转动，按 + 或 − 缩放，按 R 回正，按 C 开关原画 |
| 看另一位乘客 | 图鉴左右键，或点人像机位姓名旁的箭头 |
| 看互动表情 | 点一下模型。在系统内开启减少动态效果后，动作会简化 |
| 做头像 | 在图鉴点「存透明图」，保存只有乘客的 PNG |
| 离线浏览 | 解压离线包后打开 `Crew-80.html`。链接片段 `#compare-13` 是汐月的对照页，`#figure-13` 是单人展台。序号从 1 开始 |

## 在同一机位对照

把画面切到背面，可以看到乘客把什么带上了列车。点下表直接进入双人对照。打开后，左右切换会保留第一位乘客，正面、侧面、背面、特写四种角度同步变化。

| 乘客 | 观察位置 |
| --- | --- |
| [汐月与墨弦](https://honmameike.github.io/play/portraits/#13+12-side) | 水手帽的金绳、贝雷帽上固定羽徽的扣座 |
| [罗湛与苏频](https://honmameike.github.io/play/portraits/#14+19-back) | 救生圈外绳、背台上的两根天线和波形屏 |
| [岩锋与海盐](https://honmameike.github.io/play/portraits/#20+21-back) | 冰镐和成卷的攀登绳、救护背篓里的小兽 |
| [咚咚与洛蓝](https://honmameike.github.io/play/portraits/#58+60-back) | 鼓槌与谱号沿披风的褶皱起伏 |
| [汐月与朝歌](https://honmameike.github.io/play/portraits/#13+80-portrait) | 眼睛的高光、额发的阴影、耳饰与流苏 |

## 画质与设备

**高清**是默认选项。设备的选择保存在 `goyyui.rail.graphics`，不随车队备份导入。旧的自动档映射到高清。存储被禁用时可以临时切换，刷新后会回到上次成功保存的设置。省电运行时临时减轻绘制负担。

| 档位 | 主要用途 | 绘制策略 |
| --- | --- | --- |
| 流畅 | 长时间巡航 | 简化材质、粒子和阴影，优先远景网格 |
| 高清 | 日常战斗与站台 | 抛光车漆、人物近景和自适应分辨率 |
| 极致 | 看装甲、主炮和技能 | 拉丝金属、高动态范围光照和辉光 |
| 电影 | 站台摄影 | 增加光束、地面倒影及单人人像的背景虚化 |

游戏用 WebGL 2 渲染。显卡不支持半精度浮点渲染目标时，会保留可用的材质并跳过依赖该能力的效果。软件渲染会降低像素上限，待机时按需重绘。关闭窗口、切换画质和图形上下文丢失时会释放对应资源。实际帧率取决于设备、温度与屏幕分辨率。

没有硬件加速时，建议优先用「流畅」。在本次云端 Chromium 的 SwiftShader 软件渲染测试里，「极致」下的镜头切换曾出现 17.1 秒的 Playwright 点击耗时。最后一轮三次镜头切换，鼠标点击耗时 11.4 至 13.8 秒，模拟触控耗时 4.5 至 14.1 秒。这个时间包括等待元素稳定和画面提交。此处只验证操作和镜头切换结果，未在实体手机上测帧率与温度。

## 在浏览器和安卓上查看实拍

[发行检查](https://github.com/HonmaMeike/Goyyui/actions/runs/52679321895)使用同一份游戏。Chromium、Firefox 和 WebKit 直接从解压目录打开离线版，验证中文试玩说明、乘客图鉴、战斗、路线与战报。安卓测试包含同签名覆盖安装、独立预览包和系统文件选择器保存照片。[原始截图与记录](https://github.com/HonmaMeike/Goyyui/releases/download/v1.9.0/Last-Train-1.9.0-Checks.zip)按运行环境分目录，里面也有游戏保存的 WebP 照片和透明 PNG。中文系统字体不可用时，游戏和图册会使用内置的[中文字形与许可证](OPEN_SOURCE.md)。

## 手办是怎样生成的

- `scripts/figure/` 中的几何脚本定义发束、脸型、衣片、鞋、配饰和道具。汐月使用完整的 `sailor` 雕塑。其他 79 位乘客各有一组 `sig-编号` 细节，在版型上叠加专属结构。角色共享基础关节和部分衣版。
- `fieldKit.mjs` 定义行囊的固定扣、气瓶、绑带、仪表和卷毯。各地乘客的装备分别写在 `expedition.mjs`、`toolCases.mjs`、`surveyPacks.mjs`。披风和裙摆上的纹样在 `insignia.mjs` 中沿衣片的实际曲面布线，切换站姿时和衣料一起移动。
- Blender 在打包前用 BVH 和 74 个方向采样环境遮蔽。装配发型、帽子和脸部后，单独计算脸颊、发际和帽檐之间的遮蔽。汐月已在整件雕塑里计算。输出保存在 `assets/figures/`。
- 近景优先保留脸、刘海和辫子轮廓，远景使用简化的三角形索引。两档共用顶点，删除两档都没有引用的点。每次只解压用到的部件，解码后的部件数组最多缓存 12 MiB。这项上限不包含当前角色、压缩包、纹理或浏览器自身的内存。
- `scripts/figure/measure.mjs` 计算每位乘客转身时的取景范围。用站台镜头投影呼吸、招手、欢呼时各顶点的旋转轨迹，记录需要的水平和竖直视角。默认全身照按屏幕长宽比留边，推近到脸部时解除限制。
- `src/figure/` 在运行时拼装关节和材质。持物动作根据掌心与物件的接触点计算。吹奏时笛口、萨克斯吹嘴跟随嘴部，微笑时乐器让开。站台、图鉴、同乘手记与车厢共用角色模型，姿势与景别由场景决定。

## 从源码复现

已有模型随仓库提供，平时只需 `npm ci` 和 `npm run build`。需要改雕塑才用到 Blender，制作时使用 4.3.2。可将 `BLENDER` 指向可执行文件。完整重烘焙涉及 80 人，耗时较长。模型、头部遮蔽和离线包必须按顺序更新。

```sh
npm run art:figures
npm run build
node --test tests/doll-polish.mjs tests/optics.mjs tests/firelight.mjs
npm run test:atlas
npm run test:exhibit
npm run test:optics
```

每次 `npm run test:atlas` 会先从 `Rail.html` 和 `Crew-80.html` 读回打包的数据，核对乘客部件与原文件是否一致。再单独比较汐月的整件雕塑和其余 79 位乘客的专属部件。只对顶点位置、三角形索引求摘要，颜色、纹理和文件名都不会改变结果。这个检查能发现重复几何数据。发型是否像原画、道具是否贴合手掌，还需要结合姿势测试和下面的站台照片判断。

图鉴测试也会运行 `node tests/figure-fittings.mjs`。它在站立姿势中采样三角形表面，把落在同一小格的零件连起来，用于发现离开帽子的大块徽章、悬空的耳饰和行囊。可以在命令末尾加内部编号来检查几个人。程序会跳过小绣点、外套里面的裤装、无人机、抛球、投影和光环。小于格距的间隙或运动中的穿插仍需通过侧面和背面照片检查。

运行 `npm run test:visitors` 可以检查车厢内的资源回收。测试通过游戏里的邀请按钮依次接待 80 位乘客，每八人换一次房间。餐车、宿舍和工坊有各自的布景，程序从模型文件统计当前三人的关节网格，另行核对实际上传到 WebGL 的面部和窗景纹理。离开车厢后，四张纹理都要释放，几何体和纹理总数要回到进入之前的数值。再进一次车厢，核对生命值、战斗时钟和行程暂停，回到战斗后继续推进。

墨弦的斜戴贝雷帽另有一项测试。`tests/doll-polish.mjs` 把近、远两档的发束和帽面转到帽檐所在的坐标系。从帽带上方每个发束顶点向上发射一条射线，确认上方有帽料遮挡。刘海和耳边的卷发留在帽檐下方，不受这项检查影响。

只修改一位乘客的专属配件时，可以按内部编号重建。下面的例子更新 59 号。编号从 0 开始，对应图鉴中的 60 号。修改公共发型、头饰或基础版型后，需要对所有受影响的乘客重新计算遮蔽。

```sh
node scripts/figure/package.mjs sig-59
node scripts/figure/contact.mjs 59
node scripts/figure/measure.mjs
npm run build
```

### 解压试玩

先运行 `npm run pack:web`。用 `npm run test:zip -- chromium` 从解压后的手册打开图鉴，核对汐月的立绘、手办和跳转，再测试车站、战斗、存档以及其他手册入口。也可以将 `chromium` 改成 Playwright 已安装的 `firefox` 或 `webkit`。

测试机器限制 `file:` 导航时，可运行 `npm run test:zip -- chromium --loopback`，只允许访问本地解压的四份独立 HTML 文档。这能测试文件内容和相互跳转，无法验证浏览器对 `file:` 地址和本地存储的具体规则。

## 摄影验收

`npm run art:station` 用 Chromium 打开离线游戏，依次点相机、机位、人像和拍照按钮。它使用隔离的测试档案，读取游戏交给系统文件保存接口的图像，在每组照片后核对存档。可用 `CHROME_PATH` 指定 Chromium。

```sh
PLAY_OUTPUT=playtest-output/album npm run art:station
ALBUM_SHOTS=front,portrait PLAY_OUTPUT=playtest-output/detail npm run art:station -- 12 68
```

默认以电影档、862 × 770 的视口分别拍摄正面、侧面、背面和脸部近景。`front/13.webp` 对应汐月。检查发梢和帽子是否完整、光照下的眼睛是否清晰、背面衣褶是否连贯，以及手和道具是否接触。人物切换、旋转、缩放、透明 PNG、触控及上下文恢复由其他交互测试覆盖。

### 站台写真馆

从[汐月的正面](https://honmameike.github.io/play/portraits/#13-front)打开，点「立绘对照」同时查看角色原画和站台照片。左右键或横滑切换乘客，按 1 到 4 切换角度。点大照片放大后，左右键改为翻看同一人的不同角度。名册可按姓名、编号、岗位、地区和品阶筛选。页面会把当前的角色与角度留在链接末尾。

**想把两位乘客放在一起看，可以直接[对照汐月与珊瑚](https://honmameike.github.io/play/portraits/#13+15-front)。** 也可以在「立绘对照」点「双人对照」，固定当前乘客。点下方姓名挑选另一位，或左右滑动切换。横屏左右排列，手机竖屏上下排列。选正面、侧面、背面或特写，两边会一起切换。「看原立绘」会打开第二位乘客的原画。网址中的 `#13+15-front` 记录两位乘客和共同的拍摄角度。

点[全员名册](https://honmameike.github.io/play/portraits/#roster)，按地区与品阶找人。搜索框也接受编号、名字、岗位和特长。输入 `R` 只看 R 乘客，`sr` 和 `SR` 结果相同。选择双人对照时，名册会排除固定在第一格的乘客。可[查看完整名册长图](preview/light-roster.jpg)。

下载发行页的 `Screenshots.zip` 后完整解压，打开其中的 `index.html`。写真馆离线可用，读取原有的 13 张立绘图集与 320 张站台照片，不需要 WebGL。照片可单独保存。在工作室网站还可以跳转至 3D 图鉴，自己旋转同一位乘客。

```sh
npm run art:gallery -- playtest-output/album playtest-output/gallery
npm run test:gallery -- playtest-output/gallery
```

生成脚本的第三个参数可选，接受一个 JSON 文件。文件内容为数组，每项用 `path` 指定原始试玩截图，`title` 填标题，`group` 填设备或画面类别。每张截图应有不同的文件名。测试会检查原画分区、照片解码与去重、键盘和手势、名册、双人同机位对照、角度切换、放大、原图保存，检查时只允许访问本机临时服务器上列出的文件。

### 四档画质对照

[打开四档画质对照](https://honmameike.github.io/play/portraits/quality.html)，在同一机位拖动分界线。可以交换左右、放大细节，或选汐月、朝歌、合影、主炮及全景。地址末尾的 `#xiyue-lite-cinema` 指定人物和左右画质。发行图册里也有一份 `quality.html`，20 张照片都在文件内，可以单独保留。

制作时从同一份车队进入站台，关闭随机动作，通过相机换档并拍照。脚本检查机位、角度、缩放、照片摘要和存档。浏览器把不同分辨率的原图等比例放入同一取景框。照片上方标注的是导出尺寸，各设备允许的分辨率、阴影和辉光可能不同。

```sh
PLAY_OUTPUT=playtest-output/quality npm run art:quality
npm run art:gallery -- playtest-output/album playtest-output/gallery "" playtest-output/quality
npm run test:gallery -- playtest-output/gallery
npm run test:quality -- playtest-output/gallery/quality.html playtest-output/quality
```

第四个参数指定照片及 `quality.json` 所在目录。若还要附上试玩截图，把第三个参数 `""` 换成截图清单路径。

完整的发行图册包含试玩截图与画质比较页。在允许本地文件导航的浏览器上，还可以按以下方式检查解压后的目录。脚本从双人特写切到立绘，再搜人、查看首尾两张试玩截图，最后从图册打开独立画质页、交换左右画质。检查过程中会拦截外部网络请求。

```sh
npm run test:gallery:disk -- playtest-output/gallery chromium
npm run test:gallery:disk -- playtest-output/gallery firefox
npm run test:gallery:disk -- playtest-output/gallery webkit
```

这三条命令分别需要本机 Chromium 或 Chrome，以及 Playwright 提供的 Firefox 和 WebKit。可用 `CHROME_PATH` 指定 Chromium 路径。

### 站台摄影校样

```sh
PLAY_OUTPUT=playtest-output/tour npm run art:tour -- --proof
PLAY_OUTPUT=playtest-output/tour npm run art:tour
```

校样使用和车站相同的场景、动画与相机，按每秒 24 帧固定时间步进，共 924 帧。首条命令输出机位校样，第二条输出 1152 × 648 的 JPEG 序列。可在命令末尾用 `-- 0 1 2` 只生成指定分镜，编号从 0 开始。校样用于看转身和材质，不能用来推断手机的实时帧率。

### 游戏宣传片《带他们回家》

[在线观看](https://honmameike.github.io/homebound/)　·　[下载 1920 × 1080 原片](https://github.com/HonmaMeike/Goyyui/releases/download/v1.9.0/Last-Train-1.9.0-Homebound.mp4)　·　[同名配乐](https://github.com/HonmaMeike/Goyyui/releases/download/v1.9.0/Last-Train-1.9.0-Homebound.mp3)

全片共 1280 帧，包含 900 帧行车与战斗画面、260 帧站台画面和 120 帧片名动画。汐月在结尾敬礼时，机位把她放在画面右侧，给左边的文字留出空间。俯瞰环轨的镜头能同时看到列车与首领。

片中的场景、模型和战斗效果来自 1.9.0。拍摄时按时间步推进，另设镜头与灯光，隐藏游戏界面。信号灯光晕、冲击波、文字与片尾为后期制作，海报是宣传插画。人物台词以文字呈现。片中有明亮闪光。

| 时间 | 画面 |
| --- | --- |
| 00:00 | 车轮和车头，巨神睁眼 |
| 00:04 | 汐月发来消息，乘客依次亮相 |
| 00:16 | 列车迎击怪潮，主炮齐射 |
| 00:26 | 冰原和熔炉之间的道岔 |
| 00:38 | 环轨决战 |
| 00:46 | 汐月敬礼，片名出现 |

[宣传片素材页](trailer/README.md)提供独立的中英文字幕、镜头表和透明片名字标。

[测试记录包](https://github.com/HonmaMeike/Goyyui/releases/download/v1.9.0/Last-Train-1.9.0-Checks.zip)的 `media` 目录提供 21 条中英文字幕的时间轴。`Homebound.json` 列出原片的 37 个剪辑段落、时间码和文件摘要。
