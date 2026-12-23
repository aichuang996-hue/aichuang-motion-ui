// 单件滑块沿同一条时间线循环，本页只合成当前控件的音效。
const cfg=window.SLIDER_DEMO,kit=XiaxiaSliders[cfg.key],audio=AiChuangAudio;
const $=id=>document.getElementById(id);
const canvas=$('stage'),seek=$('time'),len=cfg.end-cfg.start,speed=Math.max(.05,Math.min(4,+cfg.speed||1));
const videoMark=aiChuangMark($('stageWrap'));
const query=new URLSearchParams(location.search);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(query.get('set')==='1')document.body.classList.add('collection');
let pos=0,sample,frame=0,running=false;
seek.max=len;
transport.warm(cfg.id);
const player=kit.mount(canvas,{
  active:false,onSound:(...args)=>audio.slider(cfg.id,...args),
  onInput:reading,
  onActivate(){
    halt();
    if(sample!==undefined)player.reset(sample);
    setControls();reading();
  }
});
// 直接进入手动模式时，第一次操作也应更新扬声器的显示状态。
for(const name of ['pointerdown','keydown'])document.addEventListener(name,e=>{
  if(player.active&&e.target!==$('sound'))setControls();
},true);
function reading(){
  $('value').value=player.description;canvas.dataset.value=JSON.stringify(player.value);
}
function setControls(){
  const active=player.active;videoMark.node.hidden=active;
  $('mode').setAttribute('aria-pressed',active);$('mode').textContent=active?'切回演示':'自己操作';
  $('restart').textContent=active?'复位':'重播';
  $('timeline').hidden=active;$('actions').hidden=!active;
  $('status').textContent=active?(cfg.id===9?'按 Tab 切换上下限，方向键调节。':'方向键微调，Home 和 End 直达两端。'):cfg.help;
  $('status').hidden=active&&matchMedia('(pointer: coarse)').matches;
  $('play').textContent=running?'暂停':'播放';
  $('play').setAttribute('aria-label',running?'暂停演示':'播放演示');
  const on=audio.enabled&&!!audio.ac;
  $('sound').textContent=audio.supported?(on?'关闭声音':'开启声音'):'音效不可用';
  $('sound').disabled=!audio.supported;$('sound').setAttribute('aria-pressed',on);
}
function halt(){running=false;cancelAnimationFrame(frame);frame=0;transport.halt();audio.stopMotion()}
function paint(){
  sample=kit.demo(canvas,pos/len);videoMark.tone(cfg.id,sample);
  seek.value=String(pos);$('readout').value=pos.toFixed(2)+'s';
}
function tick(){
  if(!running||player.active||document.hidden)return;
  pos=transport.position();paint();frame=requestAnimationFrame(tick);
}
function start(reset){
  halt();player.pause();delete canvas.dataset.value;
  if(reset||pos>=len)pos=0;
  running=true;transport.startAt(cfg.id,pos,true,speed);setControls();tick();
}
$('mode').onclick=()=>{if(player.active)start(true);else player.activate()};
$('restart').onclick=()=>{
  if(player.active){audio.stopMotion();player.reset();reading();audio.tap('up',.185)}
  else start(true);
};
$('play').onclick=()=>{if(running){halt();setControls()}else start(false)};
seek.oninput=()=>{halt();pos=+seek.value;paint();setControls()};
$('sound').onclick=()=>{
  const on=$('sound').getAttribute('aria-pressed')!=='true';
  audio.open();audio.setFX(on);
  if(on){if(running)transport.resync();else audio.tap('switchOn',.215)}
  setControls();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){halt();setControls()}});
const ro=new ResizeObserver(()=>{
  const w=Math.min(1600,Math.max(480,Math.round(canvas.clientWidth*(devicePixelRatio||1)/4)*4));
  if(canvas.width===w)return;
  canvas.width=w;canvas.height=w*.75;
  if(player.active)player.draw();else paint();
});
ro.observe(canvas);
if(query.get('mode')==='live'||(reduced&&query.get('mode')!=='demo'))player.activate();
else start(true);
