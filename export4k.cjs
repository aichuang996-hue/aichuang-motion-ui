// 用法 node export4k.cjs [目标.mp4]。需要 Playwright、Chrome 和带 libx264 的 FFmpeg。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const cp=require('node:child_process'),{once}=require('node:events');
const ff=process.env.FFMPEG||'ffmpeg',fps=60,total=3876;
const mode=process.argv[2];
const preview=mode==='--preview'||mode==='--preview-split';
const classic=mode==='--split'||mode==='--preview-split';
const viewport={width:classic?1440:1920,height:1080},dpr=classic?1:2;
const target=classic?path.resolve(process.argv[3]||__dirname):path.resolve(preview?'preview.mp4':(mode||path.join(__dirname,'AI闯-原声踩点-4K60.mp4')));
const work=preview?path.resolve(process.argv[3]||'preview'):classic?path.join(target,'.split.work'):path.join(path.dirname(target),'.'+path.basename(target)+'.work');
const template=require('./src/ultra.cjs')(fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),classic);
const revision=require('node:crypto').createHash('sha256').update(template).update(fs.readFileSync(__filename)).digest('hex');
function call(command,args){
  const done=cp.spawnSync(command,args,{stdio:'inherit',windowsHide:true});
  if(done.error)throw done.error;
  if(done.status!==0)throw new Error(command+' 退出码 '+done.status);
}
async function capture(startFrame,endFrame,visual,points){
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--force-color-profile=srgb']});
  try{
    const page=await browser.newPage({viewport,deviceScaleFactor:dpr,offline:true});
    let error;
    page.on('pageerror',e=>{error=e});
    await page.setContent(template);
    if(error)throw error;
    await page.evaluate(async()=>{await document.fonts.ready;window.prepare()});
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride',{...viewport,deviceScaleFactor:dpr,mobile:false});
    const out=points?null:cp.spawn(ff,['-hide_banner','-loglevel','error','-y',
      '-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','pipe:0',
      '-filter:v','scale=out_color_matrix=bt709:out_range=tv,setsar=1','-c:v','libx264','-crf','14','-preset','fast',
      '-threads',classic?'4':'6','-profile:v','high','-level:v',classic?'4.2':'5.2','-pix_fmt','yuv420p','-g','120',
      '-maxrate','90M','-bufsize','150M','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
      '-movflags','+faststart',visual],{windowsHide:true,stdio:['pipe','ignore','inherit']});
    const finished=out&&once(out,'close');
    if(out)out.stdin.on('error',e=>{error=e});
    const started=Date.now();
    try{
      for(const i of points||Array.from({length:endFrame-startFrame},(_,i)=>i+startFrame)){
        if(error)throw error;
        await page.evaluate(n=>{recordTime(n);return new Promise(r=>requestAnimationFrame(()=>r(1)))},i);
        const raw=(await cdp.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true,fromSurface:true,captureBeyondViewport:true,clip:{x:0,y:0,...viewport,scale:1}})).data;
        const buf=Buffer.from(raw,'base64');
        if(buf.readUInt32BE(16)!==viewport.width*dpr||buf.readUInt32BE(20)!==viewport.height*dpr)throw Error('帧分辨率异常 '+buf.readUInt32BE(16)+'×'+buf.readUInt32BE(20)+' '+JSON.stringify(await page.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio])));
        if(points)fs.writeFileSync(path.join(work,'frame'+String(i).padStart(4,'0')+'.png'),buf);
        else if(!out.stdin.write(buf))await once(out.stdin,'drain');
        if(i===startFrame||i%60===0||i===endFrame-1||points)
          console.log(i,'/',total,'  '+(i/fps).toFixed(2)+'s   '+((Date.now()-started)/1000).toFixed(1)+'s');
        if(error)throw error;
      }
    }finally{out?.stdin.end()}
    if(out){const [code]=await finished;if(code)throw Error('视频编码失败 '+code)}
  }finally{await browser.close()}
}
async function main(){
  fs.mkdirSync(work,{recursive:true});
  if(preview){
    const points=process.argv.slice(4).map(Number).sort((a,b)=>a-b);
    return capture(0,total,null,points.length?points:[76,187,263,362,443,575,698,824,924,959,1044,1200,1384,1541,1670,1889,2034,2226,2428,2445,2460,2536,2677,2787,2920,3024,3134,3217,3336,3468,3590,3683,3722,3823,3875]);
  }
  const outputs=classic?['浮光-原声踩点.mp4','滑块-原声踩点.mp4'].map(f=>path.join(target,f)):[target];
  for(const out of outputs)if(fs.existsSync(out))throw Error('已存在 '+out+'，请指定新的输出位置。');
  call(ff,['-hide_banner','-loglevel','error','-f','lavfi','-i','color=size=64x64','-frames:v','1','-c:v','libx264','-f','null','-']);
  for(const [a,b,name] of [[0,2460,'glow'],[2460,total,'sliders']]){
    const film=path.join(work,name+'.mp4');
    const ok=path.join(work,name+'.done');
    if(!fs.existsSync(ok)||!fs.existsSync(film)||fs.readFileSync(ok,'utf8')!==revision){
      await capture(a,b,film);
      fs.writeFileSync(ok,revision);
    }
  }
  console.log('原声音画封装');
  const audio=require('./src/ultra-audio.cjs');
  if(classic)audio.split({ff,call,outputs,work});
  else audio({ff,call,target,work});
  console.log(target);
}
main().catch(e=>{console.error(e.stack?.slice(0,1300)||e.message);process.exitCode=1});

