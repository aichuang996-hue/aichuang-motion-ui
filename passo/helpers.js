// 所有镜头取样来自整数帧。每个动作在指定落点到达，回弹从落点之后开始。
const V=H>W, X=W/2,Y=H/2, D=fx.width/W, PI=Math.PI;
const {sin,cos,pow,abs,min,max,sqrt,exp,round}=Math;
const C=ctx, marks=track.events.map(([i])=>i/60);
const at=s=>round(s*60)/60;
const u=(a,b,s=t)=>clamp((s-a)/(b-a));
const smooth=(a,b,s=t)=>ease(u(a,b,s));
const out=(a,b,s=t)=>1-(1-u(a,b,s))**3;
const done=(s)=>t>=at(s);
const fract=n=>n-Math.floor(n);
const rnd=j=>fract(Math.sin(743.03*j+4.38)*7543.215);
const fall=(when,len=.26,early=.024,s=t)=>{
  const d=s-at(when);
  return d<0?ease(1+d/early):max(0,1-d/len)**2.3;
};
const hit=(list,len=.25,rise=.026)=>list.reduce((a,n)=>max(a,fall(n,len,rise)),0);
const recoil=(a,decay=11,omega=33)=>t<at(a)?0:sin((t-at(a))*omega)*exp(-(t-at(a))*decay);
const dtOf=(seq,s=t)=>s-seq.map(x=>at(x)).filter(x=>x<=s).at(-1);
function seekKey(seq,s=t){
  let value=seq[0][1];
  for(let i=1;i<seq.length;i++){
    const [end,to,d]=seq[i],b=at(end),a=max(at(seq[i-1][0]),b-(d||9));
    if(s<a)break;
    if(s<b)return mix(value,to,ease((s-a)/(b-a)));
    value=to;
  }
  return value;
}
let a,frameIndex;
function audioState(i){
  const [sub,bass,lomid,mid,vocal,bell,top,air]=track.band.map(row=>row[i]/255);
  const beat=hit(marks,.25,.022);
  const onsets=marks.filter(e=>e<=t+.009);
  const edge=track.edge[i]/255;
  const tail=hit(marks,.49,.045);
  const levels=track.levels.map(row=>row[i]/255);
  return {sub,bass,low:sub*.67+bass*.33,body:lomid*.6+mid*.4,mid,vocal,bell,top,air,beat,edge,tail,levels,
    volume:track.volume[i]/255,delta:t-(onsets.at(-1)??-9),
    bar:hit([.316,2.613,4.904,7.196,9.493,11.784,14.073,14.65,15.839,16.253,16.977,19.267,21.569,23.851,24.998,25.436,26.155,28.443],.38,.045)};
}
function group(x,y,k,rot,draw,alpha=1){
  if(alpha<=.0001||k<=.0001)return;
  C.save();C.globalAlpha*=clamp(alpha);C.translate(x,y);
  if(rot)C.rotate(rot);
  if(k!==1)C.scale(k,k);
  draw();C.restore();
}
function gradient(x,y,w,h,colors){
  const g=C.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
  return g;
}
function line(x1,y1,x2,y2,w,color){
  C.beginPath();C.moveTo(x1,y1);C.lineTo(x2,y2);
  C.strokeStyle=color;C.lineWidth=w;C.stroke();
}
function arc(x,y,r,w,col,from=0,to=TAU){
  if(r<=0||w<=0)return;
  C.beginPath();C.arc(x,y,r,from,to);C.lineWidth=w;C.strokeStyle=col;C.stroke();
}
function ball(x,y,r,col){
  if(r<=0)return;
  C.beginPath();C.arc(x,y,r,0,TAU);C.fillStyle=col;C.fill();
}
function box(x,y,w,h,r,col){
  if(w<=0||h<=0)return;C.beginPath();C.roundRect(x,y,w,h,r);C.fillStyle=col;C.fill();
}
function print(str,x,y,size,weight,col,align='center',font='Arial, "Microsoft YaHei", sans-serif',spacing=0){
  C.save();C.font=weight+' '+size+'px '+font;C.textAlign=align;C.textBaseline='middle';
  C.fillStyle=col;C.letterSpacing=spacing+'px';C.fillText(str,x,y);C.restore();
}
function star(x,y,r,color,turn=0,width=.85){
  group(x,y,r,turn,()=>{
    C.scale(width,1);
    C.beginPath();C.moveTo(0,-1);
    for(let i=0;i<4;i++){
      C.bezierCurveTo(.057,-.25,.219,-.061,1,0);C.rotate(PI/2);
    }
    C.fillStyle=color;C.fill();
  });
}
function wash(x,y,r,col,amt=1,h=1){
  group(x,y,1,0,()=>{C.scale(1,h);haze(C,0,0,r,col,clamp(amt))});
}
function ground(palette,offset=.64){
  C.fillStyle=palette[0];C.fillRect(0,0,W,H);
  wash(W*offset,V?H*.36:H*.52,W*(V?.96:.63),palette[1],.59+.16*a.low, V?1.4:1);
  wash(W*(1.12-offset),H*.84,W*(V?.82:.59),palette[2],.37+.09*a.body,V?1.3:.9);
}
function dust(color,n=102,scale=1,opacity=1){
  C.save();C.globalCompositeOperation='lighter';
  const old=C.globalAlpha;
  for(let j=0;j<n;j++){
    const x=fract(rnd(j+9.1)+.007*t*(rnd(j+.3)+.4))*W;
    const y=fract(.25+rnd(33+j*2.1)-.012*t*(.41+rnd(2+j)))*H;
    const k=rnd(8*j+.19);
    C.globalAlpha=old*min(1,opacity*(.09+.85*k**3)*(.57+.4*sin(t*(1.5+k)+j)+.23*a.air));
    if(j%17===0)star(x,y,(2+6*k+3*a.beat)*scale,color,t*.25);
    else ball(x,y,(.3+1.54*k)*scale,color);
  }C.restore();
}
function ripple(when,x,y,size,col,life=.39,gain=.88){
  const d=t-at(when);
  if(d<0||d>=life)return;
  const k=d/life,e=1-(1-k)**2.36;
  group(x,y,1,0,()=>{
    arc(0,0,size*(.23+.77*e),1+3*(1-e),col);
    arc(0,0,size*(.17+.59*e),.85,col+'88');
    wash(0,0,size*.88,col,.46*(1-k));
  },gain*(1-k)**1.58);
}
function spray(when,x,y,len,colors,life=.62,count=54,aspect=1){
  const dt=t-at(when);if(dt<0||dt>=life)return;
  const z=dt/life,travel=1-(1-z)**2.62;
  group(x,y,1,0,()=>{
    for(let j=1;j<=count;j++){
      const m=rnd(j*177.81),ang=TAU*(j/count+.057*rnd(73*j)),r=len*(.3+.68*m)*(.27+.73*travel);
      const col=colors[j%colors.length];
      const dx=cos(ang)*r,dy=sin(ang)*r*aspect+z*z*24;
      if(j%6===1)star(dx,dy,3+8*m,col,ang+.6*z);
      else if(j%3===1)line(dx,dy,dx*(1.075+.086*m),dy*(1.075+.086*m),1.2+m*2,col);
      else ball(dx,dy,1+2.4*m,col);
    }
  },min(1,(1-z)**1.9*1.45));
}
function control(id,key,x,y,width,alpha=1,roll=0,yaw=0){
  const el=put(id,key,100*x/W,100*y/H,100*width/W,alpha,roll,yaw);
  if(el.pool)el.pool.rgb=[...colorMap[key].rgb];
  return el;
}
function finish(){
  for(const [id,el] of cache){
    if(!active.has(id)){
      if(!el.hidden)el.hidden=true;
      if(cache.size>9){release(el);cache.delete(id)}
    }else if(el.pool&&!el.hidden)paintPool(el);
  }
}

