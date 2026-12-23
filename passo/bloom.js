// 双击收放、视差山谷、蝶翼与晨昏调光。
const pink=['#ff4f81','#ff96be','#ffba85','#ffe6ef'];
function heartScene(){
  const start=out(14.645,14.927),lift=smooth(16.53,16.958),crash=hit([15.839,16.253],.342,.039);
  const expand=out(16.75,17.064);
  const b=at(15.839),hot=done(15.839);
  const r=(V?278:250)*(.35+.65*start+.039*sin(8*t)-.14*crash+.21*recoil(15.839)+.21*recoil(16.253))*(1-.86*lift);
  const dy=22*(1-start)-10*sin((t-14.65)*3.4);
  C.fillStyle='#09060c';C.fillRect(0,0,W,H);
  wash(X,Y,r*2.88,'#890836',.33+.47*crash+.17*smooth(15.84,16.7));
  dust('#ffbdcf',115,.86,.58*start);
  group(X,Y+dy,1,0,()=>{
    const radius=188+32*sin(t*3.35)+92*crash;
    for(let i=0;i<3;i++){
      const rot=(i-1)*.166+.41*t-.9;
      group(0,0,1,rot,()=>{
        const w=radius+81+i*63,h=(radius+i*32)*.784;
        C.beginPath();C.ellipse(0,0,w,h,0,0,TAU);C.lineWidth=1;
        C.strokeStyle=i===1?'#ffa7bd70':'#f265974d';C.stroke();
        const angle=t*(1.23+i*.59)+i*2.94;
        const x=cos(angle)*w,y=sin(angle)*h;
        wash(x,y,23,'#ff6294',.82);star(x,y,6+8*a.tail,'#ffe2de',-rot);
      });
    }
    C.globalCompositeOperation='lighter';
    const gather=smooth(14.764,15.827),shape=1-smooth(16.17,16.68);
    for(let j=0;j<376;j++){
      const angle=j/376*TAU,noise=rnd(j+48),fade=1-smooth(16.65,16.966);
      const size=20+crash*3.3;
      const hx=size*16*sin(angle)**3,hy=-size*(13*cos(angle)-5*cos(angle*2)-2*cos(angle*3)-cos(angle*4));
      const dist=(V?437:584)*(.82+.6*noise);
      const x=mix(dist*cos(angle+t*1.31),hx,shape*gather)+(noise-.5)*15;
      const y=mix(dist*sin(angle+t*1.31),hy,shape*gather)+sin(j*53+t*3)*8;
      C.globalAlpha=(.22+.7*noise)*max(.1,gather)*fade;
      ball(x,y,.72+1.7*noise,pink[j%4]);
    }
  },start*(1-expand));
  for(const n of [15.839,16.253]){
    ripple(n,X,Y,592,'#ff94bb',.74);
    ripple(n+.056,X,Y,484,'#ffcdce',.66,.62);
    spray(n,X,Y,465,pink,.64,92,1);
  }
  if(!done(16.977)){
    const btn=value(control('heart','rose',X,Y+dy,r,start*(1-expand),-5.3*sin((t-14.65)*4),0),hot);
    const v=btn.shadowRoot.querySelector('.love svg');
    v.style.transition='none';v.style.transform='scale('+(1.09+.19*recoil(15.839)+.27*recoil(16.253))+')';
    flare(btn,b,50,50,69,'255,175,210',.28);
    flare(btn,at(16.253),50,50,69,'255,160,198',.28);
  }
  if(expand>0){
    wash(X,Y,790*expand,'#9c26cc',.91*expand);
    wash(X,Y,233*expand,'#ffab80',.87*expand);
    group(X,Y,1,.08,()=>wash(0,0,710*expand,'#ffdcac',expand,.037));
  }
}
function blendColor(c0,c1,q){
  const rgb=[1,3,5].map(j=>round(mix(parseInt(c0.slice(j,j+2),16),parseInt(c1.slice(j,j+2),16),q)).toString(16).padStart(2,'0'));
  return '#'+rgb.join('');
}
function skyworld(light,advance){
  const p=smooth(.12,.92,light);
  const tone=(a,b)=>blendColor(a,b,p);
  const high=tone('#0c0822','#391329'),mid=tone('#3c1980','#d45439'),horizon=tone('#aa62ff','#ffd499');
  const sun=tone('#e3edff','#fff4be');
  C.fillStyle=gradient(0,0,0,H*.79,[high,mid,horizon]);C.fillRect(0,0,W,H);
  const sx=mix(W*.234,W*.771,advance),sy=H*(.225+(V?.05:0)-.046*sin(PI*advance)+.049*advance);
  const r=(V?79:67)*(1+.031*a.beat);
  C.save();C.globalCompositeOperation='lighter';
  wash(sx,sy,531,tone('#6022bb','#c35822'),.70+.095*a.beat);
  wash(sx,sy,235,tone('#6065ff','#fca442'),.66);
  C.restore();
  dust(sun,277,1,.93-.61*p);
  const phase=advance*2.12;
  group(sx,sy,1,-.23,()=>{
    for(let j=0;j<3;j++)arc(0,0,r*(1.31+j*.43)+a.beat*(5+j*6),1.08,sun+(j===0?'5a':'36'));
    for(let i=0;i<32;i++){
      const mat=i*TAU/32+phase,len=r*(1.45+(i%2?.13:.46)*p);
      line(cos(mat)*r*1.36,sin(mat)*r*1.36,cos(mat)*len,sin(mat)*len,1.5,sun+'88');
    }
    C.save();C.beginPath();C.arc(0,0,r,0,TAU);
    C.clip();
    C.beginPath();C.rect(-r-2,-r-2,r*2+4,r*2+4);
    C.moveTo(r*(.48+1.76*p)+r*.89,-r*.36);C.arc(r*(.48+1.76*p),-r*.36,r*.89,0,TAU,true);
    C.fillStyle=sun;C.fill('evenodd');C.restore();
    star(r*.77,-r*.67,10+a.beat*7,sun,.27);
  });
  const ridgeTop=tone('#b797ff','#ffe6a9');
  const layers=7;
  for(let j=0;j<layers;j++){
    const bias=.444+j*.084,phase=(t-16.97)*(.165+.079*j)+j*3.91;
    const hi=tone(['#9753f3','#763de0','#5223ad','#46188e','#300e62','#230b4a','#0e092d'][j],
      ['#ffb85d','#ff8850','#f05730','#aa3933','#772136','#4d1323','#270e21'][j]);
    const lo=tone('#0b0523','#260e1a');
    const path=new Path2D();
    for(let i=-2;i<=225;i++){
      const f=i/220,l=f*8.41+phase;
      const q=.053*sin(l)+.026*cos(f*21-phase*1.18)+.013*sin(f*44+phase*1.52)+.006*sin(f*83+.53*j+phase);
      const y=(bias+q*(V?.69:1)*(1+.19*a.low)+.01*sin(phase+t)*a.body)*H;
      path.lineTo(f*W,y);
    }
    const area=new Path2D(path);area.lineTo(W+8,H+103);area.lineTo(-12,H+100);area.closePath();
    C.fillStyle=gradient(0,(bias-.054)*H,0,.203*H,[hi,lo]);C.fill(area);
    C.save();C.globalCompositeOperation='lighter';C.strokeStyle=ridgeTop;C.lineJoin='round';C.lineWidth=1.4;
    const opacity=C.globalAlpha;
    for(let k=0;k<17;k++){
      const f=k/17;
      C.globalAlpha=opacity*(k===0?.53:.208*(1-f)**2)*(.81+.29*a.air);
      C.stroke(path);C.translate(.94+1.13*sin(phase),4.9+(V?2.4:0)+k*.21);
      C.lineWidth=.81;
    }C.restore();
  }
}
function flightPath(s){
  const k=smooth(16.977,19.267,s),p=smooth(19.267,21.397,s);
  const r=.5+(.26-.078*Number(V))*sin(k*TAU+.09)*sin(PI*min(k*1.62,1))+.22*(k**2)+.23*p;
  const x=W*(r-.13*sin(p*TAU)-.09*p+.27*smooth(20.7,21.38,s));
  const y=H*(.522-.065*sin(k*PI)+.067*sin(k*TAU)-.204*k+.091*p-.073*sin(PI*p*2));
  return [x,y];
}
function valley(){
  if(!done(16.977)){heartScene();return}
  const open=out(16.977,17.26),dim=smooth(21.327,21.569);
  const slide=out(18.884,19.267),v=seekKey([[18.767,.1],[19.267,.1],[19.863,.385,.48],[20.430,.92,.567],[20.714,.82,.234],[21.009,.54,.293],[21.292,.77,.277],[21.569,.9,.264]]);
  skyworld(v,smooth(19.27,21.485));
  if(open<1){wash(X,Y,784,'#ee8698',.97*(1-open));wash(X,Y,290,'#ffdfaf',1-open)}
  const [x,y]=flightPath(t);
  const size=(.32+.57*open-.57*smooth(17.39,18.66)+.08*sin(5.1*t))*(1+.08*a.beat)*(1-.34*slide);
  const ap=(1-smooth(20.86,21.469));
  C.save();C.globalCompositeOperation='lighter';
  for(let j=0;j<134;j++){
    const q=j/134,seed=rnd(j);
    const delay=.78*q;
    const [px,py]=flightPath(max(16.977,t-delay));
    C.globalAlpha=(1-q)*ap*(.37+.62*seed);
    const dx=px+q*91*sin(t+37.96*j),dy=py+q*96*cos(j*36.34-t);
    if(j%9===0)star(dx,dy,3+8*seed,'#ffdaa4',t*.4);
    else ball(dx,dy,.9+3*seed,j%3?'#ffb56b':'#fff3cc');
  }
  C.restore();
  if(ap>.008)fly(100*x/W,100*y/H,size,ap,-9+15*sin((t-17)*2.8));
  if(t<19.5)for(const when of [16.977,17.28,17.566,17.842,18.134,18.428,18.722,18.987]){
    const [px,py]=flightPath(when);
    spray(when,px,py,when===16.977?476:122,['#ffcf72','#fff1c4','#ff9a5a'],when===16.977?.74:.39,when===16.977?121:18);
  }
  if(slide>0){
    const y0=(V?1012:611)+(1-slide)*314;
    const k=(V?2.25:3.2)*(.98+.025*a.beat+slide*.024);
    const spot=X+(v-.5)*248*k;
    const warm=v>.417;
    wash(spot,y0-29,319,warm?'#ffda77':'#9169ff',.73*slide);
    group(X,y0,k*(1-.25*dim),0,()=>{
      kit(6).musicDraw(C,v,{value:v,time:t,down:true,hit:a.beat,live:true});
      box(-33,-73,66,27,13.5,'#100f26bb');
      print(round(v*100)+'%',0,-58.6,16.2,650,'#fffcfb','center','"Segoe UI",Arial');
    },slide*(1-dim));
    for(const moment of [19.267,19.863,20.43,21.009])ripple(moment,spot,y0,154,warm?'#fff9d0':'#b1d9fe',.34,.83);
  }
  if(dim>0){C.fillStyle='rgba(16,5,15,'+(dim*.813)+')';C.fillRect(0,0,W,H)}
}

