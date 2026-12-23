// 60 帧离线录制，参数和音频准备流程见 README。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const cp=require('node:child_process'),{once}=require('node:events');
const ff=process.env.FFMPEG||'ffmpeg',fps=60,total=1800;
const args=process.argv.slice(2);
const vertical=args.includes('--vertical'),mobile=args.includes('--mobile');
const preview=args.includes('--preview'),fast=args.includes('--fast');
const argv=args.filter(v=>!v.startsWith('--'));
const viewport=vertical?{width:1080,height:1920}:{width:1920,height:1080};
const dpr=(mobile||fast)?1:2;
const target=path.resolve(argv[0]||(preview?'preview':'AI闯-PASSO FUNK.mp4'));
const audio=path.resolve(process.env.PASSO_WORK||'passo.work');
const work=preview?target:path.join(path.dirname(target),'.'+path.basename(target)+'.work');
const music=fs.readFileSync(path.join(audio,'music.json'),'utf8');
const template=require('./template.cjs')({music,vertical,dpr,viewport});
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
    page.on('pageerror',e=>{console.error(e.message,e.stack);error=e});
    await page.setContent(template);
    if(error)throw error;
    await page.evaluate(async()=>{await document.fonts.ready;window.prepare()});
    if(await page.locator('#corner').innerText()!=='AI闯')throw Error('角标检查失败');
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride',{...viewport,deviceScaleFactor:dpr,mobile:false});
    const out=points?null:cp.spawn(ff,['-hide_banner','-loglevel','error','-y',
      '-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','pipe:0',
      '-filter:v','scale=out_color_matrix=bt709:out_range=tv,setsar=1','-c:v','libx264','-crf',dpr===1?'14':'15','-preset','fast',
      '-threads',dpr===1?'4':'6','-profile:v','high','-level:v',dpr===1?'4.2':'5.2','-pix_fmt','yuv420p','-g','120',
      '-maxrate',dpr===1?'36M':'100M','-bufsize',dpr===1?'64M':'180M','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
      '-video_track_timescale','60000','-movie_timescale','60000','-movflags','+faststart',visual],{windowsHide:true,stdio:['pipe','ignore','inherit']});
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
        if(points&&process.env.LAYOUT)console.log(await page.evaluate(()=>[...document.querySelectorAll('.prop:not([hidden])')].map(e=>{let b=e.getBoundingClientRect();return [e.dataset.name,...[b.x,b.y,b.width,b.height].map(Math.round)].join(' ')})));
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
    const pts=argv.slice(1).map(Number).sort((a,b)=>a-b);
    return capture(0,total,null,pts.length?pts:[0,21,68,112,140,159,201,242,269,296,346,400,432,466,512,573,605,641,696,710,780,850,890,930,956,985,1029,1104,1162,1234,1300,1350,1409,1446,1515,1544,1584,1634,1717,1799]);
  }
  if(fs.existsSync(target))throw Error('请另选一个成片路径。已有 '+target);
  const mix=path.join(audio,'mix.wav');
  if(!fs.existsSync(mix))throw Error('请先运行 audio.py');
  call(ff,['-hide_banner','-loglevel','error','-f','lavfi','-i','color=size=64x64','-frames:v','1','-c:v','libx264','-f','null','-']);
  const parts=[];
  for(const [a,b,key] of [[0,294,'opening'],[294,879,'sliders'],[879,1294,'night'],[1294,1800,'outro']]){
    const name=key+'.mp4',film=path.join(work,name);
    parts.push("file '"+name+"'");
    const ok=path.join(work,key+'.done');
    if(!fs.existsSync(ok)||!fs.existsSync(film)||fs.readFileSync(ok,'utf8')!==revision){
      await capture(a,b,film);
      fs.writeFileSync(ok,revision);
    }
  }
  const list=path.join(work,'join.txt');
  fs.writeFileSync(list,parts.join('\n')+'\n');
  call(ff,['-hide_banner','-loglevel','warning','-n','-f','concat','-safe','1','-i',list,'-i',mix,
    '-map','0:v:0','-map','1:a:0','-c:v','copy',
    '-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',
    '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
    '-c:a','aac','-b:a','288k','-ar','44100',
    '-metadata','title=AI闯 · PASSO FUNK','-metadata','artist=AI闯','-metadata','comment=Music · Fmoel / PASSO FUNK (高燃版) · 30 s',
    '-video_track_timescale','60000','-movie_timescale','60000','-movflags','+faststart','-t','30',target]);
  console.log(target);
}
main().catch(e=>{console.error(e);process.exitCode=1});
