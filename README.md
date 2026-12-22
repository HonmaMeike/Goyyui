# 末日列车 · 移动堡垒

[![末日列车主菜单。夕阳下，一列装甲火车正驶向曙光城](docs/preview/departure.jpg)](https://github.com/HonmaMeike/Goyyui/releases/tag/v0.6.0)

<p align="center">
  <strong><a href="https://github.com/HonmaMeike/Goyyui/releases/download/v0.6.0/Last-Train-0.6.0.apk">下载 Android 安装包</a></strong>　·
  <strong><a href="https://github.com/HonmaMeike/Goyyui/releases/download/v0.6.0/Last-Train-0.6.0-Play.zip">下载离线网页版</a></strong><br>
  <a href="https://github.com/HonmaMeike/Goyyui/releases/tag/v0.6.0">0.6.0 更新说明</a>　·
  <a href="试玩说明.md">玩法指南</a>
</p>

**向曙光城进发，带每一位乘客回家。** 从一节机车开始，给车厢装上炮塔，把乘客安排到合适的岗位。遇上虫潮，你可以亲自集火、打断首领，也可以把巡航交给列车长，到餐车听听大家的故事。

单机离线游玩，支持触屏和键鼠。无需账号，无广告，商城与充值均为模拟体验。

## 曙光城实战

![星火远征第 175 关实录。七节车厢满编出战，在电暴中迎战曙光城首领](docs/preview/battle.webp)

**星火远征**每圈经过 7 个地区、35 关。冰封湖的风雪会加速飞翼，换上猎空双联拦截。到了曙光城，点选钟楼铁卫集中火力，等它蓄力时用脉冲打断重击、击穿力场。

| 满编列车 | 车内日常 | 乘务档案 |
| :---: | :---: | :---: |
| [![装有 28 座炮塔的七节列车](docs/preview/train.jpg)](docs/preview/train.jpg) | [![在小满食堂与乔禾交谈](docs/preview/dining.jpg)](docs/preview/dining.jpg) | [![朝歌的立绘、岗位与天赋](docs/preview/crew.jpg)](docs/preview/crew.jpg) |

- **改装列车**　车厢升到 3、6、10 级时逐个开放新炮位。满编共 7 节、28 座炮塔、35 个岗位，可混搭 8 种武器。继续升级还能换涂装和翼片。
- **认识乘客**　80 位乘客各有立绘、专长和天赋。派人出门跑一趟外勤，接站时收信。休息时去餐车、宿舍和工坊串门，探索 8 篇车站故事。
- **自己选路线**　想亲手护送车队，进「失联车队」闯过五段主线，选择道岔、抛缆救人。只有一分钟，试试「60 秒急援」，零失误接回三个人就能拿到 S 级。

## 0.6.0 新玩法 · 让列车长接班

| 设置战术 | 离线作战 | 复盘失利 |
| :---: | :---: | :---: |
| [![设置自动换队、脉冲、抢修和再战](docs/preview/watch.jpg)](docs/preview/watch.jpg) | [![12 小时的离线战报与可领取的巡航收益](docs/preview/offline.jpg)](docs/preview/offline.jpg) | [![第 5 关失利分析、伤害来源与演练入口](docs/preview/debrief.jpg)](docs/preview/debrief.jpg) |

1. 进入 **星火远征 → 值守 → 开启值守**，或在战场按 `A` 打开面板。列车长会试打比较编组、释放脉冲，并在耐久降到设定值时抢修。
2. 打开**整备**，试试均衡升级、保留 1,000 铆币，派 1 人外勤。升级和派遣默认关闭，值守不会自动招募或购买礼包。
3. 回到战场后离开游戏。每离线 5 分钟结算 1 场，单次最多 12 小时。重返列车时，作战奖励已入账，记得另领巡航收益。
4. 卡在首领关时，点 **战报 → 演练该关**，根据伤害来源调整编组。开启「整备后再战」后，巡航连胜 3 场就会重试前线。

## 安装和存档

| 平台 | 开始游玩 |
| --- | --- |
| Android | 下载 [正式签名 APK](https://github.com/HonmaMeike/Goyyui/releases/download/v0.6.0/Last-Train-0.6.0.apk)，按系统提示安装。需要 Android 8 或更高版本、较新的系统 WebView 和 WebGL 2 支持。[校验文件](https://github.com/HonmaMeike/Goyyui/releases/download/v0.6.0/Last-Train-0.6.0.apk.sha256) |
| 浏览器 | 解压[网页版和图鉴](https://github.com/HonmaMeike/Goyyui/releases/download/v0.6.0/Last-Train-0.6.0-Play.zip)，用支持 WebGL 2 的新版 Chrome 或 Edge 打开 `Rail.html`。也可单独下载[游戏文件](https://github.com/HonmaMeike/Goyyui/raw/refs/heads/main/dist/Rail.html)。 |
| 角色图鉴 | 单独下载 [80 人乘务图鉴](https://github.com/HonmaMeike/Goyyui/raw/refs/heads/main/dist/Crew-80.html)，查找适合车厢和炮塔的乘客，查看或保存立绘。也可查看[完整角色表](dist/Crew-80.csv)。 |

**换设备或从旧版迁移**　网页版和安卓应用分别在本机保存进度。先在旧版「星火远征 → 设置」导出远征 JSON，再到新版同一位置导入并确认。兼容 0.4 和 0.5 远征存档。主线在主菜单「存档」中单独转移。卸载、清除应用数据或更换设备前，请留好备份。

## 本地开发

使用 Node.js 20 或更高版本。构建完成后打开 `dist/Rail.html`。

```sh
npm ci
npm run build
npx playwright install chromium
npm test
```

[构建 Android、存档格式与回归测试](接续开发.md) · [完整操作与关卡攻略](试玩说明.md)
