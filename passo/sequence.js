window.recordTime=i=>{
  if(i<0||i>=1800)throw Error('超出短片范围');
  active.clear();frameIndex=i;t=i/60;
  soundFrame=a=audioState(i);
  if(butterfly)butterfly.hidden=true;
  corner.classList.remove('paperBg');
  C.setTransform(D,0,0,D,0,0);C.globalAlpha=1;C.globalCompositeOperation='source-over';
  C.lineCap='round';C.lineJoin='round';
  if(!done(4.904)){
    ground(['#020810','#113055','#1a1040'],.58);
    matrix('#56ccff',.91);
    dust('#88c3ff',108,.81,.48);
    if(t<2.613)launchUI();
    if(t>=2.287)desk();
    if(t>=4.545)sliders();
  }else if(!done(14.65)){sliders()}
  else if(!done(21.569)){valley()}
  else{ensemble()}
  finish();
};
