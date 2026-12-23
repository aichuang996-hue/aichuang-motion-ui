// 两段视频都是混合原声。完整演示以一个声源为基准，手动操作仍使用本地合成反馈。
function makeTransport(clips,encoded,effects){
  const sound=AiChuangAudio,ready=[],duration=[41,23.6];
  const currentTime=()=>performance.now()*.001;
  let live,musicOn=true,effectsOn=true,split=sound.supported,notify=()=>{};
  const track=id=>id===-1?0:1;
  function decode(k){
    if(!sound.ac||ready[k])return ready[k];
    const raw=atob(k<2?encoded[k]:effects[k-2]);
    const bytes=new Uint8Array(raw.length);
    for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);
    ready[k]=new Promise(resolve=>{
      const fail=()=>resolve(null);
      try{sound.ac.decodeAudioData(bytes.buffer,resolve,fail)}catch{fail()}
    });
    return ready[k];
  }
  function warm(id){
    if(!sound.ac)return;
    const k=track(id);
    return Promise.all([decode(k),id<=0&&split?decode(k+2):null]);
  }
  function monoControl(){
    if(!split)return;
    if(!musicOn&&effectsOn)musicOn=true;
    split=false;notify();
  }
  function mixGains(r,initial=false){
    if(!r||r.id>0)return;
    if(r.media){r.media.muted=!musicOn;return}
    if(!r.rawGain)return;
    const set=(amp,value)=>{
      if(!amp)return;
      if(initial)amp.gain.value=value;
      else amp.gain.setTargetAtTime(value,sound.ac.currentTime,.008);
    };
    // 原声 A，分离出的操作音 E。两轨全开直接使用 A，单听配乐时输出 A − E。
    set(r.rawGain,Number(musicOn));
    set(r.fxGain,Number(effectsOn)-Number(musicOn));
  }
  function stopOutput(r){
    if(!r)return;
    if(r.media){r.media.pause();r.media.removeAttribute('src');r.media.load();r.media=null}
    if(r.node){
      const now=sound.ac.currentTime;
      r.volume.gain.cancelScheduledValues(now);r.volume.gain.setTargetAtTime(0,now,.003);
      for(const src of [r.node,r.fx])if(src)try{src.stop(now+.024)}catch{}
    }
  }
  function halt(){const r=live;live=null;stopOutput(r)}
  function clock(ac){
    const stamp=ac.getOutputTimestamp?.();
    if(stamp?.performanceTime>0 && stamp.contextTime>0)
      return Math.min(ac.currentTime,stamp.contextTime+Math.min(.085,Math.max(0,performance.now()-stamp.performanceTime)/1000));
    return ac.currentTime-(ac.outputLatency||ac.baseLatency||0);
  }
  function silentClock(r){
    if(live!==r)return;
    stopOutput(r);r.node=null;r.offset=r.last;r.start=currentTime();r.wait=false;
  }
  function viaElement(r){
    const media=r.media=new Audio('data:audio/mp4;base64,'+encoded[r.index]);
    media.preload='auto';media.playsInline=true;media.playbackRate=r.rate;
    if(r.id<=0)monoControl();
    media.muted=r.id>0?!sound.enabled:!musicOn;
    media.onloadedmetadata=()=>{if(r===live)try{media.currentTime=r.base+r.offset}catch{}};
    media.onplaying=()=>{if(r===live)r.wait=false};
    media.onerror=()=>{if(live===r&&r.media===media)silentClock(r)};
    media.play().catch(()=>{if(r===live&&r.media===media)silentClock(r)});
  }
  function startAt(id,offset=0,loop=false,rate=1,silent=false){
    halt();sound.stopMotion();
    const index=track(id),base=id>0?pulse.borders[id-1]:0,len=id>0?pulse.borders[id]-base:duration[index];
    const r=live={id,index,offset,base,len,loop,rate,wait:true,wall:currentTime(),last:offset,total:offset};
    if(silent){silentClock(r);return}
    if(!sound.ac){if(id>0&&!sound.enabled)silentClock(r);else viaElement(r);return}
    warm(id).then(([data,isolated])=>{
      if(live!==r)return;
      if(!data){viaElement(r);return}
      if(id<=0&&(!isolated||Math.abs(isolated.duration-len)>.005))monoControl();
      const ac=sound.ac,amp=r.volume=ac.createGain();
      amp.connect(sound.outputs[id>0?0:1]);
      function connect(data,role){
        const node=ac.createBufferSource();
        node.buffer=data;node.loop=loop;node.playbackRate.value=rate;
        node.loopStart=base;node.loopEnd=base+len;
        const tap=r[role]=ac.createGain();
        node.connect(tap);tap.connect(amp);
        node.onended=()=>{node.disconnect();tap.disconnect();if(node===r.node)amp.disconnect()};
        return node;
      }
      r.node=connect(data,'rawGain');
      if(id<=0&&isolated&&split)r.fx=connect(isolated,'fxGain');
      mixGains(r,true);
      r.start=ac.currentTime+.022;r.wall=currentTime();
      amp.gain.setValueAtTime(offset>.003?0:1,r.start);
      amp.gain.linearRampToValueAtTime(1,r.start+.006);
      // 两个声源用同一音频时钟，在同一个采样开始。拖动后仍然对齐。
      const from=Math.min(data.duration-.0001,base+offset);
      r.node.start(r.start,from);
      if(r.fx)r.fx.start(r.start,from);
      r.wait=false;
    });
  }
  function position(){
    const r=live;if(!r)return 0;
    if(r.wait){if(currentTime()-r.wall>1.8)silentClock(r);return r.last}
    if(r.media){
      let p=r.media.currentTime-r.base;
      if(r.loop&&(p>=r.len||r.media.ended)){p=0;r.media.currentTime=r.base;r.media.play().catch(()=>silentClock(r))}
      return r.last=r.media?.ended?r.len:Math.min(r.len,Math.max(0,p));
    }
    if(r.node&&sound.ac.state!=='running'&&currentTime()-r.wall>.55){
      const pos=r.last;startAt(r.id,pos,r.loop,r.rate,true);return pos
    }
    const at=r.node?clock(sound.ac):currentTime();
    r.total=Math.max(r.total,r.offset+Math.max(0,at-r.start)*r.rate);
    return r.last=r.loop?r.total%r.len:Math.min(r.total,r.len);
  }
  function setSound(on){musicOn=!!on;mixGains(live);notify()}
  function setEffects(on){effectsOn=!!on;mixGains(live);notify()}
  function resync(){if(live&&!live.node&&!live.wait&&sound.ac)startAt(live.id,position(),live.loop,live.rate)}
  return {warm,position,startAt,halt,resync,setSound,setEffects,watch(fn){notify=fn;fn()},get split(){return split},get effectsOn(){return effectsOn},get enabled(){return musicOn},get playing(){return !!live},get ready(){return !!live&&!live.wait}};
}
