// 日出滚轮、切歌和最后的控件组。
function alarmPanel(x,y,w,alpha,angle=0,yaw=0){
  const el=control('alarm','gold',x,y,w,alpha,angle,yaw);
  const m=seekKey([[21.569,17],[21.874,20,.268],[22.145,24,.27],[22.447,28,.29],[22.736,30,.25]]);
  el.inner.set(7,m+.29*recoil(22.736,12,27));
  el.inner.draw('gold',t*.79+.04*a.tail);
  el.style.filter='brightness('+(1+.114*hit([21.569,21.874,22.145,22.447,22.736]))+')';
  flare(el,at(22.736),67,43,22,'255,220,170',.32);
}
function trails(x,y,key,alpha){
  const tone=colorMap[key].colors;
  group(x,y,1,-.41,()=>{
    C.globalCompositeOperation='lighter';
    for(let j=0;j<5;j++){
      const s=TAU/5*j,angle=t*.43+s;
      const w=(V?644:766)*(1+.035*a.beat+.052*cos(s)),h=251+j*33;
      C.beginPath();C.ellipse(0,0,w,h,.076*j,0,TAU);
      C.lineWidth=1.25;C.strokeStyle=tone[2]+'7a';C.stroke();
      const px=w*cos(angle),py=h*sin(angle);
      group(0,0,1,.076*j,()=>{
        star(px,py,9+8*a.beat,tone[4],angle);
        wash(px,py,53,tone[3],.79);
      });
    }
  },alpha);
}
function ensemble(){
  const full=smooth(23.352,23.851),spread=smooth(25.78,26.155);
  const close=smooth(28.053,28.353),tick=hit([21.569,21.874,22.145,22.447,22.736],.265);
  const start=out(21.46,21.796);
  const cue1=24.998,cue2=25.436;
  const key=done(cue2)?'gold':done(cue1)?'ice':'rose';
  const motif=done(cue2)?'butterfly':done(cue1)?'orbit':'flower';
  const palette=colorMap[key];
  ground(['#08050d',palette.colors[1],'#5b1124'],.71);
  wash(X*.48,Y*1.07,738,'#a33816',.49*(1-full)+.26*spread);
  dust(palette.colors[3],206,1,.67);
  if(t>28.214){
    C.save();C.globalAlpha=smooth(28.214,28.441);
    ground(['#09050b','#940a3b','#5e151c'],.76);dust('#ffa37b',124,1,.66);
    album(true);
    C.restore();
  }
  const aX=V?X:432,aY=V?441:Y+2;
  if(full<1){
    const w=(V?518:580)*(.68+.32*start+.038*tick);
    const x=aX-(V?0:750)*full;
    const y=aY-(V?819:196)*full+(1-start)*82;
    for(const q of [21.569,22.736])ripple(q,x,y,519,'#ffb564',.64,.44);
    alarmPanel(x,y,w,1-full,-4.9+2.2*sin(t*2.05)+8.4*full,V?0:5);
  }
  if(full>0&&spread<1){
    const alpha=full*(1-spread);
    trails(X,Y,key,.71*alpha);
    wash(X,Y,V?464:651,palette.colors[2],.53*alpha);
    for(const n of [23.851,cue1,cue2]) {
      ripple(n,X,Y,749,palette.colors[3],.65,.49);
      spray(n,X,Y,V?567:688,[palette.colors[3],palette.colors[4],palette.colors[2]],.61,102,V?1.26:.8);
    }
  }
  const enter=out(21.617,22.13);
  const pX=mix(V?X:1160,X,full)+(V?0:312)*(1-enter);
  const pY=mix(V?1136:456,Y,full)+(V?360:177)*(1-enter)-spread*(V?52:0);
  const pWidth=mix(mix(V?534:500,V?693:598,full),V?478:427,spread);
  const jump=hit([23.851,cue1,cue2,26.155],.256);
  const punch=recoil(cue1)+recoil(cue2);
  const w=pWidth*(1+.019*a.low+.019*a.beat+.05*jump+.038*punch)*(1-.72*close);
  const yaw=(V?-2:-7)*(1-full)+hit([cue1,cue2],.25)*-7;
  const angle=4*(1-full)+sin(t*2.36)*1.41*(1-spread)+6*punch+15*close;
  const player=songPanel(key,motif,pX,pY,w,enter*(1-close),angle,yaw);
  for(const moment of [cue1,cue2])flare(player,at(moment),72,88,20,'255,219,186',.343);
  if(spread<=0)return;
  const k=spread*(1-close),s=1-spread;
  const spin=seekKey([[25.86,0],[26.759,90,.316],[27.313,180,.30],[27.883,270,.27]]);
  const keys=palettes[mod(round(spin/90),4)];
  const dx=(V?237:313)-(V?355:505)*s,dy=(V?289:353)-s*(V?0:118);
  const width=V?254:346;
  const scale=1+.022*a.beat+.012*a.low+.024*a.bar;
  const dx1=mix(X,dx,1-close*.5),dy1=mix(Y,dy,1-close*.5);
  const dw=width*scale*(1-.61*close);
  eqRing(dx1,dy1,dw*.54,colorMap[keys].accent,k*.72);
  turnKnob(keys,dx1,dy1,dw,k,spin+7*recoil(26.759),-5+2*spread,3.4);
  const x2=(V?653:1280)+s*(V?355:567);
  alarmPanel(mix(X,x2,1-close*.5),mix(Y,V?289:348,1-close*.5),(V?257:332)*scale*(1-.55*close),k,3.1,-4);
  const val=seekKey([[25.98,.18],[26.759,.64,.3],[27.014,.94,.24],[27.587,.41,.35],[27.883,.86,.27]]);
  const bx=(V?X:314)-s*647,by=(V?1164:686)+s*177;
  brightness('ice',mix(X,bx,1-close*.5),mix(Y,by,1-close*.5),(V?617:399)*(1-.62*close)*scale,k,val,-2,3);
  const sx=(V?335:1277)+s*(V?-570:692),sy=(V?1390:684)+s*203;
  switches('rose',mix(X,sx,1-close*.5),mix(Y,sy,1-close*.5),(V?465:400)*scale*(1-.55*close),k,26.443,27.313,V?1.5:2,-3);
  const hx=mix(X,V?715+282*s:X,1-close*.53),hy=mix(Y,(V?1390:798)+s*(V?80:322),1-close*.58);
  const h=value(control('heart','rose',hx,hy,(V?155:112)*(1+.19*recoil(27.883)+.08*a.beat),k,6),done(27.883));
  h.shadowRoot.querySelector('.love svg').style.transition='none';
  if(close<.95)spray(27.883,hx,hy,V?145:116,pink,.373,28);
  if(close<.95)ripple(27.883,hx,hy,V?165:113,'#ff83ad',.48);
  if(t<26.837)spray(26.155,X,Y,V?733:838,['#ffb566','#ff9ec8','#bbcdfc'],.66,133,V?1:.7);
}

