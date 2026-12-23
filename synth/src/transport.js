// 在 Worker 上计算双声道分轨。演示以声卡播放时钟为主，跳转会废弃之前的播放请求。
function makeTransport(clips,tracks){
  const audio=AiChuangAudio,bank=audio.voices;
  const renders=new Map(),ready=new Map(),pending=new Map();
  let worker=null,job=0,live=null;
  const calc=id=>aiChuangScore(bank,id===-1?0:1,clips,tracks,id>0?id:0);
  function background(){
    if(!window.Worker)return;
    const code=[aiChuangVoices.toString(),aiChuangScore.toString(),
      'const bank=aiChuangVoices(44100);let clips,tracks;',
      'onmessage=e=>{const {id}=e.data;if(e.data.clips){clips=e.data.clips;tracks=e.data.tracks;return;}',
      'const r=aiChuangScore(bank,id===-1?0:1,clips,tracks,id>0?id:0);',
      'postMessage({id,r},[...r.fx,...(r.music||[])].map(x=>x.buffer));}'].join('\n');
    const url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));
    try{
      worker=new Worker(url);
      worker.onmessage=({data:{r,id}})=>{const done=pending.get(id);pending.delete(id);done?.(r)};
      worker.onerror=e=>{
        e.preventDefault();worker?.terminate();worker=null;
        for(const [id,done] of pending)done(calc(id));
        pending.clear();
      };
      worker.postMessage({clips,tracks});
    }catch{worker=null}
    // WebKit 可能延后读取 Worker 脚本。待它开始工作后再释放临时地址。
    finally{setTimeout(()=>URL.revokeObjectURL(url),8000)}
  }
  if(audio.supported)background();
  function warm(id){
    if(!audio.supported)return Promise.resolve(null);
    if(!renders.has(id)){
      renders.set(id,new Promise(resolve=>{
        if(worker){pending.set(id,resolve);worker.postMessage({id})}
        else setTimeout(()=>resolve(calc(id)),0);
      }));
    }
    return renders.get(id);
  }
  function makeBuffers(id,render){
    if(!ready.has(id)){
      const data=[render.fx,render.music].filter(Boolean).map(pair=>{
        const ab=audio.ac.createBuffer(2,pair[0].length,render.rate);
        ab.getChannelData(0).set(pair[0]);ab.getChannelData(1).set(pair[1]);return ab;
      });
      ready.set(id,data);
      // 渲染后的数据已有声卡缓冲副本，释放 Worker 结果中的 PCM。
      render.fx=render.music=null;
    }
    return ready.get(id);
  }
  function halt(){
    job++;
    if(!live)return;
    const rec=live;live=null;
    if(!rec.nodes.length)return;
    const c=audio.ac,t=c.currentTime;
    for(const [source,mix] of rec.nodes){
      mix.gain.cancelScheduledValues(t);mix.gain.setTargetAtTime(0,t,.003);
      try{source.stop(t+.029)}catch{}
    }
  }
  function audibleTime(c){
    const stamp=c.getOutputTimestamp?.();
    if(stamp&&stamp.performanceTime>0&&stamp.contextTime>0){
      const elapsed=Math.min(.079,Math.max(0,(performance.now()-stamp.performanceTime)*.001));
      return Math.min(c.currentTime,stamp.contextTime+elapsed);
    }
    return c.currentTime-(c.outputLatency||c.baseLatency||0);
  }
  function position(){
    if(!live)return 0;
    const {start,offset,duration,rate,loop}=live;
    if(live.wait)return offset;
    const clock=live.nodes.length?audibleTime(audio.ac):performance.now()*.001;
    let sec=Math.max(0,clock-start)*rate;
    if(live.nodes.length&&audio.ac.state!=='running'&&performance.now()-live.wall>340){
      // 系统拒绝音频时仍可静音观看，避免等候声卡导致画面停住。
      const [id,cursor]=[live.id,live.last];startAt(id,cursor,loop,rate,true);return cursor;
    }
    const unwrapped=Math.max(live.total,offset+sec);
    live.total=unwrapped;live.last=loop?unwrapped%duration:Math.min(duration,unwrapped);
    return live.last;
  }
  function startAt(id,offset=0,loop=false,rate=1,silent=false){
    halt();audio.stopMotion();
    const duration=id===-1?41:id===0?clips.at(-1).end:clips[id-1].end-clips[id-1].start;
    const me=job,rec=live={id,duration,offset,rate,loop,last:offset,total:offset,nodes:[],wait:true};
    if(!audio.ac||silent){rec.start=performance.now()*.001;rec.wait=false;return}
    warm(id).then(data=>{
      if(me!==job||live!==rec)return;
      const c=audio.ac,ab=makeBuffers(id,data);
      rec.start=c.currentTime+.012;rec.wall=performance.now();
      for(const [i,b] of ab.entries()){
        const source=c.createBufferSource();source.buffer=b;source.loop=loop;source.playbackRate.value=rate;
        const level=c.createGain();source.connect(level);level.connect(audio.outputs[i]);
        level.gain.setValueAtTime(offset>.001?0:1,rec.start);
        level.gain.linearRampToValueAtTime(1,rec.start+.007);
        source.onended=()=>{source.disconnect();level.disconnect()};
        source.start(rec.start,Math.min(offset,b.duration-.0001));rec.nodes.push([source,level]);
      }
      rec.wait=false;
    });
  }
  function resync(){
    if(!live||live.nodes.length||live.wait||!audio.ac)return;
    const {id,loop,rate}=live;startAt(id,position(),loop,rate);
  }
  return {warm,position,startAt,halt,resync,get playing(){return !!live},get ready(){return !!live&&!live.wait}};
}
