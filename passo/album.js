// 从计时器、滚轮与进度条直接进入项目。建模用的线框只提示交互范围。
function matrix(key='#68caf5',fade=1){
  group(0,0,1,0,()=>{
    const dy=H*(V?.62:.615),h=H-dy;
    C.save();C.lineCap='butt';
    const haze=gradient(0,dy,0,h,[key+'02',key+'29',key+'0c']);
    for(let i=-25;i<=25;i++){
      const q=(i+sin(t*.32)*.27)*W/11;
      line(X+.14*q,dy,X+q,H,1.1,haze);
    }
    for(let j=0;j<22;j++){
      const z=fract(j/22+t*.113);
      const y=dy+h*z**3;
      line(0,y,W,y,.65+z,haze);
    }
    C.restore();
    const d=V?53:67;
    for(let i=0;i<Math.ceil(W/d);i++)for(let j=0;j<Math.ceil(H/d);j++){
      const u=i*d+20,v=j*d+20;
      const pulse=exp(-1*(((u+v*.27)-fract(.52*t)*W*1.4)/128)**2);
      ball(u,v,.8+.78*pulse,key+(pulse>.39?'8f':'34'));
    }
    for(const sign of [-1,1]){
      const x=sign<0?W*.036:W*.964;
      for(let i=-14;i<=14;i++){
        const k=i/14;
        const y=Y+k*H*.249;
        const active=abs(k-.68*sin(t*2.2+sign))<.09;
        line(x,y,x-sign*(i%7?4:15),y,active?2.7:1.1,key+(active?'dd':'56'));
      }
    }
  },fade);
}
function optical(x,y,r,key,weight=1){
  group(x,y,1,0,()=>{
    wash(0,0,r*1.78,key,.13+.11*a.beat);
    C.lineCap='round';
    for(let n=0;n<3;n++){
      const rr=r+11+n*8;
      arc(0,0,rr,n===0?1.7:.8,key+(n===0?'73':'42'));
      const phase=t*(.55+n*.31)*(n===1?-1:1);
      for(let i=0;i<4;i++){
        const start=i*PI*.5+phase,span=(.24+.13*n+.07*a.beat)*(i%2?1:.54);
        arc(0,0,rr,1.9+n*.46,key+(i%2?'de':'a4'),start,start+span);
        if(n===0)ball(rr*cos(start),rr*sin(start),3,key);
      }
    }
    for(let i=0;i<128;i++){
      const th=TAU*i/128+t*.062;
      const d=r+33,w=i%8?(i%2?3:6):13;
      line(d*cos(th),d*sin(th),(d+w)*cos(th),(d+w)*sin(th),i%8?1:2,key+(i%8?'62':'c1'));
    }
  },weight);
}
function projectTimer(x,y,w,alpha,playing){
  const timer=control('timer','ice',x,y,w,alpha);
  timer.show(1500+(done(2.046)?60:0)-(playing?max(.03,t-at(.316)):0));
  timer.go.innerHTML=icon(playing?'pause':'play');
  return timer;
}
function localClock(x,y,w,alpha,roll=0,yaw=0){
  const city=value(control('city','iris',x,y,w,alpha,roll,yaw),'Pacific/Auckland');
  clearInterval(city.clockInterval);
  const second=two((35+Math.floor(t))%60);
  city.setAttribute('datetime','2026-12-17T12:08:'+second+'Z');
  city.shadowRoot.querySelector('.ss').textContent=':'+second;
  return city;
}
function launchUI(){
  const slide=smooth(2.061,2.599),exit=smooth(2.112,2.465);
  const activeTime=smooth(0,.315),bump=hit([.316,.886,1.47,2.046]);
  const w=(V?471:465)*(.92+.08*activeTime+.027*bump+.025*a.low+.032*recoil(.316));
  const dx=mix(X,V?X:426,slide),dy=mix(V?457:427,V?481:449,slide);
  const ink=1-smooth(2.334,2.471);
  const rings=(w+slide*(535-w))*.51;
  optical(dx,dy,rings,'#56dffe',ink);
  const clock=projectTimer(dx,dy,w+slide*(543-w),ink,done(.316));
  flare(clock,at(.316),50,65,25,'139,248,255',.356);
  for(const q of [.316,.886,1.47,2.046])ripple(q,dx,dy,w*.911,'#73ecff',.54,.52);
  const scale=.927+.073*activeTime;
  const rw=(V?344:371)*scale;
  const xL=(V?251:310)-exit*555,xR=(V?649:1290)+exit*557;
  const y0=V?981:367,yy=y0+17*(1-activeTime)+6*sin(t*2.7);
  const left=control('alarm','gold',xL,yy,rw*(1+.037*hit([.886])),1-exit,-3.9+2*activeTime,V?0:6);
  left.inner.set(7,seekKey([[0,21],[.617,26,.46],[.886,30,.27]])+.32*recoil(.886));
  left.inner.draw('gold',t*.78);
  flare(left,at(.886),65,42,15,'255,196,145',.26);
  localClock(xR,yy,rw*(1+.028*hit([1.47])),1-exit,3.9-2*activeTime,V?0:-6);
  const progress=seekKey([[0,16],[.617,36,.37],[1.182,69,.49],[1.47,100,.27]]);
  const p=value(control('progress','ice',V?X:xL,(V?1296:667)+exit*421,(V?592:386)*scale,1-exit,-1,2),round(progress));
  flare(p,at(1.47),91,68,15,'150,241,255',.318);
  const m=value(control('minutes','iris',V?X:xR,(V?1493:667)+exit*343,(V?470:385)*scale,1-exit,1,-2),done(2.046)?26:25);
  flare(m,at(2.046),90,50,27,'204,172,255',.315);
}
