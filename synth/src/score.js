// 时间以秒计。片段、完整演示和 MP4 使用相同的轨迹、音色和落点表。
function aiChuangScore(bank,series,clips,tracks,only=0){
  const sr=bank.rate, {sin,cos,PI,max,min,sqrt,pow,abs,exp}=Math, TAU=2*PI;
  const base=only?clips[only-1].start:0;
  const duration=only?clips[only-1].end-base:series?clips[clips.length-1].end:41;
  const n=Math.round(duration*sr),blank=()=>new Float32Array(n);
  const fx=[blank(),blank()],music=only?null:[blank(),blank()],markers=[],ducks=[];
  let seed=12345671;
  function rand(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
  const sat=x=>max(0,min(1,x)),clampPan=x=>max(-.98,min(.98,x));
  const midi=x=>pow(2,x/12);
  function put(bus,t,sound,level,rate=1,pan=0,len=0){
    const pcm=bank.get(sound),start=Math.round((t-base)*sr),p=(1+clampPan(pan))*PI*.25;
    const l=level*cos(p),r=level*sin(p),size=min((pcm.length-1)/rate,len>0?len*sr:Infinity);
    const end=min(n,Math.floor(start+size)),edge=min(sr*.015,size*.245);
    for(let i=max(0,start);i<end;i++){
      const x=(i-start)*rate,j=x|0;
      const v=(pcm[j]+(pcm[j+1]-pcm[j])*(x-j))*min(1,(end-i)/edge);
      bus[0][i]+=v*l;bus[1][i]+=v*r;
    }
  }
  function hit(t,name,gain=.42,pitch=1,pan=0,primary=true){
    put(fx,t,name,gain*({gust:.54,wing:.65,spark:.775,thread:.67,bloom:.86,swipe:.67,slide:.75}[name]||1),pitch,pan);
    if(primary){
      markers.push([Math.round((t-base)*1e5)/1e5,name,Math.round(1000*gain)/1000,Math.round(100*pan)/100]);
      if(gain>.21)ducks.push([t-base,min(.52,.13+.55*gain),.093]);
    }
  }
  // 随位置、速度和运动方向改变摩擦带宽、音高、声像，保留静止段的安静。
  function rub(t,len,values,style,gain=1,side=0){
    const [lo,hi,body,breath,pan,grit]={
      wave:[202,478,.045,.122,.83,.096],elastic:[177,324,.034,.079,.74,.164],
      lens:[480,1130,.009,.086,.74,.39],mood:[254,571,.036,.054,.56,.05],
      snap:[350,1200,.022,.108,.65,.07],temperature:[205,448,.019,.056,.58,.02],
      daylight:[206,492,.021,.083,.52,.016],blocks:[230,355,.016,.11,.64,.34],
      range:[528,1161,.01,.072,.86,.29],gravity:[85,254,.037,.215,.86,.49],
      glow:[257,857,.022,.085,.71,.12],ring:[209,703,.012,.064,.45,.3]
    }[style];
    const start=Math.round((t-base)*sr),m=Math.round(len*sr),z=values.length-1;
    let phase=0,amp=0,noise=0,noise2=0,old=0,env=0,v=0,vel=0,gl=0,gr=0,f=0,fr=0,texture=0;
    const grain=style==='gravity'?1:0;
    let reson=0,band=0,coef=0,level=0;
    for(let j=0;j<m;j++){
      const i=j+start;
      if(i>=n)break;
      if(!(j&15)){
        const x=j/m*z,idx=x|0;v=(values[idx]+(values[idx+1]-values[idx])*(x-idx))*.001;
        const speed=(values[min(z,idx+2)]-values[max(0,idx-1)])*.001/(3*len/z);
        vel+=.047*(speed-vel);
        const pos=sat(v);
        const amount=min(1.6,abs(vel))*.68;
        env=pow(min(1,amount),.62);
        const light=pow(pos,.9)*.84+amount*.16;
        const movingPitch=grain?lo+hi*amount:(lo+(hi-lo)*light)*(1+.05*Math.sign(vel));
        f=TAU*movingPitch/sr;
        const width=min(.92,(movingPitch*(grain?1.9:5.3))*TAU/sr);
        fr=width/(1+width);
        const p=(1+clampPan((pos*2-1)*pan+side*.19))*PI*.25;
        gl=cos(p);gr=sin(p);
        texture=1-grit*(.45+.45*cos(v*(grain?91:264)*TAU));
        coef=2*sin(PI*(movingPitch*(style==='wave'?1.44:1.1)+320)/sr);
        level=style==='wave'?.025:.021;
      }
      amp+=(env-amp)*(env>amp?.0041:.0023);
      phase+=f*(1+.006*sin(j*.00192));
      const raw=rand();noise+=fr*(raw-noise);noise2+=fr*.28*(noise-noise2);
      reson+=coef*band;band+=coef*(raw-reson-.19*band);
      const wind=((noise-noise2)*breath*1.59+level*band)*texture;
      const tone=body*(sin(phase+.12*sin(phase*1.96))+.106*sin(phase*2)+.043*sin(phase*3));
      const sample=(tone+wind)*amp*min(1,j/(sr*.005),(m-j)/(sr*.015))*gain;
      if(i>=0){fx[0][i]+=sample*gl;fx[1][i]+=sample*gr}
    }
  }
  function sliderSection(c,paths){
    const t=c.start,len=c.end-t,id=c.id,cue=c.cues;
    let seq=0;
    for(let j=0;j<paths.length;j++)rub(t,len,paths[j],c.key,id===1?.85:.92,paths.length>1?2*j-1:0);
    function at(tm,k=0){
      const v=paths[k],p=sat(tm/len)*(v.length-1),i=p|0;
      return sat((v[i]+(v[min(v.length-1,i+1)]-v[i])*(p-i))*.001)
    }
    function tickByPosition(steps,vol,key='tick',gap=.036){
      for(let j=0;j<paths.length;j++){
        const v=paths[j];let last=-1;
        for(let i=1;i<v.length;i++){
          const x=sat(v[i-1]/1000),y=sat(v[i]/1000),d=Math.sign(y-x);
          if(!d||Math.floor(x*steps)===Math.floor(y*steps))continue;
          const when=(i-1+sat(((d>0?Math.ceil(x*steps):Math.floor(x*steps))/steps-x)/(y-x)))*len/(v.length-1);
          if(when-last<gap||cue.some(k=>abs(k-when)<.04))continue;
          hit(t+when,key,vol*(.86+rand()*.1),.81+y*.38+rand()*.032,(y-.5)*1.5,false);
          last=when;
        }
      }
    }
    if(id===1){
      hit(.011,'down',.14,1.07,-.3);
      for(const tm of [.012,.592,1.081,1.62,2.048]){
        const y=at(tm);
        hit(tm,'slide',.084,1.08+rand()*.07,(y-.5)*1.4,false);
      }
      tickByPosition(29,.054,'tick',.038);
    }
    if(id===2){hit(t+.27,'key',.118,.87,-.68,false);hit(t+1.18,'key',.123,1.15,.68,false)}
    if(id===3)tickByPosition(40,.098,'tick',.021);
    if(id===5)for(let j=1;j<cue.length;j++)hit(t+cue[j]-.068,'swipe',.22,1.91,at(cue[j])*1.3-.65,false);
    if(id===6){hit(t+.34,'pop', .096,.87,.21,false);hit(t+.812,'drop',.12,.68,-.18,false)}
    if(id===7){hit(t+.19,'spark',.095,.69,-.35,false);hit(t+.41,'gust',.22,.86,.1,false)}
    if(id===8)tickByPosition(8,.167,'block',.042);
    if(id===9)tickByPosition(17,.104,'tick',.044);
    for(const tm of cue){
      const x=at(tm),p=(x-.5)*1.32,when=t+tm;
      switch(id){
        case 1:
          hit(when,'catch',seq<2?.458:.427,.823+.21*x,p);
          if(seq<2)hit(when+.002,'snap',.263,1.367,p,false);
          hit(when+.004,'pop',.083,.6+.22*x,p,false);
          if(seq===2)hit(when,'snap',.34,1,0,false);
          break;
        case 2:
          hit(when,'spring',.38,seq?.98:.85,seq?.52:-.52);
          hit(when+.059,'catch',.228,1.18,seq?.24:-.31,false);break;
        case 3:
          hit(when,'glass',.283,.75+.47*x,p);break;
        case 4:
          hit(when,'pop',seq===0?.131:.361,.71+.47*x,p);
          if(seq===3){hit(when+.054,'spark',.105,1.12,.44,false);hit(when+.128,'spark',.086,1.5,.57,false)}break;
        case 5:
          hit(when,'detent',.53,.84+.31*x,p);break;
        case 6:
          hit(when,'drop',seq===0?.207:.365,.73+.38*x,p);break;
        case 7:
          hit(when,'glass',.318,.84,.04);hit(when+.13,'spark',.147,1.253,.38,false);hit(when+.29,'spark',.086,1.677,.57,false);break;
        case 8:
          hit(when,'block',[.48,.493,.6][seq],[1.1,.937,.762][seq],p);
          if(seq===2){hit(when+.012,'kick',.394,1.37,.21,false);hit(when+.047,'check',.302,1.077,.39,false);hit(when+.113,'spark',.19,1.253,.3,false)}
          break;
        case 9:
          hit(when,'silver',seq===2?.363:.296,.9+x*.21,-.53);
          hit(when+.013,'silver',.233,1.1+at(tm,1)*.046,.53,false);
          if(seq===2)hit(when,'catch',.273,.9,0,false);break;
        case 10:
          hit(when,'steel',[.562,.657,.337][seq],[.94,.84,1.16][seq],p);
          if(seq<2)hit(when+.003,'kick',.27,1.59,p*.48,false);
          else hit(when+.106,'check',.264,1.11,.38,false);
          break;
      }
      seq++;
    }
    if(!only&&id<10)hit(c.end-.166,'slide',id===7?.267:.154,1.17+(id%3)*.133,seq%2?.21:-.23,false);
  }
  function glowSection(){
    function motion(t,dur,from,to,kind,vol){
      const a=Array.from({length:61},(_,i)=>1000*(from+(to-from)*(.5-.5*cos(PI*i/60))));
      rub(t,dur,a,kind,vol);
    }
    function rush(arr){
      for(const [time,pan,gain=.21,rate=1] of arr)hit(time,'whoosh',gain*.58,rate*1.24,pan,false)
    }
    // 开场光点、收拢、绽放。第一下完整底鼓与花心同时打开。
    hit(.026,'glass',.181,.75,-.06);hit(.09,'spark',.095,1.12,.18);
    hit(.43,'slide',.166,.88,-.08,false);hit(.974,'love',.352,1.04);
    hit(1.469,'snap',.453,1.068);hit(1.524,'thread',.23,1);
    hit(1.982,'bloom',.452,.99);hit(3.096,'spark',.14,1.12,.15,false);
    rush([[1.342,-.17,.3,.67],[3.182,.35,.273,.48],[4.84,-.39,.256,.8],[6.23,.41,.313,.8],[8.37,-.18,.268,.73],[10.42,.5,.318,.828]]);
    hit(4.998,'up',.253,1.03,.26);
    hit(5.471,'switchOn',.58,1.017,-.2);hit(5.923,'switchOn',.57,1.112,.35);
    hit(6.888,'glass',.23,.77,.2);
    motion(6.71,1.84,.95,.12,'ring',.8);
    // 10 格分钟滚轮按平滑步进函数的反函数取样，末端逐渐放慢。
    for(let i=0;i<10;i++){
      const time=6.71+1.84*(.5-Math.sin(Math.asin(1-2*(i+.5)/10)/3));
      hit(time,'tock',.283+(i===9?.14:0),1.089-i*.022,.16);
    }
    hit(8.545,'catch',.379,.86,.085);
    for(let i=1;i<=24;i++){
      const time=8.55+2.24*(.5-Math.sin(Math.asin(1-2*i/24)/3));
      const major=(i+3)%6===0;
      hit(time,major?'detent':'tick',major?.39:.139,.984+.14*cos(i*PI/12),-.21+.16*sin(i*PI/12),major);
    }
    motion(8.55,2.24,0,1,'ring',1);
    hit(10.795,'catch',.3,1.12,-.23);hit(11.453,'down',.339,1,-.23);
    motion(11.44,.81,.08,1,'glow',.976);
    for(let j=1;j<=9;j++)hit(11.44+.81*(.5-sin(Math.asin(1-j/5)/3)),'tick',.124,.79+j*.056,.11*j-.56,false);
    hit(11.776,'thread',.283,1.156,-.03,false);hit(12.25,'bloom',.377,1.11,.18);
    hit(12.46,'gust',.345,.65,-.26,false);hit(13.74,'gust',.321,.67,.3,false);
    rush([[14.32,-.21,.26,.91],[15.23,-.125,.204,1.15],[16.26,.26,.23,.78],[17.25,-.14,.154,1],[18.19,.24,.339,.8]]);
    hit(15.02,'check',.408,.943,-.28);hit(15.47,'check',.406,1.06,-.24);
    for(let i=1;i<=5;i++)hit(15.57+.75*(.5-sin(Math.asin(1-i/3)/3)),'key',.312+rand()*.044,.95+rand()*.115,-.23+.033*i);
    hit(16.35,'pop',.44,1.19,.31);
    hit(17.85,'check',.48,1.144,-.23);motion(17.72,.81,.61,1,'glow',1.2);
    hit(18.508,'spark',.317,1.12,.53);
    motion(18.23,1.51,.028,.86,'ring',1.09);
    hit(19.73,'glass',.318,.917,.11);
    for(let i=0;i<17;i++){
      const tt=20.03+1.02*(.5-sin(Math.asin(1-2*(i+.5)/17)/3));
      hit(tt,i===16?'catch':'tock',i===16?.361:.184,.8+.021*i,.09*sin(i*.5),i===16);
    }
    hit(21.36,'switchOn',.475,.94,.04);hit(21.385,'pop',.244,.77,.09,false);
    rush([[21.665,.31,.271,.71],[23.18,-.37,.202,.866],[24.4,.29,.29,.69],[25.791,.08,.25,.485],[26.49,-.07,.282,.456]]);
    hit(22.86,'up',.25,1,-.26);hit(23.302,'catch',.412,1.054,.52);
    hit(23.686,'tick',.231,.89,.27);hit(24.172,'tick',.254,1,.19);
    hit(24.55,'silver',.399,1.1,.21);hit(24.562,'spark',.195,.888,-.37,false);
    hit(25.489,'pop',.318,.943,.39);
    // 月夜留白，翼尖掠过时位置跟随蝶身沿曲线移动。
    hit(27.32,'spark',.18,.747,-.42);hit(27.89,'spark',.122,1.119,-.216);
    hit(28.844,'thread',.202,.85,.05);
    hit(29.566,'gust',.23,.635,.04,false);hit(30.496,'bloom',.457,1.048,.07);
    const E=x=>sat(x)**2*(3-2*sat(x));
    for(let i=1;i<28;i++){
      let tt=30+i*.254;
      for(let k=0;k<3;k++){
        const phase=12*tt+sin(3*tt);
        tt-=(phase-(Math.round((phase-PI*.5)/PI)+.5)*PI)/(12+3*cos(3*tt));
      }
      const x=.52*sin(E((tt-31)/3.7)*TAU);
      const prominence=E((tt-30)/.97)*(1-E((tt-36)/.89));
      if(i%2===0)hit(tt-.073,'wing',(.126+.104*cos((tt-31.1)*1.18)**2)*prominence,.83+rand()*.137,x,false);
    }
    rush([[30.57,-.19,.185,.89],[31.513,.52,.31,.77],[33.129,-.59,.28,.806],[34.271,.25,.228,.759],[35.029,.17,.194,.64],[37.971,-.27,.266,.846]]);
    hit(33.71,'love',.292,1.155,.37);hit(36.26,'glass',.323,.845,.04);
    hit(36.898,'detent',.338,.977,.336);hit(37.459,'catch',.455,1.087,.29);hit(37.71,'love',.397,1.054,.32);
    hit(38.44,'thread',.27,1.11,.177,false);
    hit(39.498,'snap',.28,.965,.11);hit(39.506,'bloom',.374,.936);hit(39.632,'spark',.229,1.12,.24,false);
  }
  function backing(){
    const beat=series?60/128:.5,zero=series?1.46875:2;
    const at=(b)=>zero+b*beat;
    const drums=(b,key,vol,tune=1,pan=0)=>put(music,at(b),key,vol,tune,pan);
    const note=(b,key,num,gain,l,pan=0,detune=0)=>{
      const center=key==='bass'?36:60;
      put(music,at(b),key,gain,midi(num-center+detune),pan,l*beat);
    };
    // 低频先落，军鼓、闭镲和错开的短弦分句在控件的空隙里应答。
    const chordBook=series?
       [[38,[50,57,60,65,69]],[34,[53,57,62,65,70]],[36,[52,55,58,62,67]],[33,[52,57,61,64,69]]]:
       [[36,[51,55,58,62,67]],[32,[51,55,60,63,67]],[39,[50,55,58,63,67]],[34,[53,58,60,62,65]],
        [36,[51,55,60,62,67]],[32,[51,55,58,60,63]],[29,[53,56,60,63,67]],[31,[53,55,59,62,67]]];
    const final=series?39:75;
    for(let b=0;b<final;b++){
      const x=b%4,bars=Math.floor(b/4),[root,ch]=chordBook[bars%chordBook.length],sec=at(b);
      const bridge=series?(sec>=14.115&&sec<=16.81):(sec>=27&&sec<30.5);
      const thin=!series&&(sec>11.9&&sec<15.49||sec>17.8&&sec<21.37);
      if(bridge){
        if(series){
          if(x===0||x===2)drums(b,'hat',.076,.93);
        }else{
          if(!(b%2))note(b,'pluck',ch[(x+1)%4]+12,.137,1.55,x===0?-.3:.38);
          if(b===51||b===53||b===55)drums(b,'rim',.063,1.05,-.29);
        }
        continue;
      }
      const baseWeight=thin?.846:1;
      const swing=series?.018:.024;
      const weight=series?1.035:1.245;
      drums(b,'kick',weight*baseWeight*(x===0?.51:.421),series?1.032:.943);
      if(x%2){
        drums(b+.004,'clap',baseWeight*(series?.347:.34),1.03+.033*rand(),-.054);
        drums(b+.019,'rim',.123*baseWeight,.733,.146);
      }
      if(b>0&&x===3&&bars%2===0)drums(b+.77,'kick',baseWeight*.18,1.093);
      drums(b+.5+swing,'openHat',baseWeight*((series?.161:.139)+rand()*.021),.97+rand()*.097,x%2?.32:-.27);
      if(!thin){
        drums(b+.012,'hat',.075+rand()*.012,1.01,x%2?-.23:.24);
        if((x===3||bars%2===1)&&b>0)drums(b+.75+swing,'hat',.057,1.13,-.294);
        if(x===1&&bars%2===1)drums(b+.75+swing,'rim',.091,1.135,.33);
      }
      const rootNote=root;
      if(x===0||x===2)note(b+.022,'bass',rootNote,(series?.353:.422)*baseWeight,x===2?.42:.55);
      note(b+.506,'bass',rootNote+(x===3?7:x===1&&bars%2?12:0),(series?.376:.461)*baseWeight,.378);
      if(!thin&&x===3)note(b+.781,'bass',rootNote+12,.19,.16);
      if(!series){
        if(!thin||x===1){
          const when=b+[.749,.24,.46,.243][x]+swing;
          const which=(x+bars)%3;
          for(let k=0;k<3;k++){
            const pitch=ch[(k+which)%5]+(k===2&&x===1?12:0);
            note(when+.008*k,'pluck',pitch,baseWeight*[.158,.145,.147][k],x===2?.48:.34,[-.35,.253,.033][k]);
          }
        }
        if(!thin&&(x===0||x===3)){
          const ix=bars%2===0?3:4;
          note(b+(x===0?.01:.52),'reed',ch[ix]+(x===3?-5:0),.176,x===0?.463:.285,.18);
        }
      }else{
        // 明亮短铜管、弹性低音，积木和钢球的强落点留给音效。
        if(b<35){
          const motif=[1,3,2,0,2,3,4,2,1,3,1,2,4,3,0,1];
          const idx=motif[b%16],when=b+[.125,.025,.25,.056][x];
          note(when,'reed',ch[idx]+(idx<2?12:0),.237,x%2?.46:.655,.171);
          note(when+.006,'reed',ch[0],.127,.298,-.196,.038);
          if(x===0||x===2)note(b+.66,'pluck',ch[(idx+1)%5]+12,.166,.222,-.375);
          if(x===1||x===3)note(b+.51,'pluck',ch[2],.121,.279,.24);
        }
      }
      if(x===0){
        for(let k=0;k<3;k++)note(b+.012*k,'pad',ch[k],thin?.032:.054,3.94,[-.58,.47,-.075][k]);
      }
    }
    if(!series){
      [0,1.01,1.52,2.44].forEach((b,i)=>note(-4+b,'pluck',[67,63,60,55][i],.105,.64,.19*cos(3*i)));
      for(let j=0;j<3;j++)note(-4,'pad',[51,55,60][j],.036,3.84,(j-1)*.42);
      [60,63,67,70].forEach((k,i)=>note(50+i*.054,'pad',k,.048,6.6,(i-1.5)*.32));
      note(-3.92,'bass',36,.086,1.16);
      note(-2.05,'bass',32,.088,1);
      note(50.03,'bass',32,.162,1.86);note(52.01,'bass',34,.13,1.6);
      note(53.98,'bass',36,.15,1.76);note(55.96,'bass',31,.142,1.09);
      [0,1.25,2.51,3.75].forEach((d,i)=>note(50+d,'pluck',[67,70,75,74][i],.099,1.2,.28*cos(3*i)));
      drums(57,'kick',.5,.925);drums(75,'kick',.493,.95);
      [48,55,60,63,67,74].forEach((k,i)=>note(75+i*.011,'pluck',k,.114,2.3,.36*cos(i*3)));
    }else{
      [0,1,2,3].forEach(k=>note(28.5+k*.246,'pluck',chordBook[0][1][k],.12,.3,.2*cos(3*k)));
      note(28.1,'bass',33,.247,.58);
      for(let k=0;k<6;k++)drums(29.28+k*.232,'hat',.042+.017*k,.92+.04*k,(k%2?-.25:.25));
      drums(31,'kick',.485,.983);note(31.04,'bass',33,.29,.67);
      drums(38.018,'rim',.13,.79);note(38,'bass',38,.3,.73);
      note(38,'pluck',62,.157,.68,.135);note(38,'pluck',69,.143,.68,-.16);
    }
  }
  // 少量交叉早反射，保留干声的攻击。让配乐在每个具体动作周围短时退让。
  function room(bus,amount){
    const [l,r]=bus;
    for(const [ms,g,cut] of [[17,.66,.46],[33,.51,.39],[54,.42,.34],[91,.34,.28],[139,.27,.26],[221,.18,.25]]){
      const dl=Math.floor(sr*ms*.001),dr=dl+Math.round(.0067*sr),send=amount*g;
      let a=0,b=0;
      for(let i=dr;i<n;i++){a+=(r[i-dl]-a)*cut;b+=(l[i-dr]-b)*cut;l[i]+=a*send;r[i]+=b*send}
    }
  }
  function mix(){
    room(fx,only?.061:.157);
    const duck=blank();
    if(music){
      room(music,.187);
      for(const [t,g,len] of ducks){
        const k=Math.round(t*sr);
        for(let i=max(0,k-1100);i<min(n,k+len*4*sr);i++){
          const u=i-k,f=u<0?1+u/1100:exp(-u/(len*sr));
          duck[i]=max(duck[i],g*f);
        }
      }
    }
    const fade=only?.018:.145,head=only?.003:.007;
    let peak=0;
    for(let i=0;i<n;i++){
      const e=sat(i/(sr*head))*sat((n-1-i)/(sr*fade));
      let m=e*(1-duck[i])*(series?.87:.861);
      for(let c=0;c<2;c++){
        fx[c][i]*=e*.97;
        if(music)music[c][i]*=m;
        peak=max(peak,abs(fx[c][i]),music?abs(music[c][i]):0,abs(fx[c][i]+(music?music[c][i]:0)));
      }
    }
    // 对合成后的真峰值留余量，左右声道和两条分轨保持同一增益。
    const volume=only?1.19:series?1.535:1.46;
    const need=blank();
    let env=0;
    for(let j=n-1;j>=0;j--){
      const l=fx[0][j],r=fx[1][j],a=music?music[0][j]:0,b=music?music[1][j]:0;
      const top=max(abs(l+a),abs(r+b),abs(l),abs(r),abs(a),abs(b))*volume;
      const over=max(0,(top-.677)),tgt=over>.001?(1-(.677+.145*(1-exp(-over/.145)))/top):0;
      env=max(tgt,env*.994);need[j]=env;
    }
    for(let j=0,g=0;j<n;j++){
      g=max(need[j],g*.99928);
      const val=volume*(1-g);
      fx[0][j]*=val;fx[1][j]*=val;
      if(music){music[0][j]*=val;music[1][j]*=val}
    }
    return volume;
  }
  if(series){for(const c of clips)if(!only||only===c.id)sliderSection(c,tracks[c.id-1])}
  else glowSection();
  if(!only)backing();
  const gain=mix();
  return {rate:sr,fx,music,duration,gain,markers:markers.sort((a,b)=>a[0]-b[0])};
}
if(typeof module!=='undefined'&&module.exports)module.exports=aiChuangScore;
