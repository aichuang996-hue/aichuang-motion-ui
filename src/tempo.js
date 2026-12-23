// 音画时间都来自秒数，不根据显示器刷新率累加动画。
function makePulseMap(data){
  const sat=x=>Math.max(0,Math.min(1,x));
  const blend=x=>(x=sat(x),x*x*(3-2*x));
  function hit(t,time,fall=.18,rise=.032){
    const d=t-time;
    if(d< -rise||d>fall)return 0;
    return d<0?blend(1+d/rise):Math.pow(1-d/fall,2.5);
  }
  function hits(t,moments,fall=.18,rise=.032){
    let p=0;for(const m of moments)p=Math.max(p,hit(t,m,fall,rise));
    return p;
  }
  function at(i,t){
    const map=data[i],a=map.bands[0],u=Math.min(a.length-1,Math.max(0,t*60)),j=Math.floor(u),f=u-j;
    const sample=b=>(b[j]+((b[j+1]??b[j])-b[j])*f)/255;
    const [low,mid,body,air,edge]=map.bands.map(sample);
    let beat=0,bar=0,tail=0;
    for(const [p,w,id] of map.beats){
      if(t<p-.057)break;
      if(t>p+.43)continue;
      beat=Math.max(beat,w*hit(t,p,.258,.044));
      if(id===0)bar=Math.max(bar,w*hit(t,p,.382,.051));
      tail=Math.max(tail,w*hit(t,p+.066,.355,.11));
    }
    return {low,mid,body,air,edge,beat,bar,tail,map,j};
  }
  // 单调三次插值让滑动速度连续。定位点为原片中的实际触碰声与对应画面相位。
  function curve(x,y){
    const n=x.length,sec=x.slice(1).map((v,i)=>(y[i+1]-y[i])/(v-x[i]));
    const slopes=x.map((_,i)=>{
      if(!i)return sec[0];if(i===n-1)return sec[n-2];
      const a=sec[i-1],b=sec[i];if(a*b<=0)return 0;
      const h=x[i]-x[i-1],k=x[i+1]-x[i];
      return 3*(k+h)/((h+2*k)/a+(2*h+k)/b);
    });
    return t=>{
      if(t<=x[0])return y[0];if(t>=x[n-1])return y[n-1];
      let j=0;while(x[j+1]<t)j++;
      const h=x[j+1]-x[j],z=(t-x[j])/h;
      return (1-blend(z))*y[j]+blend(z)*y[j+1]+h*z*(1-z)*((1-z)*slopes[j]-z*slopes[j+1]);
    };
  }
  const roller=[6.837,7.011,7.348,7.680,7.926,8.116,8.254,8.349,8.411,8.50];
  const minutes=curve([6.66,...roller,8.62],[40.1,...roller.map((_,i)=>39-i),30]);
  const dial=curve([8.58,8.754,9.0,9.254,9.502,9.752,10.004,10.234,10.511,10.72,10.84],
    [0,18,80,167,267,359,448,546,673,720,720]);
  const ticks=[8.643,8.754,8.872,9.002,9.211,9.330,9.415,9.502,9.605,9.752,9.833,9.9,10.004,10.136,10.234,10.349,10.511,10.719];
  const typed=[15.625,15.776,15.93,16.069,16.23];
  const adjust=curve([20.35,20.493,20.582,20.699,20.816,20.883,20.998,21.099,21.253],[25,25.6,26.6,30.1,34.5,36.7,39.65,41.46,42]);
  const borders=[0,2.841,4.715,6.591,8.463,10.340,12.216,14.091,15.965,17.840,19.715];
  const touch=[
    [.513,1.014,1.471,1.941,2.409],[3.365,4.266],[5.386,5.875,6.400],[6.68,7.151,7.602,8.127],
    [8.512,8.759,9.098,9.471,9.772,10.034],[10.399,10.940,11.438,11.876],
    [13.0656],[14.65,14.95,15.25],[16.021,16.571,17.057,17.544],[18.184,18.974,19.165]];
  const phases=clips.map((c,i)=>{
    const a=[borders[i]],b=[0],len=c.end-c.start;
    c.cues.forEach((q,j)=>{
      const v=touch[i][j];
      if(!Number.isFinite(v)||q<=0||v<=a.at(-1)||v>=borders[i+1]||q>=len)return;
      a.push(v);b.push(q/len)
    });
    a.push(borders[i+1]);b.push(1);
    return curve(a,b);
  });
  return {at,hit,hits,curve,roller,minutes,dial,ticks,typed,adjust,borders,touch,phases};
}
const pulse=makePulseMap(audioMap);
let soundFrame=pulse.at(0,0);
function glowScale(id,s){
  const p=soundFrame;
  let local=0;
  if(id==='settings')local=pulse.hits(s,[5.501,5.999],.24);
  if(id==='timer')local=pulse.hits(s,[19.5,20.35,21.614]);
  if(id==='minutes')local=pulse.hits(s,[20.350,20.582,20.699,20.816,20.883,20.998,21.099,21.253],.113);
  if(id==='field')local=.52*pulse.hits(s,pulse.typed,.093)+pulse.hit(s,16.493,.235);
  if(id==='heart')local=2.65*pulse.hit(s,38.382,.29);
  if(id==='forms')local=pulse.hit(s,37.360);
  if(id==='format')local=pulse.hit(s,37.805);
  if(id==='dial')local=.5*pulse.hits(s,pulse.ticks,.108);
  if(id==='progress')local=pulse.hit(s,18.506);
  if(id==='alarm')local=.35*pulse.hits(s,pulse.roller,.13);
  if(id==='city'||id==='calendar'||id==='picker')local=pulse.hit(s,24.604,.22);
  const strength=(s>=26&&s<=28||s>=16&&s<=18?.45:1);
  return 1+strength*(.009*p.beat+.005*p.bar+.005*(p.low-.44))+.023*local;
}
function soundGlass(el,id,time){
  const a=soundFrame;
  let n=.65*a.beat+.20*a.bar+.23*a.low+.11*a.air;
  if(id==='light'&&time<14)return;
  if(id==='settings')n+=1.38*pulse.hits(time,[5.501,5.999],.36);
  if(id==='timer')n+=1.2*pulse.hit(time,21.614,.36);
  if(id==='progress')n+=1.3*pulse.hit(time,18.506,.40);
  if(id==='field')n+=.95*pulse.hits(time,pulse.typed,.14)+1.4*pulse.hit(time,16.493,.28);
  if(id==='heart'||id==='save')n+=1.15*pulse.hit(time,38.382,.4);
  if(el.pool)el.pool.setLight(Math.max(36,Math.min(100,55+n*37)));
}
function playerResponse(p){
  const a=soundFrame;
  p.art.style.transform='scale('+(1+.039*a.beat+.024*a.low+.021*a.bar)+')';
  const bands=a.map.bands;
  for(let i=0;i<p.bars.length;i++){
    const j=Math.max(0,a.j-Math.abs(i-(p.bars.length>>1)));
    const amp=bands[i%4][j]/255;
    p.bars[i].style.transform='scaleY('+(.66+.91*amp+.32*a.beat)+')'
  }
}

