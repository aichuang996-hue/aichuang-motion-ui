const stage=$('stage'), player=$('player'), wakePlayer=$('wakePlayer'), forms=$('forms'), settings=$('settings'), timer=$('timer'), tasks=$('tasks');
const names=['地区选择','亮度滑杆','双行开关','光丝播放器','图案切换','月历','比例选择','壁纸导出','喜欢','文字输入','待办清单','进度条','环形计时器','数字步进器','世界时钟','下拉选择'];
const ids='picker light settings player forms calendar format save heart field tasks progress timer minutes city places'.split(' ');
let mode=0,single=0,series=0,slide=0,nh,voice=false;
const boards=all('.board'),modeButtons=all('[data-mode]');
function note(text){
  const n=$('message');n.textContent=text;n.classList.add('pop');clearTimeout(nh);
  nh=setTimeout(()=>n.classList.remove('pop'),2350);
}
$('logo').innerHTML=Array.from({length:15},(_,i)=>'<ellipse cx="0" cy="-6.9" rx="7.65" ry="12.85" fill="none" stroke="currentColor" stroke-width="1.35" transform="rotate('+24*i+')"/>').join('');
all('[data-icon]').forEach(el=>el.innerHTML=glyph(el.dataset.icon));
all('.icon').forEach(b=>b.title=b.getAttribute('aria-label'));
label($('show'),'播放本组原声踩点演示');
const dial=makeDial($('dial')),alarm=makeAlarm($('alarm'));
const audio=AiChuangAudio;
audio.bindGlow(stage);
settings.value=[settings.value[0],audio.enabled];
const swatches=palettes.map(key=>{
  const b=document.createElement('button');label(b,colorMap[key].name);b.style.setProperty('--dot',colorMap[key].accent);
  b.onclick=()=>{if(stage.palette===key)return;tint(key);audio.tap('glass',.176,.82+.111*palettes.indexOf(key),.24)};$('colors').append(b);return b;
});
function tint(key){
  if(!colorMap[key])return;
  if(stage.palette===key&&stage.dataset.tinted==='1'){dial.turn(palettes.indexOf(key)*90);return}
  stage.dataset.tinted='1';stage.palette=key;tintNode(document.documentElement,key);
  swatches.forEach((b,i)=>pressed(b,palettes[i]===key));
  dial.turn(palettes.indexOf(key)*90);alarm.draw(key,0);
}
tint('rose');
function refreshAudio(){
  voice=settings.value[1];stage.audio=voice;stage.motion=settings.value[0];
  $('listen').innerHTML=glyph(voice?'sound':'muted');label($('listen'),voice?'关闭触控音效':'开启触控音效');pressed($('listen'),voice);
  audio.setFX(voice);
}
settings.addEventListener('change',refreshAudio);
$('listen').onclick=()=>{
  settings.value=[stage.motion,!voice];refreshAudio();
  if(voice&&!$('theater').open)audio.tap('switchOn',.243);
};
$('bgm').onclick=()=>transport.setSound(!transport.enabled);
$('sfx').onclick=()=>transport.setEffects(!transport.effectsOn);
transport.watch(()=>{
  $('sfx').hidden=!transport.split;
  $('sfx').style.display=transport.split?'':'none';
  $('bgm').textContent=transport.split?'配乐':'原声';
  $('bgm').title=transport.split?'切换配乐。两项同时开启可听完整原声。':'切换视频原声（含操作音）';
  pressed($('bgm'),transport.enabled);pressed($('sfx'),transport.effectsOn);
});
stage.addEventListener('motionpreference',()=>{settings.value=[stage.motion,voice]});
refreshAudio();
if(!audio.supported){
  const hint='当前浏览器不支持 Web Audio，可用带声音的 MP4 试听';
  settings.buttons[1].disabled=true;settings.buttons[1].title=hint;
  label($('listen'),hint);$('listen').onclick=()=>note(hint);
  for(const id of ['sfx']){
    $(id).title=hint;$(id).disabled=true;$(id).setAttribute('aria-disabled','true');
  }
}
$('expand').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{note('此浏览器暂不支持全屏')}
};
if(!document.fullscreenEnabled)$('expand').hidden=true;
document.addEventListener('fullscreenchange',()=>{
  const flag=!!document.fullscreenElement;
  $('expand').innerHTML=icon(flag?'exit':'full');label($('expand'),flag?'退出全屏':'全屏');stage.refresh();
});
// 光影、计时和地区选择的关联
const loved=new Set();
try{for(const key of JSON.parse(localStorage.getItem('aichuang.recorded.likes')||'[]'))loved.add(key)}catch{}
function track(value){
  for(const el of [forms,player,wakePlayer])if(el.value!==value)el.value=value;
  $('heart').value=loved.has(value);
}
for(const el of [forms,player,wakePlayer]){
  el.addEventListener('change',()=>track(el.value));
  el.addEventListener('audioerror',()=>note('浏览器未能播放音频，请重新点击播放'));
}
track(player.value);
$('heart').addEventListener('change',()=>{
  if($('heart').value)loved.add(player.value);else loved.delete(player.value);
  try{localStorage.setItem('aichuang.recorded.likes',JSON.stringify([...loved]))}catch{}
});
$('save').action=()=>Afterglow.wallpaper(stage.palette,player.value,$('format').value,player.artT);
$('save').addEventListener('exporterror',()=>note('壁纸生成失败，请重试'));
const light=()=>stage.brightness=$('light').value;
for(const ev of ['change','input'])$('light').addEventListener(ev,light);light();
function region(name){
  $('picker').value=name;$('places').value=name;
  $('city').value=zones.find(z=>z[0]===name)?.[2]||'UTC';
}
for(const id of ['picker','places'])$(id).addEventListener('change',()=>region($(id).value));
const city=$('city');city.tabIndex=0;city.setAttribute('role','button');label(city,'点击切换城市');
city.onclick=()=>{region(zones[($('places').index+1)%zones.length][0]);};
city.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();city.click()}};
$('hourFormat').addEventListener('change',()=>city.hour12=!$('hourFormat').value[0]);
$('field').addEventListener('submit',e=>{
  if(tasks.add(e.detail.value)){$('field').value='';if(mode===3)note('已加入待办清单')}
});
function countDone(){$('progress').value=tasks.value.length?tasks.value.filter(Boolean).length/tasks.value.length*100:0}
tasks.addEventListener('change',countDone);countDone();
const pg=$('progress'),rail=pg.shadowRoot.querySelector('.rail'),pgFace=pg.shadowRoot.querySelector('.progress');
pgFace.setAttribute('role','slider');pgFace.tabIndex=0;pgFace.title='拖动调整进度';
pg.style.touchAction='pan-y';pg.style.cursor='ew-resize';
const scrub=e=>{const r=rail.getBoundingClientRect();const last=pg.value;pg.value=100*clamp((e.clientX-r.left)/r.width);if(pg.value!==last)pg.emit('input')};
pg.onpointerdown=e=>{if(!e.button){pg.setPointerCapture(e.pointerId);scrub(e)}};
pg.onpointermove=e=>{if(pg.hasPointerCapture(e.pointerId))scrub(e)};
pgFace.onkeydown=e=>{
  const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
  if(d){e.preventDefault();pg.value+=d;pg.emit('input')}
};
const lengths=[25,5,15],minutes=$('minutes'),presets=$('presets');
timer.addEventListener('change',()=>minutes.value=lengths[presets.index]=timer.value/60);
minutes.addEventListener('change',()=>{timer.value=minutes.value*60;lengths[presets.index]=minutes.value});
presets.addEventListener('change',()=>{minutes.value=lengths[presets.index];timer.value=minutes.value*60});
timer.addEventListener('finish',()=>note(presets.value+'结束'));
// 保留每个控件的状态。单件和组合视图复用同一组节点。
function showBoard(n,index=single){
  mode=n;single=mod(index,16);$('places').open(false);
  const page=n===3?Number(single>=9):n;
  boards.forEach((b,i)=>{b.hidden=i!==page;b.classList.toggle('solo',n===3)});
  ids.forEach((id,i)=>$(id).classList.toggle('selected',i===single));
  $('picker').toggleAttribute('drag',n===3);stage.toggleAttribute('focused',n===3);
  modeButtons.forEach((b,i)=>pressed(b,n===i));pressed($('browse'),n===3);
  document.querySelector('.singleBar').hidden=n!==3;
  $('oneName').innerHTML='<small>'+two(single+1)+'</small>'+names[single]+icon('down');
  if(page!==0||n===3&&single!==3&&single!==4)player.pause();if(page!==2)wakePlayer.pause();
  if(page===1)city.refreshTime();
  sourceUI?.board();
  stage.refresh();fadeIn(stage);scrollTo(0,0);
}
modeButtons.forEach((b,i)=>b.onclick=()=>showBoard(i));
const items=names.map((name,i)=>{
  const b=document.createElement('button');b.innerHTML='<small>'+two(i+1)+'</small>'+name;
  b.onclick=()=>{$('catalog').close();showBoard(3,i)};$('items').append(b);return b;
});
function openCatalog(){
  const index=mode===3?single:sourceUI?.current();
  items.forEach((b,i)=>pressed(b,i===index));
  $('catalog').showModal();
  if(index!=null)items[index].scrollIntoView({block:'nearest'});
}
$('browse').onclick=$('oneName').onclick=openCatalog;
$('dismiss').onclick=()=>$('catalog').close();
$('catalog').onclick=e=>{
  const d=$('catalog'),r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
};
$('prevOne').onclick=()=>showBoard(3,single-1);$('nextOne').onclick=()=>showBoard(3,single+1);
// 原画布保持 4:3，缩略图也从同一个渲染器生成。
const canvas=$('control'),kit=i=>XiaxiaSliders[clips[i].key];
let mounted,loopRAF=0,sample,looping=false,thumbsReady=false;
const loopMark=aiChuangMark(canvas.parentNode);loopMark.node.hidden=true;
const saved=[],thumbs=clips.map((c,i)=>{
  const b=document.createElement('button');
  b.className='slide-thumb';
  b.innerHTML='<canvas aria-hidden="true" width="480" height="360"></canvas><span><small>'+two(i+1)+'</small>'+c.name+'</span>';
  b.onclick=()=>{
    switchSlide(i);
    if(canvas.getBoundingClientRect().top<0)canvas.scrollIntoView({behavior:noMotion.matches?'instant':'smooth',block:'center'});
  };$('strip').append(b);return b;
});
function loadThumbs(){
  if(thumbsReady)return;
  thumbsReady=true;
  const v=[.71,.94,.52,.85,.5,.79,.19,.875,[.18,.79],.82];
  thumbs.forEach((b,i)=>kit(i).draw(b.firstElementChild,v[i],{labels:false}));
}
function stopLoop(){
  cancelAnimationFrame(loopRAF);loopRAF=0;
  if(looping)transport.halt();
  looping=false;loopMark.node.hidden=true;audio.stopMotion();
  $('loop').innerHTML=icon('play');label($('loop'),'循环演示当前滑块');pressed($('loop'),false);
}
function switchSlide(i){
  stopLoop();
  if(mounted){saved[slide]=mounted.value;mounted.destroy()}
  slide=mod(i,clips.length);const c=clips[slide];sample=undefined;
  $('slideTitle').innerHTML='<span>'+two(slide+1)+'</span>'+c.name;
  $('hint').textContent=c.help;
  sourceUI?.slider(slide);
  thumbs.forEach((b,n)=>pressed(b,n===slide));
  mounted=kit(slide).mount(canvas,{
    labels:false,value:saved[slide],
    onSound:(...args)=>audio.slider(slide+1,...args),
    onActivate:()=>{stopLoop();if(sample!==undefined)mounted.reset(sample);sample=undefined}
  });
  transport.warm(slide+1);fadeIn(canvas);
}
function cycleFrame(){
  loopRAF=0;
  if(!looping)return;
  
  sample=slidePerformance(slide,canvas,pulse.borders[slide]+transport.position(),{labels:false});
  loopMark.tone(slide+1,sample);
  loopRAF=requestAnimationFrame(cycleFrame);
}
$('loop').onclick=()=>{
  if(looping){mounted.activate();return}
  mounted.pause();looping=true;loopMark.node.hidden=false;transport.startAt(slide+1,0,true);
  $('loop').innerHTML=icon('pause');label($('loop'),'停在当前值');pressed($('loop'),true);cycleFrame();
};
$('reset').onclick=()=>{mounted.activate();mounted.reset()};
function resize(){
  if(!mounted||!canvas.clientWidth)return;
  const w=4*Math.round(clamp(canvas.clientWidth*Math.max(1.65,devicePixelRatio),600,1920)/4);
  if(w!==canvas.width){canvas.width=w;canvas.height=w*.75;mounted.draw()}
}
new ResizeObserver(resize).observe(canvas);
function tab(n){
  series=n;
  $('glow').hidden=!!n;$('sliders').hidden=!n;pressed($('tabGlow'),!n);pressed($('tabSlide'),!!n);
  if(n){
    player.pause();wakePlayer.pause();
    if(!mounted){loadThumbs();switchSlide(slide)}
    resize();fadeIn($('sliders'));
  }else{
    if(looping)mounted.activate();
    if(mounted){
      saved[slide]=mounted.value;mounted.destroy();mounted=null;audio.stopMotion();
    }
    stage.refresh();city.refreshTime();fadeIn(stage);
  }
  scrollTo(0,0);
}
$('tabGlow').onclick=()=>tab(0);$('tabSlide').onclick=()=>tab(1);
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'&&mode===3&&!series){showBoard(single>=9?1:0);return}
  if(e.composedPath().some(el=>el===stage||el===canvas||el.matches?.('input,select,[role=slider]')))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    const d=e.key==='ArrowRight'?1:-1;
    if(series)switchSlide(slide+d);else if(mode===3)showBoard(3,single+d);
  }else if(e.key.toLowerCase()==='f')$('expand').click();
});
const sourceUI=/^https?:$/.test(location.protocol)?installSourceUI('./synth/单件/'):null;
showBoard(0);
// 手动界面使用短小的转场与触点声，放映时由两条同步音轨接管声音。
document.addEventListener('click',e=>{
  const btn=e.target.closest?.('button');
  if(!btn||btn.closest('#theater,#colors,#stage')||['show','listen','loop'].includes(btn.id))return;
  if(btn.closest('#strip')||btn.closest('.views')||btn.closest('.switcher'))audio.tap('catch',.177,1.11,.04,55);
  else audio.tap('up',.157,.991,.05,48);
});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden||!looping)return;
  mounted.activate();
});
transport.warm(-1);transport.warm(0);
