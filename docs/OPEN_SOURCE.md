# 工作室与第三方许可

《末日列车》由 HonmaMeike Studio 制作。© 2026 HonmaMeike Studio。第三方名称、商标、代码、字体与许可归各自权利人所有。文档中的 Google 官方测试广告截图仅用于说明实际测试结果。

## 网站与游戏

- Three.js 0.187.0，Copyright © 2010–2026 three.js authors，使用 [MIT 许可](https://github.com/mrdoob/three.js/blob/r187/LICENSE)。构建从已锁定依赖的 `three/LICENSE` 读取原文。
- Noto 字体使用 SIL Open Font License 1.1，见[原始字体许可](../assets/noto-license.txt)。
- Rail Han 是 Noto Sans CJK SC 2.004 的中文子集，已改名。© 2014–2021 Adobe，使用 [SIL Open Font License 1.1](../assets/rail-han-license.txt)。在缺少中文系统字体时显示游戏和手册中的汉字。可在 Debian 13 安装 `fonts-noto-cjk` 与 fontTools 4.61.1，运行 `python3 scripts/subset-han.py` 重新生成。常规打包无需安装这两项。
- fflate 随 Three.js 提供，用于在本机解压模型。Copyright © 2026 Arjun Barrett，见 [MIT 许可](../assets/fflate-license.txt)。
- [构建脚本](../scripts/build.mjs)在游戏和乘务图鉴中都保留 Three.js 和字体声明。`Rail.html` 和 `Crew-80.html` 都保留 fflate 完整许可。
- 乘客模型由本项目的造型脚本生成。离线制作阶段用 Blender 计算局部环境遮蔽，并用 Three.js 随附的 [meshoptimizer](https://github.com/zeux/meshoptimizer) 简化网格。玩家端直接读取处理过的模型。

## 安卓

- Google Mobile Ads SDK 25.6.0、Google Play services 和 User Messaging Platform 4.0.0 适用 [Android SDK 许可](https://developer.android.com/studio/terms.html)及相应服务条款。参考 [Google 官方激励视频示例](https://github.com/googleads/googleads-mobile-android-examples/tree/4237528a2f538f5a7b6549ba973232a468b4d6e6/java/admob/RewardedVideoExample)。
- AndroidX、Kotlin、协程、[IAB Tech Lab GPP 编解码库 3.2.5](https://github.com/IABTechLab/iabgpp-java)及相关库使用 [Apache License 2.0](../android/ads/notices/Apache-2.0.txt)。Checker Framework qualifiers 使用 [MIT 许可](../android/ads/notices/Checker-Framework-MIT.txt)。含广告模块的 APK 在 `assets/notices` 中保留对应许可、[运行时依赖清单](../android/ads/notices/runtime.txt)和隐私说明。
- [Gradle Wrapper](https://github.com/gradle/gradle/tree/v9.9.4) 遵循 Apache License 2.0。保留了原始启动脚本的版权声明，发行包摘要锁定在 [gradle-wrapper.properties](../android/gradle/wrapper/gradle-wrapper.properties)。Gradle 和 Android 构建插件只参与构建。

检查依赖变动时，在 `android` 目录执行下面的命令。比对实际解析版本、运行时归档所附声明与服务条款，更新应用内的许可副本。

```sh
./gradlew -PadMode=test :dependencies --configuration githubReleaseRuntimeClasspath
./gradlew -PadMode=test :dependencies --configuration playReleaseRuntimeClasspath
```
