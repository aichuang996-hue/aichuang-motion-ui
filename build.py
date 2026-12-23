"""离线打包。仅需 Python 3，使用 UTF-8，可从任意目录运行。"""
from pathlib import Path
from synth.share import assemble
import json
root=Path(__file__).resolve().parent
def read(f):
    return (root/f).read_text(encoding='utf-8-sig').strip()
def slider_js(key):
    # 统一控制器负责跟手、收停和接触反馈，保留每款原有的材质绘制函数。
    source=read('vendor/'+key+'.js')
    cue='return [X, mini ? Y : y, mini ? 3.31 : z * k];'
    assert cue in source
    source=source.replace(cue,'return [X, mini ? Y : y, (mini ? 3.31 : z * k) * (window.musicLens||1)];')
    if key=='wave':
        source=source.replace('height * (0.64 + 0.46 * gate)', 'height * (0.64 + 0.46 * gate) * (window.musicAir||1)')
    first=source.index('  function mount(canvas, options = {}')
    last=source.index('  window.XiaxiaSliders = window.XiaxiaSliders')
    return source[:first]+'  '+read('src/mount.js')+'\n'+source[last:]

def audio_js():
    return [read('src/voices.js'),read('src/feedback.js')]

def transport_js():
    import base64
    tracks=[base64.b64encode((root/'audio'/(name+'.m4a')).read_bytes()).decode('ascii') for name in ('glow','sliders')]
    effects=[base64.b64encode((root/'audio'/(name+'-fx.flac')).read_bytes()).decode('ascii') for name in ('glow','sliders')]
    return [read('src/recorded.js'),'const clips='+read('src/cues.json')+';',
            'const audioMap='+read('src/spectrum.json')+';',
            'const transport=makeTransport(clips,'+json.dumps(tracks)+','+json.dumps(effects)+');']

def pack():
    library=read('vendor/afterglow.js')
    # 给片头与蝶翼转场开放相同的参数曲面绘制函数。
    library=library.replace('window.Afterglow=Object.freeze({version:', 'window.Afterglow=Object.freeze({silk,seeded,version:')
    assert '{silk,seeded,version:' in library
    sliders=json.loads(read('src/cues.json'))
    code=[library]+audio_js()+[slider_js(s['key']) for s in sliders]
    code+=['(()=>{\n"use strict";']+transport_js()
    for name in ('instruments','corner','tempo','main','layers','reel','accents','glow-shots','slider-shots'):
        code.append(read('src/'+name+'.js'))
    share_css, share_js = assemble.parts('gallery')
    code += [share_js, '})();']
    scripts='\n'.join(code)
    assert '</script' not in scripts.lower()
    html=read('src/shell.html').replace('/*CSS*/',read('src/style.css')+'\n'+read('src/corner.css')+'\n'+share_css).replace('/*APP*/','/*\n'+read('LICENSE.txt')+'\n*/\n'+scripts)
    (root/'index.html').write_text(html+'\n', encoding='utf-8')
    print('index.html',len(html.encode('utf-8')))


if __name__=='__main__':
    pack()
