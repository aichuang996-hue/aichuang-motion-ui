// 实时交互。首次手势后才建立音频上下文，触控音、演示音效和配乐可独立淡入淡出。
const AiChuangAudio=(()=>{
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
  const supported=!!(window.AudioContext||window.webkitAudioContext);
  const voices=aiChuangVoices(44100),buffers=new Map(),played=new Map();
  let ac,ui,fxBus,musicBus,enabled=true,music=true,seq=0,brush=null;
  try{enabled=localStorage.getItem('luma.fx')!=='0';music=localStorage.getItem('luma.music')!=='0'}catch{}
  if(!supported)enabled=music=false;
  const save=(key,v)=>{try{localStorage.setItem('luma.'+key,v?'1':'0')}catch{}};
  const gain=(parent,level)=>{
    const g=ac.createGain();g.gain.value=level;g.connect(parent);return g;
  };
  function open(){
    try{
      if(!ac){
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return;
        ac=new Context({latencyHint:'interactive'});
        ui=gain(ac.destination,enabled?.83:0);
        fxBus=gain(ac.destination,enabled?.855:0);musicBus=gain(ac.destination,music?.855:0);
        // 一个无声样本用于同一次用户手势内启动移动设备的音频输出。
        const first=ac.createBufferSource();first.buffer=ac.createBuffer(1,1,ac.sampleRate);first.connect(ui);first.start();
      }
      if(ac.state!=='running')ac.resume().catch(()=>{});
    }catch{return}
  }
  for(const type of ['pointerdown','touchend','keydown','click'])document.addEventListener(type,()=>{
    if(ac?.state!=='running')open();
  },{capture:true,passive:true});
  function setFX(on){
    if(!supported||enabled===!!on)return;
    enabled=!!on;save('fx',enabled);
    if(ac){
      const time=ac.currentTime;
      ui.gain.setTargetAtTime(enabled?.83:0,time,.006);fxBus.gain.setTargetAtTime(enabled?.855:0,time,.008);
      if(!enabled)stopMotion();
    }
  }
  function setMusic(on){
    if(!supported||music===!!on)return;
    music=!!on;save('music',music);
    if(ac)musicBus.gain.setTargetAtTime(music?.855:0,ac.currentTime,.012);
  }
  function stereo(node,pan,to){
    if(!ac.createStereoPanner){node.connect(to);return}
    const p=ac.createStereoPanner();p.pan.value=clamp(pan,-.85,.85);node.connect(p);p.connect(to);return p.pan;
  }
  function buffer(name){
    if(buffers.has(name))return buffers.get(name);
    const pcm=voices.get(name),b=ac.createBuffer(1,pcm.length,voices.rate);
    b.getChannelData(0).set(pcm);buffers.set(name,b);return b;
  }
  function tap(sound,level=.22,pitch=1,pan=0,gap=0,key=sound,delay=0){
    if(!enabled||!ac||document.hidden)return;
    const when=performance.now();
    if(gap&&when-(played.get(key)??-1e4)<gap)return;
    played.set(key,when);
    const b=ac.createBufferSource();
    b.buffer=buffer(sound);
    // 连续输入保持同一种触感，细小偏移避免完全相同的波形叠加。
    b.playbackRate.value=pitch*(1+.018*Math.sin(++seq*2.39996));
    const amp=ac.createGain();amp.gain.value=level*(.98+.02*Math.cos(seq*3.7));
    b.connect(amp);stereo(amp,pan,ui);b.start(ac.currentTime+delay);
  }
  function stopMotion(){
    if(!brush)return;
    const now=ac.currentTime,q=brush;brush=null;clearTimeout(q.timer);
    q.vol.gain.cancelScheduledValues(now);
    q.vol.gain.setTargetAtTime(0,now,.008);
    q.src.stop(now+.055);q.osc.stop(now+.055);
  }
  function initTexture(){
    if(!buffers.has('grain')){
      const noise=ac.createBuffer(1,32768,44100),d=noise.getChannelData(0);let x=774492;
      for(let j=0;j<d.length;j++){x=Math.imul(1664525,x)+1013904223|0;d[j]=x/2147483648}
      buffers.set('grain',noise);
    }
    const src=ac.createBufferSource();src.buffer=buffers.get('grain');src.loop=true;
    const bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.34;
    const vol=ac.createGain();vol.gain.value=0;const pan=stereo(vol,0,ui);
    const osc=ac.createOscillator(),v=gain(vol,0);osc.type='sine';osc.connect(v);
    src.connect(bp);bp.connect(vol);src.start();osc.start();
    return {src,osc,bp,vol,pan,v};
  }
  // 声音在相邻两帧间平滑过渡。每次更新都设置自然衰减，停手或丢失指针后不会留下持续声。
  function glide(kind,x,velocity,side=0){
    if(!enabled||!ac||document.hidden||Math.abs(velocity)<.038)return;
    const speed=clamp(Math.abs(velocity)/2.75)**.54;
    const [hz,travel,amount,tone,q]=({
      1:[495,957,.139,.282,1.99],2:[445,385,.137,.24,1.85],3:[1450,1680,.095,.055,2.63],
      4:[445,543,.105,.26,1.52],5:[849,892,.083,.05,1.21],6:[532,689,.081,.14,1.83],
      7:[416,1354,.133,.095,1.13],8:[441,675,.109,.083,1.05],9:[980,1348,.115,.042,2.28],
      10:[159,328,.213,.084,1.7],dial:[825,446,.066,.09,1.3],light:[869,1120,.106,.127,1.88]
    })[kind]||[732,582,.1,.1,1.5];
    const pos=clamp(x),u=kind===10?speed:pos;
    const clock=ac.currentTime,h=brush||(brush=initTexture());
    const set=(param,value,dt=.016)=>{
      if(!param)return;
      param.cancelScheduledValues(clock);param.setTargetAtTime(value,clock,dt);
    };
    set(h.bp.frequency,hz+travel*u+138*speed);
    set(h.bp.Q,q);set(h.osc.frequency,(kind===10?98:189)+(kind===1?339:191)*u+51*speed);
    set(h.v.gain,tone);set(h.pan,clamp(.93*(pos-.5)+side*.21,-.76,.76),.012);
    set(h.vol.gain,amount*speed,.008);h.vol.gain.setTargetAtTime(0,clock+.024,.017);
    clearTimeout(h.timer);h.timer=setTimeout(stopMotion,145);
  }
  function slider(id,kind,value,power=1,side=0,extra=0){
    const x=clamp(Array.isArray(value)?value[side]:value);
    const pan=clamp((x-.5)*1.11+(id===9?(side?.23:-.23):0),-.77,.77);
    const rate=.89+.23*x;
    if(kind==='press'){stopMotion();tap('down',.174,rate,pan,28);return}
    if(kind==='drag'){glide(id,x,power,id===9?side*2-1:0);return}
    if(kind==='turn'){tap('drop',.245,.74+x*.45,pan,82);return}
    if(kind==='contact'){
      if(id===5)tap('detent',.329,rate,pan,41);
      if(id===8){
        tap('block',x===1?.375:.263,x===1?.813:rate,pan,33);
        if(x===1)tap('check',.197,1.193,.31,100,'full',.046);
      }
      return;
    }
    if(kind==='impact'){
      const amp=.156+.248*clamp(power);
      tap('steel',amp,.877+.22*(1-clamp(power)),pan,58);
      if(x===1&&power>.22)tap('check',.115,1.013,.17,326,'steel-full',.075);
      return;
    }
    if(kind==='step'){
      if(id===5||id===8||id===10)return;
      if(id===6){tap('tick',.095,rate,pan,63);return}
      if(id===3){tap('tick',.119,rate,pan,29);return}
      if(id===9){tap('tock',.1,rate,pan,44);return}
      if(id===7&&extra){tap('spark',.147,.84+x*.32,pan,181);return}
      if(id===1||power>.74)tap('tick',.095,.775+.462*x,pan,42);
      return;
    }
    if(kind==='spring'){stopMotion();tap('spring',.27+.069*power,.95+.054*x,pan,64);return}
    if(kind!=='release')return;
    stopMotion();
    const key=['','catch','up','glass','pop','','drop','glass','','silver'][id];
    if(!key)return;
    const level=id===3?.202:id===4?.252:id===6?.222:.24;
    tap(key,level*(.69+.43*power),id===4?.727+.618*x:rate,pan,id===6?85:28);
    if(id===4&&x>.91)tap('spark',.088,1.25,pan,126,'happy',.054);
  }
  function bindGlow(stage){
    const loc=el=>{const r=el.getBoundingClientRect();return clamp((r.left+r.width/2)/innerWidth-.5,-.46,.46)};
    for(const el of stage.querySelectorAll('*')){
      const tag=el.localName;
      if(!tag.startsWith('ag-')||!el.shadowRoot)continue;
      // 当前宿主接管点击与拖动声，保留组件的计时到点提醒。
      el.chime=()=>{};
      const sh=el.shadowRoot;
      let v=0,last=0,held=false,previous=-1;
      function motion(x,steps,type='light'){
        const t=performance.now(),dt=t-last;
        if(dt>0&&dt<165)glide(type,x,(x-v)*1000/Math.max(6,dt));
        const k=Math.round(x*steps);
        if(k!==previous&&dt<215)tap('tick',.104,.87+.33*x,(x-.5)*.8,38,'glass-trim');
        previous=k;v=x;last=t;
      }
      const getValue=()=>tag==='ag-slider'||tag==='ag-progress'?el.value/100:tag==='ag-timer'?el.value/3600:
        tag==='ag-player'?el.currentTime/(el.duration||1):0;
      const onDown=e=>{
        if(e.button||!e.isPrimary)return;
        if((tag==='ag-player'||tag==='ag-slider')&&!e.composedPath().some(x=>x.type==='range'))return;
        if(tag==='ag-timer'&&!e.composedPath().includes(el.scrub))return;
        if(!['ag-slider','ag-progress','ag-player','ag-timer','ag-picker'].includes(tag))return;
        held=true;v=getValue();last=performance.now();previous=-1;
        if(tag==='ag-progress')el.shadowRoot.querySelector('.rail i').style.transition='none';
        tap('down',.125,.98,loc(el),37);
        function stop(ev){
          if(e.pointerId!==ev.pointerId)return;
          held=false;stopMotion();last=0;
          if(tag==='ag-progress')el.shadowRoot.querySelector('.rail i').style.transition='';
          if(ev.type==='pointerup')tap(tag==='ag-picker'?'up':'catch',.182,.941+getValue()*.113,loc(el),46);
          for(const name of ['pointerup','pointercancel'])window.removeEventListener(name,stop,true);
        }
        for(const name of ['pointerup','pointercancel'])window.addEventListener(name,stop,true);
      };
      el.addEventListener('pointerdown',onDown,true);
      el.addEventListener('change',e=>{
        if(e.target!==el||!e.detail)return;
        const p=loc(el);
        switch(tag){
          case 'ag-picker':tap('tock',.204,.827+el.index*.055,p,35);break;
          case 'ag-switches':
            if(el.items.length>1&&e.detail.index===1)setFX(el.value[1]);
            tap(e.detail.checked?'switchOn':'switchOff',.28,1,p);break;
          case 'ag-motifs':
            tap('pop',.232,.865+.11*el.index,p,32);
            tap('spark',.082,[.747,.94,1.12,1.25][el.index],p,62,'motif',.035);break;
          case 'ag-segment':tap('detent',.196,.926+.059*el.index,p,39);break;
          case 'ag-heart':tap(el.value?'love':'down',.281,1,p);break;
          case 'ag-checklist':
            if(typeof e.detail.checked==='boolean')tap(e.detail.checked?'check':'up',.241,1,p);
            else if(e.detail.removed)tap('swipe',.092,1.59,p);
            break;
          case 'ag-select':tap('catch',.204,.906+el.index*.046,p);break;
          case 'ag-calendar':tap('tock',.195,1.13,p,39);break;
          case 'ag-timer':if(held)motion(getValue(),60,'dial');else tap('tock',.154,.94+getValue()*.26,p,47);break;
          case 'ag-stepper':tap('tock',.211,.88+el.value*.005,p,36);break;
        }
      });
      el.addEventListener('input',e=>{
        if(e.target!==el)return;
        if(tag==='ag-input')tap('key',.137,.93+Math.random()*.119,loc(el),42);
        if(tag==='ag-slider'||tag==='ag-progress'){
          if(held)motion(getValue(),tag==='ag-slider'?24:18);
          else tap('tick',.128,.91+getValue()*.231,loc(el),45);
        }
      });
      if(tag==='ag-input')el.addEventListener('submit',()=>tap('pop',.24,1.1,loc(el)));
      if(tag==='ag-player')el.playhead.addEventListener('input',()=>motion(el.playhead.value/1000,24));
      if(tag==='ag-export')el.addEventListener('export',()=>{
        tap('check',.276,1,loc(el));tap('spark',.112,1.12,loc(el)+.08,0,'export',.079);
      });
      el.addEventListener('click',e=>{
        const b=e.composedPath().find(o=>o.localName==='button');
        const p=loc(el);
        if(tag==='ag-clock'){tap('swipe',.14,1.44,p);tap('up',.158,.98,p,70,'clock',.046);return}
        if(!b)return;
        if(tag==='ag-calendar'&&!b.dataset.day)tap('swipe',.183,1.45,b.classList.contains('before')?-.21:.21,63);
        if(tag==='ag-timer'&&b!==el.bellBtn)tap(el.running?'switchOn':'switchOff',.237,1,p);
        if(tag==='ag-player')tap(b.classList.contains('play')?(el.running?'switchOn':'switchOff'):'up',.184,.996,p);
        if(tag==='ag-select'&&b===el.toggle)tap('pop',.191,el.panel.hidden?.903:1.062,p);
        if(tag==='ag-slider')tap(el.value?'switchOn':'switchOff',.204,1,p);
        if(tag==='ag-export')tap('down',.163,1,p);
        if(tag==='ag-checklist'&&b.classList.contains('drop'))tap('swipe',.135,1.321,p);
        if(tag==='ag-checklist'&&b.classList.contains('undo'))tap('check',.222,1.02,p);
      });
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion()});
  window.addEventListener('blur',stopMotion);
  return {supported,voices,tap,slider,glide,stopMotion,setFX,setMusic,bindGlow,open,
    get enabled(){return enabled},get ac(){return ac},get music(){return music},
    get outputs(){return [fxBus,musicBus]}};
})();
