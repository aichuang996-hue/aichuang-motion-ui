// 在本地重新合成演示音轨。用法 node mix.cjs [输出文件夹]
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve(process.argv[2]||path.join(__dirname,'音轨'));
const read=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'src',f),'utf8').replace(/^\uFEFF/,''));
const cues=read('cues.json'),tracks=read('trajectory.json');
const bank=require('./src/voices.js')(44100),score=require('./src/score.js');
function wav(filename,stems){
  const sr=bank.rate,count=stems[0][0].length,buf=Buffer.alloc(44+count*4);
  buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);
  buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*4,28);
  buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(count*4,40);
  for(let k=0;k<count;k++)for(let c=0;c<2;c++){
    const v=stems.reduce((sum,x)=>sum+x[c][k],0);
    if(!Number.isFinite(v)||Math.abs(v)>1)throw Error('音频样本越界 '+k);
    buf.writeInt16LE(Math.round(32767*v),44+4*k+c*2);
  }
  fs.writeFileSync(path.join(out,filename+'.wav'),buf);
}
fs.mkdirSync(out,{recursive:true});
for(let i=0;i<2;i++){
  const name=i?'sliders':'glow';
  console.time(name);
  const result=score(bank,i,cues,tracks);
  console.timeEnd(name);
  console.log(name,result.duration,result.markers.length,result.gain);
  wav(name+'-fx',[result.fx]);wav(name+'-music',[result.music]);wav(name,[result.fx,result.music]);
  fs.writeFileSync(path.join(out,name+'-events.json'),JSON.stringify(result.markers,null,1));
}

// 供剪辑软件二次使用。单音按统一峰值导出，和完整混音中的增益独立。
const names={
  down:'按下',up:'抬起',key:'输入',tick:'细刻度',tock:'滚轮',catch:'停靠',
  switchOn:'打开开关',switchOff:'关闭开关',check:'勾选完成',love:'点亮喜欢',
  glass:'玻璃轻触',detent:'磁吸入槽',spring:'橡皮筋回弹',pop:'气泡',drop:'水滴',
  block:'积木相碰',steel:'钢球撞壁',silver:'金属双环',spark:'亮点',
  whoosh:'掠过',wing:'蝶翼',slide:'滑动',gust:'风声',thread:'光丝',bloom:'绽放',swipe:'切换',snap:'快门'
};
const folder='单音';
fs.mkdirSync(path.join(out,folder),{recursive:true});
for(const [index,key] of Object.keys(names).entries()){
  const source=bank.get(key);
  const pcm=source.map(v=>v*.53);
  wav(path.join(folder,String(index+1).padStart(2,'0')+'-'+names[key]),[[pcm,pcm]]);
}
const chapters=[[0,'光点成心'],[1.4,'光丝绽放'],[4.9,'播放器与开关'],[6.41,'闹钟滚轮'],[8.6,'光色旋钮'],[11,'亮度与光带'],
  [15,'待办与进度'],[19,'计时器'],[22,'城市选择'],[25.2,'月历'],[27,'月夜山谷'],[30,'蝶翼'],[33.1,'喜欢与蝶翼'],[36.2,'播放器与壁纸'],[39,'浮光合奏']];
for(const key of ['glow','sliders']){
  const list=JSON.parse(fs.readFileSync(path.join(out,key+'-events.json'),'utf8'));
  const sheet=[['序号','演示段落','起音（秒）','最近画面帧（从 0 开始）','音效','声像（左 −1 到右 +1）']];
  for(const [index,[time,name,,pan]] of list.entries()){
    const chapter=key==='glow'?chapters.filter(([t])=>time>=t).at(-1)[1]:cues.find(c=>time>=c.start&&time<c.end).name;
    sheet.push([index+1,chapter,time.toFixed(5),Math.round(time*60),names[name]||name,pan.toFixed(2)]);
  }
  fs.writeFileSync(path.join(out,key+'-events.csv'),'\ufeff'+sheet.map(row=>row.join(',')).join('\r\n')+'\r\n','utf8');
}

