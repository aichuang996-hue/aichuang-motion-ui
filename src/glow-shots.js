// 动作的落点直接使用原声的时间，场景交接采用连续缓入和缓出。
function drawGlow(){
  active.clear();soundFrame=pulse.at(0,t);
  const a=soundFrame;
  const visibleFX=t<4.88||t>11.78&&t<16.28||t>=26.98&&t<36.97;
  if(visibleFX||fx.drawn)ctx.clearRect(0,0,W,H);
  fx.drawn=visibleFX;
  if(butterfly&&(t<=30.34||t>=36.87))butterfly.hidden=true;
  if(t<4.88){
    intro();
    burst(1.47,W/2,H/2,'#ff90e2',.89);
    burst(2.50,W/2,H/2,'#ff64bd',1.7);
  }
  if(t>=3.46&&t<6.54){
    const k=between(3.51,4.98),move=between(4.97,6.23);
    music('rose','flower',50+16*k+23*move,89-46*k-66*move,107-69*k,fade(3.46,6.54,.54),4*k,-11*k);
  }
  if(t>=4.83&&t<6.88){
    const k=between(4.88,5.51),pull=between(6.07,6.88);
    const sw=put('settings','rose',34+16*k+43*pull,86-35*k-3*pull,42+29*k-32*pull,fade(4.83,6.88,.415),-7+4*pull,14);
    value(sw,[t>=5.5,t>=5.995]);
    flare(sw,5.501,88,27,14,'255,130,196');flare(sw,5.999,88,73,14,'255,148,210');
  }
  if(t>=6.25&&t<8.89){
    const k=between(6.26,6.99),leave=between(8.30,8.8);
    const alarm=put('alarm','gold',14+36*k-12*leave,49,38+22*k-19*leave,fade(6.25,8.89,.417),6-4*k-9*leave,-7);
    alarm.inner.set(7,pulse.minutes(t));
    alarm.inner.draw('gold',t+.024*a.tail);
    alarm.style.filter='brightness('+(1+.067*pulse.hits(t,pulse.roller,.122))+')';
  }
  if(t>=8.39&&t<11.4){
    const deg=pulse.dial(t),opacity=fade(8.39,11.4,.37),off=between(10.68,11.4)*86;
    const key=palettes[mod(Math.round(deg/90),4)];
    const dial=put('dial',key,28-off,50,44,opacity,-3,7);
    dial.inner.turn(deg);dial.style.filter='brightness('+(1+.12*pulse.hits(t,pulse.ticks,.105))+')';
    music(key,'flower',73-off,50,37,opacity,5,-9);
  }
  if(t>=10.73&&t<12.65){
    const k=between(10.72,11.51),q=between(11.537,12.02),leave=between(12.02,12.56);
    const el=value(put('light','rose',110-60*k-73*leave,50,59+17*k,fade(10.73,12.65),-7,9),Math.round(8+92*q));
    el.pool.setLight(26+q*74);
    flare(el,11.5,22,50,14);flare(el,11.998,81,50,22);
  }
  if(t>11.84&&t<15.76)ribbons();
  if(t>=14.38&&t<19.02){
    const k=between(14.38,15.24),d=between(15.09,15.766),h=between(16.54,17.463),f=between(17.62,18.648);
    const w=37+33*k-21*h+19*f,alpha=fade(14.38,19.02,.424);
    const card=put('tasks','iris',50,57-13*k-26*d+21*h-46*f,w,alpha,-6+8*d-8*h,12);
    value(card,[true,true,true,t>=17.746]);
    const row=card.rows?.lastElementChild;
    if(row){
      row.style.opacity=between(16.526,16.814);
      row.style.transform='translateY('+(18*(1-between(16.526,16.84)))+'%)';
      if(t<16.54)card.shadowRoot.querySelector('.counter').textContent='3 / 3';
      else card.shadowRoot.querySelector('.counter').textContent=t<17.746?'3 / 4':'4 / 4';
    }
    flare(card,17.748,10.4,85,12,'208,165,255',.274);
    if(t>15.043&&t<17.14){
      const num=pulse.typed.filter(k=>t>=k-.003).length;
      const field=value(put('field','iris',50,115-42*d+47*h,w,fade(15.043,17.14),-2,5),t>16.665?'':'给短片配乐'.slice(0,num));
      flare(field,16.493,90.4,50,14,'180,138,255',.35);
    }
    if(t>16.54){
      const progress=put('progress','ice',50,120-36*h-27*f,w,alpha,-4,9);
      value(progress,Math.round(75+25*between(17.839,18.474)));
      flare(progress,18.506,91,68,17,'122,243,255',.30);
    }
  }
  if(t>=18.53&&t<22.755){
    const enter=between(18.561,19.934),exit=between(21.758,22.754);
    const alpha=fade(18.53,22.755,.53),x=50-exit*78;
    const timer=put('timer','ice',x,50-11*enter,75-27*enter,alpha,-8+8*enter,5);
    const mins=Math.round(pulse.adjust(t));
    timer.show(enter*mins*60-Math.max(0,t-21.614));
    if(timer.go.dataset.state!==String(t>=21.614)){
      timer.go.innerHTML=icon(t>=21.614?'pause':'play');timer.go.dataset.state=String(t>=21.614)
    }
    const m=value(put('minutes','ice',x,119-enter*35,53,alpha,0,-6),mins);
    flare(m,20.35,90,50,23,'82,225,255',.88);
    flare(timer,21.614,50,65,21,'161,244,255',.32);
  }
  if(t>=21.848&&t<28.14){
    const enter=between(21.856,22.626),select=between(22.815,23.5),leave=between(25.926,27.95);
    const shift=78*(1-enter)-24*select+23*between(24.42,25.052),key=t>=24.592?'iris':'gold';
    const alpha=fade(21.848,28.14,.57);
    const city=value(put('city',key,28+shift+22*leave,50-31*leave,41+121*leave,alpha,-4+6*leave,10),key==='iris'?'Pacific/Auckland':'Europe/Warsaw');
    const ss=city.shadowRoot.querySelector('.ss');if(ss)ss.textContent=':'+two(32+Math.floor(t-21.94));
    const name=key==='iris'?'New Zealand':'Poland';
    const places=value(put('places',key,73+shift+34*leave,22,39,alpha*(1-between(26.27,27.14)),2,-9),name);
    flare(places,23.346,88,51,16,'255,195,122');
    if(t<24.957){
      const pick=value(put('picker',key,73+shift,58,39+11*select,alpha*(1-between(24.492,24.956)),2,-8),name);
      flare(pick,24.604,50,50,32,'214,163,255',.28)
    }else{
      const cal=value(put('calendar',key,73+shift+45*leave,60,38,alpha*between(24.957,25.36)*(1-between(26.27,27.14)),3,-6),'2026-12-18');
      flare(cal,25.746,71,57,15,'196,161,254',.35);
    }
  }
  if(t>=26.98&&t<32.977){
    if(!sky)sky=surface(W,H);
    if(!run||sky.lastSky==null||Math.abs(t-sky.lastSky)>.016){mountains(sky,'iris',true,t,true);sky.lastSky=t}
    ctx.save();ctx.globalAlpha=fade(26.98,32.977,.723);ctx.drawImage(sky,0,0);ctx.restore();
    starlight(t);
    burst(30.48,W*.5,H*.56,'#ff9e4b',1.74);
  }
  if(t>30.34&&t<36.87){
    const leap=between(30.385,30.906),arc=between(31.039,34.665),settle=between(34.84,36.64);
    const swoop=between(31.20,31.571)*(1-between(31.57,32.209));
    const scale=.015+.85*leap-.56*between(31.446,32.335)+.36*settle+.61*swoop;
    fly(50+28*Math.sin(arc*TAU)-6*Math.sin(settle*Math.PI),58-14*leap+6*arc+13*Math.sin(arc*TAU)-22*settle,
      scale*(1+.047*a.beat+.029*a.low),fade(30.34,36.87,.234),9*Math.sin(t*3.8)-5-12*swoop);
  }
  if(t>=31.95&&t<36.1){
    const k=between(31.95,36.1),alpha=fade(31.95,36.1,.69);
    put('dial','rose',112-k*162,41,39,alpha,6,-24);
    value(put('heart','rose',118-k*105,74,11,alpha,7,11),true);
    value(put('light','ice',127-k*76,13,36,alpha,-5,-19),72);
  }
  if(t>=35.15){
    const k=between(38.214,39.56),alpha=between(35.15,36.817);
    const p=music('gold','butterfly',50,36+12*k,61-34*alpha-7*k,alpha,(-9+9*alpha),-15+15*alpha);
    p.art.style.opacity=between(36.396,36.909);
    if(t>36.09){
      const enter=between(36.09,37.138);
      const forms=value(put('forms','gold',50,65+4*k,35-13*k,enter),t>=37.355?'butterfly':'flower');
      const aspect=value(put('format','rose',50,77+k,35-13*k,enter),t>=37.8?'4:3':'1:1');
      put('save','rose',44+2*k,90-3*k,23-8*k,enter);
      const liked=value(put('heart','rose',63-4*k,90-3*k,7-2*k,enter),t>=38.378);
      flare(forms,37.36,87,50,23,'255,175,75');flare(aspect,37.805,87,50,23);
      flare(liked,38.382,50,50,102,'255,97,170',.344);
    }
    if(k>0){
      const wide=fx.width>1440;
      const dial=put('dial','rose',-14+40*k,50,24,k,-6,10);dial.inner.turn(0);dial.style.filter='';
      const m=put('timer','ice',114-40*k,50,23,k,5,-12);
      m.show(2520-Math.max(0,t-21.614));
      if(m.go.dataset.state!=='true'){m.go.innerHTML=icon('pause');m.go.dataset.state='true'}
      value(put('calendar','iris',98-(wide?5:9)*k,78,wide?14:13,k,10,-15),'2026-12-18');
      const clock=value(put('city','iris',99-(wide?6:10)*k,23,wide?15:14,k,10,-10),'Pacific/Auckland');
      clock.shadowRoot.querySelector('.ss').textContent=':'+two(32+Math.floor(t-21.94));
      value(put('light','ice',88-(wide?14:15)*k,74,wide?21:18,k,-8,-7),72);
      value(put('settings','rose',12+14*k,78,20,k,7,8),[true,true]);
      value(put('picker','iris',2+(wide?5:9)*k,26,14,k,-9,12),'New Zealand');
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
  const chapter=[[0,'光丝绽放'],[5.06,'玻璃开关'],[6.4,'日出闹钟'],[8.6,'光色旋钮'],[10.88,'光谱与亮度'],[14.65,'待办与进度'],[18.55,'环形计时器'],[22.22,'世界时钟'],[27.45,'月夜山谷'],[30.48,'蝶翼'],[36.55,'壁纸与收藏'],[39,'浮光合奏']].filter(x=>x[0]<=t).pop();
  const title='浮光 UI　/　'+chapter[1];
  if($('now').textContent!==title)$('now').textContent=title;
}

