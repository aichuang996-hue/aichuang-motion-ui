"""从工程内的无损操作音和原声还原 WAV 分轨。也可导出三音轨预览版。"""
from pathlib import Path
import argparse, array, os, subprocess, sys, tempfile, wave
root=Path(__file__).resolve().parent
ff=os.environ.get('FFMPEG','ffmpeg')
def decode(path):
    data=subprocess.check_output([ff,'-v','error','-nostdin','-xerror','-i',str(path),'-map','0:a:0','-f','s16le','pipe:1'])
    pcm=array.array('h',data)
    if sys.byteorder!='little':pcm.byteswap()
    return pcm
def write(path,samples):
    if path.exists():raise FileExistsError(path)
    if sys.byteorder!='little':samples.byteswap()
    with wave.open(str(path),'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(44100)
        w.writeframes(samples.tobytes())
def stems(folder):
    folder.mkdir(parents=True,exist_ok=True)
    tracks=[[],[]]
    for k,cn,size in [('glow','浮光',1808100),('sliders','滑块',1040760)]:
        mix=decode(root/'audio'/(k+'.wav'))
        fx=decode(root/'audio'/(k+'-fx.flac'))
        if len(mix)!=size*2 or len(fx)!=len(mix):raise ValueError(k+' 音轨长度不一致')
        bgm=array.array('h',(a-b for a,b in zip(mix,fx)))
        for group,label,buf in [(0,'配乐',bgm),(1,'操作音',fx)]:
            filename=folder/(cn+'-'+label+'.wav')
            write(filename,buf)
            tracks[group].append(filename)
    return tracks[0]+tracks[1]
def listen(master,target):
    if not master.is_file():raise FileNotFoundError(master)
    if target.exists():raise FileExistsError(target)
    with tempfile.TemporaryDirectory() as tmp:
        params=[ff,'-nostdin','-v','error','-xerror','-n','-threads','5','-i',str(master)]
        for stem in stems(Path(tmp)):params+=['-i',str(stem)]
        filters='[0:v]scale=1920:1080:flags=lanczos+accurate_rnd:in_color_matrix=bt709:out_color_matrix=bt709,setsar=1[v];[1:a][2:a]concat=n=2:v=0:a=1[music];[3:a][4:a]concat=n=2:v=0:a=1[effects]'
        params+=['-filter_complex_threads','3','-filter_complex',filters,'-map','[v]','-map','0:a:0','-map','[music]','-map','[effects]','-map_chapters','0','-map_metadata','0']
        params+='-c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -threads:v 6 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -profile:v high -level:v 4.2 -g 120 -maxrate 22M -bufsize 35M -c:a:0 copy -c:a:1 aac -b:a:1 224k -c:a:2 aac -b:a:2 192k'.split()
        params+=['-metadata','title=AI闯 · 浮光与滑块 · 可切换音轨']
        for field in ('handler_name','title'):
            for i,key in enumerate(('完整原声','配乐','操作音')):params+=['-metadata:s:a:'+str(i),field+'='+key]
        params+=['-disposition:a:0','default','-disposition:a:1','0','-disposition:a:2','0','-movflags','+faststart+write_colr',str(target)]
        subprocess.run(params,check=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--preview',nargs=2,type=Path,metavar=('MASTER','OUTPUT'))
    parser.add_argument('--stems',type=Path,default=Path('配乐与音效'))
    o=parser.parse_args()
    if o.preview:listen(*o.preview)
    else:
        for p in stems(o.stems):print(p)

