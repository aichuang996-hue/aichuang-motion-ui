// 复用交互页真正的滑杆绘制函数，向物理模型写入每一帧的位置、速度、触点和冲击量。
const controls=[
 {id:0,label:'音浪滑块',tone:'#90daff',span:278,
  keys:[[4.904,.18],[5.210,.55,.28],[5.472,.88,.26],[6.051,.27,.43],[6.643,.96,.48],[7.196,0,.50]]},
 {id:4,label:'磁吸档位',tone:'#75f0ee',span:310,
  keys:[[7.196,0],[7.493,.25,.18],[7.778,.50,.18],[8.209,.75,.164],[8.344,1,.123],[8.631,.75,.17],[8.920,.5,.16]]},
 {id:2,label:'玻璃刻度',tone:'#bbaaFF',span:330,
  keys:[[9.493,.5],[9.779,.29,.25],[10.065,.08,.282],[10.359,.52,.293],[10.624,.94,.257],[10.924,.68,.298],[11.219,.38,.283],[11.784,.125,.39]]},
 {id:7,label:'积木撞击',tone:'#5bffe1',span:244,
  keys:[[11.784,.125],[12.072,.5,.2],[12.348,.875,.216],[12.637,.5,.207],[12.934,.25,.18],[13.227,.625,.201],[13.513,.875,.202],[13.775,.625,.189],[14.073,1,.173]]}
];
function sliderPocket(o){
  const times=o.keys.map(v=>v[0]),v=seekKey(o.keys);
  const ago=dtOf(times);
  const velocity=(seekKey(o.keys,t+.012)-seekKey(o.keys,t-.012))/.024;
  const click=hit(times,.192,.027),age=Number.isFinite(ago)?ago:2;
  const swing=exp(-10*age)*sin(age*32);
  const q={live:true,value:v,time:t,hit:click,age,velocity,down:true,spring:swing,slot:round(v*(o.id===7?8:4)),strength:a.beat,spectrum:a.levels};
  return {times,v,click,age,swing,q};
}
function waveThreads(y,v,amt){
  C.save();C.globalCompositeOperation='lighter';C.lineCap='round';
  for(let k=0;k<3;k++){
    const tone=['#395bff','#9640d9','#13abef'][k];
    const phi=t*3.4+.68*k;
    const A=(V?286:171)*(.75+.41*a.low+.14*a.beat);
    const arr=[];
    for(let n=0;n<=144;n++){
      const u=n/144,p=.82*cos(u*6.2+phi)+.18*sin(u*15.8-phi);
      const bend=(.46+.49*sin(u*TAU*1.8+phi*.87))*(.38+.51*a.body+.16*a.beat);
      const focus=.76*exp(-((u-v)**2)*19);
      arr.push([u*W,p*A*(1+.41*focus)+(k-1)*A*.32,(4+48*bend)*(1+focus)]);
    }
    function thread(j,w,alpha){
      C.globalAlpha=amt*alpha;C.strokeStyle=tone;C.lineWidth=w;C.beginPath();
      for(const [x,y0,h] of arr)C.lineTo(x,y+y0+h*j/13);
      C.stroke();
    }
    thread(0,82,.041);thread(0,27,.057);
    for(let j=-13;j<=13;j++)thread(j,j===0?2:1,j===0?.43:.235-.112*abs(j)/13);
  }C.restore();
}
function snapTorus(x,y,k,v,tone){
  C.save();C.globalCompositeOperation='lighter';
  const travel=t-7.196;
  for(let j=0;j<38;j++){
    const z=fract(j/38+.34*travel+.27*v);
    const r=130+z**1.6*(V?843:912);
    const peak=sin(PI*z);
    C.globalAlpha=peak*(.13+.16*z+.08*a.beat);
    C.lineWidth=j%8?1.1:3.7;C.strokeStyle=tone;
    C.beginPath();
    C.ellipse(x+(v-.5)*430*z,y+sin(z*TAU+t*.96)*r*.06,r*(V?.69:1.17),r*(V?1.15:.82),-PI/13+.22*cos(z*3.5+t),0,TAU);C.stroke();
  }
  C.restore();
  for(let j=0;j<5;j++){
    const dx=x+(j/4-.5)*310*k;
    const energy=a.levels[3+6*j];
    wash(dx,y,k*(47+energy*11),tone,.18+(.35*(1-clamp(abs(j/4-v)*4)))*(1+.7*a.beat),1.12);
  }
}
function lensField(y,v){
  const x=X+(v-.5)*(V?624:1056);
  const amt=.17+.19*a.bar;
  wash(x,y,431,'#d94acb',amt);
  const g=gradient(0,0,W,0,['#3e6cfa','#a458fd','#ff4fa6','#f89268']);
  C.save();
  for(let j=0;j<99;j++){
    const k=j/98,dx=W*k,e=a.levels[round(35*abs(2*k-1))];
    const scale=.33+.71*(1-exp(-((dx-x)**2)/105000));
    const size=(V?220:132)*e*scale;
    C.globalAlpha=.13+.17*(1-scale);
    line(dx,y-size,dx,y+size,V?3.8:5.1,g);
  }
  C.restore();
}
function blockField(y,click,swing){
  ground(['#01070e','#04383e','#082445'],.63);
  const color=done(14.073)?'#42ffd9':'#4fa9ff';
  const dx=click*.32+.14;
  wash(X,y,W*.44,color,.172+click*.123,.58);
  for(let j=0;j<32;j++){
    const u=fract(rnd(j*2.5)+.08*t);
    const x=u*W,py=(.19+.62*rnd(17*j+2))*H;
    const r=5+29*rnd(j+61);
    group(x,py,r,sin(j+t*.82)*.9+swing*.27,()=>{
      C.lineWidth=.055;C.strokeStyle=color;C.strokeRect(-.47,-.47,.94,.94);
      C.fillStyle=color+'49';C.fillRect(-.32,-.32,.64,.64);
    },dx*(.62+.19*sin(t*2+j)));
  }
}
function railGuide(y,x,k,o,v,pulse){
  const color=o.tone;
  const len=o.span*k*.5;
  const head=x+(v-.5)*o.span*k;
  const sy=V?464:(o.id===2?134:153);
  const ey=V?1156:693;
  const focus=(u)=>exp(-1*((u-v)*15)**2);
  for(const py of [sy,ey]){
    const dir=py===sy?-1:1;
    for(let i=0;i<=80;i++){
      const u=i/80,xx=x-len+2*u*len;
      const bright=focus(u);
      const w=i%10===0?18:i%5===0?11:5;
      line(xx,py,xx,py+dir*(w+bright*(8+13*pulse)),i%10?1.13:2.21,color+(bright>.37?'bc':'55'));
    }
    line(x-len,py,x+len,py,1,color+'45');
    const active=gradient(x-len,0,max(.5,v*len*2),0,[color+'10',color+'c9']);
    line(x-len,py,head,py,1.68,active);
    const yt=py-dir*9;
    C.beginPath();C.moveTo(head,yt-dir*9);C.lineTo(head-7,yt);C.lineTo(head+7,yt);C.closePath();
    C.fillStyle=color;C.fill();
    wash(head,py,51,color,.45+.22*pulse,.66);
  }
  C.save();
  const g=gradient(0,sy+27,0,ey-sy-54,[color+'00',color+'92',color+'11']);
  line(head,sy+25,head,ey-25,1.4,g);
  C.restore();
}
function caption(o,j,y,xOffset,k,amount){
  const below=V?H*.813:784;
  group(X+xOffset,below,k,0,()=>{
    print(o.label,0,0,V?40:34,660,'#e7f8ff','center','"Microsoft YaHei",sans-serif',4);
    for(const sign of [-1,1]){
      const center=V?144:128;
      line(sign*center,0,sign*(center+67),0,1.4,o.tone+'70');
      ball(sign*center,0,3.2,o.tone);
      for(let i=0;i<3;i++){
        const xx=sign*(center+75+i*8);
        line(xx-2,4.5,xx+2,-4.5,2.3,o.tone);
      }
    }
  },amount);
}
function sliders(){
  const j=done(11.784)?3:done(9.493)?2:done(7.196)?1:0;
  const o=controls[j],{v,click,q,swing,times}=sliderPocket(o);
  const start=[4.904,7.196,9.493,11.784][j];
  const enter=j===0?smooth(4.56,4.904):1;
  const snap=fall(start,.35,.004);
  const leave=smooth(14.429,14.65);
  const k=(V?[2.33,2.24,1.94,2.42]:[3.53,3.28,2.89,3.4])[j]*(.985+.029*click+.021*a.low+.015*swing+.039*snap);
  const y=Y+(V?[49,-12,32,-13]:[63,-11,22,0])[j]+(1-enter)*241;
  const x=X+(1-enter)*(V?0:-290)+swing*(j===3?19:6);
  C.save();C.globalAlpha=enter;
  if(j===0){
    ground(['#070712','#182b76','#431473'],.61);
    waveThreads(y,v,enter*.85);
  }else if(j===1){
    ground(['#040b10','#054f63','#0d3760'],.54);
    snapTorus(x,y,k,v,'#17758b');
  }else if(j===2){
    ground(['#070911','#472046','#26185c'],.64);
    lensField(y,v);
  }else blockField(y,click,swing);
  matrix(o.tone,enter*.58);
  dust(j===0?'#95c4ff':o.tone,115,.87,.64);
  const knobX=x+(v-.5)*o.span*k;
  wash(knobX,y,242,o.tone,.14+click*.24);
  group(0,0,1,0,()=>railGuide(y,x,k,o,v,click),enter*(1-leave));
  const scale=(1+.036*snap)*(1-leave*.96);
  group(x,y,1-leave*.97,(j===3?.021*swing:0)-.034*snap,()=>{
    group(0,0,k*(.77+.23*enter),0,()=>kit(o.id).musicDraw(C,v,q));
  },1-leave);
  if(j!==3){
    for(const [when,v0] of o.keys)ripple(when,x+(v0-.5)*o.span*k,y,(j===2?73:49)*k,o.tone,.336,.81);
  }else{
    spray(14.073,knobX,y,V?253:319,['#56eecf','#51ceed','#f2fffc'],.515,50,1.04);
    const d=1-smooth(14.429,14.65);
    if(d<1){
      C.fillStyle='#09060c';C.beginPath();C.rect(0,0,W,H);C.moveTo(X+942*d,Y);C.arc(X,Y,942*d,0,TAU,true);C.fill('evenodd');
    }
  }
  caption(o,j,y,0,scale,enter*(1-leave));
  C.restore();
}
