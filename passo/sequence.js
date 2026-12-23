window.recordTime=i=>{
  if(i<0||i>=1800)throw Error('超出短片范围');
  active.clear();frameIndex=i;t=i/60;
  soundFrame=a=audioState(i);
  if(butterfly)butterfly.hidden=true;
  corner.classList.toggle('paperBg',done(11.784)&&i<868);
  if(i>=868&&i<=871){
    if(!corner._clip){
      const wrap=document.createElement('div');
      wrap.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:21';
      const paper=corner.cloneNode(true);paper.id='paperMark';paper.classList.add('paperBg');
      wrap.append(paper);theater.appendChild(wrap);corner._clip=wrap;
    }
    corner._clip.hidden=false;
    corner._clip.style.clipPath='circle('+(942*(1-smooth(14.429,14.65))*1.2)+'px at 50% 50%)';
  }else if(corner._clip)corner._clip.hidden=true;
  C.setTransform(D,0,0,D,0,0);C.globalAlpha=1;C.globalCompositeOperation='source-over';
  C.lineCap='round';C.lineJoin='round';
  if(!done(4.904)||done(28.443)){
    ground(['#09050b','#940a3b','#5e151c'],.76);
    dust('#ffa37b',124,1,.66);
    if(!done(2.613)||done(28.443)){
      C.save();C.globalAlpha=1-smooth(2.539,2.612)*(1-smooth(28,28.4));album(done(28.443));C.restore();
    }
    if(t>=2.21&&t<4.904)desk();
    if(t>=4.545&&t<4.90)sliders();
  }else if(!done(14.65)){sliders()}
  else if(!done(21.569)){valley()}
  else{ensemble()}
  finish();
};

