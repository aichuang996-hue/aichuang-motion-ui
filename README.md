# AI闯 · 浮光与滑块

16 种浮光控件和 10 种滑块，支持鼠标、触屏和键盘。两套演示可以离线播放，支持独立导出网页、音频分轨和 60 帧视频。

![浮光调色、蝶翼、音浪和磁吸滑块](docs/preview.jpg)

## 在线体验与单件源码

打开[原声踩点版](https://aichuang996-hue.github.io/aichuang-motion-ui/)或[合成音效版](https://aichuang996-hue.github.io/aichuang-motion-ui/synth/)，无需登录。

- **浮光**　点一下想要的控件，底栏会显示它的名称。点「单件」也能在 16 个条目中直接复制或下载。
- **滑块**　在预览区选择「复制代码」或「下载源码」。每张缩略图上的两个小图标可以直接取用该滑块，无需切换当前预览。
- **使用源码**　复制的是完整 HTML，可粘贴进 UTF-8 编码的 HTML 文件。下载会直接保存同一份文件，例如 `09-双头滑块.html`。若浏览器禁止复制，可在弹窗中手动复制，或直接下载。

单件已内嵌样式、交互脚本、合成音效和许可声明，双击文件即可离线运行。单件不包含两段视频的原声音轨或访客填写的内容。源码按钮在网站上显示，离线打开下载的单件时只显示组件和操作控件。

## 从这里开始

下载或克隆仓库后，在本地打开以下页面。

| 入口 | 内容 |
| --- | --- |
| [原声踩点版](index.html) | 64.60 秒，按原声重音、点击和滑动重新编排 |
| [合成音效版](synth/index.html) | 60.75 秒，浏览器合成配乐和点击音，见[独立构建说明](synth/README.md) |
| [浮光单件](synth/单件/浮光) · [滑块单件](synth/单件/滑块) | 每个 HTML 都可单独复制运行 |
| [鼓点表](鼓点表.csv) · [动作落点表](动作落点表.csv) | 118 个音乐节拍和 116 个动作标记，含片段与合集帧号 |

下面的命令以原声踩点版为例。演示视频可在本地重新导出，仓库不含 MP4 或原视频文件。

打开根目录的 index.html，选择「浮光 UI」或「滑块 UI」，再点击右上角的「原声演示」。所有图形和音频都已内嵌，断网时也可以播放。「音效」和「配乐」默认同时开启，播放完整原声。关闭「音效」可单听配乐，关闭「配乐」可单听操作音，两项都关即可静音。不支持分轨的浏览器显示「原声」开关。拖动进度条可逐段检查动作。点击「试一试」即可接手操作。

这版在 41.000 秒切到滑块。浮光在约 120 BPM 的节奏上编排，滑块在约 128 BPM 的节奏上编排。转场、点击和回弹使用对应的原声时间点。山谷中弱化节拍，片尾音浪用实际频谱绘制。

## 音轨

两个片段的原声来自夏夏的AI灵感作品 [16 种浮光 UI](https://www.douyin.com/video/7720619687544884489) 和 [10 种滑块 UI](https://www.douyin.com/video/7720817327482162466)。剪去了平台尾卡，保留作品的结尾音乐。音乐、点击和滑动声已混合在原片音轨中。成片只用这一条原声，手动操作时另有实时音效。

- audio/glow.m4a 和 audio/sliders.m4a 为网页播放用的原始 AAC 音频。尾端有少量静音填充。
- audio/glow.wav 和 audio/sliders.wav 为渲染用的双声道 PCM，采样率 44.1 kHz，分别精确到 41 秒和 23.6 秒。
- audio/glow-fx.flac 和 audio/sliders-fx.flac 是分离出的操作音及部分混响，播放时与原声按同一采样时钟启动。单听配乐时，网页从原声中减去对应的操作音。背景音乐与提示音有重叠，分离结果可能留有少量串音。滑块的开头约 1.4 秒主要是操作音，单听配乐时有短暂留白。
- 鼓点表.csv 标记音乐节拍，动作落点表.csv 标记画面动作。时间以秒为单位，帧号按每秒 60 帧取最接近的帧，从 0 开始。第二段的合集帧号等于片段帧号加 2460。

## 离线构建

在工程根目录打开终端。生成网页只需要 Python 3，预先计算好的频谱和节拍已随工程附上。

```powershell
python build.py
```

如需调整动作落点，编辑 src/tempo.js、src/glow-shots.js 和 src/slider-shots.js。src/accents.js 控制光圈、光带和粒子。src/recorded.js 管理音频时钟。修改后重新运行构建。重新计算频谱需要 NumPy。时间表的动作名称来自 markers.cjs。

```powershell
python -m pip install -r requirements.txt
python analyse.py
node markers.cjs
python build.py
```

## 导出

需要 Node.js、可由 Node.js 加载的 Playwright、Chrome 和带 libx264 的 FFmpeg。若 FFmpeg 不在 PATH 中，把环境变量 FFMPEG 设为可执行文件的完整路径。输出文件已存在时请换一个目标文件名或目录。

```powershell
npm install
node export4k.cjs --preview preview 88 330 961 1831 2460 3667 3812
node export4k.cjs --split split
node export4k.cjs AI闯-原声踩点-4K60.mp4
```

预览命令输出选定帧的 PNG。第二条命令分别导出 1440 × 1080 的两支单片。最后一条命令导出带两个章节的 3840 × 2160 合集。网页和成片都使用同一套动作时间线。成片按 60 帧逐帧渲染，4K 版单独调整了控件布局和画布分辨率。

用下列命令可从工程中无损恢复四条分轨，或从 4K 合集生成带完整原声、配乐、操作音三条音轨的 1080p 预览版。输出文件需要使用尚未占用的文件名。

```powershell
python audio_tools.py --stems 配乐与音效
python audio_tools.py --preview AI闯-原声踩点-4K60.mp4 AI闯-原声踩点-1080p60-三音轨.mp4
```

## 验证与开发

- 首页结构、交互和材质在 [src](src) 和 [vendor](vendor)。合成音效版本保留独立依赖，可直接拷贝整个 [synth](synth) 目录。
- [开发与验证说明](docs/development.md) 包含构建一致性、浏览器回放、音频同步和视频检查的运行方式。
- 已包含原声、分离音轨和频谱。仅在需要重新分离声音时运行[配乐分离工具](tools/separation/README.md)。

## 来源

操作音分离在本地完成，使用了 [DBS-TIGER-DnR](https://huggingface.co/JusperLee/DBS-TIGER-DnR) 和 [DBS-BSRNN-DnR](https://huggingface.co/JusperLee/DBS-BSRNN-DnR) 两个模型，再按原声频谱与交互时间校正。工程含分离后的音频，构建与使用均无需安装模型。

基础 UI 来自夏夏的AI灵感开源的 [浮光 UI](https://github.com/xiaxia-motion/xiaxia-motion-library/blob/main/notes/note-32.md) 和 [滑块 UI](https://github.com/xiaxia-motion/xiaxia-motion-library/blob/main/notes/note-33.md)。保留了原作者的 MIT 许可声明，见 LICENSE.txt。代码的开源许可不涵盖另行提取的视频原声，公开发布或商业使用前请确认相关音频授权。
