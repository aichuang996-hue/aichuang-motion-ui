// node markers.cjs 重新生成动作表。零基帧号，单位为 60 fps。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'src',f),'utf8').replace(/^\uFEFF/,'');
const clips=JSON.parse(read('cues.json')),map=JSON.parse(read('spectrum.json'));
const pulse=new Function('clips','audioMap',read('tempo.js')+'\nreturn pulse;')(clips,map);
const events=[];
function add(s,stamp,section,move){
  const base=s*2460,f=Math.round(stamp*60);
  assert(f>=0&&f<[2460,1416][s]);
  events.push([s?'滑块':'浮光',stamp.toFixed(4),f, (stamp+41*s).toFixed(4),base+f,section,move]);
}
const g=(...q)=>add(0,...q);
g(1.47,'片头','心形粒子散开');
g(2.50,'片头','花丝绽放，第一组鼓点进入');
g(5.501,'玻璃开关','打开流动光效');
g(5.999,'玻璃开关','打开触控音效');
pulse.roller.forEach((t,j)=>{assert(Math.abs(pulse.minutes(t)-(39-j))<.001);g(t,'日出闹钟','分钟滚轮经过 '+(39-j))});
pulse.ticks.forEach(t=>g(t,'光色旋钮','刻度亮起 · '+Math.round(pulse.dial(t))+'°'));
g(11.500,'亮度','触碰亮度条');
g(11.998,'亮度','亮度推至顶端，光带展开');
g(13.502,'光带','低频拉开光带，高频照亮边缘');
const wording='给短片配乐';
pulse.typed.forEach((t,j)=>g(t,'输入框','输入「'+wording[j]+'」'));
g(16.493,'待办','按下添加键');g(17.748,'待办','勾选最后一项');
g(18.506,'进度条','完成度达到 100%');
for(const t of [20.350,20.493,20.582,20.699,20.816,20.883,20.998,21.099,21.253])
  g(t,'计时器','连续调节 · '+Math.round(pulse.adjust(t))+' 分钟');
g(21.614,'计时器','启动倒计时');
g(23.346,'世界时钟','展开地点选择');g(24.604,'世界时钟','选中新西兰，切换到月夜');
g(25.746,'日历','日期亮起');
g(27.5,'山谷','鼓声退后，星光随旋律起伏');
g(30.506,'蝶翼','金色光点爆开，蝶翼展开');
g(31.5,'蝶翼','展翅靠近镜头');g(36.5,'蝶翼','回到播放器');
g(37.36,'壁纸','选择蝴蝶图样');g(37.805,'壁纸','选择 4∶3');g(38.382,'收藏','点亮爱心');g(39.50,'总览','浮光组件聚齐');
const actions=['音浪停靠','越界回弹','镜片经过刻度','表情变化','磁力吸附','水滴换向','明暗切换','积木碰撞','滑环停靠','钢球回弹'];
for(const [i,clip] of clips.entries()){
  const a=pulse.borders[i],b=pulse.borders[i+1];
  add(1,a,clip.name,i?'圆形转场中心':'音浪起滑');
  let prev=-1;
  for(let frame=Math.ceil(a*60);frame<b*60;frame++){
    const v=pulse.phases[i](frame/60);assert(v>=prev&&v<=1&&v>=0);prev=v;
  }
  for(const [j,v] of pulse.touch[i].entries()){
    assert(v>a&&v<b);
    if(clip.cues[j]>0)assert(Math.abs(pulse.phases[i](v)-clip.cues[j]/(clip.end-clip.start))<.000001);
    add(1,v,clip.name,actions[i]+' · '+(j+1));
  }
}
add(1,pulse.borders[10],'总览','十款滑块依次高亮');
add(1,21.117,'片尾','转入品牌音浪');
for(const [j,stamp] of [21.5884,22.0549,22.5263,22.9927,23.4632].entries())
  add(1,stamp,'片尾',j===4?'音浪落稳':'跟拍换向 · '+(j+1));
events.sort((a,b)=>a[4]-b[4]);
const rows=[['原声','片段时间（秒）','片段帧号','4K 合集时间（秒）','4K 合集帧号','画面','动作'],...events];
fs.writeFileSync(path.join(__dirname,'动作落点表.csv'),'\ufeff'+rows.map(line=>line.join(',')).join('\r\n')+'\r\n','utf8');
console.log(events.length,'动作时间点',map.reduce((n,x)=>n+x.beats.length,0),'节拍标记');

