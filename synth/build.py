"""离线打包。仅需 Python 3，使用 UTF-8，可从任意目录运行。"""
from pathlib import Path
from share import assemble
import json
root=Path(__file__).resolve().parent
def read(f):
    return (root/f).read_text(encoding='utf-8-sig').strip()
def slider_js(key):
    # 统一控制器负责跟手、收停和接触反馈，保留每款原有的材质绘制函数。
    source=read('vendor/'+key+'.js')
    first=source.index('  function mount(canvas, options = {}')
    last=source.index('  window.XiaxiaSliders = window.XiaxiaSliders')
    return source[:first]+'  '+read('src/mount.js')+'\n'+source[last:]

def audio_js():
    return [read('src/voices.js'),read('src/feedback.js')]

def transport_js():
    return [read('src/score.js'),read('src/transport.js'),
            'const clips='+read('src/cues.json')+';\nconst tracks='+read('src/trajectory.json')+';\nconst transport=makeTransport(clips,tracks);']

def pack():
    library=read('vendor/afterglow.js')
    # 给片头与蝶翼转场开放相同的参数曲面绘制函数。
    library=library.replace('window.Afterglow=Object.freeze({version:', 'window.Afterglow=Object.freeze({silk,seeded,version:')
    assert '{silk,seeded,version:' in library
    sliders=json.loads(read('src/cues.json'))
    code=[library]+audio_js()+[slider_js(s['key']) for s in sliders]
    code+=['(()=>{\n"use strict";']+transport_js()
    for name in ('instruments','corner','main','layers','reel'):
        code.append(read('src/'+name+'.js'))
    share_css, share_js = assemble.parts('gallery')
    code += [share_js, '})();']
    scripts='\n'.join(code)
    assert '</script' not in scripts.lower()
    html=read('src/shell.html').replace('/*CSS*/',read('src/style.css')+'\n'+read('src/corner.css')+'\n'+share_css).replace('/*APP*/','/*\n'+read('LICENSE.txt')+'\n*/\n'+scripts)
    (root/'index.html').write_text(html+'\n', encoding='utf-8')
    print('index.html',len(html.encode('utf-8')))


def singles():
    from html import escape
    notice='/*\n'+read('LICENSE.txt')+'\n*/\n'
    glow=root/'单件'/'浮光'
    slide=root/'单件'/'滑块'
    for out in (glow,slide):
        out.mkdir(exist_ok=True,parents=True)
    style='''body{margin:0;min-height:100svh;display:grid;place-items:center;overflow-x:clip;background:radial-gradient(#1e1820 .87px,transparent 1.13px) center/21px 21px,#060508;color:#efeaf1;font:15px Arial,"Microsoft YaHei",sans-serif}
    ag-stage{display:block;width:min(84vw,486px)}ag-stage>*{margin:auto}output{position:fixed;bottom:8%;width:min(80vw,470px);overflow-wrap:anywhere;text-align:center}'''
    js=notice+'\n'.join([read('vendor/afterglow.js')]+audio_js()+['(()=>{',read('src/single.js'), '})()'])
    for name,tag in json.loads(read('src/glass.json')):
        palette='ice' if name[:2] in ('12','13','14') else 'iris' if name[:2] in ('10','11','15','16') else 'rose'
        doc=f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI闯 · 浮光 · {escape(name)}</title><style>{style}</style></head><body>
<ag-stage palette="{palette}" focused>{tag}</ag-stage><button id="listen" style="font:inherit;cursor:pointer;color:#e9e3ef;background:#1d1921;border:1px solid #ffffff2b;border-radius:22px;position:fixed;right:18px;top:18px;padding:8px 16px;z-index:3"></button><output aria-live="polite"></output>
<script>{js}</script>
</body></html>'''
        doc=assemble.single(doc,'浮光',name,name[3:])
        (glow/(name+'.html')).write_text(doc, encoding='utf8')
    for c in json.loads(read('src/cues.json')):
        bundle='\n'.join([notice,'window.SLIDER_DEMO='+json.dumps(c,ensure_ascii=False)+';',slider_js(c['key'])]+audio_js()+['(()=>{']+transport_js()+[read('src/corner.js'),read('src/slide-viewer.js'),'})();'])
        html=read('src/slider.html').replace('{{help}}',escape(c['help'])).replace('{{name}}',escape(c['name']))
        theme='dark' if c['id'] in (3,5,9) else 'light'
        html=html.replace('{{theme}}',theme).replace('{{style}}',read('vendor/viewer.css')+'\n'+read('src/corner.css')).replace('{{bundle}}',bundle)
        stem='{:02}-{}'.format(c['id'],c['name'])
        html=assemble.single(html,'滑块',stem,c['name'])
        (slide/(stem+'.html')).write_text(html,encoding='utf8')
    print('已生成 16 个浮光单件与 10 个滑块单件。')

if __name__=='__main__':
    pack()
    singles()

