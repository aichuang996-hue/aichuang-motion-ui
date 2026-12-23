# AI闯 · 浮光与滑块

这支 30 秒的交互演示从点按计时器开始，最后让旋钮、亮度、开关和滑块在同一画面里联动。画面左上角全程保留「AI闯」。两种画幅分别设置控件大小、轨道和动线，各有 1,800 帧。

## 导出 4K 视频

在仓库根目录运行下面的命令。需要 Python 3.10 或更新版本、Node.js、Chrome、pnpm，以及支持 libx264、AAC 和 h264_metadata 的 FFmpeg。环境信息见[开发说明](../docs/development.md)。

~~~powershell
python -m pip install -r requirements.txt
pnpm install --frozen-lockfile
python passo/make.py "D:\Music\clip.m4a" --only portrait
~~~

将路径换成你有权使用的本地片段。动作时间对应[原配乐的 30 秒试听片段](https://music.apple.com/us/song/1874183203)。请使用相同的片段起点和速度。换用不同剪辑时，频谱会随音频更新，控件动作和操作音的时间则需要一并调整。仓库不附这段配乐或混音成片。

| 参数 | 输出 | 画幅 |
| --- | --- | --- |
| `--only portrait` | 竖屏 4K60 | 2160 × 3840 |
| `--only wide` | 横屏 4K60 | 3840 × 2160 |
| `--only share` | 竖屏分享版 | 1080 × 1920，60 帧/秒 |
| `--only all` | 依次生成三版，默认选项 | 分享版由竖屏母版缩小，保留原 AAC 音轨 |

默认输出目录为 `成片/科技交互版`。使用 `--out` 可指定其他目录。若系统找不到 FFmpeg，可将环境变量 `FFMPEG` 设为可执行文件路径。默认使用 Chrome，可用 `CHROME_CHANNEL` 选择本机安装的其他 Playwright 浏览器通道。

## 画面与交互声

| 片内时间 | 画面 | 听觉反馈 |
| --- | --- | --- |
| 0–4.90 秒 | 计时、分钟轮、任务进度、旋钮与开关 | 点按、过刻度、完成提示和机械吸附 |
| 4.90–9.49 秒 | 音浪反向拖动，磁吸档位连跳 | 拖动声随位置左右移动，松手时发出短音 |
| 9.49–14.65 秒 | 玻璃透镜扫过刻度，积木逐格撞满 | 轻滑音、玻璃敲击和积木碰撞 |
| 14.65–21.57 秒 | 双击点亮爱心，蝶翼展开，日夜切换 | 两次按压、振翅和滑行 |
| 21.57–26.15 秒 | 闹钟、世界时钟与浮光图案选择 | 棘轮、确认和切换音色 |
| 26.15–30 秒 | 多个控件同时操作，水纹与滑块收尾 | 旋钮、开关和滑块先后落位 |

[动作谱](score.py) 把 92 个时刻对齐到最近的视频帧，时间误差上限为半帧，约 8.33 毫秒。[音频脚本](audio.py) 分析 8 组包络和 36 个频带，复用原项目的 [浮光录音](../audio/glow-fx.flac)、[滑块录音](../audio/sliders-fx.flac) 与[合成音色](../synth/src/voices.js)。拖动时声像沿着控件的曲线变化，点击时配乐短暂降低。控制台读数和光轨由[分镜脚本](sequence.js)调度，滑块通过[原组件绘制函数](sliders.js)接收当前速度、位置和冲击量。

导出时会同时保存以下文件。

- `操作音.wav` 为不含背景配乐的 44.1 kHz 双声道交互声轨，与成片等长。
- `落点表.csv` 列出每个动作的秒数、从零开始的帧号和取整误差。
- `交互音效表.csv` 列出 197 层声音的时间区间、音色或原轨位置、声像和回放倍率。一个动作可叠加多个声音。
- `音频分析.work` 保存渲染所需的频谱、混音和[校验报告](verify.py)。校验涵盖帧时间戳、角标、连续重复帧及 AAC 编码前后的音频同步。

## 单帧预览与调试

单独预览时，先运行音频脚本。示例会导出计时器、音浪、双击和多控件联动的静帧。

~~~powershell
python passo/audio.py "D:\Music\clip.m4a" passo.work
node passo/render.cjs --preview preview 19 328 950 975 1584
node passo/render.cjs --vertical --preview --fast preview/portrait 19 328 950 975 1584
~~~

默认读取当前目录中的 `passo.work`，也可设置环境变量 `PASSO_WORK` 指向分析目录。预览选项 `--fast` 将宽高减半。为避免覆盖已导出的视频，请使用新文件名。

~~~powershell
node passo/render.cjs --vertical "portrait.mp4"
python passo/verify.py "portrait.mp4"
~~~

基础组件和授权信息见[项目说明](../README.md)及 [LICENSE.txt](../LICENSE.txt)。项目代码许可不包括第三方音乐的使用权。
