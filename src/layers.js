// 演示中的花丝和蝶翼在后台按需绘制，主线程只取最近的帧。
// 不支持 OffscreenCanvas 的浏览器仍使用相同的 Canvas 绘制函数。
function makeLayers(){
  let worker=null,busy=false,petal=null,wing=null,latest=-1,asked=-1;
  function dispose(){
    worker?.terminate();worker=null;busy=false;
    petal?.close();wing?.close();petal=wing=null;latest=asked=-1;
  }
  function start(){
    if(worker||!window.Worker||!window.OffscreenCanvas||!OffscreenCanvas.prototype.transferToImageBitmap)return;
    const script=[
      'const PI=Math.PI,TAU=2*PI,{sin,cos,pow,sqrt,abs}=Math;',
      Afterglow.seeded.toString(),Afterglow.silk.toString(),
      'const canvas=new OffscreenCanvas(1050,950);',
      'onmessage=({data:{time,palette}})=>{',
      'const wing=time<0,cv=wing?new OffscreenCanvas(1152,820):canvas;',
      'const ctx=cv.getContext("2d",{willReadFrequently:true});ctx.clearRect(0,0,cv.width,cv.height);',
      'if(wing)silk(ctx,378,palette,3,1.1,1.18);else silk(ctx,439,palette,0,time*.88,.46);',
      'const frame=cv.transferToImageBitmap();postMessage({time,frame},[frame]);};'
    ].join('\n');
    const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
    try{
      const w=worker=new Worker(url);
      w.onmessage=({data:{frame,time}})=>{
        if(w!==worker){frame.close();return}
        if(time<0){wing?.close();wing=frame}
        else{busy=false;petal?.close();petal=frame;latest=time}
      };
      w.onerror=e=>{e.preventDefault();if(worker===w)dispose()};
      next(1.92);
      w.postMessage({time:-1,palette:['#270925','#dd4911','#ff8624','#ffd378','#fff2c9']});
    }catch{dispose()}finally{setTimeout(()=>URL.revokeObjectURL(url),8000)}
  }
  function next(time){
    if(!worker||busy||Math.abs(time-asked)<.009)return;
    asked=time;busy=true;worker.postMessage({time,palette:Afterglow.colorMap.rose.colors});
  }
  return {start,dispose,flower(time){
    next(time+.019);
    return Math.abs(time-latest)<.12?petal:null;
  },get wing(){return wing}};
}

