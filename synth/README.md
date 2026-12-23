# AI闯 · 合成音效版

[返回原声踩点版](../README.md) · [16 个浮光单件](单件/浮光) · [10 个滑块单件](单件/滑块)

用 Chrome 或 Edge 打开 [index.html](index.html) 就能操作。文件已内嵌样式、脚本和音频合成程序，可以单独拷走，断网也能用。

## 看演示

先选顶部的「浮光 UI」或「滑块 UI」，再点「播放演示」。拖动进度条可定位，左右方向键每次移动一秒。「试一试」会打开相应的操作界面。滑块会从演示中的位置接手，浮光会切到对应视图并保留自己编辑的清单。Esc 退出，F 切换全屏。

下表列出的三支 MP4 可按本文末尾的命令导出，均由代码按每秒 60 帧绘制，使用 H.264 视频和双声道 AAC 音频。视频左上角全程保留「AI闯」。网页的放映模式和滑块单件的自动演示也会显示同款角标。

| 文件 | 画幅与分辨率 | 时长 |
| --- | --- | --- |
| `AI闯-浮光与滑块-4K60.mp4` | 16∶9，3840 × 2160 | 60.75 秒 |
| `浮光演示.mp4` | 4∶3，1440 × 1080 | 41 秒 |
| `滑块演示.mp4` | 4∶3，1440 × 1080 | 19.75 秒 |

4K 合集从浮光开始，第 41 秒进入滑块。支持章节的播放器可以直接跳转。宽屏版单独调整了光丝、山谷和控件排布。三支视频都保留动效、音乐及按键、回弹、滑动等同步音效。

## 试听与踩点

首次点击、触摸或按键后，网页才会启动声音。网页需要浏览器支持 Web Audio，若音效按钮不可用，可以直接播放 MP4。首页扬声器控制触控音效。演示右上角的「音效」和「配乐」可以分别开关。想听清动作，可关掉配乐再播一遍。单件滑块默认静音循环，点「开启声音」即可从当前进度加入声音，拖动滑钮能接手操作。

- **浮光**　配乐速度为 120 BPM。闹钟的 10 次刻度声跟着滚轮先加速再减速。光色旋钮、亮度推至尽头、逐字输入、打勾、倒计时启动和蝶翼掠过都有对应声音。
- **滑块**　配乐速度为 128 BPM。音浪在约 0.51、1.01 和 1.47 秒停靠，第三次停靠与底鼓一起出现。橡皮筋、磁吸、水滴、积木和钢球使用不同的回弹、吸附或碰撞音。
- **自己操作**　声音根据实际动作触发。拖动速度影响滑动声强度，滑钮位置影响左右声道，接触和回弹按各自的运动状态触发。快速拖动会限制连续刻度声的密度。音乐播放器、计时器提醒各自控制。
- **剪辑**　在本目录运行 `node mix.cjs` 生成音效与配乐分轨。将同一组的音效和配乐 WAV 从第 0 帧同时放入 60 帧/秒的工程，原视频音轨静音。落点表列出浮光 58 个、滑块 36 个主要起音，连续滑动声、反射尾音和细分刻度已包含在音效分轨。另有 27 个独立音效可单独使用。剪辑 4K 合集时，浮光从第 0 帧放入，滑块从第 2460 帧放入。另将「4K 合集/转场.wav」放到第 2430 帧。

动效和声音设计参考了 Apple 关于[界面声音](https://developer.apple.com/videos/play/wwdc2017/803/)、[空间感](https://developer.apple.com/videos/play/wwdc2023/10271/)与[流畅交互](https://developer.apple.com/videos/play/wwdc2024/10145/)的讲解。新配乐和音效由程序合成，未采样 iOS 系统声音或抖音原片。不同浏览器、系统与蓝牙设备会引入不同的输出延迟。

## 动手试

- **光影**　拖亮度刻度，悬停或触摸玻璃表面。点击播放器下方的花朵、星环、潮汐或蝶翼，选好画幅，点「保存壁纸」导出无文字 PNG。四种尺寸为 2400 × 2400、2160 × 2880、3840 × 2160 和 2880 × 2160。
- **专注**　输入待办后按回车，勾选条目会更新进度。也可以直接拖动进度条。沿圆环设置分钟数，点中央按钮计时。点击山谷或更改地区可切换城市。
- **唤醒**　上下拖动小时和分钟，或滚动鼠标滚轮。开启闹钟后保持页面打开。旋转中间的色环可在玫瑰、鸢尾、冰川与琥珀之间切换。闹钟和计时器只在当前网页工作，浏览器休眠或限制后台音频时可能延迟。
- **单件**　在 16 个浮光控件间切换。若只需拿走一个控件，打开「单件」文件夹，里面的 26 个 HTML 文件各自包含依赖和授权声明。
- **滑块**　从缩略图中选一款，拖动主画面的滑钮。橡皮筋可以拉过端点，积木推满会变绿，双头滑块分别控制价格下限和上限。按 Tab 切换手柄，方向键微调，Home 和 End 跳至两端。右下角可重置或循环演示。
- 收藏和音效偏好会尝试写入浏览器本地存储，待办和定时设置只保留在当前页。没有 WebGL 时，玻璃光效会自动切换为简化的 CSS 渐变。

## 修改源码

运行 `python build.py` 可以从本目录重新生成总入口和 26 个单件网页。构建仅用 Python 3 标准库。生成文件中的手动修改会在重新构建时被覆盖。MP4 独立提供，无需视频文件即可使用网页。

用支持 `.at()` 的现代 Node.js 运行 `node mix.cjs` 会在「音轨」文件夹重新生成两组 WAV 混音、音效与配乐分轨、落点表和独立音效。也可指定输出目录，例如 `node mix.cjs ./audio`。合成过程无需安装 npm 包。

### 重新导出视频

视频渲染需要 Node.js、Playwright、Chrome 和含 libx264 的 FFmpeg。可在源码目录运行 `npm install playwright`，并将 FFmpeg 加入 PATH 或通过 `FFMPEG` 环境变量指定路径。请使用包含中文字体的系统。修改动效代码后先运行 `python build.py`。

```sh
node export4k.cjs ./成片/AI闯-浮光与滑块-4K60.mp4
node export4k.cjs --split ./成片
```

第一行生成 4K 合集，第二行生成两支 4∶3 分版。导出器会保留同名旧片，请使用空的输出目录。中间文件存放在输出目录下以 `.work` 结尾的文件夹中。中断后再次运行相同命令可以复用已完成的分段。本仓库不包含导出的 MP4。

### 文件说明

| 文件 | 用途 |
| --- | --- |
| `src/shell.html`、`src/style.css` | 总入口结构、布局、光色和响应式规则 |
| `src/main.js` | 控件联动、单件选择、键盘和滑块操作 |
| `src/corner.js`、`src/corner.css` | 网页演示角标与深浅背景适配 |
| `export4k.cjs`、`src/ultra.cjs`、`src/ultra-audio.cjs` | 两种画幅的逐帧渲染、角标、转场音和视频封装 |
| `src/instruments.js` | 滚轮闹钟、光色旋钮和动态山谷 |
| `src/reel.js` | 浮光镜头、粒子、丝带、蝶翼、转场和滑块连播 |
| `src/layers.js` | 用后台线程绘制片头和蝶翼 |
| `src/mount.js`、`src/slide-viewer.js` | 滑钮位置、惯性、弹簧、碰撞和单件播放器 |
| `src/voices.js`、`src/feedback.js` | 数字合成音色、实际手势触发与滑动音 |
| `src/score.js`、`src/transport.js` | 动作配音、配乐、分轨与演示播放时钟 |
| `src/cues.json`、`src/trajectory.json` | 10 个滑块的主要触发点和按原演示采样的位置 |
| `src/glass.json`、`src/single.js`、`src/slider.html` | 单件结构与独立操作示例 |
| `vendor/afterglow.js` | 浮光 Web Components、玻璃着色器、参数曲面、音频。适配投影尺寸、异步山景绘制和玻璃底色 |
| `vendor/` 下其余文件 | 原始滑块库。构建时保留绘制和示范轨迹，使用本项目的操作、音频和播放逻辑 |

例如，单独复用亮度滑杆时，可把下面的内容保存到和 vendor 同级的新网页中。

```html
<meta charset="utf-8">
<body style="background:#070509;margin:12vh 10vw">
  <ag-stage id="panel" palette="rose" style="max-width:400px">
    <ag-slider value="72"></ag-slider>
  </ag-stage>
  <script src="./vendor/afterglow.js"></script>
  <script>
    const stage = document.querySelector('ag-stage')
    const level = stage.querySelector('ag-slider')
    const sync = () => stage.brightness = level.value
    level.addEventListener('input', sync)
    level.addEventListener('change', sync)
    sync()
  </script>
</body>
```

## 来源与授权

交互基础组件及光丝播放器内置的四首曲目来自夏夏的AI灵感发布的 [第 32 期 · 浮光 UI](https://github.com/xiaxia-motion/xiaxia-motion-library/blob/main/notes/note-32.md) 和 [第 33 期 · 滑块 UI](https://github.com/xiaxia-motion/xiaxia-motion-library/blob/main/notes/note-33.md)。改编时保留了 [MIT 授权](LICENSE.txt)。分发本项目的源码或主要部分时请保留原作者的版权及授权声明。

参考视频为 [16 种浮光 UI](https://www.douyin.com/video/7720619687544884489) 和 [10 种滑块 UI](https://www.douyin.com/video/7720817327482162466)。网页和演示均由代码绘制，不含原视频文件或原片的录音。
