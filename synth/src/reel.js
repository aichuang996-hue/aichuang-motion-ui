// 放映器使用独立控件，不会改写用户的清单、收藏与计时器。
const theater=$('theater'),scene=$('scene'),fx=$('fx'),film=$('film'),seek=$('seek');
const ctx=fx.getContext('2d'),W=fx.width,H=fx.height;
const cache=new Map(), active=new Set();
const reelMark=aiChuangMark(film.parentNode);
let t=0,run=false,frame=0,end=41,hideId,chosen=0,shot=0;
let butterfly,sky,petals;
const layers=makeLayers();
const roundTime=n=>Math.floor(n/60)+':'+two(Math.floor(n%60));
const between=(a,b)=>ease((t-a)/(b-a));
const fade=(a,b,d=.34)=>between(a,a+d)*(1-between(b-d,b));
const mix=(a,b,k)=>a+(b-a)*k;
function initProp(id,key){
  const source=$(id),el=document.createElement(source.localName);
  el.className='prop';el.dataset.name=id;
  if(id==='alarm'||id==='dial'){
    if(id==='alarm')el.inner=makeAlarm(el,true);else el.inner=makeDial(el,true);
  }else{
    el.setAttribute('palette',key);
    if(id==='city')el.setAttribute('datetime','2026-12-17T12:08:35Z');
    if(id==='calendar')el.setAttribute('today','2026-12-18');
  }
  scene.append(el);
  if(id==='progress')el.shadowRoot.querySelector('.rail i').style.transition='none';
  cache.set(id,el);return el;
}
function release(el){
  const gl=el.pool?.paint.gl;
  el.remove();gl?.getExtension('WEBGL_lose_context')?.loseContext();
}
function put(id,key,x,y,width,opacity=1,roll=0,yaw=0){
  let el=cache.get(id);
  if(!el)el=initProp(id,key);
  active.add(id);
  if(el.hidden){el.hidden=false;el.pool?.wake()}
  if(el.pool){
    if(el.palette!==key)el.palette=key;
    if(el.pool.moving!==run)el.pool.setMotion(run);
  }else if(el.dataset.tint!==key){tintNode(el,key);el.dataset.tint=key}
  el.style.left=x+'%';el.style.top=y+'%';
  el.style.transform='translate(-50%,-50%) rotate('+roll+'deg) rotateY('+yaw+'deg) scale('+(width/46)+')';
  // 4∶3 推近时，先让城市和数字淡出，避免从视频角标后面穿过。
  if(id==='city'&&fx.width<=1440){
    const zoom=t>=25.82&&t<27.98;
    el.shadowRoot.querySelector('.zone-title').style.opacity=zoom?1-between(26.06,26.46):1;
    el.shadowRoot.querySelector('time').style.opacity=zoom?1-between(26.38,26.87):1;
  }
  el.style.opacity=clamp(opacity);return el;
}
function value(el,v){
  if(String(el.value)!==String(v))el.value=v;return el;
}
function music(key,motif,x,y,w,a,roll=0,yaw=0){
  const p=value(put('player',key,x,y,w,a,roll,yaw),motif);
  p.updateTime(mod(t,p.duration));
  if(!p.btn.dataset.demo){p.btn.innerHTML=icon('pause');p.btn.dataset.demo='true'}
  return p;
}
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function createWings(){
  const shape=layers.wing||surface(1152,820);
  if(!layers.wing)Afterglow.silk(shape.getContext('2d'),378,['#270925','#dd4911','#ff8624','#ffd378','#fff2c9'],3,1.1,1.18);
  const pair=document.createElement('div');pair.className='wings';
  for(let side=0;side<2;side++){
    const half=surface(576,820);
    half.getContext('2d').drawImage(shape,-576*side,0);
    pair.append(half);
  }
  scene.append(pair);return pair;
}
function fly(x,y,s,a,roll){
  if(!butterfly)butterfly=createWings();
  if(butterfly.hidden)butterfly.hidden=false;
  butterfly.style.left=x+'%';butterfly.style.top=y+'%';
  butterfly.style.transform='translate(-50%,-50%) scale('+s+') rotate('+roll+'deg) rotateY('+14*Math.cos(t*3)+'deg)';
  butterfly.style.opacity=a;
  const angle=12+58*(.5+.5*Math.cos(12*t+Math.sin(t*3)));
  for(const [i,wing] of [...butterfly.children].entries())wing.style.transform='rotateY('+(i?-angle:angle)+'deg)';
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let j=0;j<135;j++){
    const u=mod(j*.046+t*.65,1);
    const px=x*.01*W+(Math.sin(j*74)*130-u*400)*s,py=y*.01*H+(Math.cos(j*12.97+u*2)*175+120*u)*s;
    ctx.fillStyle=j%3?'#ff9537':'#ffe598';ctx.globalAlpha=a*(1-u)*(.5+.5*Math.sin(t*5+j));
    ctx.beginPath();ctx.arc(px,py,s*(j%4+.64),0,TAU);ctx.fill();
  }
  ctx.restore();
}
function intro(){
  const gather=between(.38,1.07)*(1-between(1.59,2.15)),open=between(1.93,3.37);
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.translate(W/2,H/2);
  const light=(1-open)*(.58+.32*Math.sin(t*4.25)**2);
  haze(ctx,0,0,490,'#ad0086',light*.58);haze(ctx,0,0,98,'#ff35a4',light);
  for(let i=0;i<520;i++){
    const b=TAU*i/520,k=mod(Math.sin(i*912.5)*124.917,1);
    const r=26+(1-gather)*126*k+open*(220+k*390);
    const x=Math.sin(b+t)*r*(1-gather)+gather*169*Math.sin(b)**3;
    const y=Math.cos(b+t)*r*(1-gather)-gather*10.4*(13*Math.cos(b)-5*Math.cos(2*b)-2*Math.cos(3*b)-Math.cos(4*b));
    ctx.globalAlpha=clamp(light*(.13+.81*gather)+.33*open)*(1-between(3.25,4.8));
    ctx.fillStyle=i%4?'#ff67bd':'#ffffff';
    ctx.beginPath();ctx.arc(x+k*9,y+Math.cos(i*22+t*4)*10,.65+k*1.6,0,TAU);ctx.fill();
  }
  ctx.globalAlpha=light;ctx.fillStyle='white';ctx.beginPath();ctx.arc(0,0,11+6*Math.sin(4*t)**2,0,TAU);ctx.fill();
  ctx.rotate(t*.23);ctx.scale(1,.031);haze(ctx,0,0,348,'#ffc6f8',light);
  ctx.restore();
  if(t>1.92&&t<3.91){
    const current=run&&layers.flower(t);
    if(!current){
      if(!petals)petals=surface(1050,950);
      const pen=petals.getContext('2d');pen.clearRect(0,0,1050,950);
      Afterglow.silk(pen,439,colorMap.rose.colors,0,t*.88,.46);
    }
    const zoom=between(3.36,4.98);
    const w=(.08+1.04*open)*(1-.69*zoom)*W;
    ctx.save();ctx.globalAlpha=between(1.92,2.28)*(1-between(3.46,3.91));ctx.drawImage(current||petals,W*(.5+.105*zoom)-w/2,H*(.5-.22*zoom)-w*.452,w,w*.905);ctx.restore();
  }
}
// 流光从一束细线展开成五道纤维，再随下一镜隐去。
function ribbons(){
  const a=fade(11.78,16.28,.74);
  const k=between(11.94,13.39),z=t-12;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let b=0;b<5;b++){
    const col=['#33dfff','#6464ff','#ff2aaf','#ff9656','#8932ef'][b];
    const points=[];
    for(let n=-2;n<=116;n++){
      const x=n/112;
      const curl=Math.sin(5.5*x+z*1.93+b*.47)*.16+Math.cos(11.3*x-z*2+b*.06)*.072+Math.sin(18*x-z*4)*.018;
      points.push([x*W,H*(.5+(b-2)*.114*k+curl*k-.09*x*(1-k))]);
    }
    for(let i=-13;i<=13;i++){
      ctx.beginPath();
      for(const [x,y] of points){
        const q=i/13;
        const r=.49+.51*Math.cos(x*.009+t*2.06);
        ctx.lineTo(x+q*r*42*k,y+q*(3+k*(46+30*r)));
      }
      ctx.lineWidth=i===0?35:1.15;ctx.strokeStyle=i===1?'#fff4ff':col;
      ctx.globalAlpha=a*(i===0?.13:(.16+.64*(1-Math.abs(i/14))))*(1-.9*between(14.58,15.5));
      ctx.stroke();
      if(i%4===0){ctx.lineWidth=5;ctx.globalAlpha*=.36;ctx.stroke()}
    }
  }
  ctx.restore();
}
function drawGlow(){
  active.clear();
  const visibleFX=t<4.88||t>11.78&&t<16.28||t>=26.98&&t<36.94;
  if(visibleFX||fx.drawn)ctx.clearRect(0,0,W,H);
  fx.drawn=visibleFX;
  if(butterfly&&(t<=29.93||t>=36.94))butterfly.hidden=true;
  // 顺序、颜色与相机运动依据两段分享视频手工编排。
  if(t<4.88)intro();
  if(t>=3.39&&t<6.4){
    const k=between(3.47,5.06),move=between(4.9,6.2);
    music('rose','flower',50+16*k+19*move,92-48*k-60*move,114-76*k,fade(3.39,6.4,.5),4*k,-11*k);
  }
  if(t>=4.88&&t<6.9){
    const k=between(4.88,6.02);
    const switches=put('settings','rose',33+17*k,82-32*k,45+31*k,fade(4.88,6.9),-7,14);
    value(switches,[t>5.49,t>5.94]);
  }
  if(t>=6.31&&t<8.97){
    const k=between(6.32,7.02);
    const a=put('alarm','gold',47+3*k,49,47+14*k,fade(6.31,8.97,.44),5-2*k,-7);
    a.inner.set(7,40-10*between(6.71,8.55));
    if(!run||a.lastSky==null||Math.abs(t-a.lastSky)>.016){a.inner.draw('gold',t);a.lastSky=t}
  }
  if(t>=8.45&&t<11.45){
    const k=between(8.55,10.79),a=fade(8.45,11.45),off=between(10.53,11.45)*82;
    const key=palettes[mod(Math.round(k*4),4)];
    const dial=put('dial',key,28-off,50,44,a,-3,7);dial.inner.turn(k*360);
    music(key,'flower',73-off,50,37,a,5,-9);
  }
  if(t>=10.68&&t<12.76){
    const k=between(10.75,11.58),q=between(11.44,12.25);
    const el=value(put('light','rose',110-60*k-68*between(12.03,12.75),50,59+17*k,fade(10.68,12.76),-7,9),Math.round(8+92*q));
    el.pool.setLight(30+q*70);
  }
  if(t>11.78&&t<16.28)ribbons();
  if(t>=14.45&&t<18.63){
    const k=between(14.5,15.6),d=between(15.36,16.12),h=between(16.13,17.14),f=between(17.16,18.51);
    const w=37+34*k-16*h+16*f,a=fade(14.45,18.63,.52);
    const card=put('tasks','iris',50,55-11*k-29*d+25*h-40*f,w,a,-6+8*d-8*h,12);
    value(card,[true,t>15.02,t>15.47,t>17.85]);
    if(t>15.15&&t<16.84){
      value(put('field','iris',50,115-42*d+47*h,w,fade(15.15,16.84),-2,5),'给短片配乐'.slice(0,Math.floor(between(15.57,16.32)*6)));
    }
    if(t>16.29)value(put('progress','ice',50,120-31*h-28*f,w,a,-4,9),Math.round(75+25*between(17.72,18.53)));
  }
  if(t>=18.23&&t<22.77){
    const enter=between(18.23,19.74),v=between(20.03,21.05),exit=between(21.71,22.77);
    const a=fade(18.23,22.77),x=50-exit*76;
    const el=put('timer','ice',x,49-10*enter,72-24*enter,a,-8+8*enter,5);
    const mins=25+Math.round(v*17);
    el.show(enter*mins*60-Math.max(0,t-21.36));if(el.go.dataset.state!==String(t>21.36)){el.go.innerHTML=icon(t>21.36?'pause':'play');el.go.dataset.state=String(t>21.36)}
    value(put('minutes','ice',x,119-enter*35,53,a,0,-6),mins);
  }
  if(t>=21.92&&t<27.98){
    const enter=between(21.92,22.94),select=between(23.21,24.15),leave=between(25.82,27.93);
    const shift=76*(1-enter)-24*select+23*between(24.63,25.42),k=t>24.55?'iris':'gold';
    const a=fade(21.92,27.76,.52);
    value(put('city',k,28+shift+22*leave,50-31*leave,41+121*leave,a,-4+6*leave,10),k==='iris'?'Pacific/Auckland':'Europe/Warsaw');
    const name=k==='iris'?'New Zealand':'Poland';
    value(put('places',k,73+shift+34*leave,22,39,a*(1-between(26.27,27.14)),2,-9),name);
    if(t<25.1)value(put('picker',k,73+shift,58,39+11*select,a*(1-between(24.62,25.1)),2,-8),name);
    else value(put('calendar',k,73+shift+45*leave,60,38,a*between(25.1,25.5)*(1-between(26.27,27.14)),3,-6),'2026-12-18');
  }
  if(t>=26.98&&t<33.2){
    if(!sky)sky=surface(W,H);
    if(!run||sky.lastSky==null||Math.abs(t-sky.lastSky)>.016){mountains(sky,'iris',true,t,true);sky.lastSky=t}
    ctx.save();ctx.globalAlpha=fade(26.98,33.2,.66);ctx.drawImage(sky,0,0);
    ctx.globalCompositeOperation='lighter';const e=between(28.7,30.8);
    haze(ctx,W*.5,H*.57,118+e*141,'#ff6723',1-between(30.65,31.65));haze(ctx,W*.5,H*.57,38+e*76,'#ffd682',1-between(30.65,31.65));ctx.restore();
  }
  if(t>29.93&&t<36.94){
    const leap=between(30,31.4),arc=between(31,34.7),settle=between(34.8,36.79);
    fly(50+31*Math.sin(arc*TAU)-8*Math.sin(settle*Math.PI),58-16*leap+8*arc+13*Math.sin(arc*TAU)-16*settle,
      .01+.88*leap-.61*between(31.33,32.82)+.22*settle,fade(29.93,36.94,.55),12*Math.sin(t*3.8)-8);
  }
  if(t>=32.2&&t<36.1){
    const k=between(32.2,36.1),a=fade(32.2,36.1,.77);
    put('dial','rose',112-k*162,41,39,a,6,-24);
    value(put('heart','rose',118-k*105,74,11,a,7,11),true);
    put('light','ice',127-k*76,13,36,a,-5,-19);
  }
  if(t>=35.15){
    const k=between(38.03,40.66),a=between(35.15,36.76);
    music('gold','butterfly',50,44+4*k,61-31*a-10*k,a,(-9+9*a),-15+15*a);
    if(t>36.12){
      const z=between(36.12,37.18);
      value(put('forms','gold',50,76-7*k,36-14*k,z), 'butterfly');
      value(put('format','rose',50,89-11*k,36-14*k,z),t>37.46?'4:3':'1:1');
      put('save','rose',46,105-18*k,26-11*k,z);
      value(put('heart','rose',59,105-18*k,8-3*k,z),t>37.7);
    }
    if(k>0){
      put('dial','rose',-14+40*k,50,24,k,-6,10);
      put('timer','ice',114-40*k,50,23,k,5,-12).show(2519);
      put('calendar','iris',98-9*k,78,14,k,10,-15);
      put('city','iris',99-9*k,23,15,k,10,-10);
      put('light','ice',88-14*k,74,21,k,-8,-7);
      put('settings','rose',12+14*k,78,20,k,7,8);
      put('picker','iris',2+7*k,26,14,k,-9,12);
      value(put('minutes','gold',30+20*k,20,21,k,-5,-8),42);
    }
  }
  for(const [id,el] of cache){
    if(!active.has(id)){
      if(!el.hidden)el.hidden=true;
      if(el.pool?.moving)el.pool.setMotion(false);
      if(cache.size>11){release(el);cache.delete(id)}
    }
  }
  chosen=t<6.34?0:t<10.85?2:t<14.56?0:t<27.64?1:0;
  const chapter=[[0,'光丝绽放'],[5.06,'玻璃开关'],[6.4,'日出闹钟'],[8.6,'光色旋钮'],[10.88,'光谱与亮度'],[14.65,'待办与进度'],[18.46,'环形计时器'],[22.22,'世界时钟'],[27.45,'月夜山谷'],[30.26,'蝶翼'],[36.55,'壁纸与收藏'],[39,'浮光合奏']].filter(x=>x[0]<=t).pop();
  const title='浮光 UI　/　'+chapter[1];
  if($('now').textContent!==title)$('now').textContent=title;
}

// 逐镜按原作者时间表取样。在交接处叠入下一段，保留滑块自身弹性。
const cut=surface(film.width,film.height);
function drawSlides(){
  shot=clips.findIndex(c=>c.end>t);if(shot<0)shot=clips.length-1;
  const c=clips[shot],dt=t-c.start,len=c.end-c.start;
  const val=kit(shot).demo(film,dt/len);
  const atEnd=shot<clips.length-1&&ease((dt-len+.15)/.15)>(shot%2?.82:.5);
  reelMark.tone(c.id+(atEnd?1:0),atEnd?0:val);

  if(dt>len-.15&&shot<clips.length-1){
    const f=ease((dt-len+.15)/.15),out=film.getContext('2d');
    kit(shot+1).demo(cut,0);
    out.save();
    if(shot%2){
      out.beginPath();out.arc(film.width/2,film.height/2,920*f,0,TAU);out.clip();
    }else out.globalAlpha=f;
    out.drawImage(cut,0,0);out.restore();
  }
  const title='滑块 UI　/　'+two(c.id)+' '+c.name;
  if($('now').textContent!==title)$('now').textContent=title;
  return val;
}
function render(){
  if(series)drawSlides();else drawGlow();
  const time=roundTime(t>=end?Math.ceil(end):t);
  if($('elapsed').textContent!==time)$('elapsed').textContent=time;
  seek.value=t;
}
function tick(){
  frame=0;if(!run||!theater.open||document.hidden)return;
  t=transport.position();
  render();
  if(t>=end)play(false);else frame=requestAnimationFrame(tick);
}
function wakeControls(){
  clearTimeout(hideId);theater.classList.remove('sleep');
  if(run)hideId=setTimeout(()=>theater.classList.add('sleep'),2200);
}
function play(on){
  run=on;cancelAnimationFrame(frame);frame=0;
  if(on&&t>=end)t=0;
  $('pause').innerHTML=icon(run?'pause':t>=end?'reset':'play');
  label($('pause'),run?'暂停':t>=end?'重新播放':'继续播放');
  if(on){if(!series)layers.start();transport.startAt(series?0:-1,t);frame=requestAnimationFrame(tick)}
  else{
    transport.halt();
    for(const el of cache.values())el.pool?.setMotion(false);
  }
  wakeControls();
}
function jump(v){t=clamp(v,0,end);play(false);render()}
$('show').onclick=()=>{
  player.pause();wakePlayer.pause();if(looping)mounted.activate();
  if(series)mounted.pause();
  end=series?clips.at(-1).end:41;t=0;
  $('duration').textContent=roundTime(Math.ceil(end));seek.max=end;
  reelMark.tone();
  film.hidden=!series;scene.hidden=fx.hidden=!!series;scene.prepend(fx);
  theater.showModal();stage.pool.onscreen=false;render();play(true);
};
function closeShow(take){
  const last=take&&series?drawSlides():undefined;
  play(false);theater.close();
  for(const el of cache.values())release(el);
  cache.clear();layers.dispose();butterfly?.remove();butterfly=sky=petals=null;
  stage.pool.onscreen=!series;stage.refresh();
  if(!take){if(series)mounted.activate();return}
  if(series){switchSlide(shot);mounted.reset(last)}
  else {
    showBoard(chosen);
    if(chosen===1&&t>=22.22)region(t<24.55?'Poland':'New Zealand');
    if(t>10.85&&t<12.7){$('light').value=Math.round(8+92*between(11.44,12.25));light()}
    if(chosen===2)tint(t<8.7?'gold':palettes[mod(Math.round(between(8.55,10.79)*4),4)]);
    else if(t>=27.64){tint(t>=30.2?'gold':'iris');track(t>=30.2?'butterfly':'orbit')}
    else if(chosen===1)tint(t<18.35?'iris':t<22.22?'ice':t<24.55?'gold':'iris');
    else tint('rose');
  }
}
seek.oninput=()=>jump(+seek.value);
$('try').onclick=()=>closeShow(true);
$('quit').onclick=()=>closeShow(false);
$('pause').onclick=()=>play(!run);
theater.oncancel=e=>{e.preventDefault();closeShow(false)};
// 触屏上单击隐藏中的画面先唤出音轨开关，避免仅想调音时误暂停。
let revealOnly=false;
theater.onpointermove=e=>{if(e.pointerType!=='touch')wakeControls()};
theater.onfocusin=wakeControls;
theater.onpointerdown=e=>{
  revealOnly=e.pointerType==='touch'&&theater.classList.contains('sleep');
  wakeControls();
};
theater.onclick=e=>{
  const reveal=revealOnly;revealOnly=false;
  if(!reveal&&!e.target.closest('.topline,.transport'))play(!run);
};
theater.onkeydown=e=>{
  if(e.key===' '&&!e.target.matches('button')){e.preventDefault();play(!run)}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(t+(e.key==='ArrowRight'?1:-1))}
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&run)play(false);
});
