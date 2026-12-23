// 将音乐短片的镜头装入离线放映器，原交互页面保持原样。
const fs=require('node:fs'),path=require('node:path');
module.exports=function makePage({music,vertical,dpr,viewport}){
  const root=path.resolve(process.env.UI_ROOT||path.join(__dirname,'..'));
  let h=require(path.join(root,'src/ultra.cjs'))(fs.readFileSync(path.join(root,'index.html'),'utf8'));
  function change(before,after,n=1){
    const parts=h.split(before);
    if(parts.length!==n+1)throw Error('模板不匹配 '+(parts.length-1)+' × '+before);
    h=parts.join(after);
  }
  const width=viewport.width*dpr,height=viewport.height*dpr;
  const logical=vertical?[900,1600]:[1600,900],zoom=width/logical[0];
  const prop=vertical?75:45;
  change('id="fx" width="3840" height="2160"','id="fx" width="'+width+'" height="'+height+'"');
  change('id="film" width="3840" height="2160"','id="film" width="16" height="16"');
  change('W=1600,H=900;ctx.setTransform(2.4,0,0,2.4,0,0);','W='+logical[0]+',H='+logical[1]+';ctx.setTransform('+zoom+',0,0,'+zoom+',0,0);');
  change('width*=glowScale(id,t);soundGlass(el,id,t);','');
  change("el.style.left=(50+.855*(x-50))+'%';el.style.top=y+'%';","el.style.left=x+'%';el.style.top=y+'%';");
  change('(width/60)','(width/'+prop+')');
  change("if(id==='city'&&fx.width<=1440){","if(false){");
  change('const angle=9+60*(.5-.5*Math.cos(TAU*2*(t-31)+.28*Math.sin(t*3)))+3*soundFrame.air;',
    'const angle=6+58*(.5-.5*Math.cos((t-16.977)*TAU/.28657))*(1-.49*soundFrame.beat);');
  change('Object.freeze({ mount, draw: drawValue, demo, caption })',
    'Object.freeze({ mount, draw: drawValue, demo, caption, musicDraw(c,v,input){ c.save();drawMaterial(c,0.50*BAR,Object.assign(idle(v),input));c.restore() } })',10);
  change('c.fillStyle = maxed ? "#3BF0A5" : "#FFE44D";','c.fillStyle = maxed ? "#3BF0A5" : "#58deff";');
  change('rgba(20,21,26,${(1 - kp) * 0.85})','rgba(184,255,253,${(1 - kp) * 0.85})');
  change('const pulseBeat = 0.5 + 0.5 * cos(TAU * (t - cfg.drop) / BEAT);','const pulseBeat = manual?.strength ?? .5;');
  change('17 * Math.pow(sin(0.81 * j - 6 * t), 2) + 6 * pulseBeat','18 * (manual?.spectrum?.[j] ?? .52) + 5 * pulseBeat');
  change('if (mini) {\n      c.drawImage(lensBg,','if (mini || manual?.live) {\n      c.drawImage(lensBg,');
  change('gc.fillStyle = bg2;\n    gc.fillRect(0, 0, bw, bh);','gc.fillStyle = bg2;');
  change('uiText(c, `${Math.round(v * 100)}%`, 0, -59, 19.5,','if (!manual?.live) uiText(c, `${Math.round(v * 100)}%`, 0, -59, 19.5,');
  change('const r=w*(wide?.043:.039);','const r=wide ? Math.min(w,h)*.077 : w*.039;');
  change('const sx=w*(wide?.24:.5),sy=h*(wide?.23:.49);',
    'const sx=w*(wide?(w<h?.27:.235):.5),sy=h*(wide?(w<h?.265:.235):.49);');
  change("el.artT=t*.49+.05*soundFrame.tail;","el.artT=t*.69+.12*soundFrame.tail;");
  change('</head>','<style>#scene #fx{z-index:0}#scene .prop{position:absolute;z-index:2;width:'+prop+'%}#scene .wings{perspective:1800px;width:'+(vertical?76:43.5)+'%}'+
    '#scene{background:#07050b}#corner{z-index:20!important;left:'+(vertical?53:65)+'px!important;top:'+(vertical?90:47)+'px!important;font-size:'+(vertical?34:28)+'px!important}#corner svg{width:'+(vertical?44:36)+'px!important;height:'+(vertical?44:36)+'px!important}#corner.paperBg svg{color:#b82b69!important}'+
    '#scene .dial .read svg{width:8cqw;height:8cqw}#scene .dial .read{font-size:8.5cqw;font-weight:400}#scene .dial .read small{font:600 3.5cqw/1.6 Arial;letter-spacing:.16em;color:var(--accent)}'+
    '</style></head>');
  h=h.replace(/#corner(?=[ .{])/g,':is(#corner,#paperMark)');
  const a=h.indexOf('  window.recordTime=i=>{'),b=h.indexOf('  function render(){',a);
  if(a<0||b<0)throw Error('放映入口不存在');
  const scene=['helpers.js','album.js','console.js','sliders.js','bloom.js','ensemble.js','sequence.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
  return h.slice(0,a)+'\n;(()=>{\nconst track='+music+';\n'+scene+'\n})();\n'+h.slice(b);
};
