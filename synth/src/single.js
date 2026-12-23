// 脱离组合视图时，把可观察的结果留在当前组件旁边。
const stage=document.querySelector('ag-stage'),el=stage.firstElementChild;
const output=document.querySelector('output');
const audio=AiChuangAudio,listen=document.getElementById('listen');
audio.bindGlow(stage);
function reflect(){
  stage.audio=audio.enabled;
  listen.textContent=audio.enabled?'音效开':'音效关';
  listen.setAttribute('aria-pressed',String(audio.enabled));
  if(el.localName==='ag-switches')el.value=[el.value[0],audio.enabled];
}
listen.onclick=()=>{audio.setFX(!audio.enabled);reflect();if(audio.enabled)audio.tap('switchOn',.23)};
reflect();
if(!audio.supported){
  listen.textContent='音效不可用';listen.disabled=true;
  if(el.localName==='ag-switches')el.buttons[1].disabled=true;
}
switch(el.localName){
  case 'ag-slider':
    el.oninput=el.onchange=()=>stage.brightness=el.value;
    el.onchange();break;
  case 'ag-switches':
    stage.addEventListener('motionpreference',()=>el.value=[stage.motion,stage.audio]);
    el.value=[stage.motion,stage.audio];
    el.onchange=()=>{stage.motion=el.value[0];audio.setFX(el.value[1]);reflect()};break;
  case 'ag-input':
    el.addEventListener('submit',e=>{output.textContent='已输入　'+e.detail.value;el.value=''});break;
  case 'ag-motifs':
    el.onchange=()=>output.textContent=Afterglow.motifNames[el.index];break;
  case 'ag-clock':
    el.tabIndex=0;el.setAttribute('role','button');el.title='切换城市';el.style.cursor='pointer';
    el.onclick=()=>{const z=Afterglow.zones;el.value=z[(z.findIndex(a=>a[2]===el.value)+1)%z.length][2]};
    el.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();el.click()}};break;
  case 'ag-progress':{
    const rail=el.shadowRoot.querySelector('.rail'),meter=el.shadowRoot.querySelector('.progress');
    el.style.cssText+=';cursor:ew-resize;touch-action:none';
    meter.tabIndex=0;meter.setAttribute('role','slider');
    const drag=e=>{const r=rail.getBoundingClientRect();el.value=100*(e.clientX-r.left)/r.width;el.emit('input')};
    el.onpointerdown=e=>{if(!e.button){el.setPointerCapture(e.pointerId);drag(e)}};
    el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))drag(e)};
    meter.onkeydown=e=>{const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(d){e.preventDefault();el.value+=d;el.emit('input')}};
  }
}
