// 画面按源片时间播放。拖动、点击或键盘操作后直接切换到真实数值。
(()=>{
  const cfg=window.SLIDER_DEMO, kit=window.XiaxiaSliders[cfg.key];
  const $=id=>document.getElementById(id);
  const canvas=$('stage'),slider=$('time'),audio=window.sliderSound;
  const duration=cfg.end-cfg.start, speed=Math.max(.05,Math.min(4,Number(cfg.speed)||1));
  const query=new URLSearchParams(location.search);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let running=true, request=0, position=0, previous=null, audible=false;
  let sampled, first=true, session=0;
  slider.max=String(duration);
  const keys=cfg.id===9?'按 Tab 切换上下限，方向键调节。':'用方向键微调，Home 和 End 直达两端。';
  if(query.get('set')==='1')document.body.classList.add('collection');
  const touch=matchMedia('(pointer: coarse)').matches;
  const player=kit.mount(canvas,{
    active:false,
    onSound:(...args)=>audio.play(cfg.id,...args),
    onInput(){showValue()},
    onActivate(){
      cancelAnimationFrame(request);request=0;
      if(sampled!==undefined)player.reset(sampled);
      updateControls();showValue();
    }
  });
  function showValue(){
    $('value').value=player.description;
    canvas.dataset.value=JSON.stringify(player.value);
  }
  function updateControls(){
    $('mode').setAttribute('aria-pressed',String(player.active));
    $('mode').textContent=player.active?'切回演示':'自己操作';
    $('restart').textContent=player.active?'复位':'重播';
    $('timeline').hidden=player.active;
    $('actions').hidden=!player.active;
    $('status').textContent=player.active?keys:cfg.help;
    $('status').hidden=player.active&&touch;
    $('play').textContent=running?'暂停':'播放';
    $('play').setAttribute('aria-label',running?'暂停演示':'播放演示');
  }
  function paint(){
    sampled=kit.demo(canvas,position/duration);
    slider.value=String(position);
    $('readout').value=position.toFixed(2)+'s';
  }
  function tick(ms){
    request=0;
    if(!running||player.active||document.hidden)return;
    const dt=previous===null?0:Math.min(.08,(ms-previous)/1000)*speed;
    previous=ms;
    const from=first?-.001:position;
    first=false;
    position=(position+dt)%duration;
    paint();
    for(let j=0;j<cfg.cues.length;j++){
      const cue=cfg.cues[j];
      if((from<=position)?(from<cue&&cue<=position):(cue>from||cue<=position)){
        audio.play(cfg.id,'cue',sampled,(cfg.id===10&&j===2) ? .34 : .87,j%2);
      }
    }
    schedule();
  }
  function schedule(){
    if(!request&&!player.active&&running&&!document.hidden)request=requestAnimationFrame(tick);
  }
  function startDemo(autoplay=true){
    player.pause();position=0;previous=null;first=true;running=autoplay;
    delete canvas.dataset.value;
    updateControls();paint();schedule();
  }
  $('mode').addEventListener('click',()=>{
    if(player.active)startDemo();else player.activate();
  });
  $('restart').addEventListener('click',()=>{
    if(player.active){player.reset();showValue()}
    else startDemo();
  });
  $('play').addEventListener('click',()=>{
    running=!running;previous=null;
    if(running&&position>=duration){position=0;first=true}
    updateControls();schedule();
  });
  slider.addEventListener('input',()=>{
    running=false;previous=null;first=false;
    position=Number(slider.value);updateControls();paint();
  });
  $('sound').addEventListener('click',async()=>{
    const id=++session;
    const on=await audio.enable(!audible);
    if(id!==session)return;
    audible=on;
    $('sound').textContent=audible?'关闭声音':'开启声音';
    $('sound').setAttribute('aria-pressed',String(audible));
    if(audible)audio.play(cfg.id,'press',player.value,.68);
  });
  document.addEventListener('visibilitychange',()=>{previous=null;schedule()});
  const ro=new ResizeObserver(()=>{
    const w=Math.min(1920,Math.max(480,Math.round(canvas.clientWidth*(devicePixelRatio||1)/4)*4));
    if(canvas.width===w)return;
    canvas.width=w;canvas.height=w*.75;
    if(player.active)player.draw();else paint();
  });
  ro.observe(canvas);
  if(query.get('mode')==='live'||(reduced&&query.get('mode')!=='demo'))player.activate();
  else startDemo();
})();
