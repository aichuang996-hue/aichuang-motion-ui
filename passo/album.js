// 唱片、光丝唱标和真实频谱。唱片沟槽与高光层以不同角速率转动。
let grooveCache,flowerCache;
function groove(){
  if(grooveCache)return grooveCache;
  const c=grooveCache=surface(round(834*D),round(834*D)),g=c.getContext('2d');
  g.translate(c.width/2,c.height/2);g.scale(c.width/834,c.width/834);
  const cone=g.createConicGradient(-.32,0,0);
  for(const [at,col] of [[0,'#130f14'],[.071,'#392532'],[.139,'#13121d'],[.203,'#26212e'],[.254,'#74636a'],[.27,'#372939'],[.34,'#100e17'],[.414,'#151220'],[.418,'#2d2532'],[.51,'#08090e'],[.625,'#272232'],[.72,'#131219'],[.764,'#4d3a48'],[.79,'#665765'],[.852,'#201b29'],[.97,'#18151e'],[1,'#130f14']])cone.addColorStop(at,col);
  g.fillStyle=cone;g.beginPath();g.arc(0,0,388,0,TAU);g.fill();
  function r(l,w,col,from=0,to=TAU){g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.arc(0,0,l,from,to);g.stroke()}
  for(let j=0;j<157;j++){
    const radius=381-j*1.58;
    r(radius,.62+.49*rnd(j),'rgba(0,0,6,'+(.26+.53*rnd(801+j))+')');
    r(radius-.66,.36,'rgba(255,247,248,'+(.04+.27*rnd(j+210))+')');
  }
  for(const j of [149,152,201,248,303,362,379,384]){
    r(j,3,'#0b0710b8');r(j+1,.84,'#ffe6e549');
  }
  r(389,5,'#170b17');r(391,1.1,'#ffd7dd');r(388,2,'#bd5a76a8');
  r(136,7,'#0b0711');r(145,1.6,'#ffd7b5aa');
  r(390,3,'#ffd7b5',3.48,4.61);r(386,1.6,'#ff5482',.26,1.49);
  return c;
}
function flower(){
  if(flowerCache)return flowerCache;
  const c=flowerCache=surface(980,980);
  Afterglow.silk(c.getContext('2d'),411,['#5b091c','#e71c4a','#ff5c04','#ffe7a7','#fff9e6'],0,.44,1.12);
  return c;
}
function spinRecord(x,y,r,angle,power=1){
  group(x,y,r/390,0,()=>{
    wash(0,10,598,'#f71764',.69*power);wash(225,-144,362,'#ff7635',.48*power);
    C.save();C.lineCap='round';
    for(let j=0;j<160;j++){
      const f=j/160*TAU;
      const band=a.levels[round(35*(.5-.5*cos(f*3+.47)))];
      const l=4+(18+26*a.beat)*band*(.47+.61*rnd(j));
      const x=cos(f),y=sin(f);
      line(x*404,y*404,(404+l)*x,(404+l)*y,2.5,j%5?'#f6767899':'#ffd9b7');
    }
    C.restore();
    C.save();C.rotate(.058*sin(angle*2.15)-.02);C.drawImage(groove(),-417,-417,834,834);C.restore();
    C.save();C.rotate(angle);
    for(let j=0;j<15;j++){
      const v=rnd(83+j),l=178+187*rnd(46+j);
      arc(0,0,l,.65+j%3*.39,j%2?'#ffccce48':'#fff8de74',v*TAU,v*TAU+.05+.27*rnd(j));
    }
    ball(0,0,137,gradient(-84,-115,190,240,['#ff9951','#fa2d55','#b6095d','#560a27']));
    arc(0,0,133,1,'#ffe4b399');arc(0,0,108,1.4,'#ffefdc7a');
    for(let j=0;j<2;j++){
      const msg='FMOEL      •      PASSO FUNK      •      ';
      for(let k=0;k<msg.length;k++){
        const th=PI*(k/msg.length+j);
        group(119*sin(th),-119*cos(th),1,th,()=>print(msg[k],0,1,13,700,'#fff5d7'));
      }
    }
    C.save();C.beginPath();C.arc(0,0,106,0,TAU);C.clip();ball(0,0,107,'#270717');
    const l=247+15*a.beat+19*a.low;C.drawImage(flower(),-l/2,-l/2,l,l);C.restore();
    ball(0,0,14,'#342033');arc(0,0,13.8,2,'#fff2d5');ball(0,0,6.6,'#07050a');
    C.restore();
    const theta=angle-.8;arc(0,0,398,2.6,'#ffead2',theta-.72,theta);
    star(398*cos(theta),398*sin(theta),9+13*a.beat,'#fff6df',angle);
    star(-268,-281,17+19*a.bar,'#fff7e3',.25+.4*sin(t));
  });
}
function word(str,x,y,w,h,col,stroke=0){
  C.save();C.font='400 214px Impact, "Arial Black", sans-serif';C.letterSpacing='-3px';C.textAlign='left';C.textBaseline='alphabetic';
  const m=C.measureText(str);
  C.translate(x,y+h);C.transform(w/m.width,0,-.155*h/m.actualBoundingBoxAscent,h/m.actualBoundingBoxAscent,0,0);
  if(stroke){C.strokeStyle=col;C.lineWidth=stroke;C.strokeText(str,0,0)}
  else{C.fillStyle=col;C.fillText(str,0,0)}
  C.restore();
}
function playerRow(w,stopped,playHit){
  const r=35+4*playHit;
  ball(r,0,r,'#fff2db');
  if(stopped){
    C.fillStyle='#1e0a14';C.beginPath();C.moveTo(r-8,-14);C.lineTo(r+14,0);C.lineTo(r-8,14);C.closePath();C.fill();
  }else for(const at of [-8,8])box(r+at-3.8,-12.8,7.6,25.6,2.7,'#1b0913');
  const width=w-196,offset=96;
  for(let j=0;j<62;j++){
    const x=offset+width*j/61;
    const height=5+track.bars[round(j*72/61)]/255*(11+30*a.levels[j%36])*(1+.2*a.beat);
    box(x-1.93,-height/2,3.86,height,3,j/61<t/30?'#ff684c':'#ffe1d3a3');
  }
  print('0:'+two(t>29.57?30:Math.floor(t)),w,1,26,580,'#fff0de','right','Consolas,monospace');
}
function album(end){
  const start=end?28.443:0,age=t-start;
  const enter=end?smooth(28.20,28.443):smooth(0,.316);
  const leave=end?0:smooth(2.106,2.456);
  const brake=end?(1-.8*smooth(29.08,29.65)):1;
  const lift=hit([.316,.886,1.47,2.046,28.443,29.036],.32);
  const rx=V?450:1164,ry=V?502:451;
  const x=mix(rx+(1-enter)*(end?328:(V?24:80)),V?450:426,leave);
  const y=mix(ry+(1-enter)*(V?-27:12),V?484:449,leave);
  const r=(V?329:332)*(1+.035*lift+.027*a.low)*(1-.147*(1-enter))*(1-.15*leave);
  const turn=end?2.8+min(age,1.12)*1.96-max(0,min(age,1.12)-.58)**2*1.8148:1.14+1.84*max(0,age-.316)+1.2*leave;
  spinRecord(x,y,r,turn,.91+.09*brake);
  for(const q of [.316,1.470,2.046,28.443])ripple(q,x,y,526,'#ffaf73',.44,.49);
  const shift=(1-enter)*(end?-.78:-.063)-1.15*leave;
  const ax=V?139:115,ay=V?957:199;
  const scale=(V?1.00:1.01)*(1+.018*lift);
  group(ax+shift*700,ay+(V?leave*340:0),scale,-.061+leave*.08,()=>{
    const bump=hit([.316,1.47,28.443],.34);
    const up=hit([.886,2.046,29.036],.34);
    const orange=gradient(0,172,123,190,['#ffab56','#ff6748','#ff425e']);
    word('PASSO',17-7*bump,0,577+12*bump,172,'#fff1d9');
    word('FUNK',-18-6*up,183,479+12*up,181,orange);
    group(534,274,1+.14*a.beat,.17+.34*age,()=>{
      for(let k=0;k<12;k++){
        C.rotate(PI/6);box(-6,-66,12,66,2,'#ff8b53');
      }
      ball(0,0,16,'#ff8b53');
    });
    star(589,-14,19+9*a.beat,'#ffe6c9',.12);
  },(end?enter:.85+enter*.15)*(1-leave));
  group(ax+11+shift*700,ay+(V?412:421),1,0,()=>{
    print('Fmoel',0,0,41,730,'#fff3e2','left','"Segoe UI",Arial');
    line(141,-14,141,14,1.5,'#fbd4d576');
    print('高燃版',166,1,25,550,'#ffcab1','left','"Microsoft YaHei"',5);
    group(0,90,1,0,()=>playerRow(557,!done(.316)||done(29.598),hit([.316,29.598])));
    ripple(end?29.598:.316,35,90,98,'#ffcc9d',.42);
  },(1-leave)*(end?enter:1));
}

