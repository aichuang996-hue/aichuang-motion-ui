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
  if(el._flash)el._flash.style.opacity=0;
  width*=glowScale(id,t);soundGlass(el,id,t);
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
  if(t<30)p.art.style.opacity='';playerResponse(p);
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
  const angle=9+60*(.5-.5*Math.cos(TAU*2*(t-31)+.28*Math.sin(t*3)))+3*soundFrame.air;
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
  const gather=between(.38,1.07)*(1-between(1.34,1.61)),open=between(2.24,3.102);
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.translate(W/2,H/2);
  const light=clamp((1-open)*(.49+.13*soundFrame.low+.21*soundFrame.beat+.62*pulse.hits(t,[1.47,2.50],.414,.058)));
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
    const w=(.08+1.04*open)*(1-.69*zoom)*W*(1+.042*soundFrame.beat+.032*soundFrame.low);
    ctx.save();ctx.globalAlpha=between(1.92,2.28)*(1-between(3.46,3.91));ctx.drawImage(current||petals,W*(.5+.105*zoom)-w/2,H*(.5-.22*zoom)-w*.452,w,w*.905);ctx.restore();
  }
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
  end=series?23.6:41;t=0;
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
    if(chosen===1&&t>=22.22)region(t<24.592?'Poland':'New Zealand');
    if(t>10.85&&t<12.7){$('light').value=Math.round(8+92*between(11.537,12.02));light()}
    if(chosen===2)tint(t<8.7?'gold':palettes[mod(Math.round(pulse.dial(t)/90),4)]);
    else if(t>=27.64){tint(t>=30.2?'gold':'iris');track(t>=30.2?'butterfly':'orbit')}
    else if(chosen===1)tint(t<18.35?'iris':t<22.22?'ice':t<24.592?'gold':'iris');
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
