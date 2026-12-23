// Pencil illustrations and controls for the rooms.
import {seeded} from './sketch-art.js?v=finite-exit';
const ink='#585751', faint='#a6a49e', paper='#f4f3ef';
// Add your public profile URLs here to enable the corresponding contact signs.
export const contactLinks={GitHub:'',LinkedIn:'',Facebook:'',Instagram:''};
export const roomProjects=[
 {name:'Forma Studio',desc:'An editorial studio website concept with a bold visual identity, responsive gallery and clear navigation.',tech:['UI design','CSS','JavaScript']},
 {name:'Atlas Dashboard',desc:'A dashboard concept for exploring key metrics through clear hierarchy, filters and accessible charts.',tech:['UX design','Charts','JavaScript']},
 {name:'Orbit Mobile',desc:'A mobile app concept focused on smooth onboarding, reusable components and a focused daily experience.',tech:['UI design','Prototyping','Mobile']}
];
export function createRoomScenes(canvas, layer, onAction){
 const g=canvas.getContext('2d');let mode=null,chapter=0,angle=0,tilt=0,selected=-1,drag=null,hover=-1,buttons=[],dirty=true;
 let W=1280,H=720,scale=1,ox=0,oy=0,raf=0,clock=0;
 let flight=0,flightGoal=0,flightTime=0,lastWheel=0;
 const random=seeded(764);
 const poly=(pts,fill=null,color=ink,lw=1,alpha=1)=>{
  g.save();g.globalAlpha*=alpha;g.lineWidth=lw;g.strokeStyle=color;g.lineJoin='round';g.lineCap='round';
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  if(fill){g.closePath();g.fillStyle=fill;g.fill();}g.stroke();g.restore();
 };
 const rect=(x,y,w,h,fill=null,col=ink,lw=1)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],fill,col,lw);
 const curve=(d,col=ink,fill=null,lw=1,alpha=1)=>{
  g.save();g.globalAlpha*=alpha;g.lineWidth=lw;g.strokeStyle=col;g.lineJoin='round';g.lineCap='round';
  const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p);}g.stroke(p);g.restore();
 };
 const label=(s,x,y,size=18,col=ink,weight=700)=>{g.save();g.fillStyle=col;g.font=weight+' '+size+'px Arial';g.textAlign='center';g.fillText(s,x,y);g.restore();};
 function cloud(x,y,s,alpha=.55){
  g.save();g.translate(x,y);g.scale(s,s);
  curve('M-65 15 Q-76 1 -62 -10 Q-52 -18 -40 -10 Q-34 -36 -12 -35 Q8 -36 16 -19 Q34 -28 46 -11 Q65 -15 72 1 Q81 20 53 25 Q38 31 23 23 Q7 35 -8 25 Q-26 34 -42 24 Q-56 29 -65 15 Z',ink,'#deddda',1.8,alpha);
  curve('M-63 12 Q-72 0 -60 -8 M-37 -12 Q-31 -33 -12 -33 M25 24 Q40 29 55 23',ink,null,1,.45);
  g.restore();
 }
 const clouds=Array.from({length:23},(_,i)=>[
  (i*223+43)%1510-110,24+(i*79+31)%275,.20+random()*.67,.18+random()*.48
 ]);
 function sky(t=0){
  g.fillStyle=paper;g.fillRect(-1500,-1000,4300,2500);
  for(const [x,y,s,a] of clouds){
   const xx=x-t*.16;
   if(mode==='about'&&xx>470&&xx<810&&y>135)continue;
   cloud(xx,y,s,a);
  }
 }
 function skyFull(t=0){sky(t);}
 function skyline(shift){
  const r=seeded(49);g.save();g.translate(-shift*.19,0);
  for(let x=-1500;x<3000;x+=20+r()*29){
   const w=14+r()*32,h=25+r()*104,y=451-h;
   rect(x,y,w,h,'#d8d8d4','#aaa9a2',.8);
   if(r()>.66)poly([[x+w/2,y],[x+w/2,y-12-r()*16]],null,'#aaa9a2',.8);
  }g.restore();
 }
 function roof(shift){
  g.save();g.translate(-shift*.36,0);
  for(let x=-1700;x<3100;x+=106){
   poly([[x,462],[x+35,423],[x+108,425],[x+139,463]],'#d8d7d2','#888780',1);
   for(let j=0;j<8;j++)poly([[x+35+j*9,425],[x+7+j*15,461]],null,'#92918a',.7);
   rect(x+51,411,11,14,'#d3d2cd','#89877e',.8);
  }g.restore();
 }
 function rail(){
  rect(-1500,466,4300,12,'#cecdc7','#77766f',1.6);
  poly([[-1500,470],[2800,471]],null,'#8c897f',.8);
  poly([[-1500,475],[2800,475]],null,'#aaa79c',.8);
  rect(-1500,610,4300,15,'#cecdc7','#77766f',1.6);
  for(let x=-1500;x<2800;x+=24){
   g.save();g.translate(x,480);
   curve('M-6 0 L6 0 L5 12 Q1 20 5 38 Q10 55 5 74 L4 112 L7 128 L-7 128 L-4 112 L-5 74 Q-10 55 -5 38 Q-1 20 -5 12 Z','#77766f','#d9d8d2',1.15);
   curve('M-4 8 L4 8 M-4 16 L4 16 M-5 41 Q0 45 5 41 M-5 75 Q0 80 5 75 M-4 112 L4 112', '#89867c',null,.7,.8);
   curve('M-3 22 Q-7 43 -3 63 M2 82 L2 108','#98958b',null,.65,.7);
   g.restore();
  }
 }
 function floor(){
  rect(-1500,626,4300,500,'#e0dfda','#aaa8a0',.7);
  g.save();g.beginPath();g.rect(-1500,628,4300,400);g.clip();
  for(let x=-1800;x<3200;x+=60)for(let y=630;y<930;y+=32){
   poly([[x,y],[x+31,y+16],[x+61,y],[x+91,y+16]],null,'#a8a69d',.65,.7);
  }
  for(let x=-1800;x<3200;x+=60)for(let y=630;y<930;y+=32){
   for(let j=1;j<4;j++)poly([[x+j*5,y+j*2.5],[x+27+j*5,y+14+j*2.5]],null,'#9c998e',.45,.45);
  }
  g.restore();
 }
 function card(x,y,i,active=false){
  const p=roomProjects[i];g.save();g.translate(x,y);g.rotate(Math.sin(i*4+1)*.022);
  rect(-63,0,126,170,active?'#e5d5b8':'#e5e3dd',active?'#786246':'#a19f96',1.7);
  rect(-57,6,114,28,null,ink,1);label(p.name.toUpperCase(),0,25,13);
  rect(-54,41,108,119,'#efeee8','#88867d',1);
  rect(-44,52,88,8,null,'#a09d92',.8);
  if(i===0){
   rect(-21,69,42,55,active?'#95816b':'#d1cfc7','#77736a',.8);
   curve('M-18 109 Q-5 76 4 94 Q14 76 19 106','#645a4f',null,2);
  }else if(i===1){
   rect(-35,70,70,58,null,'#8f8b80',1);
   for(let j=0;j<5;j++)rect(-28+j*11,114-j*5,7,10+j*5,active?'#82a0a4':'#d3d0c6','#88867d',.7);
  }else{
   rect(-14,66,28,65,active?'#b6a1bf':'#d2cfc7','#77736a',1);
   rect(-10,74,20,46,null,'#88867d',.7);
  }
  for(let j=0;j<3;j++)poly([[-42,138+j*5],[16+j*8,138+j*5]],null,'#a3a094',.65);
  rect(-5,-5,10,9,'#d5d2c7','#969388',.8);g.restore();
 }
 function gallery(){
  const period=3*185/170;
  const phase=((angle%period)+period)%period;
  const drift=Math.sin(phase/period*Math.PI*2)*145;
  skyFull(drift*.6);skyline(drift);roof(drift);
  const shift=phase*170;
  const rope=[];for(let x=-1600;x<=3000;x+=30)rope.push([x,216+26*Math.cos((x+shift-640)/520)]);
  poly(rope,null,ink,2);
  buttons=[];
  for(let n=-9;n<16;n++){
   const x=640+n*185-shift;if(x<-150||x>1430)continue;
   const i=((n%3)+3)%3,y=226+26*Math.cos(n*185/520);
   card(x,y,i,hover===n);
   buttons.push({id:n,action:'project',value:i,x:x-65,y:y-5,w:130,h:177});
  }
  rail();floor();
 }
 function outlined(s,x,y,size){
  g.save();g.font='900 '+size+'px Arial';g.textAlign='center';g.strokeStyle='#77736a';g.lineWidth=1.5;
  g.strokeText(s,x,y);g.translate(.8,.8);g.lineWidth=.6;g.strokeText(s,x,y);g.restore();
 }
 function island(x,y,title,sub,seed){
  const r=seeded(seed);g.save();g.translate(x,y);
  curve('M-143 0 Q-118 25 -100 40 L-74 63 -52 76 -29 102 1 90 30 97 56 68 80 59 108 32 143 0 Z',ink,'#d9d7ce',1.5);
  for(let j=0;j<55;j++){
   const xx=-130+r()*260,depth=(1-Math.abs(xx)/145)*84;
   poly([[xx,4+r()*7],[xx*.70+(r()-.5)*10,12+r()*Math.max(2,depth)]],null,'#8d897e',.65,.55);
  }
  curve('M-147 0 Q-116 -10 -91 -8 Q-41 -17 0 -11 Q66 -18 107 -7 L147 0 Q118 12 79 12 Q26 20 -17 13 Q-97 19 -147 0 Z',ink,'#e5e2d7',1.5);
  for(let j=0;j<55;j++){
   const xx=-137+r()*274,yy=-8+r()*18;
   poly([[xx-3,yy+2],[xx,yy-3-r()*5],[xx+2,yy+2]],null,'#827e72',.6,.7);
  }
  for(let j=0;j<13;j++){
   const xx=-115+r()*230,yy=15+(1-Math.abs(xx)/145)*45;
   curve('M'+xx+' '+yy+' q-5 12 1 19 t-2 18','#827e72',null,.7,.75);
  }
  outlined(title,0,-16,34);rect(-68,30,136,27,'#dfdbce','#827b6c',1);
  label(sub,0,49,14);g.restore();
 }
 function aboutChapter(i){
  if(i===0){
   outlined('ABHISHEK KUMAR',640,245,32);
   label('( UI DEVELOPER )',640,268,13);
   cloud(640,336,1.18,.8);
   curve('M594 326 Q581 309 590 298 Q601 286 615 301 Q627 310 618 324 Q611 336 599 331 Z',ink,'#e9e7df',1.5);
   curve('M617 319 Q631 315 646 327 L673 313 L695 331 L712 326 L720 334 L697 342 L673 327 L650 346 Q626 350 610 333 Z',ink,'#e4e2da',1.6);
   curve('M598 307 L605 309 M611 309 L617 309 M598 317 Q606 324 613 317 M620 325 L631 338 L646 333',ink,null,1);
   label('“Crafting thoughtful digital experiences”',640,406,15,'#737066',500);
  }else if(i===1){
   outlined('JOURNEY',640,184,54);label('My path so far...',640,215,21);
   island(410,360,'DESIGN','Interface design',43);
   island(845,300,'DEVELOPMENT','Front-end work',81);
  }else{
   outlined('MY TOOLKIT',640,205,48);label('Tools for building interfaces',640,239,20);
   ['UI design','Prototyping','HTML / CSS','JavaScript'].forEach((s,j)=>{
    const x=365+j*183;rect(x,310,150,90,'#e2dfd5',ink,1.4);rect(x+7,317,136,76,null,ink,.8);label(s,x+75,362,17);
   });
  }
 }
 function about(){
  skyFull(flight*170);
  const chapterIndex=Math.floor(flight),part=flight-chapterIndex;
  for(const i of [chapterIndex,chapterIndex+1]){
   if(i>2)continue;
   const offset=(i-flight)*420;
   const opacity=Math.max(0,1-Math.abs(i-flight));
   if(opacity<=0)continue;
   g.save();g.globalAlpha=opacity;g.translate(0,offset);aboutChapter(i);g.restore();
  }
  g.save();g.translate(640,550);
  poly([[-130,11],[0,-49],[130,-3],[0,25],[-130,11]],'#d9d7d0',ink,1.7);
  poly([[0,-49],[0,13],[-130,11],[-41,28],[0,13],[35,26],[130,-3]],null,ink,1.2);g.restore();
 }
 function studio(){
  g.fillStyle=paper;g.fillRect(-1500,-1000,4300,2500);
  const objs=[];
  for(let i=0;i<15;i++){
   const a=i*2.399+angle*.012,y=(i-7)*58+Math.sin(i*5)*12;
   const z=Math.cos(a)*170,x=Math.sin(a)*205;
   const f=1+z/900,yy=360+y*f+tilt*7;
   objs.push({x:640+x*f,y:yy,z,a,f});
  }
  objs.sort((a,b)=>a.z-b.z);
  for(const o of objs){
   const c=Math.cos(o.a),w=163*o.f*Math.max(.18,Math.abs(c)),h=91*o.f;
   const x=o.x-w/2,y=o.y-h/2,skew=Math.sin(o.a)*8,depth=8*o.f;
   poly([[x,y+skew],[x+depth,y+skew-6],[x+w+depth,y-skew-6],[x+w,y-skew]],'#dedcd5','#99968d',1);
   poly([[x+w,y-skew],[x+w+depth,y-skew-6],[x+w+depth,y+h-skew-6],[x+w,y+h-skew]],'#c9c7be','#99968d',1);
   poly([[x,y+skew],[x+w,y-skew],[x+w,y+h-skew],[x,y+h+skew]],'#d6d5cf','#918f87',1.2);
   poly([[x+4,y+skew+4],[x+w-4,y-skew+4],[x+w-4,y+h-skew-9],[x+4,y+h+skew-9]],'#e1e0db','#9b998f',.9);
   poly([[o.x-8,y+h],[o.x-8,y+h+17],[o.x+8,y+h+17],[o.x+8,y+h]],'#d2d0c8','#99968d',.8);
   for(let j=0;j<4;j++)poly([[x+w+2,y+12+j*4],[x+w+depth-2,y+9+j*4]],null,'#9b988e',.6);
   if(c<0)for(let j=0;j<7;j++)poly([[x+6,y+12+j*4],[x+w-5,y+8+j*4]],null,'#a9a69c',.55,.6);
  }
  ['{ }','</>','//','[ ]'].forEach((s,i)=>label(s,425+(i%2)*370,190+i*115,24,'#bbb9af'));
 }
 function contact(){
  buttons=[];skyFull();g.fillStyle='#ecebe5';g.fillRect(-1500,315,4300,900);
  // Flowing contours bend around small eddies in the water.
  const r=seeded(834),eddies=[];
  for(let row=0;row<5;row++)for(let col=0;col<8;col++){
   const y=350+row*83+r()*30,x=col*180+r()*85-45,depth=(y-310)/410;
   eddies.push({x,y,rx:18+depth*43,ry:3+depth*15});
  }
  for(let row=0;row<64;row++){
   const depth=row/63,y=315+Math.pow(depth,1.55)*455,amp=1+depth*10;
   let pts=[];
   const flush=()=>{if(pts.length>1)poly(pts,null,'#858278',.55+depth*.8,.3+depth*.4);pts=[];};
   for(let x=-100;x<=1380;x+=5){
    const yy=y+Math.sin(x*.028+row*.20)*amp+Math.sin(x*.051-row*.17)*amp*.4;
    const inside=eddies.some(k=>Math.pow((x-k.x)/k.rx,2)+Math.pow((yy-k.y)/k.ry,2)<1);
    if(inside)flush();else pts.push([x,yy]);
   }flush();
  }
  for(const k of eddies){
   for(let j=1;j<=3;j++){
    const pts=[];for(let n=0;n<=45;n++){
     const a=n/45*Math.PI*2, f=j/4;
     pts.push([k.x+Math.cos(a)*k.rx*f,k.y+Math.sin(a)*k.ry*f*(.85+.15*Math.cos(a*3))]);
    }poly(pts,null,'#858278',.85,.63);
   }
  }
  // Lighthouse and a distant paper boat.
  poly([[307,331],[325,313],[337,307],[343,242],[364,242],[370,309],[388,331]],'#d9d7cf',ink,1.3);
  rect(340,230,27,13,'#dedbd3',ink,1);poly([[338,230],[353,214],[369,230]],'#d3d0c7',ink,1);
  for(let y=252;y<307;y+=13)poly([[342,y],[366,y+1]],null,'#99968d',.7);
  poly([[875,345],[930,360],[999,345],[974,380],[911,381],[875,345]],'#d5d3ca',ink,1.3);
  poly([[910,379],[930,360],[940,342],[952,364],[974,380]],null,ink,1);
  // Wooden pier.
  poly([[403,720],[470,607],[810,607],[885,720]],'#d9d6ca',ink,2);
  for(let i=0;i<=12;i++){
   const t=i/12;poly([[470+340*t,608],[403+482*t,720]],null,ink,1.3);
   for(let j=0;j<3;j++){
    const x=470+340*t+(j-1)*4;
    poly([[x,618],[x+(t-.5)*32,680+j*12]],null,'#928d80',.65,.65);
   }
  }
  buttons=[];
  const links=[['GitHub',330,450],['LinkedIn',488,398],['Message',655,480],['Facebook',798,408],['Instagram',930,458]];
  links.forEach(([name,x,y],i)=>{
   rect(x-5,y,10,52,'#cfcbbf',ink,1);
   poly([[x-32,y+61],[x-25,y+47],[x+24,y+47],[x+34,y+61]],'#cfcbbf',ink,1);
   g.save();g.translate(x,y);g.rotate([-.07,.025,-.025,.045,-.035][i]);
   poly([[-68,-17],[65,-16],[68,15],[-67,17]],hover===i?'#dfc998':'#ddd8c9',ink,1.7);
   for(let j=0;j<5;j++)poly([[-63,-13+j*6],[-33,-12+j*6]],null,'#9b9484',.6,.6);
   for(const xx of [-59,59])curve('M'+xx+' -3 a2 2 0 1 0 0 4 a2 2 0 1 0 0 -4',ink,null,.8);
   label(name.toUpperCase(),0,5,16);g.restore();
   buttons.push({id:i,action:'contact',value:name,x:x-70,y:y-20,w:140,h:40});
  });
 }
 function layoutButtons(){
  layer.replaceChildren();
  for(const b of buttons){
   const el=document.createElement('button');el.type='button';el.className='scene-hotspot';
   el.setAttribute('aria-label',b.action==='project'?'Inspect '+roomProjects[b.value].name:b.value);
   Object.assign(el.style,{left:(ox+b.x*scale)+'px',top:(oy+b.y*scale)+'px',width:b.w*scale+'px',height:b.h*scale+'px'});
   el.addEventListener('pointerenter',()=>{hover=b.id;dirty=true;});
   el.addEventListener('pointerleave',()=>{hover=-999;dirty=true;});
   el.addEventListener('click',()=>{if(!drag?.moved)onAction(b.action,b.value);});
   layer.append(el);
  }
 }
 function render(t){
  if(!mode){raf=0;return;}clock=t;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){raf=requestAnimationFrame(render);return;}
  const dpr=Math.min(devicePixelRatio||1,1.5);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);dirty=true;}
  scale=Math.min(w/1000,h/720);ox=(w-1280*scale)/2;oy=(h-720*scale)/2;
  if(mode==='about'&&Math.abs(flightGoal-flight)>.001){
   const dt=flightTime?Math.min(50,t-flightTime):16;
   flight+=(flightGoal-flight)*(1-Math.exp(-dt/150));dirty=true;
  }else if(mode==='about')flight=flightGoal;
  flightTime=t;
  const state=JSON.stringify([mode,flight,angle,tilt,hover,w,h,dpr]);
  if(!dirty&&state===lastState){raf=requestAnimationFrame(render);return;}
  g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=paper;g.fillRect(0,0,w,h);
  g.setTransform(dpr*scale,0,0,dpr*scale,dpr*ox,dpr*oy);
  lastState=state;buttons=[];
  try {
   if(mode==='gallery')gallery();else if(mode==='about')about();else if(mode==='studio')studio();else contact();
  } catch(error) {
   g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#51483d';g.font='16px Arial';
   g.fillText('Unable to draw room: '+error.message,20,100);
   console.error(error);return;
  }
  // Hotspots only need rebuilding when their positions change.
  const signature=JSON.stringify([buttons,scale,ox,oy]);
  if(signature!==lastSignature){lastSignature=signature;layoutButtons();}
  dirty=false;raf=requestAnimationFrame(render);
 }
 let lastSignature='',lastState='';
 function enter(id){mode=id;chapter=0;flight=flightGoal=0;flightTime=0;angle=0;tilt=0;selected=-1;hover=-999;dirty=true;lastSignature='';layer.replaceChildren();canvas.hidden=false;layer.hidden=false;if(!raf)raf=requestAnimationFrame(render);}
 function exit(){mode=null;cancelAnimationFrame(raf);raf=0;layer.replaceChildren();canvas.hidden=true;layer.hidden=true;}
 function wheel(delta){
  if(mode==='about'){
   flightGoal=Math.max(0,Math.min(2,flightGoal+Math.max(-200,Math.min(200,delta))*.0025));
   dirty=true;return true;
  }
  if(mode==='gallery'){angle+=delta*.003;dirty=true;return true;}
  if(mode==='studio'){angle+=delta*.08;dirty=true;return true;}return false;
 }
 layer.addEventListener('pointerdown',e=>{
  drag={x:e.clientX,y:e.clientY,moved:false};
  if(e.target===layer)layer.setPointerCapture(e.pointerId);
 });
 layer.addEventListener('pointermove',e=>{
  if(!drag||!e.buttons)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>3)drag.moved=true;
  if(mode==='gallery')angle-=dx*.006;
  if(mode==='studio'){angle+=dx;tilt=Math.max(-8,Math.min(8,tilt+dy*.1));if(drag.moved)onAction('activity','director');}
  if(mode==='about'&&Math.abs(dy)>0){wheel(-dy*4);onAction('activity','flight');}
  drag.x=e.clientX;drag.y=e.clientY;dirty=true;
 });
 window.addEventListener('pointerup',()=>{const d=drag;setTimeout(()=>{if(drag===d)drag=null;},0);});
 return {enter,exit,wheel,chapter:()=>chapter};
}
