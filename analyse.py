"""从视频原声提取低频、高频、响度包络及重音。重新分析只需 Python 3 和 NumPy。"""
from pathlib import Path
import numpy as np, wave, csv, json
root=Path(__file__).resolve().parent
def read(key):
 with wave.open(str(root/'audio'/(key+'.wav'))) as w:
  assert (w.getnchannels(),w.getframerate(),w.getsampwidth())==(2,44100,2)
  return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype('f4').reshape(-1,2)/32768
def onset(key):
 signal=read(key);n=len(signal)//735
 assert n*735==len(signal)
 duration=n/60
 # 约 2.5 毫秒一步，先求瞬态，再在 60 帧时间轴上取样。
 size=2048;hop=110
 buf=np.lib.stride_tricks.sliding_window_view(np.pad(signal.mean(axis=1),size//2),size)[::hop]
 f=np.fft.rfftfreq(size,1/44100)
 mags=[];win=np.hanning(size).astype('f4')
 for start in range(0,len(buf),512):
  mags.append(np.abs(np.fft.rfft(buf[start:start+512]*win,axis=1))*(4/size))
 mag=np.concatenate(mags)
 times=np.arange(len(mag))*hop/44100;out_time=np.arange(n)/60
 lg=np.log1p(100*mag);slope=np.maximum(0,lg-np.roll(lg,4,axis=0));slope[:4]=0
 energies=[];rise=[]
 def limit(a):return np.clip(a/max(np.percentile(a,98),1e-6),0,1.4)
 for l,h in [(20,112),(112,520),(520,3200),(3200,15000)]:
  z=(l<=f)&(f<h)
  energies.append(limit(np.sqrt((mag[:,z]**2).sum(axis=1))))
  rise.append(limit(slope[:,z].sum(axis=1)))
 flux=np.average(rise,axis=0,weights=[.19,.21,.32,.28])
 def smooth(y,release):
  attack=1-np.exp(-hop/(44100*.009));decay=1-np.exp(-hop/(44100*release));x=0
  out=[]
  for k in y:
   x+=(k-x)*(attack if k>x else decay)
   out.append(x)
  return np.interp(out_time,times-.009,out)
 isGl=key=='glow'
 onset0=2.5 if isGl else 1.432
 # 由全曲频谱通量估算速度。短片的拟合值在整数速度附近，再以实际鼓击定位。
 bpms=np.arange(105,146,.125)
 h=flux[::3]-.13
 confidence=[abs(np.sum(h*np.exp(2j*np.pi*b*times[::3]/60))) for b in bpms]
 bpm=round(float(bpms[np.argmax(confidence)]))
 print(key,'tempo fit',bpms[np.argmax(confidence)],bpm)
 assert bpm==(120 if isGl else 128)
 beats=[]
 for j,a in enumerate(np.arange(onset0,duration,60/bpm)):
  if isGl and (a>39.55 or (27.56<a<30.45)):continue
  candidates=np.where(abs(times-a)<.027)[0]
  i=candidates[np.argmax(flux[candidates]*(1-.42*abs(times[candidates]-a)/.027))]
  actual=float(times[i]) if flux[i]>.40 else float(a)
  q=min(1,.65*flux[i]+.30*energies[0][min(i+12,len(mag)-1)]+.07)
  if isGl and 11.7<actual<12.8:q*=.3
  beats.append([round(actual,4),round(float(q),3),int(j%4)])
 # 时间包络使用真实波形，避免匀速闪动。衰减尾音按频带独立处理。
 cols=[smooth(energies[0],.095),smooth(energies[1],.079),smooth(energies[2],.092),smooth(energies[3],.068),smooth(flux,.075)]
 vals=np.rint(np.clip(np.array(cols)*240,0,255)).astype('uint8').tolist()
 return {'bpm':bpm,'duration':duration,'bands':vals,'beats':beats}
if __name__=='__main__':
 result=[onset('glow'),onset('sliders')]
 jfile=root/'src'/'spectrum.json'
 jfile.write_text(json.dumps(result,separators=(',',':')),encoding='utf-8')
 with (root/'鼓点表.csv').open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(['原声','时间（秒）','60 帧片段内帧号','4K 合集帧号','估计强度','组内节拍'])
  for i,d in enumerate(result):
   for t,p,j in d['beats']:w.writerow([('浮光','滑块')[i],t,round(t*60),round(t*60)+2460*i,p,j+1])

