function eqRing(x,y,r,color,amount=1){
  group(x,y,1,0,()=>{
    C.lineCap='round';
    for(let j=0;j<144;j++){
      const q=j*TAU/144;
      const energy=a.levels[round(17.5+17.5*cos(q*4+t*.44))];
      const v=2+energy**1.62*(8+23*a.beat+7*a.bar)*(j%2?.56:1);
      line(sin(q)*r,cos(q)*r,sin(q)*(r+v),cos(q)*(r+v),j%4===0?2.6:1.6,color+(j%3?'8c':'e0'));
    }
    arc(0,0,r-7,1.1,color+'69');
    const needle=TAU*t/30-PI*.5;
    arc(0,0,r-7,3.7,color,-PI*.5,needle);
    ball((r-7)*cos(needle),(r-7)*sin(needle),5,color);
  },amount);
}
function turnKnob(key,x,y,w,alpha,theta,roll=0,yaw=0){
  const dial=control('dial',key,x,y,w,alpha,roll,yaw);
  dial.inner.turn(theta);
  if(!dial._label){
    const el=dial.querySelector('.read');
    el.innerHTML='<small>VOLUME</small><span></span>';
    dial._label=el.lastElementChild;
  }
  dial._label.textContent=round(25+75*clamp(mod(theta+22.5,360)/292.5))+'%';
  return dial;
}
function switches(key,x,y,w,alpha,one,two,roll=0,yaw=0){
  const el=control('settings',key,x,y,w,alpha,roll,yaw);
  value(el,[done(one),done(two)]);
  [one,two].forEach((n,i)=>{
    const dt=t-at(n),k=out(-.05,.127,dt)+.14*recoil(n,12,32);
    const child=el.buttons[i].querySelector('b');
    child.style.transition='none';child.style.transform='translateX('+(k*5.98)+'cqw) scaleX('+(1+.173*fall(n))+')';
    child.parentNode.style.transition='none';
    flare(el,at(n),86,30+40*i,18,{'rose':'255,140,184','gold':'255,211,150','iris':'195,167,255','ice':'134,246,255'}[key],.324);
  });
  return el;
}
function brightness(key,x,y,w,alpha,v,roll=0,yaw=0){
  const el=control('light',key,x,y,w,alpha,roll,yaw);
  value(el,round(v*100));el.pool.setLight(42+v*58);
  el.ticks.forEach((e,j)=>{
    const band=a.levels[round(j*35/48)],off=abs(j-48*v);
    e.style.transition='none';
    e.style.height=(1.7+5*band+2.9*exp(-off*off/22))+'cqw';
    e.style.opacity=j<=v*48?1:.35;
  });
  return el;
}
function songPanel(key,motif,x,y,w,alpha,roll=0,yaw=0){
  const el=value(control('player',key,x,y,w,alpha,roll,yaw),motif);
  if(el.$('.song').textContent!=='PASSO FUNK'){
    el.duration=30;el.$('.song').textContent='PASSO FUNK';
    Object.assign(el.$('.song').style,{fontWeight:750,letterSpacing:'.035em',fontSize:'5.66cqw'});
    el.$('.total').textContent='0:30';el.btn.innerHTML=icon('pause');
  }
  el.updateTime(t);
  el.bars.forEach((bar,j)=>{
    const z=.31*track.bars[j]/255+.69*a.levels[j<36?35-j:min(35,j-36)]||.36;
    bar.style.transition='none';
    bar.style.height=(10+z*78)+'%';
  });
  const art=el.$('.art');
  for(const item of [art,el.$('.song')])for(const motion of item.getAnimations())motion.finish();
  art.style.transform='scale('+(1+.059*a.beat+.024*a.low+.037*a.bar)+') rotate('+(3.6*sin(t*2.4))+'deg)';
  el.art.style.opacity=1;
  return el;
}
function desk(){
  const intro=smooth(2.418,2.611),exit=smooth(4.535,4.904);
  const ang=seekKey([[2.6,0],[3.182,90,.31],[3.750,180,.32],[4.327,270,.33]]);
  const rot=ang+recoil(3.182)*8+recoil(3.75)*8+recoil(4.327)*9;
  const key=palettes[mod(round(ang/90),4)],tone=colorMap[key];
  const size=(V?545:540)*(1+.032*a.beat+.024*a.bar);
  const dx=V?X:426,dy=V?481:449;
  group(0,0,1,0,()=>{
    wash(dx,dy,680,tone.colors[1],.68);
    wash(W*.7,H*.85,759,tone.colors[1],.26);
    dust(tone.colors[3],125,1,.46);
    eqRing(dx,dy,size*.559,tone.accent);
    for(const moment of [2.613,3.182,3.75,4.327])ripple(moment,dx,dy,size*.82,tone.accent,.45,.51);
  },intro*(1-exit));
  const y2=dy-(V?718:60)*exit,x2=dx-(V?0:785)*exit;
  const knob=turnKnob(key,x2,y2,size*(1+.065*(1-intro)),(intro>0?1:0)*(1-exit),rot,-3*(1-intro)+17*exit,4*(1-intro));
  knob.style.clipPath=intro<1?'circle('+(intro*53)+'% at center)':'none';
  const level=seekKey([[2.6,.17],[3.182,.53,.31],[3.75,.72,.32],[4.053,.51,.23],[4.327,1,.27]]);
  knob._label.textContent=round(level*100)+'%';
  const entry=1-out(2.306,2.614),cardX=V?X:1144;
  const cx=cardX+(V?480:699)*entry+751*exit;
  const width=(V?704:656)*(1+.018*hit([2.613,3.182]));
  const sy=(V?1019:343)+(V?342:144)*entry-100*exit;
  switches(key,cx,sy,width,(1-entry)*(1-exit),2.613,3.182,-2.8+entry*12+sin(t*3)*1.4,V?0:-6);
  const up=1-out(2.362,2.742);
  const light=brightness(key,cardX+823*exit+up*412,(V?1331:638)+up*379+53*exit,
    (V?704:656)*(1+.024*hit([3.75,4.327])),(1-up)*(1-exit),level,2.8-1.6*intro-4.5*exit,V?0:-5);
  flare(light,at(4.327),77,50,16,'255,238,213');
}

