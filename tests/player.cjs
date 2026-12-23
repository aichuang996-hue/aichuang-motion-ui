const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const assert=require('node:assert/strict');
const output=path.join(__dirname,'output');
fs.mkdirSync(output,{recursive:true});
const pageCode=fs.readFileSync(process.argv[2]?path.resolve(process.argv[2]):path.join(__dirname,'..','index.html'),'utf-8');
const assertNear=(v,u,e=.001)=>assert(Math.abs(v-u)<e,String([v,u]));
async function test(browser,kind){
 const fallback=kind==='fallback',mobile=kind==='touch';
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1392,height:900},offline:true,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 p.setDefaultTimeout(9500);
 const errors=[],req=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(String(e.stack).slice(0,320))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))req.push(r.url())});
 await p.evaluate(({fallback})=>{
    window.playbacks=[];window.samples=[];window.meters=[];
    if(fallback){window.AudioContext=window.webkitAudioContext=undefined;
      const media=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(...args){if(this.src.startsWith('data:audio/mp4'))playbacks.push({media:1});return media.apply(this,args)};return}
    const wrap=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(...args){
      if(this instanceof AudioBufferSourceNode&&this.buffer?.duration>20)meters.push(args[0]);
      return wrap.apply(this,args)
    };
    const raw=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...a){
     const b=this.buffer;
     if(b&&b.duration>=20){
      playbacks.push({arg:a,rate:b.sampleRate,samples:b.length,duration:b.duration,channels:b.numberOfChannels,loop:this.loop,loopIn:this.loopStart,loopOut:this.loopEnd,latency:this.context.outputLatency});
      if(!samples.some(s=>s.n===b.length)){
        const offsets=b.duration>30?[3.38,15.615,24.5,38.1]:[.45,3.1,12.4,21.6];
        samples.push({n:b.length,rate:b.sampleRate,pieces:offsets.map(t=>{const j=Math.round(b.sampleRate*t);return {t:j/b.sampleRate,x:Array.from(b.getChannelData(0).slice(j,j+4096))}})})
      }
     }
     return raw.apply(this,a);
    };
 },{fallback});
 await p.setContent(pageCode); await p.evaluate(()=>document.fonts.ready);
 const b=id=>p.locator('#'+id);
 const click=id=>mobile?b(id).tap():b(id).click();
 const now=()=>p.evaluate(()=>+document.querySelector('#seek').value);
 const leap=async t=>p.evaluate(t=>{const s=document.querySelector('#seek');s.value=t;s.dispatchEvent(new Event('input'));return document.querySelector('#now').innerText},t);
 const mark=()=>p.evaluate(()=>{const el=document.querySelector('#theater .videoMark');const r=el.getBoundingClientRect();return [el.textContent,Math.round(r.left),Math.round(r.top),getComputedStyle(el).display,getComputedStyle(el).color]});
 const image=tag=>p.screenshot({path:path.join(output,kind+'-'+tag+'.jpg'),type:'jpeg',quality:82});
 const go=()=>p.waitForFunction(()=>+document.querySelector('#seek').value>.132);
 await click('show');await go(); await click('pause');const t0=await now();
 await p.waitForTimeout(90);assert.equal(t0,await now());
 assert.equal(await b('seek').getAttribute('max'),'41');
 assert.equal((await mark())[0],'AI闯');
 assert.equal(await b('sfx').isVisible(),!fallback);
 if(!fallback){assert.equal(await b('bgm').innerText(),'配乐');assert.equal(await b('sfx').getAttribute('aria-pressed'),'true');}
 await click('bgm');assert.equal(await b('bgm').getAttribute('aria-pressed'),'false');
 await click('bgm');assert.equal(await b('bgm').getAttribute('aria-pressed'),'true');
 console.log(kind,'glow',t0,await mark());
 if(!fallback){
   const actual=[];
   for(const time of [4.27,5.68,7.43,8.71,9.55,11.74,12.41,14.66,15.64,15.8,15.94,16.11,16.27,17.9,18.53,20.53,21.55,22.14,23.5,24.62,25.62,26.3,27.78,29.87,31.04,32.78,34.66,36.5,37.88,38.4,39.55,40.95,5.74]){
     await leap(time);
     if(time>=15.64&&time<16.28)actual.push(await p.evaluate(()=>document.querySelector('#scene [data-name="field"]').value));
     if(time===16.27||time===31.04)await image('g'+Math.floor(time));
   }
   assert.deepEqual(actual,['给','给短','给短片','给短片配','给短片配乐']);
 }
 await leap(25.55);await click('pause');await p.waitForFunction(()=>+document.querySelector('#seek').value>25.7);
 await click('quit');await click('tabSlide');await click('show');await go();
 assert.equal(await b('seek').getAttribute('max'),'23.6');
 if(!fallback){
   async function gain(u,v){
     await p.waitForTimeout(123);
     const readings=await p.evaluate(()=>meters.slice(-2).map(x=>x.gain.value));
     assertNear(readings[0],u,.008);assertNear(readings[1],v,.008)
   }
   await gain(1,0);const pos1=await now();
   await click('sfx');await gain(1,-1);
   await click('bgm');await gain(0,0);
   await click('sfx');await gain(0,1);
   await click('bgm');await gain(1,0);
   assert((await now())>pos1+.35);
   assert.equal(await p.evaluate(()=>playbacks.length),6);
 }
 const labels=[];
 for(const time of [1.2,3.3,5.67,7.3,9.2,11.01,13.12,14.96,17.54,18.83,20.41,22.68]){
  const title=await leap(time);labels.push(title);
  if(time===20.41||time===22.68)await image('s'+Math.floor(time));
 }
 assert.equal(new Set(labels).size,12);assert.ok(labels.at(-1).includes('音浪'));
 await leap(23.28);await click('pause');await p.waitForFunction(()=>+document.querySelector('#seek').value>=23.6);
 await click('pause');await p.waitForFunction(()=>+document.querySelector('#seek').value<3);await go();
 await leap(17.1);await click('try');
 assert.match(await b('slideTitle').textContent(),/双头/);
 await click('loop');await p.waitForTimeout(240);await click('loop');
 const plays=await p.evaluate(()=>playbacks);assert.ok(plays.length>=5);
 if(!fallback){
  const g=plays[0],s=plays[4];assertNear(g.duration,41,.06);assertNear(s.duration,23.6,.06);
  assertNear(plays[2].arg[1],25.55);assertNear(plays[6].arg[1],23.28);
  for(let j=0;j<plays.length-1;j+=2){
    assert.deepEqual(plays[j].arg,plays[j+1].arg);
    assertNear(plays[j+1].duration,j<4?41:23.6);
  }assert.equal(plays.at(-1).loop,true);
  assertNear(plays.at(-1).loopIn,15.965);assertNear(plays.at(-1).loopOut,17.84);
  fs.writeFileSync(path.join(output,kind+'.samples.json'),JSON.stringify(await p.evaluate(()=>samples)));
 }
 await click('tabGlow');
 const wide=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
 assert(wide<=1);assert.deepEqual(errors,[]);assert.deepEqual(req,[]);
 console.log(kind,'OK',plays.length,plays.filter((_,i)=>i===0||i===4).map(v=>[v.rate,v.duration,v.latency]),'extraWidth',wide);
 await p.close()
}
(async()=>{const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader','--force-color-profile=srgb']});
 try{for(const k of process.argv.slice(3).length?process.argv.slice(3):['web','touch','fallback'])await test(browser,k)}finally{await browser.close()}})().catch(e=>{console.error(String(e.stack||e).slice(0,650));process.exitCode=1});
