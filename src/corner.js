// 角标位于画布外层，暂停、拖动进度及控制栏淡出时都不会被清屏。
function aiChuangMark(box){
  const mark=document.createElement('div');
  mark.className='videoMark';mark.setAttribute('aria-hidden','true');
  const source=document.getElementById('logo');
  const rosette=source?source.innerHTML:Array.from({length:15},(_,i)=>
    '<ellipse cx="0" cy="-6.9" rx="7.65" ry="12.85" fill="none" stroke="currentColor" stroke-width="1.35" transform="rotate('+24*i+')"/>').join('');
  mark.innerHTML='<svg viewBox="-21 -21 42 42">'+rosette+'</svg>AI闯';
  box.appendChild(mark);
  const onLight=(id,v)=>id!==0&&![3,5,9].includes(id)&&(id!==7||v>=.52);
  return {
    get node(){return mark},onLight,
    tone(id=0,v=0){
      if(mark._edge)mark._edge.style.display='none';
      mark.classList.toggle('onPaper',onLight(id,v));
    }
  };
}
