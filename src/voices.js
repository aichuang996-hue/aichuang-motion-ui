// AI闯 | 合成器。浏览器即时交互、演示和离线混音共用这一组音色。
// 所有激励都来自阻尼振动、调频和带通噪声，无录音采样。
function aiChuangVoices(rate=44100){
  const {abs,sin,cos,exp,log,pow,max,min,sqrt}=Math, tau=2*Math.PI, dt=1/rate;
  const sounds=new Map(),C=261.625565;
  function make(key){
    let a,seed=12347;
    for(const ch of key)seed=(Math.imul(seed,31)+ch.charCodeAt(0))|0;
    function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
    function begin(len){a=new Float32Array(Math.ceil(rate*len))}
    // 简短的击发，弯音在接触后回落。复合共鸣使用少量非谐波倍频。
    function tone(hz,gain,decay,attack=.001,bend=0,fall=.013,start=0,fm=0,ratio=2){
      let phase=0,v=gain,r=exp(-dt/decay),p=1,u=exp(-dt/attack),d=bend,h=exp(-dt/fall),m=fm;
      const w=tau*hz*dt,end=min(a.length,Math.ceil((start+decay*8)*rate)),f=exp(-dt/(decay*.46));
      for(let i=Math.round(start*rate);i<end;i++){
        phase+=w*(1+d);
        a[i]+=v*(1-p)*(fm?sin(phase+m*sin(phase*ratio)):sin(phase));
        v*=r;p*=u;d*=h;m*=f;
      }
    }
    // 动态中心频率双二阶带通。归一化不同频带和共振宽度下的冲击。
    function noise(f1,f2,q,gain,attack,decay,start=0,duration=decay*6,wobble=0){
      const n=Math.ceil(duration*rate),from=Math.round(start*rate),to=min(from+n,a.length);
      let x1=0,x2=0,y1=0,y2=0,c1=0,c2=0,k=0,amp=1,v=gain,p=1;
      const r=exp(-dt/decay),ar=exp(-dt/attack);
      for(let i=from,j=0;i<to;i++,j++){
        if(!(j&31)){
          const v=j/n,f=f1*pow(f2/f1,v)*(1+wobble*sin(tau*v*4.4));
          const omega=tau*min(rate*.465,f)*dt,alpha=sin(omega)/(2*q);
          k=alpha/(1+alpha);c1=2*cos(omega)/(1+alpha);c2=(alpha-1)/(alpha+1);
          amp=1/sqrt(k+.002);
        }
        const x=rand(),y=k*(x-x2)+c1*y1+c2*y2;
        x2=x1;x1=x;y2=y1;y1=y;
        const fade=min(1,(to-i)/(.02*rate));
        a[i]+=amp*y*v*(1-p)*fade;
        v*=r;p*=ar;
      }
    }
    function modes(base,vol,decay,list,initial=.001,offset=0){
      for(const [ratio,level,life=1] of list)tone(base*ratio,vol*level,decay*life,initial,.018,.0021,offset);
    }
    function body(f=430,g=1,at=0){tone(f,g,.014,.00053,.55,.004,at);tone(f*1.81,.35*g,.007,.0004,.18,.003,at)}
    function pin(f=2600,v=.35,at=0){noise(f,f*.7,1.4,v,.00025,.0032,at,.021)}
    switch(key){
      case 'down':
        begin(.073);body(332,.86);pin(1740,.31);tone(135,.26,.015,.0012);break;
      case 'up':
        begin(.075);body(545,.95);pin(2360,.26);tone(1326,.16,.01,.0012);break;
      case 'key':
        begin(.066);pin(3420,.41);body(644,.69);noise(1630,995,2,.25,.0008,.0063);tone(211,.36,.009,.001);break;
      case 'tock':
        begin(.072);body(770,.44);pin(2770,.47);tone(1518,.38,.009,.00034,-.075,.001);break;
      case 'tick':
        begin(.046);tone(956,.65,.004,.0004,.31,.0017);tone(1975,.24,.0049,.00032);pin(3190,.31);break;
      case 'catch':
        begin(.133);pin(2240,.47);body(328,1);tone(128,.49,.023,.0006,.4,.009);
        tone(802,.22,.017,.0014,.2,.008,.003);tone(1430,.14,.007,.0007);break;
      case 'switchOn':
      case 'switchOff':{
        const on=key==='switchOn';begin(.125);
        body(on?365:545,.38);pin(2300,.17);
        const hit=on?.019:.015;
        body(on?633:346,.92,hit);pin(on?2920:1560,.39,hit);
        tone(on?1045:713,.25,.015,.0009,.08,.003,hit);
        tone(on?220:173,.42,.019,.00091,.52,.005,hit);break;
      }
      case 'check':
        begin(.205);pin(2340,.22);body(441,.63);tone(781,.40,.027,.0018,-.136,.006);
        tone(1174,.21,.026,.0014,-.18,.006,.031);break;
      case 'love':
        begin(.36);tone(327,.76,.035,.003,-.55,.008,0,.14);
        tone(784,.35,.06,.002,-.2,.012,.026);
        tone(1175,.18,.055,.003,0,.01,.061);pin(3260,.16);break;
      case 'glass':
        begin(.295);pin(3650,.23);body(698,.68);
        modes(1046,.43,.05,[[1,1],[1.492,.22,.66],[2.65,.17,.34],[4.15,.07,.28]],.001);break;
      case 'detent':
        begin(.129);pin(3080,.55);body(301,.74);tone(186,.43,.019,.00053,.18,.006);
        modes(1245,.65,.012,[[1,1],[1.71,.42,.62],[2.76,.12,.7]],.00055);
        pin(1990,.17,.011);tone(610,.26,.012,.00023,.05,.003,.012);break;
      case 'spring':
        begin(.456);pin(1770,.18);tone(135,.83,.042,.0012,.87,.017);
        for(let i=0;i<3;i++){
          let phase=0;
          for(let j=0;j<a.length;j++){
            const t=j*dt,f=(208+i*207)*(1+.36*exp(-t*11)*cos(t*54)+.36*exp(-t*10));
            phase+=tau*f*dt;
            a[j]+=(1-exp(-t*530))*exp(-t*(12+4*i))*sin(phase)*(1-.3*cos(t*50))*.8/(i+1);
          }
        }
        break;
      case 'pop':
        begin(.172);pin(1580,.16);tone(521,.753,.026,.002,-.48,.014);
        tone(1130,.2,.016,.0009,-.77,.012);tone(201,.43,.022,.003,-.34,.012);break;
      case 'drop':
        begin(.3);tone(229,.44,.018,.002,.55,.008);
        tone(885,.68,.037,.003,-.66,.018);tone(1720,.152,.025,.004,-.69,.019);
        tone(1384,.152,.021,.004,-.47,.012,.061);noise(2710,1500,1,.085,.003,.027);break;
      case 'block':
        begin(.159);pin(2870,.47);tone(146,.56,.026,.001,1.1,.009);
        modes(402,.78,.018,[[1,1],[1.81,.51,.87],[2.69,.37,.64],[4.34,.23,.64]],.00055);
        noise(865,421,1.4,.29,.0005,.011);break;
      case 'steel':
        begin(.29);body(182,.85);pin(2460,.49);tone(94,.53,.034,.0012,.78,.011);
        modes(690,.55,.037,[[1,1],[1.67,.54,1.17],[2.91,.29,.68],[4.55,.26,.58],[6.823,.12,.47]],.0006);
        noise(776,322,2,.17,.0006,.012);break;
      case 'silver':
        begin(.213);pin(2900,.51);body(390,.62);
        modes(1140,.55,.032,[[1,1],[2.13,.35,1.18],[3.62,.15,.58],[4.26,.07,.61]],.00075);break;
      case 'spark':
        begin(.57);modes(1046,.73,.105,[[1,1],[2.001,.25,.64],[3.016,.055,.81],[4.41,.013,.35]],.003);
        noise(4912,3500,1,.055,.002,.024);break;
      case 'whoosh':
      case 'wing':
      case 'slide':
      case 'gust':{
        const w=key==='wing',g=key==='gust',s=key==='slide';
        const l=w?.158:g?.98:s?.23:.47;begin(l);
        noise(w?725:g?174:360,g?1880:w?2635:1730,1.08,.48,l*.11,l*.58,0,l,.08);
        noise(g?1470:3060,g?3620:610,1.48,w?.31:.225,l*.26,l*.53,0,l,.1);
        noise(121,365,.77,.37,l*.24,l*.35,0,l);
        for(let i=0;i<a.length;i++)a[i]*=pow(max(0,sin(Math.PI*i/a.length)),w?1.05:1.8);
        break;
      }
      case 'thread':
        begin(1.08);noise(690,4340,2.4,.116,.225,.69,0,1.08,.09);
        for(let j=0;j<11;j++)tone(392*pow(2,[0,3,7,10,12,15,19,22,24,27,31][j]/12),.14,.101,.019,-.04,.041,j*.058);
        break;
      case 'bloom':
        begin(1.45);noise(5640,1320,1,.11,.021,.266);
        tone(109,.72,.136,.005,1.04,.047);
        for(let j=0;j<5;j++)tone(392*pow(2,[0,7,12,15,19][j]/12),.245,.30,.008,.006,.1,.012*j,.16,3.01);
        break;
      case 'swipe':
        begin(.24);noise(330,1320,1.4,.67,.014,.046);noise(2360,741,1,.14,.027,.049);
        tone(230,.46,.041,.008,.64,.041);break;
      case 'snap':
        begin(.206);pin(4430,.78);tone(426,1,.013,.00024,.3,.003);
        noise(1850,1540,1.25,.68,.0004,.018);noise(4810,2440,1,.38,.00065,.027,.009);
        body(246,.46,.014);break;
      case 'kick':
        begin(.376);tone(53,1,.116,.00087,2.68,.016);tone(106,.23,.055,.001,1.94,.018);
        tone(892,.28,.0046,.00034,2.75,.0038);pin(2520,.18);break;
      case 'clap':
        begin(.25);
        for(const j of [0,.007,.013,.021]){
          noise(1480,965,1.38,.67,.0004,j>.02?.037:.00255,j);
          noise(4300,2600,1.1,.28,.0003,j>.02?.019:.0024,j);
        }
        tone(184,.38,.029,.001,.41,.004);break;
      case 'hat':
      case 'openHat':{
        const decay=key==='hat'?.016:.065;
        begin(decay*6);noise(7200,5950,1.87,.43,.00046,decay);
        noise(10300,8910,1.3,.51,.00022,decay*.87);
        for(let f of [5705,6840,8283,9557,12353])tone(f,.088,decay,.00036,0,.01,0,.65,1.031);
        break;
      }
      case 'rim':
        begin(.112);noise(2450,1180,2.6,.37,.00026,.011);tone(713,.54,.014,.0008,.19,.007);tone(457,.54,.011,.00054);break;
      case 'bass':
        begin(.57);tone(C/4,.99,.233,.002,.1,.018,0,.77,1);tone(C/2,.28,.082,.003,.09,.018);
        tone(C*.75,.152,.079,.0014,.1,.013,0,.5);break;
      case 'pluck':
        begin(.66);tone(C,.67,.148,.0028,.004,.02,0,.34,1.997);
        tone(C*2,.255,.064,.0024,.011,.012);tone(C*3.008,.132,.049,.001);
        tone(C*5.023,.066,.032,.002);noise(1517,871,1.6,.075,.00083,.018);break;
      case 'reed':
        begin(.696);
        for(let det of [.995,1.006]){
          for(let j=1;j<=8;j++){
            const k=[0,.51,.237,.147,.086,.063,.034,.026,.024][j];
            tone(C*det*j,k,.192/(1+.26*j),.009+.0014*j,-.076,.011);
          }
        }
        noise(1350,1041,2,.06,.004,.047);break;
      case 'pad':
        begin(3.1);
        for(let det of [.996,1.003]){
          tone(C*det,.48,1,.084,.003,.17,0,.17,2.004);
          tone(C*det*2,.115,.82,.062);tone(C*det*3,.052,.456,.055);
        }break;
      default:throw Error('Unknown voice '+key);
    }
    let dc=0,peak=1e-7;
    for(let i=0;i<a.length;i++){
      dc+=.0028*(a[i]-dc);a[i]=(a[i]-dc)*min(1,(a.length-i)/min(a.length*.22,rate*.025));
      peak=max(peak,abs(a[i]));
    }
    for(let i=0;i<a.length;i++)a[i]/=peak;
    return a;
  }
  function get(name){if(!sounds.has(name))sounds.set(name,make(name));return sounds.get(name)}
  return {get,rate};
}
if(typeof module!=='undefined'&&module.exports)module.exports=aiChuangVoices;
