// 十种材质使用不同的起音和余响。音频仅在用户开启后创建，离线可用。
window.sliderSound=(()=>{
  let ac, bus, enabled=false, last=-1;
  const base=[0,348,232,1160,490,712,634,374,164,805,112];
  async function enable(on){
    try{
      if(on&&!ac){
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return false;
        ac=new Context(); bus=ac.createGain();bus.gain.value=0;bus.connect(ac.destination);
      }
      if(on&&ac.state!=='running')await ac.resume();
      if(bus)bus.gain.setTargetAtTime(on ? .52 : 0,ac.currentTime,.005);
      enabled=on;
    }catch{enabled=false}
    return enabled;
  }
  function tone(start,pitch,finish,duration,gain,type='sine',pan=0){
    const o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.setValueAtTime(pitch,start);
    o.frequency.exponentialRampToValueAtTime(Math.max(32,finish),start+duration*.74);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),start+.003);
    g.gain.exponentialRampToValueAtTime(.0001,start+duration);
    o.connect(g);
    if(pan&&ac.createStereoPanner){
      const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus);
    }else g.connect(bus);
    o.start(start);o.stop(start+duration+.004);
  }
  function play(n,kind,value,strength=1,side=0){
    if(!enabled||!ac||ac.state!=='running')return;
    const t=ac.currentTime;
    if(t-last<.024&&kind==='step')return;
    last=t;
    const u=Array.isArray(value)?value[side]:value;
    const p=base[n]*(.86+.30*u),g=Math.min(1,Math.max(.05,strength))*.23;
    if(kind==='press'){tone(t,p*.64,p*.29,.056,g*.62,'triangle');return}
    if(n===1){tone(t,p,p*1.12,.115,g);tone(t,p*2,p*1.94,.057,g*.44)}
    if(n===2){tone(t,p*.57,p*1.6,.11,g,'triangle');tone(t+.044,p*1.69,p*.73,.21,g*.64)}
    if(n===3){tone(t,p,p*.99,.088,g*.6);tone(t,p*1.52,p*1.52,.12,g*.26)}
    if(n===4){tone(t,p*.62,p*(.83+.72*u),.129,g);tone(t+.049,p,p*(.8+.85*u),.091,g*.5)}
    if(n===5){tone(t,1360,391,.032,g*.76,'triangle');tone(t+.004,p*.37,p*.25,.071,g)}
    if(n===6){tone(t,p*.63,p*1.42,.133,g);tone(t+.011,p*.89,p*1.68,.093,g*.32)}
    if(n===7){tone(t,p,p,.29,g*.64);tone(t+.044,p*1.5,p*1.5,.39,g*.46)}
    if(n===8){tone(t,p*2.2,p*.92,.068,g,'triangle');tone(t+.005,p*.84,p*.59,.088,g*.92)}
    if(n===9){const pan=side ? .48 : -.48;tone(t,p,p*.91,.16,g*.61,'sine',pan);tone(t,p*2.66,p*2.64,.092,g*.26,'sine',pan)}
    if(n===10){tone(t,p*1.64,p*.56,.13,g*1.3);tone(t,p*6.4,p*3,.052,g*.64,'triangle')}
  }
  return {enable,play};
})();
