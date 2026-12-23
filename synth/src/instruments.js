const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const {icon,colorMap,palettes,zones}=Afterglow;
const two=n=>String(n).padStart(2,'0'), mod=(x,n)=>(x%n+n)%n, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>(x=clamp(x),x*x*(3-2*x)), TAU=2*Math.PI;
const noMotion=matchMedia('(prefers-reduced-motion: reduce)');
const paths={
  rise:'M2 17h20M5 21h14M7 17a5 5 0 0 1 10 0M12 2v5m-2-2 2-2 2 2M4 8l2 2m14-2-2 2M2 13h1m18 0h1',
  spark:'M10 3Q10.7 11.4 18 13Q10.7 14 10 22Q9 14 2 13Q9.5 11.4 10 3ZM18.5 2v6m-3-3h6',
  muted:'M3 9h4l5-4v14l-5-4H3ZM16.5 10l5 5m-5 0 5-5',
  go:'M4 12h16m-6-6 6 6-6 6'
};
function glyph(key){return paths[key]?'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>':icon(key)}
function label(b,text){b.title=text;b.setAttribute('aria-label',text)}
function pressed(b,on){b.setAttribute('aria-pressed',String(on))}
function tintNode(root,key){
  const theme=colorMap[key];
  root.style.setProperty('--accent',theme.accent);
  root.style.setProperty('--tint',theme.rgb.map(c=>Math.round(c*255)).join(' '));
}
function fadeIn(el){
  if(!noMotion.matches)el.animate([{opacity:.05,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:350,easing:'cubic-bezier(.18,.8,.16,1)'});
}
function haze(ctx,x,y,r,c,alpha=1){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(.32,c+'70');g.addColorStop(1,c+'00');
  ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
}
// 分层绘制山谷，运动来自各层的水平相位差。
function mountains(canvas,key,night,t,wide=false){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const [dark,deep,mid,pale,shine]=colorMap[key].colors;
  ctx.clearRect(0,0,w,h);
  const sx=w*(wide?.24:.5),sy=h*(wide?.23:.49);
  if(wide){ctx.fillStyle='#07040f';ctx.fillRect(0,0,w,h);haze(ctx,w*.5,h*.6,w*.82,deep,.84)}
  haze(ctx,sx,sy,w*.4,mid,.64);haze(ctx,sx,sy,w*.18,pale,.6);
  for(let j=0;j<(wide?550:76);j++){
    const x=w*mod(Math.sin(j*22.74)*474.26,1),y=h*mod(Math.cos(j*2.04)*343.421,1)*.74;
    ctx.fillStyle=shine;ctx.globalAlpha=(.15+.22*Math.sin(j+t)**2)*Math.min(1,y/60);
    ctx.beginPath();ctx.arc(x,y,(1+j%5)*.37,0,TAU);ctx.fill();
  }
  ctx.globalAlpha=1;ctx.save();ctx.fillStyle=shine;ctx.shadowBlur=w*.043;ctx.shadowColor=pale;
  const r=w*(wide?.056:.039);ctx.beginPath();
  if(night){ctx.arc(sx,sy,r,.46,4.38);ctx.arc(sx+.52*r,sy-.45*r,r*.86,3.73,.01,true);ctx.closePath()}
  else ctx.arc(sx,sy,r,0,TAU);
  ctx.fill();ctx.restore();
  const n=wide?6:4;
  for(let j=0;j<n;j++){
    const pts=[];
    for(let i=-2;i<=182;i++){
      const u=i/180,phase=j*4.37+t*(.19+.025*j);
      const ridge=.59+j*(wide?.111:.126)-(wide?.18:0)+.062*Math.sin(u*9.1+phase)+.033*Math.cos(u*19.9-j*2.3)+.021*Math.sin(u*41+phase)+.006*Math.sin(u*77+phase);
      pts.push([u*w,ridge*h]);
    }
    const trace=q=>{
      ctx.beginPath();
      for(const [x,y] of pts)ctx.lineTo(x+q*6,y+q*h*(.16+.032*Math.sin(x/w*12+j)));
    };
    const gradient=ctx.createLinearGradient(0,(pts[90][1]-h*.12),0,pts[90][1]+h*.15);
    gradient.addColorStop(0,j===0?mid:deep);gradient.addColorStop(1,dark);
    trace(0);ctx.lineTo(w,h*1.3);ctx.lineTo(0,h*1.3);ctx.fillStyle=gradient;ctx.fill();
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=pale;
    for(let k=0;k<22;k++){trace(k/22);ctx.lineWidth=k===0?1.6:1;ctx.globalAlpha=k===0?.7:.3*(1-k/22)**2;ctx.stroke()}
    ctx.restore();
  }
}
// 两个循环滚轮支持鼠标、触屏、键盘和惯性吸附。
function makeAlarm(root,visual=false){
  root.classList.add('alarm');
  root.innerHTML='<canvas width="800" height="416"></canvas><div class="aHead">'+icon('bell')+'闹钟<button class="toggle" role="switch" aria-label="页面闹钟" aria-checked="'+visual+'"></button></div><div class="rollers"><div class="roller" tabindex="0" role="spinbutton" aria-label="小时"></div><b>:</b><div class="roller" tabindex="0" role="spinbutton" aria-label="分钟"></div></div>';
  const toggle=root.querySelector('button'),sky=root.querySelector('canvas'),values=[7,30];
  const update=()=>{if(!visual)dial.read(values.map(v=>two(Math.round(v))).join(':'))};
  const set=[...root.querySelectorAll('.roller')].map((wheel,index)=>{
    const size=index?60:24;
    const lines=Array.from({length:7},()=>wheel.appendChild(document.createElement('span')));
    wheel.setAttribute('aria-valuemin','0');wheel.setAttribute('aria-valuemax',size-1);
    let pos=values[index],raf=0,target=pos;
    function paint(v){
      const before=Math.round(pos);pos=v;const base=Math.round(v);
      if(!visual&&before!==base)AiChuangAudio.tap('tock',.221,.871+.15*(mod(base,size)/size)+(index?.071:0),index?.167:-.167,27,'roller'+index);
      values[index]=mod(base,size);wheel.setAttribute('aria-valuenow',values[index]);
      lines.forEach((line,k)=>{
        const delta=base+k-3-v;
        const s=two(mod(base+k-3,size));if(line.textContent!==s)line.textContent=s;
        line.style.opacity=1-Math.min(.89,Math.abs(delta)*.325);
        line.style.transform='translateY('+(-50+88*delta)+'%) scale('+Math.max(.42,1-.16*Math.abs(delta))+')';
      });
      update();
    }
    function glide(next,velocity=0){
      cancelAnimationFrame(raf);
      const from=pos,start=performance.now();target=Math.round(next);
      const delta=from-target,omega=24;
      const carry=clamp(velocity,-44,44)+omega*delta;
      function step(ts){
        const t=Math.max(0,(ts-start)*.001),off=(delta+t*carry)*Math.exp(-omega*t);
        if(noMotion.matches||t>.48||Math.abs(off)<.001&&t>.084){paint(target);return}
        paint(target+off);raf=requestAnimationFrame(step);
      }
      raf=requestAnimationFrame(step);
    }
    let id=null,origin,start,last,speed,time;
    const unit=()=>root.clientWidth*.141;
    wheel.onpointerdown=e=>{
      if(e.button||id!==null)return;
      cancelAnimationFrame(raf);id=e.pointerId;wheel.setPointerCapture(id);
      origin=pos;last=start=e.clientY;time=e.timeStamp;speed=0;
    };
    wheel.onpointermove=e=>{
      if(id!==e.pointerId)return;
      speed=speed*.32+.68*(last-e.clientY)/Math.max(8,e.timeStamp-time);last=e.clientY;time=e.timeStamp;
      paint(origin+(start-e.clientY)/unit());
    };
    wheel.onpointerup=wheel.onpointercancel=wheel.onlostpointercapture=e=>{
      if(e.pointerId!==id)return;
      id=null;
      if(Math.abs(start-last)<4&&e.type==='pointerup')glide(pos+(start-wheel.getBoundingClientRect().top-wheel.clientHeight/2)/unit());
      else {const v=e.timeStamp-time<75?speed*1000/unit():0;glide(pos+clamp(v*.098,-6,6),v)}
    };
    wheel.onwheel=e=>{if(e.ctrlKey)return;e.preventDefault();glide(target+Math.sign(e.deltaY))};
    wheel.onkeydown=e=>{
      const d={ArrowUp:1,ArrowDown:-1,PageUp:5,PageDown:-5}[e.key];
      if(d){e.preventDefault();glide(target+d)}
    };
    paint(pos);return paint;
  });
  let lastAlarm='';
  if(!visual){
    toggle.onclick=()=>{
      const on=toggle.getAttribute('aria-checked')!=='true';
      toggle.setAttribute('aria-checked',on);
      AiChuangAudio.tap(on?'switchOn':'switchOff',.248,1);
      note(on?'闹钟已开启，请保持页面打开':'已关闭闹钟');
    };
    setInterval(()=>{
      if(toggle.getAttribute('aria-checked')!=='true')return;
      const d=new Date(),m=Math.floor(d.getTime()/60000);
      if(lastAlarm!==m&&d.getHours()===values[0]&&d.getMinutes()===values[1]){
        lastAlarm=m;note('时间到了  '+values.map(two).join(':'));
        for(let j=0;j<6;j++)setTimeout(()=>AiChuangAudio.tap('spark',.32,[.75,1,1.12][j%3]),j*215);
      }
    },1000);
  }
  return {draw:(key,t)=>mountains(sky,key,false,t),set:(h,m)=>{set[0](h);set[1](m)}};
}
function makeDial(root,visual=false){
  root.classList.add('dial');
  root.innerHTML='<canvas width="752" height="752" class="marks" aria-hidden="true"></canvas><div class="needle"><canvas width="532" height="532" aria-hidden="true"></canvas></div><div class="read">'+icon('bell')+'<span>07:30</span></div>'+palettes.map((k,i)=>'<i class="tag" style="--k:'+i+';--dot:'+colorMap[k].accent+'"></i>').join('');
  // 环面和刻度仅在换色时重画，手势中的角度变动由独立指针图层处理。
  const ring=root.querySelector('.marks').getContext('2d',{willReadFrequently:true});
  const disk=root.querySelector('.needle canvas').getContext('2d',{willReadFrequently:true});
  let lastFace=-1;
  function face(i){
    if(lastFace===i)return;
    lastFace=i;
    const colors=colorMap[palettes[i]],rgb=colors.rgb.map(v=>Math.round(v*255)).join(',');
    const tint=a=>'rgba('+rgb+','+a+')';
    function fill(c,g,stops){
      for(const [x,color] of stops)g.addColorStop(x,color);
      const w=c.canvas.width;c.clearRect(0,0,w,w);c.fillStyle=g;c.fillRect(0,0,w,w);
    }
    const n=ring.canvas.width,r=n*.48;
    fill(ring,ring.createRadialGradient(r,r,0,r,r,Math.SQRT2*(n-r)),
      [[.26,'#08070b'],[.41,tint(.8)],[.43,'#040305'],[.45,tint(.3)],[.54,'#161217'],[.64,tint(.34)],[.78,'#08060a']]);
    ring.strokeStyle='#ffffff82';ring.lineWidth=2;
    ring.beginPath();
    for(let j=0;j<72;j++){
      const a=j*TAU/72,x=n*Math.cos(a),y=n*Math.sin(a);
      ring.moveTo(n*.5+x*.374,n*.5+y*.374);ring.lineTo(n*.5+x*.399,n*.5+y*.399);
    }
    ring.stroke();
    const w=disk.canvas.width;
    const cone=disk.createConicGradient?.(-5*Math.PI/6,w/2,w/2)||disk.createLinearGradient(w*.1,0,w,w);
    fill(disk,cone,[[0,'#0005'],[.166,'#fff8'],[.26,'transparent'],[.63,tint(.4)],[1,'#0005']]);
    root.setAttribute('aria-valuenow',i);root.setAttribute('aria-valuetext',colors.name);
  }
  const turn=deg=>{root.style.setProperty('--turn',deg+'deg');face(mod(Math.round(deg/90),4))};
  if(!visual){
    root.setAttribute('role','slider');root.tabIndex=0;label(root,'旋转切换光色');
    root.setAttribute('aria-valuemin','0');root.setAttribute('aria-valuemax','3');
    let id=null,angle=0,marker=0,twist=0;
    function move(e){
      if(e.pointerId!==id)return;
      const r=root.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
      if(Math.hypot(x,y)<r.width*.09)return;
      const raw=Math.atan2(x,-y)*360/TAU;
      angle+=mod(raw-angle+180,360)-180;
      const k=mod(Math.round(angle/90),4),tick=Math.round(angle/15);
      if(palettes[k]!==$('stage').palette){
        tint(palettes[k]);AiChuangAudio.tap('detent',.233,.87+.075*k,0,55);
      }else if(marker!==tick)AiChuangAudio.tap('tick',.12,1.04,0,32);
      marker=tick;turn(angle);
    }
    root.onpointerdown=e=>{if(!e.button&&id===null){cancelAnimationFrame(twist);angle=palettes.indexOf($('stage').palette)*90;marker=Math.round(angle/15);id=e.pointerId;root.setPointerCapture(id);move(e)}};
    root.onpointermove=move;
    root.onlostpointercapture=()=>{
      id=null;
      const end=Math.round(angle/90)*90,start=performance.now(),d=angle-end;
      AiChuangAudio.tap('catch',.182,.974,0,76);
      function settle(now){
        const s=Math.max(0,(now-start)*.001);
        if(s>.31||noMotion.matches){turn(end);return}
        turn(end+d*Math.exp(-19*s)*(Math.cos(21*s)+.905*Math.sin(21*s)));
        twist=requestAnimationFrame(settle);
      }
      twist=requestAnimationFrame(settle);
    };
    root.onkeydown=e=>{
      const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
      if(d){e.preventDefault();cancelAnimationFrame(twist);tint(palettes[mod(Number(root.getAttribute('aria-valuenow'))+d,4)]);AiChuangAudio.tap('detent',.218,1)}
    };
  }
  turn(0);return {turn,read:v=>root.querySelector('span').textContent=v};
}
