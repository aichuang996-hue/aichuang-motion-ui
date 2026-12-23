// 交互落点。每个光圈在触发目标的局部坐标系内绘制，随控件移动。
function flare(el,when,x,y,radius=18,color='255,210,245',life=.29){
  const dt=t-when;if(dt<-.012||dt>life)return;
  const parent=el.shadowRoot||el;
  let dot=el._flash;
  if(!dot){
    dot=el._flash=document.createElement('i');
    dot.setAttribute('aria-hidden','true');parent.append(dot);
    dot.style.cssText='position:absolute;display:block;z-index:8;pointer-events:none;aspect-ratio:1;border-radius:50%;mix-blend-mode:screen;box-sizing:border-box;';
  }
  const q=clamp(dt/life);
  Object.assign(dot.style,{left:x+'%',top:y+'%',width:radius+'%',
    background:'radial-gradient(circle,rgba('+color+',.7),rgba('+color+',.14) 45%,rgba('+color+',0) 70%)',
    border:'1px solid rgba('+color+',.66)',
    transform:'translate(-50%,-50%) scale('+(.35+1.48*(1-(1-q)**2.2))+')',
    opacity:Math.pow(1-q,1.86)});
}
// 五道光带按鼓点推开。低频控制起伏，高频控制边缘的纤维亮度。
function ribbons(){
  const enter=between(11.877,12.536),exit=between(14.62,15.576);
  const amount=fade(11.846,15.754,.57),clk=t-12;
  if(amount<=.001)return;
  const {low,air,edge,beat,bar,body,tail}=soundFrame;
  const colors=['#6eeeff','#585fff','#cf68fa','#ff4f9a','#ffb864'];
  const hot=['#d4feff','#c5cfff','#f0ceff','#ffc1e0','#fff6c4'];
  const spread=between(12.043,13.39),curl=between(12.697,14.69)*(1-exit*.55);
  const left=(1-enter)*.78*W,right=W*(.84+.22*between(12.31,12.904));
  const y0=H*(.51-.043*Math.cos(clk*3.1));
  ctx.save();ctx.globalCompositeOperation='lighter';
  haze(ctx,W*.53,H*.50,451,'#320449',amount*.7);
  const anchor=between(14.17,15.21);
  for(let k=0;k<5;k++){
    const points=[],c=colors[k],offset=k-2,seed=4*k+.77;
    const sweep=2.68*clk;
    const vibrance=.68+.17*low+.14*beat+.06*air;
    for(let j=0;j<=166;j++){
      const u=j/166,v=u-.5,bend=Math.sin(u*7.1-sweep*.7+offset*.3)*.077+Math.cos(u*13.57+sweep+offset*.19)*.046;
      const wobble=spread*(.71+.24*body+.075*edge);
      let ax=mix(left-18,right+18,u);
      let ay=y0+(bend*wobble+offset*spread*(.112+.017*low)+.012*Math.sin(sweep*2+seed+u*42)*(.42+edge))*H;
      // 通过旋转局部切线形成向中央汇聚的漩涡。
      const dx=ax-.492*W,dy=ay-.495*H,dist=Math.hypot(dx,dy);
      const roll=1.88*curl*Math.exp(-dist*dist/(H*H*.108))*(1+.12*beat);
      const cs=Math.cos(roll),sn=Math.sin(roll);
      ax=.492*W+dx*cs-dy*sn;
      ay=.495*H+dx*sn+dy*cs;
      const fan=.24+.76*Math.sin(u*6.1-sweep*.76+offset*.43)**2;
      const width=(11+fan*(27+23*low+10*tail))*enter*(1-.45*anchor);
      points.push([ax,ay,width,Math.sin(sweep+u*13.2+offset*.7),u])
    }
    function line(q,px,color,alpha){
      ctx.beginPath();
      for(const [x,y,r,phase,u] of points){
        const p=phase*1.77+q*.33+t*.68;
        const d=q*r*(.6+.4*Math.cos(p))+Math.sin(u*13+seed+q*2.1-sweep)*q*17;
        ctx.lineTo(x+q*r*.38*Math.sin(p),y+d);
      }
      ctx.lineWidth=px;ctx.strokeStyle=color;ctx.globalAlpha=clamp(alpha*amount*vibrance*(1-.87*exit));
      ctx.stroke();
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    line(.1,105,c,.048);line(-.04,68,c,.075);line(.0,28,c,.108);
    for(let j=-18;j<=18;j++){
      const q=j/18;
      line(q,j===0?2.3:.87,j===0||j%8===0?hot[k]:c,(.27+.43*(1-Math.abs(q)))*(.82+.31*air));
    }
    // 亮点沿曲线随鼓击前移，尾音影响轨迹宽度。
    for(let j=0;j<52;j++){
      const i=Math.floor(mod(j*.618+clk*.27+k*.06,1)*166);
      const [x,y,r]=points[i];
      ctx.fillStyle=hot[k];ctx.globalAlpha=.54*amount*(.54+air)*(1-exit);
      ctx.beginPath();ctx.arc(x,y+Math.sin(j*15.19)*r*(.25+body),.44+1.25*((j*23)%17)/17,0,TAU);ctx.fill()
    }
    const star=points[Math.round(166*mod(clk*.998+k*.15,1))];
    haze(ctx,star[0],star[1],48+19*beat,c,amount*(1-exit)*(.16+.31*beat+.1*bar));
  }
  const lift=fade(11.835,12.81,.255);
  if(lift>0){
    const px=right-2;ctx.globalAlpha=lift;
    ctx.fillStyle='#ffe4ff';ctx.beginPath();ctx.roundRect(px-5,y0-278*enter,10,Math.max(10,556*enter),6);ctx.fill();
    haze(ctx,px,y0,140,'#fe9bfb',.75);haze(ctx,px,y0,46,'#ffe9ff',1);
  }
  ctx.restore();
}
function starlight(time){
  const light=pulse.hits(time,[28.003,28.505,29.002,29.501,30.001],.375,.13);
  const blaze=pulse.hit(time,30.506,.58,.183);
  const alive=between(27.68,28.032)*(1-between(30.52,30.915));
  const force=alive*(.16+.5*light+.22*between(28.25,29.9))+.94*blaze;
  if(force<.001)return;
  const x=W*(.52-.025*between(28,30.5)),y=H*(.565-.11*blaze);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(force);
  ctx.translate(x,y);
  haze(ctx,0,0,148+132*force,'#fe471a',.75);
  haze(ctx,0,0,30+42*force,'#ffd578',.94);
  ctx.save();ctx.scale(1.8,.26);haze(ctx,0,0,130+105*blaze,'#ff7621',.9);ctx.restore();
  ctx.scale(1,.049);haze(ctx,0,0,357+120*blaze,'#ffa646',.9);ctx.restore();
}
function burst(time,originX,originY,color,amount=1){
  const d=t-time;
  if(d<0||d>.78)return;
  ctx.save();ctx.translate(originX,originY);ctx.globalCompositeOperation='lighter';
  for(let i=0;i<119;i++){
    const speed=.42+.58*mod(i*.61803399,1),p=clamp(d*(1.23+.87*speed)),a=i*2.39996+speed*.6;
    const len=(1-Math.pow(1-p,2.49))*speed*337*amount;
    const x=Math.cos(a)*len,y=Math.sin(a)*len*.81+42*p*p;
    ctx.globalAlpha=Math.pow(1-p,1.26)*(.62+.35*speed);
    ctx.strokeStyle=i%3?color:'#fff6da';ctx.lineCap='round';ctx.lineWidth=.68+1.84*speed;
    const l=1-.119*(1-p);ctx.beginPath();ctx.moveTo(x*l,y*l);ctx.lineTo(x,y);ctx.stroke();
  }
  ctx.restore();
}
