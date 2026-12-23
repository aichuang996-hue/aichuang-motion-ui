// 滑块使用原始的物理模型，以原声中实测的触碰时刻对齐相位。
const cut=surface(film.width,film.height),screenClips=[];
function slidePerformance(i,canvas,time,options){
  const a=pulse.at(1,time),tap=pulse.hits(time,pulse.touch[i],.177,.023);
  window.musicLens=1+.010*a.beat+.006*a.bar+.006*(a.low-.38)+.014*tap;
  window.musicAir=.8+.5*a.air+.12*a.edge;
  try{return kit(i).demo(canvas,pulse.phases[i](time),options)}
  finally{window.musicLens=1;window.musicAir=1}
}
function tile(i){
  if(screenClips[i])return screenClips[i];
  const hd=film.width>2000;
  const card=surface(hd?880:584,hd?495:438),v=[.63,.78,.49,.89,.75,.71,.18,.75,[.24,.73],.83];
  kit(i).draw(card,v[i],{labels:false});
  return screenClips[i]=card;
}
function roundedInk(c,x,y,w,h,r,color){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
function captionInk(c,txt,x,y,size,weight=640,color='#0f1935',align='center'){
  c.textBaseline='middle';c.textAlign=align;
  c.font=weight+' '+size+'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';c.fillStyle=color;c.fillText(txt,x,y);
}
function outroBackdrop(c,w,h,a){
  const wash=c.createLinearGradient(0,0,w,h);
  wash.addColorStop(0,'#e9f3ff');wash.addColorStop(.492,'#fafaff');wash.addColorStop(1,'#faeafa');
  c.fillStyle=wash;c.fillRect(0,0,w,h);
  haze(c,w*.13,h*.9,w*.46,'#abbfff',.24+.07*a.low);
  haze(c,w*.85,h*.11,w*.51,'#ffcda1',.21+.08*a.air);
}
function carousel(c,w,h,a){
  const x0=w*.5,margin=w>1500?248:101,space=24,cw=(w-margin*2-space)/2,ch=154;
  const lift=between(20.972,21.21);
  const entry=between(19.631,19.935);
  c.save();c.translate(0,-55*lift+24*(1-entry));c.globalAlpha=clamp((1-lift)*entry);
  captionInk(c,'10 种滑块 UI',x0,97,56,700);
  for(let i=0;i<10;i++){
    const card=tile(i),row=i>>1,stage=between(19.63+row*.039,19.91+row*.039);
    const x=margin+(i%2)*(cw+space),y=168+row*(ch+14)+34*(1-stage);
    const active=pulse.hit(t,19.712+i*.11719,.27,.075);
    c.save();c.globalAlpha*=stage;c.translate(x+cw/2,y+ch/2);c.scale(1+.026*active,1+.026*active);c.translate(-cw/2,-ch/2);
    c.shadowBlur=12;c.shadowColor='#1d205517';c.shadowOffsetY=5;
    roundedInk(c,0,0,cw,ch,27,'#fafafa');c.shadowBlur=c.shadowOffsetY=0;c.shadowColor='transparent';
    c.save();c.clip();
    const cr=card.width/card.height;const dw=cw*.65,dh=dw/cr,dx=cw*.352,dy=ch/2-dh*(i===0?.498:i===5?.466:i===2?.465:.499);
    c.drawImage(card,0,0,4,card.height,0,dy,dx+6,dh);
    c.drawImage(card,dx,dy,dw,dh);
    c.restore();
    const dark=[2,4,6,8].includes(i);
    captionInk(c,two(i+1),31,49,24,650,dark?'#cdd5f1':'#555e76','left');
    captionInk(c,clips[i].name,31,99,32,670,dark?'#fbfcff':'#151a2e','left');
    if(active>.01){
      c.strokeStyle='rgba(66,128,255,'+active+')';c.lineWidth=5;
      c.beginPath();c.roundRect(1,1,cw-2,ch-2,27);c.stroke();
    }
    c.restore();
  }
  c.restore()
}
function finale(c,w,h,a){
  const enter=between(20.964,21.326),rise=1-enter,end=between(23.205,23.594);
  const center=w/2,railW=Math.min(w*.59,957),bh=92;
  c.save();c.globalAlpha=enter;
  c.translate(center,h*.5+rise*56);
  const scale=1-rise*.073+.012*a.beat+.006*a.bar;c.scale(scale,scale);
  // 十款回顾后，最后一个音浪沿原声旋律移动，在末拍落稳。
  const v=.23+.36*between(21.175,21.61)-.296*between(21.665,22.061)+.528*between(22.088,22.553)-.577*between(22.578,23.037)+.254*between(23.065,23.405);
  const x=-railW*.5,y=-182;
  c.save();
  c.shadowColor='#4456af2c';c.shadowBlur=42;c.shadowOffsetY=15;roundedInk(c,x-3,y-bh/2-3,railW+6,bh+6,bh/2+3,'#ffffff');
  c.shadowColor='transparent';c.shadowOffsetY=0;
  roundedInk(c,x,y-bh/2,railW,bh,bh/2,'#d7e3f5');
  c.save();c.clip();
  const g=c.createLinearGradient(x,0,x+railW,0);
  g.addColorStop(0,'#159aff');g.addColorStop(.52,'#665eff');g.addColorStop(1,'#ed57b8');
  c.fillStyle=g;c.fillRect(x,y-55,railW*v,110);
  for(let i=0;i<57;i++){
    const q=(i+.95)/58.9,idx=Math.max(0,a.j-((i*3)%43)),energy=a.map.bands[i%4][idx]/255;
    const sig=energy*(.45+.55*Math.cos(i*1.77+4*t)**2)*(.84+.35*a.beat);
    const len=7+(1-end)*Math.min(61,sig*(q<v?69:29));
    roundedInk(c,x+q*railW-3,y-len/2,6,len,3,q<v?'#f8ffff':'#8197c484');
  }
  c.restore();
  const handle=x+v*railW,rr=65+4*a.beat;
  c.shadowColor='#20388a36';c.shadowBlur=24;c.shadowOffsetY=10;
  roundedInk(c,handle-rr,y-rr,2*rr,2*rr,rr,'#fff');c.shadowColor='transparent';
  for(let i=-2;i<=2;i++){
    const len=17+(2-Math.abs(i))*12+13*(1-end)*a.edge;
    roundedInk(c,handle+i*11-3,y-len*.5,6,len,3,'#426cff');
  }
  c.restore();
  c.save();
  c.translate(-132,38);c.rotate(enter*.35+.026*a.tail);
  const s=2.86+.126*a.beat;c.scale(s,s);
  c.strokeStyle='#ec428f';c.lineWidth=1.42;
  for(let j=0;j<15;j++){
    c.beginPath();c.ellipse(0,-6.9,7.65,12.85,0,0,TAU);c.stroke();c.rotate(TAU/15)
  }
  c.restore();
  captionInk(c,'AI闯',73,45,118,720,'#111727');
  captionInk(c,'滑块 UI',0,180,38,590,'#525f7f');
  c.restore();
}
function outro(canvas){
  const c=canvas.getContext('2d'),s=canvas.height/1080,w=canvas.width/s,h=1080;
  const a=pulse.at(1,t);
  c.save();c.setTransform(s,0,0,s,0,0);outroBackdrop(c,w,h,a);
  if(t<21.211)carousel(c,w,h,a);
  if(t>20.964)finale(c,w,h,a);
  c.restore();
}
// 圆形转场扫过角标时，两种字色按同一个椭圆裁切，逐像素跟随底色。
let cornerCut;
function colorAtWipe(mark,theme){
  let cover=mark._edge;
  if(!cornerCut){if(cover)cover.style.display='none';return}
  mark.classList.toggle(theme,cornerCut.outside);
  if(!cover){
    cover=mark._edge=document.createElement('div');
    cover.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:'+(mark.id?14:8);
    cover.setAttribute('aria-hidden','true');
    const top=mark.cloneNode(true);
    if(mark.id)top.id='innerMark';
    cover.appendChild(top);mark.parentNode.appendChild(cover)
  }
  cover.firstElementChild.classList.toggle(theme,cornerCut.inside);
  cover.style.clipPath=cornerCut.path;cover.style.display='block'
}
function drawSlides(){
  cornerCut=null;
  let i=pulse.borders.findIndex(b=>b>t)-1;
  if(i<0)i=10;
  shot=Math.min(9,i);
  const prev=pulse.borders[i],next=pulse.borders[i+1];
  const cross=i>0&&t<prev+.132?i:i<10&&t>=next-.116?i+1:0;
  function paint(k,to){
    if(k===10){outro(to);return 1}
    return slidePerformance(k,to,t)
  }
  let val;
  if(cross){
    const old=paint(cross-1,film),fresh=paint(cross,cut);
    const q=between(pulse.borders[cross]-.116,pulse.borders[cross]+.132);
    const width=film.width,height=film.height,pen=film.getContext('2d');
    pen.save();
    const offset=(cross%2===0?.22:-.22)*width;
    const cx=width*.50+offset*(1-q);
    const r=q*Math.hypot(width,height)*.53;
    pen.beginPath();pen.ellipse(cx,height*.49,r*(1+.8*(1-q)),r,0,0,TAU);
    pen.save();pen.clip();pen.drawImage(cut,0,0);pen.restore();
    pen.lineWidth=height*.004;pen.strokeStyle='rgba(237,246,255,'+(.68*Math.sin(Math.PI*q))+')';
    pen.stroke();pen.restore();
    const outside=reelMark.onLight(cross,old),inside=reelMark.onLight(cross+1,fresh);
    reelMark.tone(cross,old);
    if(outside!==inside){
      cornerCut={outside,inside,path:'ellipse('+(100*r*(1+.8*(1-q))/width)+'% '+(100*r/height)+'% at '+(100*cx/width)+'% 49%)'};
    }
    val=i===cross?fresh:old;
  }else{val=paint(i,film);reelMark.tone(i+1,val)}
  colorAtWipe(reelMark.node,'onPaper');
  const title='滑块 UI　/　'+(i>=10?(t<21.115?'十款回顾':'音浪收尾'):two(i+1)+' '+clips[i].name);
  if($('now').textContent!==title)$('now').textContent=title;
  return i===10?1:val
}

