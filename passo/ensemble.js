// 日出滚轮、图案选择和最后的控件组。
function alarmPanel(x,y,w,alpha,angle=0,yaw=0){
  const el=control('alarm','gold',x,y,w,alpha,angle,yaw);
  const m=seekKey([[21.569,17],[21.874,20,.268],[22.145,24,.27],[22.447,28,.29],[22.736,30,.25]]);
  el.inner.set(7,m+.29*recoil(22.736,12,27));
  el.inner.draw('gold',t*.79+.04*a.tail);
  el.style.filter='none';
  flare(el,at(22.736),67,43,22,'255,220,170',.32);
}
let silkTile;
function graphic(key,index,x,y,width,alpha){
  if(!silkTile)silkTile=surface(1344,1120);
  const pen=silkTile.getContext('2d');pen.clearRect(0,0,1344,1120);
  Afterglow.silk(pen,505,colorMap[key].colors,index,.53*t+.062*a.tail,.89);
  group(x,y,1,.042*sin(t*3.83),()=>{
    C.drawImage(silkTile,-width/2,-width/2.4,width,width/1.2);
  },alpha);
}
function ensemble(){
  const full=smooth(23.346,23.851),spread=smooth(25.724,26.155);
  const finish=smooth(28.072,28.443),tick=hit([21.569,21.874,22.145,22.447,22.736],.265);
  const start=out(21.46,21.796);
  const cue1=24.998,cue2=25.436;
  const index=done(28.443)?2:done(cue2)?3:done(cue1)?1:0;
  const key=['iris','ice','ice','gold'][index];
  const tone=colorMap[key];
  ground(['#020712','#0c2856','#1f1146'],.64);
  wash(X*.42,Y*.865,708,'#a22b22',.4*(1-full)+.13*spread);
  matrix('#66ccf8',.95);dust('#72ccff',127,.8,.72);
  if(full<1){
    const w=(V?516:580)*(.68+.32*start+.036*tick);
    const x=(V?X:432)-(V?0:775)*full;
    const y=(V?453:443)-(V?840:147)*full+(1-start)*82;
    for(const q of [21.569,22.736])ripple(q,x,y,519,'#ffb564',.64,.44);
    alarmPanel(x,y,w,1-full,-4.9+2.2*sin(t*2.05)+8.4*full,V?0:5);
    const enter=out(21.546,21.93);
    const xR=(V?X:1164)+(V?0:516)*(1-enter)+(V?441:684)*full;
    const yR=(V?1020:384)+(V?298:112)*(1-enter)+full*(V?711:0);
    const ww=(V?514:493)*(1+.018*tick+.023*a.beat);
    localClock(xR,yR,ww,enter*(1-full),3.2-1.96*enter+sin(t*3.8),V?0:-6);
    const selector=value(control('places','iris',xR,yR+(V?364:333),ww,enter*(1-full),1.13,-3),'New Zealand');
    flare(selector,at(23.313),89,50,19,'198,162,255');
  }
  if(t<23.387)return;
  const pick=out(23.437,23.851);
  const mx=X,my=mix(V?652:353,V?687:342,spread)-(V?53:65)*finish;
  const punch=hit([23.851,cue1,cue2,26.155,28.443],.273);
  const rat=(1+.044*punch+.024*a.low);
  const radius=mix(V?305:248,V?201:185,spread)-(V?12:27)*finish;
  const size=radius*2.42*rat;
  const rY=my+475*(1-pick);
  optical(mx,rY,radius,tone.accent,pick);
  if(full>.1)for(const n of [23.851,cue1,cue2,26.155,28.443]){
    ripple(n,mx,rY,radius*1.79,tone.colors[3],.438,.67);
    spray(n,mx,rY,radius*1.7,[tone.colors[3],tone.colors[4],tone.colors[2]],.538,69,.86);
  }
  graphic(key,index,mx,rY,size,pick);
  const fy=mix(V?1143:748,V?1021:667,spread)-(V?81:112)*finish+376*(1-pick);
  const fw=mix(V?641:588,V?547:431,spread)*(1+.019*punch);
  const forms=value(control('forms',key,mx,fy,fw,pick),['flower','orbit','water','butterfly'][index]);
  for(const [moment,rx] of [[23.851,16],[cue1,39],[cue2,84],[28.443,61]])flare(forms,at(moment),rx,50,21,'223,244,255',.29);
  if(spread<=0)return;
  const k=spread,s=1-spread;
  const spin=seekKey([[25.86,0],[26.759,90,.316],[27.313,180,.30],[27.883,270,.27],[28.443,180,.34]]);
  const keys=palettes[mod(round(spin/90),4)];
  const dx=(V?237:313)-(V?355:505)*s,dy=(V?275:353)-s*(V?0:118);
  const scale=1+.022*a.beat+.012*a.low+.024*a.bar;
  const dw=(V?243:344)*scale;
  eqRing(dx,dy,dw*.54,colorMap[keys].accent,k*.72);
  const knob=turnKnob(keys,dx,dy,dw,k,spin+7*recoil(26.759),-5+2*spread,3.4);
  const x2=(V?653:1280)+s*(V?355:567);
  alarmPanel(x2,V?275:348,(V?251:332)*scale,k,3.1,-4);
  const val=seekKey([[25.98,.18],[26.759,.64,.3],[27.014,.94,.24],[27.587,.41,.35],[27.883,.86,.27],[28.443,.72,.4],[29.036,.88,.43],[29.598,.64,.44]]);
  const bx=(V?X:314)-s*647,by=(V?1219:682)+s*177-finish*(V?132:13);
  brightness('ice',bx,by,(V?588:399)*scale,k,val,-2,3);
  knob._label.textContent=round(val*100)+'%';
  const sx=(V?335:1277)+s*(V?-570:692),sy=(V?1420:684)+s*203-finish*(V?144:13);
  switches('rose',sx,sy,(V?449:400)*scale,k,26.443,27.313,V?1.5:2,-3);
  const hx=V?715+282*s:X,hy=(V?1420:803)+s*(V?80:322)-finish*(V?144:0);
  if(V||finish<.998){
    const h=value(control('heart','rose',hx,hy,(V?142:109)*(1+.19*recoil(27.883)+.08*a.beat),k*(V?1:1-finish),6),done(27.883));
    h.shadowRoot.querySelector('.love svg').style.transition='none';
    spray(27.883,hx,hy,V?145:116,pink,.373,28);
    ripple(27.883,hx,hy,V?165:113,'#ff83ad',.48);
  }
  if(finish>0){
    const v=seekKey([[28.062,.21],[28.443,.64,.33],[29.036,.88,.43],[29.598,.64,.44]]);
    const zoom=(V?1.48:1.34)*(.84+.16*finish+.023*a.beat);
    const y=(V?1495:788)+(1-finish)*227;
    group(X,y,zoom,0,()=>kit(0).musicDraw(C,v,{time:t,value:v,down:true,hit:a.beat,velocity:0,spectrum:a.levels,strength:a.beat}),finish);
    for(const n of [28.443,29.036,29.598])ripple(n,X+(v-.5)*278*zoom,y,76,'#b4e7ff',.318);
  }
  if(t<26.837)spray(26.155,X,Y,V?733:838,['#9cebee','#a1c8ff','#bbcdfc'],.66,133,V?1:.7);
}
