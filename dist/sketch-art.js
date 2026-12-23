// Hand-drawn textures for the corridor, made locally with Canvas.
export function seeded(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function tools(c, seed = 1) {
  const g = c.getContext('2d'), r = seeded(seed);
  const ink = '#575650', paper = '#e7e6e1';
  function line(points, color = ink, width = 1, alpha = .8, repeat = true) {
    g.save(); g.strokeStyle = color; g.lineWidth = width; g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < (repeat ? 2 : 1); k++) {
      g.beginPath();
      points.forEach(([x,y],i) => {
        const j = k ? (r()-.5)*1.5 : 0, m = k ? (r()-.5)*1.5 : 0;
        if (i) g.lineTo(x+j,y+m); else g.moveTo(x+j,y+m);
      });
      g.stroke(); g.globalAlpha *= .35;
    }
    g.restore();
  }
  function rect(x,y,w,h,fill = null, color = ink, width = 1) {
    if (fill) { g.fillStyle = fill; g.fillRect(x,y,w,h); }
    line([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],color,width);
  }
  function ellipse(x,y,rx,ry,fill = null, color = ink, width = 1) {
    const p = Array.from({length:49},(_,i) => {
      const t = i / 48 * Math.PI * 2; return [x+Math.cos(t)*rx,y+Math.sin(t)*ry];
    });
    if (fill) {g.fillStyle=fill;g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fill();}
    line(p,color,width);
  }
  function grain(n = 12000, strength = .12) {
    for (let i=0;i<n;i++) {
      g.fillStyle = r()>.45 ? 'rgba(74,65,48,'+(r()*strength)+')' : 'rgba(255,255,250,'+(r()*.4)+')';
      g.fillRect(r()*c.width,r()*c.height,1+r()*1.5,1+r()*1.5);
    }
  }
  function label(text,x,y,size=25,color='#49433b',font='bold monospace',align='center') {
    g.save();g.fillStyle=color;g.font=font.replace('monospace',size+'px monospace');g.textAlign=align;g.fillText(text,x,y);g.restore();
  }
  return {g,r,line,rect,ellipse,grain,label,ink,paper};
}
export function facadeArt() {
  const c=canvas(1280,720), {g,r,line,rect,ellipse,grain,label,ink,paper}=tools(c,48);
  g.fillStyle=paper;g.fillRect(0,0,1280,720);
  // Staggered pencil bricks.
  for(let row=0;row<21;row++) {
    const y=row*27-5;
    for(let x=-80+(row%2)*42;x<1280;x+=84) {
      const dx=r()*2,dy=r()*2;
      rect(x+dx,y+dy,80-r()*2,23-r()*2,'#e8e3d9','#777064',.9);
      line([[x+3,y+21],[x+77,y+21]],'#797062',.65,.5);
      for(let j=0;j<5;j++){
        const xx=x+5+r()*70, yy=y+4+r()*17;
        line([[xx,yy],[xx+3+r()*10,yy-1]],'#756c5d',.45,.28,false);
      }
    }
  }
  g.fillStyle='#e4ded1';g.fillRect(0,556,1280,164);
  line([[0,556],[1280,556]],ink,1.5);
  // Stone path, narrowing towards the entrance.
  const path=[[536,554],[747,554],[905,720],[384,720]];
  g.fillStyle='#e9e3d6';g.beginPath();path.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
  line([...path,path[0]],ink,1.2);
  for(let row=0;row<5;row++){
    const y=559+row*31, left=537-row*29, right=745+row*30;
    for(let x=left;x<right;){
      const w=35+r()*49;
      line([[x,y+4],[x+7,y-3],[Math.min(x+w-5,right),y-1],[Math.min(x+w,right),y+16],[x+8,y+23],[x,y+4]],'#756c5e',.9,.7);
      x+=w+3;
    }
  }
  // Doorway and a glimpse of the corridor.
  rect(529,288,220,272,'#d0bd9d',ink,2);
  rect(540,300,198,250,'#e9e5dc',ink,1.5);
  line([[540,475],[638,395],[738,475]],ink,1,.65);
  line([[540,326],[638,395],[738,326]],ink,1,.55);
  for(let x=540;x<740;x+=10) line([[x,550],[638+(x-638)*.12,410]],ink,.65,.5);
  rect(548,305,8,242,'#c3aa85',ink,.8);rect(725,305,8,242,'#c3aa85',ink,.8);
  rect(522,192,234,65,'#d9cbb0',ink,1.6);
  for(let i=0;i<11;i++) line([[528,198+i*5],[749,198+i*5+r()*2]],'#786a54',.6,.4);
  label('PORTFOLIO',639,236,30,'#4a4236','bold monospace');
  for(const x of [538,740]) {ellipse(x,200,2,2,ink);ellipse(x,248,2,2,ink);}
  // Paired wood panels and small technology labels on the entry doors.
  for(let side=0;side<2;side++){
    const x=540+side*99;
    rect(x,300,98,250,'#dcd9cf',ink,1.7);
    rect(x+7,308,83,230,'#e2dfd5',ink,1.1);
    rect(x+16,319,64,123,'#e8e5db',ink,1);
    rect(x+16,463,64,63,'#e5e1d7',ink,1);
    for(let j=0;j<27;j++){
      const xx=x+3+r()*91,yy=306+r()*234;
      line([[xx,yy],[xx+(r()-.5)*2,yy+3+r()*8]],ink,.45,.25,false);
    }
    ellipse(x+(side?8:90),452,3.5,3.5,'#b5ab97',ink,.8);
    line([[x+(side?8:90),452],[x+(side?19:79),452]],ink,2);
    for(const [yy,txt,col] of [[361,side?'React':'JS',side?'#7099a3':'#c1ab51'],[504,side?'CSS':'TS',side?'#7c9aa9':'#819eaa']]){
      ellipse(x+48,yy,15,15,col,ink,.8);
      label(txt,x+48,yy+4,10,'#34312a','bold monospace');
    }
  }
  // Window with crossbars.
  rect(849,290,153,147,'#d6cbb7',ink,2);
  rect(858,299,135,128,'#ebe7dc',ink,1.4);
  line([[925,300],[925,427]],ink,3);line([[858,363],[993,363]],ink,3);
  for(let i=0;i<16;i++) {const x=862+r()*126,y=304+r()*117;line([[x,y],[x+7,y-8]],ink,.55,.22,false);}
  // Planter and leaves.
  rect(811,518,232,31,'#cfc1a5',ink,1.6);
  for(let i=0;i<35;i++){
    const x=817+r()*218,y=520,tx=x+(r()-.5)*28,ty=480-r()*27;
    line([[x,y],[tx,ty]],ink,.9,.7);
    for(let j=0;j<3;j++){
      const yy=y-(y-ty)*(j+1)/4,xx=x+(tx-x)*(j+1)/4;
      line([[xx,yy],[xx-7,yy-7],[xx-2,yy-2],[xx+7,yy-9]],ink,.8,.65);
    }
  }
  // An irregular, pencil-sketched tree canopy and tapered trunk.
  function branch(x,y,len,angle,depth,thick) {
    const ex=x+Math.sin(angle)*len,ey=y-Math.cos(angle)*len;
    const mx=x+Math.sin(angle-.10)*len*.53,my=y-Math.cos(angle-.10)*len*.53;
    line([[x,y],[mx,my],[ex,ey]],ink,thick,.75);
    if(depth>0) for(const a of [-.56,.08,.53]) branch(ex,ey,len*(.59+r()*.12),angle+a,depth-1,Math.max(.7,thick*.53));
  }
  branch(194,490,115,-.04,3,5);
  branch(194,463,126,-.65,2,4);
  branch(200,454,123,.72,2,4);
  const trunk=[[174,627],[181,564],[183,499],[179,451],[190,432],[203,435],[211,487],[207,552],[219,627]];
  g.fillStyle=paper;g.beginPath();trunk.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill();line(trunk,ink,2,.9);
  for(let i=0;i<24;i++){
    const x=183+r()*24,y=470+r()*145;
    line([[x,y],[x+(r()-.5)*5,y+12+r()*28]],ink,.7,.42,false);
  }
  function canopy(cx,cy,rx,ry,seed) {
    const pts=[];
    for(let i=0;i<=180;i++){
      const a=i/180*Math.PI*2;
      const ripple=1+.045*Math.sin(a*17+seed)+.035*Math.sin(a*29+seed*.6);
      pts.push([cx+Math.cos(a)*rx*ripple,cy+Math.sin(a)*ry*ripple]);
    }
    g.fillStyle=paper;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
    line(pts,ink,1.1,.76);
    for(let i=0;i<Math.round(rx*ry/34);i++){
      const a=r()*Math.PI*2,d=Math.sqrt(r())*.94,x=cx+Math.cos(a)*rx*d,y=cy+Math.sin(a)*ry*d;
      line([[x-3,y+2],[x-1,y-1],[x+2,y-2],[x+5,y]],ink,.5,.22+r()*.25,false);
    }
  }
  for(const [x,y,rx,ry] of [[12,130,100,92],[100,68,132,85],[235,57,147,93],[358,112,125,86],[432,185,73,62],[298,191,101,69],[133,187,113,76],[28,214,80,61]]) canopy(x,y,rx,ry,x);
  // A hanging computer mouse.
  line([[333,380],[333,450]],ink,1.1);
  ellipse(333,481,21,34,'#e8e2d6',ink,1.2);
  line([[333,448],[333,469],[313,469]],ink,.8);
  ellipse(333,459,3,6,null,ink,.8);
  // Small sketch cat beside the door.
  g.save();g.translate(444,493);
  const cat=[[0,26],[-15,35],[-21,62],[-17,78],[-6,82],[8,82],[20,76],[21,61],[13,37],[8,26]];
  g.fillStyle=paper;g.beginPath();cat.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill();line(cat,ink,1.3);
  ellipse(0,17,16,16,paper,ink,1.2);
  line([[-14,10],[-15,-4],[-5,3],[5,3],[15,-4],[14,10]],ink,1.2);
  ellipse(-6,15,2,2,ink);ellipse(6,15,2,2,ink);
  line([[-3,22],[0,24],[3,22]],ink,.8);
  line([[-8,49],[-9,74],[-13,79]],ink,1);line([[8,49],[9,74],[13,79]],ink,1);
  g.restore();grain(34000,.15);return c;
}
export function floorArt() {
  const c=canvas(1024,1024),{g,r,line,grain,ink}=tools(c,96);
  g.fillStyle='#dededb';g.fillRect(0,0,1024,1024);
  for(let x=0;x<1024;x+=64){
    g.fillStyle=r()>.5?'#e2e2df':'#dededb';g.fillRect(x,0,64,1024);
    // Board edges and staggered end joints.
    line([[x,0],[x+.6,512],[x,1024]],'#55544e',1.35,.82,false);
    line([[x+2,0],[x+2,1024]],'#77756d',.55,.42,false);
    const seam=70+r()*285;
    for(let y=seam;y<1024;y+=330+r()*35){
      line([[x,y],[x+63,y+(r()-.5)*1.5]],'#47463f',1.65,.88);
    }
    const knots=Array.from({length:r()>.36?1:0},()=>({x:x+14+r()*35,y:100+r()*800}));
    // Long, sparse fibres bend around occasional knots.
    for(let j=0;j<7;j++){
      const bx=x+5+j*8.8+(r()-.5)*2,phase=r()*7;
      const start=r()>.35?r()*420:0, end=r()>.35?610+r()*414:1024;
      const pts=[];
      for(let y=start;y<=end;y+=12){
        let xx=bx+Math.sin(y*.012+phase)*1.3+Math.sin(y*.027+phase)*.55;
        for(const k of knots){
          const dx=bx-k.x,dy=(y-k.y)/50;
          xx+=Math.sign(dx||1)*6*Math.exp(-dy*dy)*Math.exp(-Math.abs(dx)/13);
        }
        pts.push([xx,y]);
      }
      line(pts,'#626059',.65+r()*.55,.42+r()*.32,false);
    }
    for(let j=0;j<8;j++){
      const xx=x+4+r()*56,y=r()*1000,len=6+r()*48;
      line([[xx,y],[xx+(r()-.5)*2,y+len]],ink,.6,.36+r()*.2,false);
    }
    for(const k of knots){
      for(let j=1;j<=4;j++){
        const w=j*1.8,h=j*8;
        g.beginPath();g.moveTo(k.x-.5,k.y-h);
        g.bezierCurveTo(k.x+w*1.5,k.y-h*.3,k.x+w,k.y+h*.45,k.x+.7,k.y+h);
        g.bezierCurveTo(k.x-w*1.2,k.y+h*.25,k.x-w,k.y-h*.4,k.x-.5,k.y-h);
        g.strokeStyle='#605c53';g.globalAlpha=.65;g.lineWidth=.9;g.stroke();
      }
      g.globalAlpha=1;
    }
  }
  grain(10000,.075);return c;
}
export function wallArt() {
  const c=canvas(512,512),{g,r,line,grain}=tools(c,73);
  g.fillStyle='#dededc';g.fillRect(0,0,512,512);
  line([[0,128],[128,130],[256,127],[384,130],[512,128]],'#aaa69d',.7,.23,false);
  line([[258,0],[255,128],[259,256],[257,384],[258,512]],'#aaa69d',.7,.2,false);
  for(let i=0;i<85;i++){
    const x=r()*512,y=r()*512;
    line([[x,y],[x+2+r()*8,y+(r()-.5)*4]],'#8b8172',.5,.16,false);
  }
  // Fine graphite marks on the wall stay low-contrast at a distance.
  for(let i=0;i<1200;i++){
    g.fillStyle='rgba(95,92,84,'+(r()*.045)+')';g.fillRect(r()*512,r()*512,.7+r(),.7+r());
  }
  return c;
}
export function doorArt(name,number,accent) {
  const c=canvas(512,768),{g,r,line,rect,ellipse,grain,label,ink}=tools(c,number*31);
  // Transparent margin leaves the wall visible around the frame.
  rect(92,202,328,550,'#d7d5d0',ink,3);
  rect(104,214,304,537,'#e6e5e0',ink,2);
  rect(117,228,278,523,'#dcdad5',ink,1.5);
  rect(137,248,238,276,'#e5e3de',ink,1.3);
  rect(137,544,238,175,'#e1dfd9',ink,1.3);
  // Taped sketch sheets on the door.
  for(const [x,y,w,h] of [[158,267,192,232],[166,560,170,132]]){
    rect(x,y,w,h,'#eeece6',ink,1);
    // Miniature wireframes and floor-plan notes.
    rect(x+13,y+17,w-26,h*.68,null,ink,1.1);
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const xx=x+19+col*(w-38)/3,yy=y+23+row*(h*.59)/3;
      rect(xx,yy,(w-48)/3,(h*.53)/3,null,ink,.85);
      line([[xx+3,yy+5],[xx+13,yy+5]],ink,.7,.55,false);
      if((row+col)%2===0)line([[xx+4,yy+13],[xx+17,yy+10],[xx+27,yy+15]],ink,.7,.6,false);
    }
    for(let i=0;i<4;i++){
      const yy=y+h*.76+i*5;
      line([[x+14,yy],[x+35+r()*(w-48),yy]],ink,.7,.5,false);
    }
    g.save();g.fillStyle=accent;g.globalAlpha=.75;
    for(const [xx,yy] of [[x-7,y+5],[x+w-23,y+5],[x-7,y+h-12],[x+w-23,y+h-12]]){
      g.save();g.translate(xx,yy);g.rotate(-.55);g.fillRect(0,0,35,10);g.restore();
    }g.restore();
  }
  ellipse(382,489,8,8,'#bdb9ae',ink,1.5);line([[382,489],[358,489]],ink,3);
  rect(103,54,306,113,'#d5d2ca',ink,2);
  for(let i=0;i<6;i++) line([[108,62+i*18],[405,62+i*18+r()*3]],ink,.65,.35);
  const words=name.toUpperCase().split(' ');
  if(words.length>1){
    label(words.slice(0,-1).join(' '),256,101,31,'#3b352d','bold monospace');
    label(words.at(-1),256,139,31,'#3b352d','bold monospace');
  }else label(name.toUpperCase(),256,122,36,'#3b352d','bold monospace');
  for(let i=0;i<5;i++)line([[108,62+i*23],[405,63+i*23]],ink,.5,.3,false);
  ellipse(114,65,3,3,ink);ellipse(398,155,3,3,ink);
  line([[24,360],[52,369],[75,388]],ink,2);line([[66,375],[75,388],[60,386]],ink,2);
  line([[486,363],[457,370],[432,389]],ink,2);line([[446,385],[432,389],[438,376]],ink,2);
  // Fine pencil hatching confined to the frame.
  for(let i=0;i<150;i++){
    const x=r()>.5?96+r()*6:411+r()*6,y=207+r()*540;
    line([[x,y],[x+4,y-8]],ink,.6,.35,false);
  }
  return c;
}
export function introArt() {
  const c=canvas(1024,640),{g,line,ellipse,label,ink,paper}=tools(c,7);
  g.save();g.font='bold 103px Arial';g.textAlign='center';g.strokeStyle='#514b42';g.lineWidth=4;
  g.strokeText('ABHISHEK KUMAR',512,290);g.lineWidth=1.5;g.strokeText('ABHISHEK KUMAR',514,293);g.restore();
  label('‹  UI DEVELOPER / UX DESIGNER  ›',512,368,22,'#625b50','bold monospace');
  // Floating pencil studies around the title.
  line([[795,87],[886,59],[853,112],[833,91],[886,59],[813,83],[833,91]],ink,1.4,.76);
  line([[833,91],[842,105],[853,112]],ink,1,.65);
  line([[794,520],[865,472],[870,480],[800,528],[784,530],[794,520]],ink,1.4,.8);
  line([[800,520],[865,477]],ink,.8,.7);
  ellipse(898,180,13,17,null,ink,1.2);
  line([[909,172],[919,171],[920,184],[911,189]],ink,1.1,.7);
  for(const [x,y] of [[110,454],[172,132],[738,139]]){
    const pts=Array.from({length:15},(_,i)=>{
      const a=i/14*Math.PI*2,rr=13+Math.sin(i*2.7)*3;
      return [x+Math.cos(a)*rr,y+Math.sin(a)*rr];
    });
    line(pts,ink,1,.65);
    line([[x-9,y+3],[x-2,y-8],[x+5,y+2],[x+10,y-4]],ink,.7,.55);
  }
  for(const [x,y] of [[91,115],[189,192],[746,104],[913,273],[141,353]]){
    line([[x-6,y],[x+6,y]],ink,1,.7);line([[x,y-6],[x,y+6]],ink,1,.7);
    line([[x-4,y-4],[x+4,y+4]],ink,.8,.7);
  }
  return c;
}
export function portraitArt() {
  const c=canvas(360,700),{g,line,ellipse,ink,paper}=tools(c,7);
  g.save();g.translate(180,85);g.scale(1.85,1.85);
  function path(d,fill=null,width=1.4,alpha=.9){
    const p=new Path2D(d);g.save();
    if(fill){g.fillStyle=fill;g.fill(p);}
    g.strokeStyle=ink;g.lineWidth=width;g.globalAlpha=alpha;g.lineJoin='round';g.lineCap='round';g.stroke(p);
    g.translate(.7,.5);g.lineWidth=width*.5;g.globalAlpha=alpha*.32;g.stroke(p);g.restore();
  }
  // Shoes and trousers, behind the shirt.
  path('M-24 150 Q-25 195 -20 238 L-24 300 Q-16 304 -7 300 L1 209 Q6 253 9 301 L26 301 Q19 244 25 150 Z',paper);
  path('M-19 160 Q-16 173 -8 176 M20 160 Q16 174 9 177 M-16 201 Q-13 217 -17 242 M15 204 Q13 229 17 246 M-23 289 L-8 291 M9 290 L25 288',null,.9,.7);
  path('M-24 299 Q-28 302 -34 308 Q-35 314 -29 315 L-7 314 L-6 299 Z',paper);
  path('M9 299 L8 313 Q20 316 35 313 Q38 308 27 302 L25 298 Z',paper);
  path('M-33 310 Q-19 312 -7 309 M10 309 Q23 312 34 309 M-26 304 L-17 307 M-22 302 L-13 305 M16 303 L24 306 M20 301 L28 305',null,.8,.8);
  // Arms and a waving hand.
  path('M-42 89 Q-41 116 -35 137 Q-33 148 -25 154 L-21 150 Q-27 140 -29 127 L-29 97 Z',paper);
  path('M35 72 Q44 76 51 64 L58 49 Q57 44 60 37 L63 31 Q65 29 65 33 L64 41 L68 31 Q70 28 71 31 L69 42 L73 33 Q76 31 76 35 L73 46 Q72 50 67 54 L59 78 Q49 94 39 92 L29 84 Z',paper);
  path('M60 44 Q64 45 66 49 M-36 130 Q-32 139 -28 144',null,.8,.7);
  // Soft shirt contour and folds.
  path('M-12 32 Q-22 36 -33 43 Q-40 59 -46 91 L-29 101 L-24 78 Q-28 112 -25 152 Q-3 159 25 153 Q23 121 28 79 L37 92 L49 72 Q36 53 25 43 Q20 37 12 33 Z',paper,1.7);
  path('M-12 33 Q-8 43 0 46 Q8 43 12 33 M-13 38 Q-7 48 0 50 Q9 47 14 39 M-29 49 Q-25 61 -27 74 M23 48 Q20 65 27 75 M-22 92 Q-17 103 -9 109 M19 111 Q13 124 3 128 M-22 141 Q-6 149 19 145 M34 73 Q39 78 43 77',null,.9,.76);
  for(let i=0;i<12;i++)path('M'+(-21+i*3.4)+' 143 l5 5',null,.55,.42);
  path('M-10 27 L-11 35 Q0 43 11 35 L10 26 Z',paper,1.2);
  // Face, ears, hair and glasses.
  path('M-29 -7 Q-33 -12 -35 -5 Q-37 5 -29 11 M29 -7 Q35 -12 36 -4 Q37 5 29 11',paper,1.2);
  path('M-29 -12 Q-26 -37 0 -36 Q27 -35 30 -10 L28 10 Q25 27 8 34 Q0 37 -9 32 Q-25 24 -28 10 Z',paper,1.55);
  path('M-30 -3 Q-36 -21 -24 -32 Q-12 -43 5 -37 Q15 -44 24 -35 Q36 -26 31 -4 Q24 -16 17 -20 Q12 -27 8 -29 Q-2 -13 -20 -10 L-27 1 Z',paper,1.8);
  path('M-27 -16 Q-18 -32 -5 -33 M-19 -19 Q-8 -31 4 -33 M-7 -23 Q3 -31 8 -34 M12 -32 Q22 -28 27 -16 M-29 -12 Q-25 -23 -20 -26',null,.9,.78);
  ellipse(-12,0,10,8,null,ink,1.45);ellipse(12,0,10,8,null,ink,1.45);
  path('M-2 -1 Q0 -3 2 -1 M-21 -8 Q-15 -11 -9 -9 M9 -9 Q15 -11 21 -8 M-15 1 Q-12 -2 -9 1 M9 1 Q12 -2 15 1 M0 2 L-2 10 L2 11',null,.95,.85);
  path('M-9 17 Q0 21 10 16 Q5 26 -1 25 Q-6 24 -9 17 Z',null,1.2);
  g.restore();return c;
}
export function frameArt(kind) {
  const c=canvas(512,384),{g,r,line,rect,ellipse,label,grain,ink}=tools(c,kind.length*51);
  rect(4,4,504,376,'#d2c8b6',ink,3);rect(15,15,482,354,'#e6e5e0',ink,2);
  rect(26,26,460,332,'#e9e4d9',ink,1);
  if(kind==='art'){
    for(let i=0;i<12;i++){
      const x=55+r()*380,y=65+r()*245;
      ellipse(x,y,10+r()*36,8+r()*25,null,ink,1);
      line([[x-12,y+18],[x+12,y-18]],ink,.8,.6);
    }
    label('STUDIES / 01',256,337,15);
  } else {
    label('EMPTY CANVAS',256,155,26);
    label('YOUR NEXT IDEA?',256,199,19);
  }
  grain(5000,.08);return c;
}
export function projectSketch(name,kind) {
  const c=canvas(640,420),{g,r,line,rect,ellipse,label,grain,ink}=tools(c,kind*67+19);
  rect(3,3,634,414,'#d2c8b6',ink,3);
  rect(14,14,612,392,'#e9e4d9',ink,2);
  rect(28,28,584,364,'#ece8de',ink,1.2);
  if(kind===0){
    rect(48,48,544,42,'#ded6c8',ink,1);
    label('FORMA',65,76,23,'#50483e','bold monospace','left');
    line([[490,69],[569,69]],ink,1);
    rect(48,108,544,169,'#dfd6c6',ink,1);
    for(let i=0;i<11;i++){
      const x=310+i*19;
      line([[x,258],[x+25,126],[x+40,126],[x+12,258]],ink,1,.7);
    }
    label('STUDIO',67,183,39,'#50483e','bold monospace','left');
    for(let i=0;i<3;i++)rect(48+i*185,293,171,77,'#ded6c7',ink,1);
  }else if(kind===1){
    rect(48,48,130,324,'#dcdad5',ink,1);label('ATLAS',113,78,22,'#50483e','bold monospace');
    for(let i=0;i<7;i++)line([[64,108+i*32],[154,108+i*32]],ink,1,.6);
    for(let i=0;i<3;i++)rect(193+i*133,48,120,65,'#dcdad5',ink,1);
    rect(193,130,386,178,'#e3ddcf',ink,1);
    for(let i=0;i<12;i++)line([[207+i*30,143],[207+i*30,294]],ink,.7,.4);
    for(let i=0;i<5;i++)line([[207,151+i*32],[567,151+i*32]],ink,.7,.4);
    line(Array.from({length:15},(_,i)=>[208+i*25,250-Math.sin(i*.6)*27-i*4]),'#806951',2,.9);
    rect(193,320,386,52,'#dcdad5',ink,1);
  }else{
    rect(55,50,180,314,'#e0d9cb',ink,2);rect(67,65,156,285,'#ebe5d9',ink,1);
    ellipse(145,155,49,49,null,ink,1.4);ellipse(145,155,32,32,null,ink,1);
    for(let i=0;i<4;i++)rect(81,226+i*25,126-i*8,12,'#d9cebb',ink,.8);
    rect(271,50,180,314,'#e0d9cb',ink,2);rect(283,65,156,285,'#ebe5d9',ink,1);
    for(let i=0;i<5;i++)rect(298,106+i*42,125,27,'#ded4c2',ink,1);
    label('ORBIT',524,184,27,'#50483e','bold monospace');
  }
  label(name.toUpperCase(),320,402,13,'#554b3e','bold monospace');
  for(let i=0;i<80;i++){
    const x=18+r()*600,y=17+r()*9;line([[x,y],[x+5,y-1]],ink,.6,.3,false);
  }
  grain(6500,.09);return c;
}
export function plantArt(table=false) {
  const c=canvas(512,768),{g,r,line,rect,ellipse,ink,paper}=tools(c,table?83:42);
  if(table){
    // A narrow console table, drawn in perspective.
    const top=[[75,535],[390,511],[450,545],[130,571],[75,535]];
    g.fillStyle='#d8d6cf';g.beginPath();top.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill();
    line(top,ink,3,.9);line([[130,571],[450,545],[450,563],[130,590],[75,552],[75,535]],ink,2,.9);
    for(const [x,y] of [[90,555],[137,583],[425,559],[380,563]]){
      line([[x,y],[x+2,716],[x+15,717],[x+15,y]],ink,2,.8);
      for(let j=0;j<3;j++)line([[x+4+j*3,y+10],[x+5+j*3,708]],ink,.65,.5,false);
    }
    line([[91,543],[388,522],[431,544],[134,567]],ink,.8,.6);
    g.save();g.translate(15,0);g.scale(.93,.94);
  }
  const base=table?525:718,top=table?210:190;
  const potH=table?53:105,potW=table?48:100,cx=255;
  const pot=[[cx-potW/2,base-potH],[cx+potW/2,base-potH],[cx+potW*.43,base],[cx-potW*.42,base],[cx-potW/2,base-potH]];
  g.fillStyle='#dad8d1';g.beginPath();pot.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill();line(pot,ink,2,.85);
  ellipse(cx,base-potH,potW/2,8,null,ink,1.5);
  for(let i=0;i<13;i++){
    const x=cx-potW*.4+r()*potW*.8,y=base-potH+10+r()*(potH-20);
    line([[x,y],[x+5,y+10]],ink,.8,.35,false);
  }
  const trunkY=base-potH;
  line([[cx-8,trunkY],[cx-5,trunkY-110],[cx-12,top+100],[cx-4,top+52]],ink,3,.9);
  line([[cx+8,trunkY],[cx+4,trunkY-110],[cx+3,top+105],[cx-4,top+52]],ink,2,.9);
  for(let j=0;j<8;j++){
    const a=-Math.PI*.88+j*Math.PI*.76/7;
    const ex=cx+Math.cos(a)*(85+r()*52),ey=top+75+Math.sin(a)*70+r()*55;
    line([[cx-3,trunkY-90],[cx+(ex-cx)*.35,ey+58],[ex,ey]],ink,1.5,.85);
  }
  function leaf(x,y,a,len,w){
    g.save();g.translate(x,y);g.rotate(a);
    const pts=[];
    for(let i=0;i<=16;i++){
      const t=i/16;pts.push([Math.sin(t*Math.PI)*w,-t*len]);
    }
    for(let i=16;i>=0;i--){
      const t=i/16;pts.push([-Math.sin(t*Math.PI)*w,-t*len]);
    }
    g.fillStyle=paper;g.beginPath();pts.forEach(([xx,yy],i)=>i?g.lineTo(xx,yy):g.moveTo(xx,yy));g.fill();
    line(pts,ink,1.2,.86);line([[0,0],[0,-len]],ink,.85,.7,false);
    for(let j=1;j<5;j++){
      const yy=-len*j/6,ww=Math.sin(j/6*Math.PI)*w*.8;
      line([[-ww,yy-5],[0,yy],[ww,yy-7]],ink,.55,.55,false);
    }g.restore();
  }
  for(let i=0;i<55;i++){
    const a=r()*Math.PI*2,rad=Math.sqrt(r()),x=cx+Math.cos(a)*115*rad,y=top+85+Math.sin(a)*82*rad;
    leaf(x,y,(r()-.5)*2.3,25+r()*35,7+r()*9);
  }
  if(table)g.restore();return c;
}
export function wallDetail(kind) {
  const c=canvas(640,420),{g,r,line,rect,ellipse,label,ink}=tools(c,kind.length*18);
  if(kind==='vent'){
    rect(16,18,608,384,'#d7d6d0',ink,3);rect(32,34,576,352,'#deddd7',ink,2);
    for(let y=52;y<375;y+=25){line([[44,y],[595,y-2]],ink,1.4,.8);line([[44,y+4],[595,y+2]],ink,.7,.55);}
  }else{
    rect(4,4,632,412,'#d0cec6',ink,3);rect(16,16,608,388,'#e3e1d9',ink,2);
    rect(30,30,580,360,'#e5e3dc',ink,1.4);
    if(kind==='empty'){
      label('Empty canvas!',320,175,32,'#57534c','bold monospace');
      label('Your next idea?',320,215,23,'#57534c','monospace');
    }else{
      g.save();g.translate(320,200);g.rotate(-.055);g.font='italic 58px Georgia, serif';g.textAlign='center';
      g.strokeStyle='#514e46';g.lineWidth=1.3;g.strokeText('Ideas take shape',0,8);g.restore();
      for(let i=0;i<14;i++){
        const x=75+r()*490,y=245+r()*91;
        ellipse(x,y,3+r()*10,2+r()*6,null,ink,.65);
      }
    }
  }
  return c;
}
export function gateArt() {
  const c=canvas(512,768),{g,line,rect,ellipse,label,ink}=tools(c,9);
  rect(20,115,472,644,'#d6d4cd',ink,3);
  rect(32,128,448,630,'#e3e1d9',ink,2);
  for(const x of [43,258]){
    rect(x,140,210,613,'#dedbd2',ink,1.5);
    rect(x+18,166,173,300,'#e5e2d9',ink,1.3);
    rect(x+18,495,173,228,'#e1ded4',ink,1.3);
  }
  line([[255,139],[255,757]],ink,2);
  line([[132,340],[378,340],[322,287]],'#648eac',11);
  line([[378,340],[322,393]],'#648eac',11);
  label('EXIT',256,75,29,'#514d45','bold monospace');
  line([[166,92],[346,92]],ink,1.5);
  ellipse(237,476,5,5,'#aaa598',ink);ellipse(275,476,5,5,'#aaa598',ink);
  return c;
}
export function lightArt() {
  const c=canvas(640,112),{g,line,rect,ink}=tools(c,25);
  rect(4,5,632,102,'#d1d0ca',ink,2);
  rect(15,14,610,83,'#e4e3dd',ink,1.4);
  for(const y of [24,47,71]){
    rect(28,y,584,14,'#eeede7',ink,1.1);
    line([[35,y+8],[602,y+8]],ink,.6,.5,false);
  }
  for(const x of [25,612])line([[x,16],[x,95]],ink,2,.7);
  return c;
}
