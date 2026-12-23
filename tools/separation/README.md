# 重新分离配乐与操作音

仓库已附上两段原声和分离后的操作音。日常改动效、导出网页、还原配乐或渲染视频都可以跳过模型推理。要单独导出四条现成的 WAV 分轨，在项目根目录执行以下命令。

```powershell
python audio_tools.py --stems 配乐与音效
```

## 原始音频

如需从对应的本地原视频重新切出音轨，使用带原始 44.1 kHz 双声道 AAC 的视频，按浮光、滑块的顺序传入路径。工具读取第一条音轨，保留前 41 秒与 23.6 秒。选一个未使用的输出目录，检查无误后再使用生成的 WAV 和 M4A。原视频不在仓库里。

```powershell
python tools/cut_audio.py "浮光原视频.mp4" "滑块原视频.mp4" "提取结果"
```

## 从头运行分离

在根目录执行，建议使用独立的 Python 3.12 环境。需要 Git 和网络下载 [Dynamic Band Splitting](https://github.com/JusperLee/Dynamic-Band-Splitting)、PyTorch 及模型。权重与配置文件的校验值保存在 [models.json](models.json)。

```powershell
python -m pip install -r requirements.txt "torch==2.10.0" "git+https://github.com/JusperLee/Dynamic-Band-Splitting.git"
python tools/separation/get_models.py
python tools/separation/isolate.py
python tools/separation/stereo.py
```

1. 下载脚本将两个模型写入 `tools/separation/model/`，校验文件后才保存。推理阶段可离线运行。
2. `isolate.py` 默认读取根目录 `audio/` 下的原始 WAV，在左右声道的均值上做重叠分窗推理。中间数组保存在 `tools/separation/iso/`。同名数组会被复用，更换原声后请先将旧的 iso 目录移到别处。
3. `stereo.py` 综合两组估计结果和原声的立体声信息，按两段作品的交互时刻校正，输出 `glow-mix.wav` 和 `sliders-mix.wav` 两条配乐，以及对应的 `*-mix-rest.wav` 操作音。每组分轨逐采样相加等于原声。分离结果仍可能有少量串音。

## 在网页中使用新分轨

先编码到新文件，试听后将生成的 FLAC 放在根目录的 `audio/` 中，按需要备份并替换同名文件，再运行 `python build.py`。

```powershell
ffmpeg -n -i tools/separation/iso/glow-mix-rest.wav -c:a flac -compression_level 8 glow-fx.flac
ffmpeg -n -i tools/separation/iso/sliders-mix-rest.wav -c:a flac -compression_level 8 sliders-fx.flac
```

若同时替换了原声，需更新频谱和动作时间表，再执行[播放与同步测试](../../docs/development.md)。
