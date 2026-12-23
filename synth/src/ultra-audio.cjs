// 两段演示与交互页面公用音色和动作时间线。第 2460 帧切换到滑块。
const fs=require('node:fs'),path=require('node:path');
const sr=44100,split=41*sr,total=Math.round(60.75*sr);
// 在 H.264 和 MP4 两层写入相同的色彩信息，保持不同播放器的亮度一致。
const bt709=['-bsf:v','h264_metadata=video_full_range_flag=0:colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709'];
function pcm(length){
  const b=Buffer.alloc(44+4*length);
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);
  b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(length*4,40);
  return b;
}
function mix(work){
  const bank=require('./voices.js')(sr),score=require('./score.js');
  const list=require('./cues.json'),tracks=require('./trajectory.json');
  const combined=pcm(total);
  const bridge=pcm(sr/2),air=bank.get('whoosh');
  const start=split-sr/2,delay=Math.round(.015*sr);
  for(let i=0;i<air.length;i++){
    // 像圆形遮罩一样从中央展开，尾声落在下一个小节以前。
    const left=.128*air[i]+.026*(air[i-126]||0);
    const right=.128*air[i]+.026*(air[i-213]||0);
    bridge.writeInt16LE(Math.round(32767*left),44+(i+delay)*4);
    bridge.writeInt16LE(Math.round(32767*right),46+(i+delay)*4);
  }
  for(const series of [0,1]){
    const {fx,music}=score(bank,series,list,tracks);
    const from=series?split:0,to=series?total:split;
    if(to-from!==fx[0].length)throw Error('音轨长度与时间线不一致');
    for(let i=from;i<to;i++)for(let c=0;c<2;c++){
      let v=Math.round(32767*(fx[c][i-from]+music[c][i-from]));
      if(i>=start&&i<split)v+=bridge.readInt16LE(44+(i-start)*4+c*2);
      if(!Number.isFinite(v)||Math.abs(v)>32767)throw Error('音量越界 '+i);
      combined.writeInt16LE(v,44+i*4+c*2);
    }
  }
  fs.writeFileSync(path.join(work,'iris.wav'),bridge);
  fs.writeFileSync(path.join(work,'ultra.wav'),combined);
}
function mux({ff,call,target,work}){
  mix(work);
  const file=name=>path.join(work,name);
  fs.writeFileSync(file('reels.txt'),"file 'glow.mp4'\nduration 41.000\nfile 'sliders.mp4'\nduration 19.750\n");
  fs.writeFileSync(file('chapters.txt'),[
    ';FFMETADATA1','title=AI闯 · 浮光与滑块','artist=AI闯',
    '[CHAPTER]','TIMEBASE=1/1000','START=0','END=41000','title=浮光 UI · 16 种控件',
    '[CHAPTER]','TIMEBASE=1/1000','START=41000','END=60750','title=滑块 UI · 10 种动效',''
  ].join('\n'));
  call(ff,['-hide_banner','-loglevel','error','-n','-f','concat','-safe','1','-i',file('reels.txt'),
    '-i',file('ultra.wav'),'-f','ffmetadata','-i',file('chapters.txt'),'-map','0:v:0','-map','1:a:0',
    '-map_metadata','2','-map_chapters','2','-c:v','copy',...bt709,'-c:a','aac','-b:a','256k','-ar','44100',
    '-movflags','+faststart+write_colr',target]);
}
module.exports=mux;
module.exports.mix=mix;
module.exports.split=({ff,call,outputs,work})=>{
  const bank=require('./voices.js')(sr),score=require('./score.js');
  for(const i of [0,1]){
    const name=i?'sliders':'glow',input=path.join(work,name+'.mp4'),sound=path.join(work,name+'.wav');
    const {fx,music}=score(bank,i,require('./cues.json'),require('./trajectory.json'));
    const wav=pcm(fx[0].length);
    for(let j=0;j<fx[0].length;j++)for(let c=0;c<2;c++)
      wav.writeInt16LE(Math.round(32767*(fx[c][j]+music[c][j])),44+j*4+c*2);
    fs.writeFileSync(sound,wav);
    call(ff,['-hide_banner','-loglevel','error','-n','-i',input,'-i',sound,'-map','0:v:0','-map','1:a:0',
      '-c:v','copy',...bt709,'-c:a','aac','-b:a','256k','-ar','44100','-metadata','title=AI闯 · '+(i?'滑块':'浮光')+'演示',
      '-metadata','artist=AI闯','-movflags','+faststart+write_colr',outputs[i]]);
  }
};

