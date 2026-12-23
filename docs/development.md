# 开发与验证

从仓库根目录运行下列命令。只要体验动效，双击 [原声踩点版](../index.html) 或 [合成音效版](../synth/index.html) 即可。下面列出修改代码后需要的工具和检查方法。

## 运行环境

本项目在 Windows、Python 3.12、Node.js 24、Chrome 和 FFmpeg 上验证过。Playwright 版本见 [package.json](../package.json)。FFmpeg 需要支持 H.264、AAC 和 FLAC。如果系统找不到 ffmpeg，可在 PowerShell 中设置 `$env:FFMPEG` 为可执行文件的绝对路径。

```powershell
python -m pip install -r requirements.txt
pnpm install --frozen-lockfile
```

没有 pnpm 时也可运行 `npm install`。两种方式任选一种。

## 修改与重建

| 任务 | 从根目录执行的命令 |
| --- | --- |
| 更新原声版页面 | `python build.py` |
| 从原声音轨更新频谱和节拍 | `python analyse.py` |
| 重新生成动作落点表 | `node markers.cjs` |
| 更新合成版和全部单件 | `python synth/build.py` |
| 检查两版网页、单件、频谱、音频时长和时间表 | `python tests/rebuild.py` |

重建检查在临时目录中执行，适合用来发现忘记重新生成的 HTML 和动作表。两版各自包含构建所需的源码与第三方文件。只修改其中一版不会更新另一版。

## 在线源码按钮

两版合集和单件网页的源码操作共用 `synth/share/`。根目录构建时需保留该目录。修改共享逻辑后依次执行 `python synth/build.py` 和 `python build.py`，再用 `python tests/rebuild.py` 检查两版引用的 26 个文件名、标题、授权和生成内容。

按钮使用同源 HTML 作为复制与下载的共同来源。开发时在仓库根目录运行 `python -m http.server 8080 --bind 127.0.0.1`，访问 [本机预览](http://127.0.0.1:8080/)。直接双击文件会进入离线模式。测试时分别检查浮光组合、单件清单、滑块缩略图及独立页面。浏览器禁用剪贴板时，页面应提供手动复制或直接下载入口。

## 播放与同步测试

```powershell
node tests/player.cjs
python tests/sync.py
```

第一步使用 Chrome 离线运行桌面、触摸和音频兼容模式，截图与采样数据写入 `tests/output/`。第二步对比网页解码音频与两段原始 PCM 的采样位置。通过条件为时间偏差小于 3 毫秒且波形相关系数大于 0.96。更换音频或修改播放逻辑后，按上述顺序重新运行两步。

## 成片检查

先按[导出步骤](../README.md#导出)生成需要检查的 MP4，随后将下方路径换成实际文件名。

```powershell
python tests/video.py ultra "AI闯-原声踩点-4K60.mp4"
python tests/video.py glow "浮光-原声踩点.mp4"
python tests/video.py sliders "滑块-原声踩点.mp4"
```

`ultra` 对应 3840 × 2160 的原声合集，另两项对应 1440 × 1080 单片。脚本检查恒定帧率、帧数、画面对比度、左上角品牌标记与音频同步。它按项目导出的 MP4 结构读取时序信息。第三方剪辑软件重新编码后的文件可能需要单独核对。

合成版另有[音频混合和视频导出说明](../synth/README.md)。原声的可选分离流程见[配乐分离工具](../tools/separation/README.md)。
