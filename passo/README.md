# AI闯 · PASSO FUNK 踩点短片

这支 30 秒短片把原项目的浮光控件和滑块排成一组随音乐变化的镜头。横屏和竖屏各自排版，左上角全程保留「AI闯」。每个画幅有 1,800 帧。

时间轴对应 [Fmoel《PASSO FUNK（高燃版）》](https://music.apple.com/us/song/1874183203) 的 30 秒试听选段。仓库只提供渲染程序、触控音效合成方法和时间标记，不附这首歌的音频或成片。请使用你有权使用的对应本地片段。若音源的起点、速度或版本不同，需要相应调整落点。

## 生成成片

从仓库根目录执行。需要 Python 3.10 或更高版本、Node.js、Chrome 和支持 libx264、AAC 及 h264_metadata 的 FFmpeg。使用过的开发环境见[开发说明](../docs/development.md)。

~~~powershell
python -m pip install -r requirements.txt
pnpm install --frozen-lockfile
python passo/make.py "D:\Music\Fmoel-clip.m4a"
~~~

最后一行的引号内换成音源路径。需要指定 FFmpeg 时，可先将环境变量 FFMPEG 设为可执行文件路径。渲染器读取根目录的 index.html 和 src/ultra.cjs，在本机离线绘制页面。

默认输出到「成片/PASSO FUNK」。为了减少内存占用，程序依次运行各画幅的渲染和校验。若只需要一种画幅，可以给最后一条命令加上 --only wide、--only portrait 或 --only share，另用 --out 指定新的输出目录。

| 输出 | 分辨率 | 帧率 | 说明 |
| --- | --- | --- | --- |
| 横屏 | 3840 × 2160 | 60 | 唱片与标题左右构图，控件组左右排列 |
| 竖屏 | 2160 × 3840 | 60 | 主次控件上下排布，单独计算轨道、字号和动线 |
| 手机分享 | 1080 × 1920 | 60 | 全部导出时从竖屏母版缩小，复制 AAC 音轨。单独导出时按目标尺寸绘制 |
| 落点表 | CSV | — | 92 个时间点，含声音时刻、对应帧号、画面和音效 |

## 镜头与调试

| 片内时间 | 画面 |
| --- | --- |
| 0–4.90 秒 | 播放键与唱片启动，唱片交接到旋钮，点亮开关，拉动亮度 |
| 4.90–14.65 秒 | 音浪、磁吸、玻璃刻度、积木四组交互 |
| 14.65–16.98 秒 | 收光，爱心响应两次重击 |
| 16.98–21.57 秒 | 蝶翼跟随旋律，日夜滑块带动山色与太阳 |
| 21.57–26.15 秒 | 闹钟滚到 07:30，播放器切换花形、星球和蝴蝶 |
| 26.15–30 秒 | 六个控件合奏，歌名与唱片收尾 |

调试单帧时先生成音频缓存，再选择需要的画幅和帧号。下面的示例对应两次重击。

~~~powershell
python passo/audio.py "D:\Music\Fmoel-clip.m4a" passo.work
node passo/render.cjs --preview preview 950 975
node passo/render.cjs --vertical --preview --fast preview/portrait 950 975
~~~

脚本默认使用当前目录的 passo.work，也可以设置 PASSO_WORK 指向其他缓存路径。移除 --preview 后，首个位置参数是目标 MP4 路径。--fast 会按一半的宽和高绘制。

~~~powershell
node passo/render.cjs --vertical "portrait.mp4"
python passo/verify.py "portrait.mp4"
~~~

- [score.py](score.py) 定义声音时刻、左右声像和反馈强度。视频从第 0 帧开始，按最近帧对齐，每一帧约 16.67 毫秒。
- [audio.py](audio.py) 提取 36 个显示频带和 8 组包络，按样本生成 72 处触控反馈。第一处点按在 0.316 秒，双击重音为 15.839、16.253 秒。
- [sequence.js](sequence.js) 负责分镜和角标。[sliders.js](sliders.js) 通过原组件的绘制函数传入速度、位置和碰撞回弹。[bloom.js](bloom.js) 负责轨迹与昼夜光线。
- [verify.py](verify.py) 检查 MP4 时间戳、每帧角标和连续重复画面，使用 92 个窗口比较 AAC 与渲染前的混音。局部遮罩扫过角标时同时可见深浅两种字色。

基础 UI 及其授权见[项目说明](../README.md)和 [LICENSE.txt](../LICENSE.txt)。代码许可不含歌曲的使用权。

