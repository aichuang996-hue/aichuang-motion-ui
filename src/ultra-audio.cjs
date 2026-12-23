// 按取样时钟拼接两条原声。无变速，也不再叠加触控音。
const fs=require('node:fs'),path=require('node:path');
const wav=name=>path.resolve(__dirname,'..','audio',name+'.wav');
const bt709=['-bsf:v','h264_metadata=video_full_range_flag=0:colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709'];
const flags=['-hide_banner','-loglevel','error','-n'];
const streams=['-c:v','copy',...bt709,'-c:a','aac','-b:a','256k','-ar','44100','-movflags','+faststart+write_colr'];
module.exports=({ff,call,target,work})=>{
  const file=name=>path.join(work,name);
  fs.writeFileSync(file('reels.txt'),"file 'glow.mp4'\nduration 41\nfile 'sliders.mp4'\nduration 23.6\n");
  fs.writeFileSync(file('chapters.txt'),';FFMETADATA1\ntitle=AI闯 · 浮光与滑块 · 原声踩点版\nartist=AI闯\n'+
    '[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=41000\ntitle=16 种浮光 UI\n'+
    '[CHAPTER]\nTIMEBASE=1/1000\nSTART=41000\nEND=64600\ntitle=10 种滑块 UI\n');
  call(ff,[...flags,'-f','concat','-safe','1','-i',file('reels.txt'),'-i',wav('glow'),'-i',wav('sliders'),
    '-f','ffmetadata','-i',file('chapters.txt'),'-filter_complex','[1:a][2:a]concat=n=2:v=0:a=1[out]',
    '-map','0:v:0','-map','[out]','-map_metadata','3','-map_chapters','3',...streams,target]);
};
module.exports.split=({ff,call,outputs,work})=>{
  ['glow','sliders'].forEach((name,i)=>{
    call(ff,[...flags,'-i',path.join(work,name+'.mp4'),'-i',wav(name),'-map','0:v:0','-map','1:a:0',
      '-metadata','title=AI闯 · '+(i?'滑块':'浮光')+' · 原声踩点版','-metadata','artist=AI闯',...streams,outputs[i]]);
  });
};

