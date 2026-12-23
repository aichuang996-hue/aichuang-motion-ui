// 两种画幅的离线放映。只调整内存中的页面副本，交互页面仍按原先比例工作。
module.exports=function ultra(html,classic=false){
  html=html.replace(/\r\n/g,'\n');
  function change(from,to,n=1){
    const pieces=html.split(from);
    if(pieces.length-1!==n)throw Error('放映模板版本有变化，请检查 '+from+' ('+(pieces.length-1)+')');
    html=pieces.join(to);
  }
  // 粒子、天空和光丝有各自的高精度画布。
  if(classic){
    change('id="fx" width="1200" height="900"','id="fx" width="1440" height="1080"');
    change("const ctx=fx.getContext('2d'),W=fx.width,H=fx.height;",
      "const ctx=fx.getContext('2d'),W=1200,H=900;ctx.setTransform(1.2,0,0,1.2,0,0);");
    change('(width/46)','(width/54)');
  }else{
  change('id="fx" width="1200" height="900"','id="fx" width="3840" height="2160"');
  change('id="film" width="1440" height="1080"','id="film" width="3840" height="2160"');
  change("const ctx=fx.getContext('2d'),W=fx.width,H=fx.height;",
    "const ctx=fx.getContext('2d'),W=1600,H=900;ctx.setTransform(2.4,0,0,2.4,0,0);");
  change("el.style.left=x+'%';el.style.top=y+'%';","el.style.left=(50+.855*(x-50))+'%';el.style.top=y+'%';");
  change('(width/46)','(width/60)');
  change('*(1-.69*zoom)*W','*(1-.69*zoom)*1200');
  }
  change('petals=surface(1050,950)','petals=surface(3150,2850)');
  change('pen.clearRect(0,0,1050,950)','pen.clearRect(0,0,3150,2850)');
  change('pen,439,colorMap.rose.colors,0,t*.88,.46','pen,1317,colorMap.rose.colors,0,t*.88,.76');
  change('layers.wing||surface(1152,820)','layers.wing||surface(2304,1640)');
  change("silk(shape.getContext('2d'),378","silk(shape.getContext('2d'),756");
  change('half=surface(576,820)','half=surface(1152,1640)');
  change('drawImage(shape,-576*side','drawImage(shape,-1152*side');
  change('if(!sky)sky=surface(W,H)',classic?'if(!sky)sky=surface(2160,1620)':'if(!sky)sky=surface(3840,2160)');
  change('ctx.drawImage(sky,0,0);','ctx.drawImage(sky,0,0,W,H);');
  if(!classic)change('wide?.056:.039','wide?.043:.039');
  change('(1+j%5)*.37,0,TAU','(1+j%5)*.8,0,TAU');
  change('ctx.lineWidth=k===0?1.6:1;','ctx.lineWidth=k===0?3.5:2;');
  change('width="800" height="416"','width="1800" height="936"');
  change('width="752" height="752"','width="1504" height="1504"');
  change('width="532" height="532"','width="1064" height="1064"');
  change('ring.lineWidth=2;','ring.lineWidth=4;');
  change('Math.min(1240,r.width','Math.min(2304,r.width');
  change('Math.min(1240,Math.round(width','Math.min(2304,Math.round(width');
  // 保证每次取样的图像、阴影和颜色都在同一帧。音频在成片中单独混入。
  for(const key of ['threadForArt','skyThread'])change('function '+key+'(){','function '+key+'(){return null;');
  change('function warmTrack(index){','function warmTrack(index){return;');
  change('transport.warm(-1);transport.warm(0);','');
  change('if(!this.request&&!this.disposed&&this.onscreen&&!document.hidden)',"if(!this.host.classList.contains('prop')&&!this.request&&!this.disposed&&this.onscreen&&!document.hidden)");
  if(!classic){
  change('const W = 1440;','const W = 1920;',10);
  change('mini ? 3.31 : z * k','mini ? 3.31 : z * k * (i === 6 ? 1.06 : 1.135)',10);
  change('j < 24; j++','j < 33; j++',10);
  change('k < 5; k++) {\n          let x = 26 + 417','k < 7; k++) {\n          let x = 26 + 417',10);
  change('[102, 327, 965, 1276]','[130, 448, 1290, 1700]');
  }
  change('lensBg.width = LENS_W * 2','lensBg.width = LENS_W * 7');
  change('lensBg.height = LENS_H * 2','lensBg.height = LENS_H * 7');
  change('lensBgCtx.setTransform(2, 0, 0, 2','lensBgCtx.setTransform(7, 0, 0, 7');
  change('920*f,0,TAU','Math.hypot(film.width,film.height)*.51*f,0,TAU');
  // 在宽屏镜头中给底边和右下角留出活动范围。
  change('w=37+34*k-16*h+16*f','w=37+34*k-21*h+17*f');
  change('55-11*k-29*d+25*h-40*f','55-11*k-26*d+21*h-40*f');
  change('120-31*h-28*f','120-36*h-23*f');
  change("50,44+4*k,61-31*a-10*k","50,36+12*k,61-34*a-7*k");
  change("50,76-7*k,36-14*k","50,65+4*k,35-13*k");
  change("50,89-11*k,36-14*k","50,77+k,35-13*k");
  change("46,105-18*k,26-11*k","44+2*k,90-3*k,23-8*k");
  change("59,105-18*k,8-3*k","63-4*k,90-3*k,7-2*k");
  change('between(38.03,40.66)','between(38.03,40.14)');
  change('98-9*k,78,14,k','98-5*k,78,14,k');
  change('99-9*k,23,15,k','99-6*k,23,15,k');
  change("put('picker','iris',2+7*k,26,14,k,-9,12);","value(put('picker','iris',2+5*k,26,14,k,-9,12),'New Zealand');");
  change('</head>', '<style>'+
    '#theater .videoMark,#theater .topline,#theater .transport{display:none!important}#glow,#sliders,header{visibility:hidden!important}'+
    '.screen{width:100vw;height:100vh;aspect-ratio:auto}#scene{perspective:1375px}'+
    '#scene .prop{width:45%} #scene .wings{width:43.5%}'+
    '#corner{position:absolute;top:46px;left:68px;z-index:12;pointer-events:none;font-size:26px;font-weight:700;line-height:1;'+
    'color:#fff;gap:10px;text-shadow:0 1px 6px #0c001135}'+
    '#corner svg{width:36px;height:36px;overflow:visible;color:#ff60ab;filter:drop-shadow(0 0 8px #e52b821e)}'+
    '#corner.paperBg{color:#121728;text-shadow:0 1px 5px #ffffff60}#corner.paperBg svg{color:#d92b77}</style></head>');
  change('function render(){', String.raw`
  const clockStart=new WeakMap();
  const corner=document.querySelector('.wordmark').cloneNode(true);
  corner.querySelector('svg').removeAttribute('id');
  corner.id='corner';
  theater.appendChild(corner);
  let revealMark;
  function wipeMark(){
    // 两个字色分别落在同一圆形遮罩的内外，边缘切过字形时也有对比度。
    if(!revealMark){
      revealMark=document.createElement('div');
      revealMark.style.cssText='position:absolute;inset:0;z-index:14;pointer-events:none';
      const paper=corner.cloneNode(true);paper.id='paperMark';paper.classList.add('paperBg');
      revealMark.append(paper);theater.append(revealMark);
      film.parentElement.append(corner);corner.style.zIndex='3';
    }
    revealMark.style.clipPath=film.style.clipPath;
  }
  window.prepare=()=>{
    series=0;run=false;scene.prepend(fx);film.hidden=true;scene.hidden=fx.hidden=false;
    theater.showModal();stage.pool.onscreen=false;
  };
  function paintPool(el){
    const pool=el.pool;
    if(pool.request){cancelAnimationFrame(pool.request);pool.request=0}
    pool.onscreen=true;pool.t=t;pool.wanted=true;pool.prev=(t-1/60)*1000;
    if(!el.recorded)pool.rgb=[...colorMap[pool.palette].rgb];
    if(el.localName==='ag-player'){el.artT=t*.49;el.drawArt(true)}
    if(el.localName==='ag-clock')el.forceLand=true;
    pool.power=pool.target;pool.step(t*1000);el.recorded=true;
    if(pool.request){cancelAnimationFrame(pool.request);pool.request=0}
    for(const anim of el.shadowRoot.getAnimations?.()||[]){
      if(!clockStart.has(anim)){anim.pause();clockStart.set(anim,t)}
      const elapsed=Math.max(0,(t-clockStart.get(anim))*1000);
      if(el.localName==='ag-progress'||elapsed>=anim.effect.getComputedTiming().endTime)anim.finish();
      else anim.currentTime=elapsed;
    }
  }
  window.recordTime=i=>{
    if(i<2460){
      t=i/60;drawGlow();
      for(const el of cache.values())if(el.pool&&!el.hidden)paintPool(el);
      if(t>40.5){
        if(film.hidden){film.hidden=false;kit(0).demo(film,0)}
        const r=1120*between(40.5,41);
        film.style.clipPath='circle('+r+'px at 50% 50%)';
        wipeMark();
      }
    }else{
      if(!series){
        series=1;scene.hidden=fx.hidden=true;film.hidden=false;film.style.clipPath='none';
        if(revealMark){revealMark.remove();theater.appendChild(corner);corner.style.zIndex='12'}
        for(const el of cache.values())release(el);
        cache.clear();butterfly?.remove();butterfly=sky=petals=null;
      }
      t=(i-2460)/60;
      const v=drawSlides(),c=clips[shot],u=ease((t-c.end+.15)/.15);
      const n=c.id+((c.id<10&&u>(shot%2?.85:.5))?1:0);
      const dark=n===3||n===5||n===9||(n===7&&(c.id!==7||v<.52));
      corner.classList.toggle('paperBg',!dark);
    }
  };
  function render(){`);
  if(classic){
    change("if(t>40.5){","if(false){");
    change("#scene .prop{width:45%} #scene .wings{width:43.5%}","#scene .prop{width:54%} #scene .wings{width:58%}");
    change("#corner{position:absolute;top:46px;left:68px;","#corner{position:absolute;top:42px;left:52px;");
    change('98-5*k,78,14,k','98-9*k,78,13,k');
    change('88-14*k,74,21,k','88-15*k,74,18,k');
    change('99-6*k,23,15,k','99-10*k,23,14,k');
    change("2+5*k,26,14,k","2+9*k,26,14,k");
  }
  if(!classic)html=html.replace(/#corner(?=[ .{])/g,':is(#corner,#paperMark)');
  return html;
};

