import * as THREE from './vendor/three.module.min.js';

const $ = selector => document.querySelector(selector);
const works = [
  { name:'Forma Studio', kind:'Editorial design', color:0xff493d, accent:0xffa56a, x:-10, z:-11,
    description:'An editorial studio website concept with a bold visual identity, responsive gallery and clear navigation.' },
  { name:'Atlas Dashboard', kind:'Product design', color:0x7770ff, accent:0x57e6f0, x:0, z:-15,
    description:'A dashboard concept that makes key metrics easier to explore through clear hierarchy, filters and accessible charts.' },
  { name:'Orbit Mobile', kind:'Mobile experience', color:0xff408c, accent:0x8faaff, x:10, z:-11,
    description:'A mobile app concept focused on smooth onboarding, reusable components and a focused daily experience.' }
];
const preview = $('#arcade-preview'), worldView = $('#game-world'), dialog = $('#game-dialog');
const overlay = $('#game-overlay'), keys = new Set(), touch = new Set(), keyTimes = new Map();
let selected=0, renderer, scene, camera, player, playerMirror, eyes, screens=[], workGroups=[], signals=[], portal, portalLight;
let ambientGain, ambientNodes=[], returnMode="playing", renderTarget, postScene, postCamera, postMaterial, blurA, blurB, blurScene, blurMaterial;
let playing=false, mode='idle', visible=false, frame=0, last=0, elapsed=0, sound=false, audio;
let yaw=0, pitch=4.4, jumping=0, velocity=0, collected=0, activePointer=null;
let airTraffic=[],cityLights=[],dust,previewScrollTarget=0,previewScroll=0,cameraInitialized=false;
const position=new THREE.Vector3(0,0,8);
const target=new THREE.Vector3(), cameraTarget=new THREE.Vector3();
const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function random(seed) { return () => { seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }; }
function texture(canvas) {
  const t=new THREE.CanvasTexture(canvas);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function canvasOf(w,h) { const c=document.createElement('canvas');c.width=w;c.height=h;return c; }
export function artFor(work,index) {
  const c=canvasOf(1024,560),g=c.getContext('2d'),rng=random(83+index*71);
  const palettes=[
    {base:[255,65,66],light:[112,224,255],ink:'#210c19'},
    {base:[103,91,255],light:[75,233,255],ink:'#10102d'},
    {base:[255,51,139],light:[139,168,255],ink:'#230d32'}
  ];
  const p=palettes[index],rgb=(a,k=1)=>'rgb('+a.map(v=>Math.min(255,Math.round(v*k))).join(',')+')';
  const bg=g.createLinearGradient(0,0,1024,560);
  bg.addColorStop(0,'#0a0a18');bg.addColorStop(.55,p.ink);bg.addColorStop(1,'#080b16');
  g.fillStyle=bg;g.fillRect(0,0,1024,560);
  const haze=g.createRadialGradient(690,270,5,690,270,380);
  haze.addColorStop(0,rgb(p.base,.45));haze.addColorStop(1,'transparent');
  g.fillStyle=haze;g.fillRect(0,0,1024,560);
  g.lineWidth=1;g.strokeStyle='rgba(164,177,255,.09)';
  for(let x=0;x<1024;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,560);g.stroke();}
  for(let y=0;y<560;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y);g.stroke();}
  // Render a lit parametric sculpture into each project cover.
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const rings=150,slices=18,verts=[],faces=[];
  const curve=t=>{
    if(index===0)return V((2+Math.cos(3*t))*Math.cos(2*t),(2+Math.cos(3*t))*Math.sin(2*t),Math.sin(3*t)).multiplyScalar(.38);
    if(index===1)return V((1.7+.48*Math.cos(4*t))*Math.cos(t),(1.7+.48*Math.cos(4*t))*Math.sin(t),.75*Math.sin(4*t)).multiplyScalar(.55);
    return V(1.65*Math.cos(t),1.65*Math.sin(t),.55*Math.sin(3*t)).multiplyScalar(.62);
  };
  const rot=new THREE.Euler(.45+index*.16,-.45+index*.13,-.30);
  for(let i=0;i<rings;i++){
    const t=i/rings*Math.PI*2,center=curve(t);
    const tangent=curve(t+.002).sub(curve(t-.002)).normalize();
    const normal=new THREE.Vector3(0,0,1).cross(tangent).normalize();
    const binormal=tangent.clone().cross(normal).normalize();
    const row=[];
    for(let j=0;j<slices;j++){
      const a=j/slices*Math.PI*2,r=index===2?.22:.26;
      row.push(center.clone().addScaledVector(normal,Math.cos(a)*r).addScaledVector(binormal,Math.sin(a)*r).applyEuler(rot));
    }
    verts.push(row);
  }
  const light=V(-.6,.8,1).normalize(),half=V(-.25,.4,1).normalize();
  for(let i=0;i<rings;i++)for(let j=0;j<slices;j++){
    const a=verts[i][j],b=verts[(i+1)%rings][j],d=verts[i][(j+1)%slices],e=verts[(i+1)%rings][(j+1)%slices];
    const n=b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    const diffuse=Math.abs(n.dot(light)),spec=Math.pow(Math.abs(n.dot(half)),24);
    const stripe=.5+.5*Math.sin(n.y*19+n.x*9);
    const blend=clamp(.15+diffuse*.45+stripe*.2,0,1);
    const col=p.base.map((v,k)=>Math.min(255,Math.round(v*blend+p.light[k]*spec*.8+spec*65)));
    faces.push({v:[a,b,e,d],z:(a.z+b.z+d.z+e.z)/4,col});
  }
  faces.sort((a,b)=>a.z-b.z);
  // Colored fragments give the cover a layered editorial composition.
  for(let i=0;i<38;i++){
    const x=360+rng()*620,y=65+rng()*425,w=5+rng()*28,h=3+rng()*15;
    g.save();g.translate(x,y);g.rotate((rng()-.5)*.6);
    g.globalAlpha=.12+rng()*.33;g.fillStyle=rgb(i%2?p.light:p.base);
    g.fillRect(0,0,w,h);g.restore();
  }
  g.save();g.translate(675,280);
  const scale=160;
  for(const f of faces){
    g.beginPath();f.v.forEach((v,k)=>{const x=v.x*scale,y=-v.y*scale;k?g.lineTo(x,y):g.moveTo(x,y);});
    g.closePath();g.fillStyle='rgb('+f.col.join(',')+')';g.fill();g.strokeStyle=g.fillStyle;g.lineWidth=.8;g.stroke();
  }
  g.restore();
  g.fillStyle='rgba(235,231,255,.82)';g.font='bold 15px Arial';g.fillText(work.name.toUpperCase(),35,39);
  g.font='12px monospace';g.fillStyle=rgb(p.light);g.fillText('PORTFOLIO / 0'+(index+1),825,39);
  g.strokeStyle='rgba(224,207,255,.23)';g.beginPath();g.moveTo(35,52);g.lineTo(989,52);g.stroke();
  const words=work.name.toUpperCase().split(' ');
  g.fillStyle='#f8eefa';g.font='900 76px Arial';g.fillText(words[0],35,255);
  g.font='700 38px Arial';g.fillText(words.slice(1).join(' '),38,301);
  g.fillStyle=rgb(p.light);g.fillRect(38,324,92,3);
  g.font='16px monospace';g.fillText(work.kind.toUpperCase(),38,360);
  g.strokeStyle=rgb(p.base);g.strokeRect(38,390,151,34);g.font='bold 12px monospace';g.fillText('VIEW PROJECT ↗',49,412);
  g.strokeStyle='rgba(224,207,255,.22)';g.beginPath();g.moveTo(35,508);g.lineTo(989,508);g.stroke();
  g.font='13px monospace';g.fillStyle='#c9bddc';g.fillText('ABHISHEK KUMAR  /  DIGITAL WORKS',35,536);
  for(let i=0;i<1200;i++){g.fillStyle=rng()>.5?'rgba(255,255,255,.10)':'rgba(0,0,0,.13)';g.fillRect(rng()*1024,rng()*560,1,1);}
  return texture(c);
}
function facadeTexture(seed,color) {
  const c=canvasOf(256,512),g=c.getContext('2d'),r=random(seed);
  g.fillStyle='#11121c';g.fillRect(0,0,256,512);
  const gradient=g.createLinearGradient(0,0,256,0);
  gradient.addColorStop(0,'#242432');gradient.addColorStop(.5,'#10121a');gradient.addColorStop(1,'#1a1b28');
  g.fillStyle=gradient;g.fillRect(0,0,256,512);
  for(let y=10;y<510;y+=14){
    g.fillStyle='#272735';g.fillRect(0,y+10,256,1);
    for(let x=9;x<250;x+=12){
      if(r()>.47){g.globalAlpha=.25+r()*.7;g.fillStyle=r()>.7?color:'#6bb8cb';g.fillRect(x,y,5+r()*3,3+r()*3);}
    }
  }
  g.globalAlpha=1;
  g.fillStyle=color;g.fillRect(3,0,2,512);g.fillRect(250,0,2,512);
  for(let i=0;i<3;i++){
    const y=35+r()*395;
    g.fillStyle='#151625';g.fillRect(16,y,224,30);g.strokeStyle=color;g.strokeRect(16,y,224,30);
    g.fillStyle=color;g.fillRect(24,y+7,75+r()*90,4);g.fillStyle='#7fd5e4';g.fillRect(24,y+17,45+r()*85,3);
  }
  return texture(c);
}
function glowTexture() {
  const c=canvasOf(128,128),g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.12,'rgba(255,255,255,.7)');
  r.addColorStop(.4,'rgba(255,255,255,.16)');r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=r;g.fillRect(0,0,128,128);return texture(c);
}
function init() {
  try { renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); }
  catch (_) { showFallback();return false; }
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderTarget=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true});
  postScene=new THREE.Scene();postCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  blurA=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
  blurB=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
  const screenVertex=`varying vec2 uvScreen; void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  blurMaterial=new THREE.ShaderMaterial({
    uniforms:{image:{value:renderTarget.texture},stepSize:{value:new THREE.Vector2(1,0)},threshold:{value:1}},
    vertexShader:screenVertex,
    fragmentShader:`
      uniform sampler2D image; uniform vec2 stepSize; uniform float threshold; varying vec2 uvScreen;
      vec3 sampleLight(vec2 p){
        vec3 c=texture2D(image,p).rgb;
        float m=max(max(c.r,c.g),c.b);
        return mix(c,c*max(0.,m-.18)/max(m,.001),threshold);
      }
      void main(){
        vec3 c=sampleLight(uvScreen)*.227027;
        c+=(sampleLight(uvScreen+stepSize)+sampleLight(uvScreen-stepSize))*.1945946;
        c+=(sampleLight(uvScreen+stepSize*2.)+sampleLight(uvScreen-stepSize*2.))*.1216216;
        c+=(sampleLight(uvScreen+stepSize*3.)+sampleLight(uvScreen-stepSize*3.))*.054054;
        c+=(sampleLight(uvScreen+stepSize*4.)+sampleLight(uvScreen-stepSize*4.))*.016216;
        gl_FragColor=vec4(c,1.);
      }`,depthTest:false,depthWrite:false
  });
  blurScene=new THREE.Scene();blurScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),blurMaterial));
  postMaterial=new THREE.ShaderMaterial({
    uniforms:{image:{value:renderTarget.texture},bloom:{value:blurB.texture},pixel:{value:new THREE.Vector2(1,1)},time:{value:0}},
    vertexShader:screenVertex,
    fragmentShader:`
      uniform sampler2D image; uniform sampler2D bloom; uniform vec2 pixel; uniform float time; varying vec2 uvScreen;
      void main(){
        vec2 u=uvScreen;float edge=length(u-.5);vec2 ca=(u-.5)*pixel*.9;
        vec3 c=vec3(texture2D(image,u+ca).r,texture2D(image,u).g,texture2D(image,u-ca).b);
        c+=texture2D(bloom,u).rgb*.95;
        float line=.94+.06*sin(gl_FragCoord.y*3.14159);
        float noise=fract(sin(dot(gl_FragCoord.xy+fract(time)*30.,vec2(12.9898,78.233)))*43758.5453);
        c*=line*(1.-.27*smoothstep(.32,.73,edge));
        c+=vec3(.008,.006,.012)*(noise-.5);
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,depthTest:false,depthWrite:false
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),postMaterial));
  renderer.setClearColor(0x0b0b14);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0b14);
  scene.fog=new THREE.FogExp2(0x0b0b14,.022);
  camera=new THREE.PerspectiveCamera(53,2,.1,150);
  scene.add(new THREE.HemisphereLight(0x8395ff,0x40131c,1.35));
  const light=new THREE.DirectionalLight(0xff8172,1.4);light.position.set(4,14,8);scene.add(light);
  const glowMap=glowTexture();
  function glow(color,size,x,y,z,opacity=.45) {
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
    sprite.scale.set(size,size,1);sprite.position.set(x,y,z);return sprite;
  }
  const city=new THREE.Group(), rng=random(2841);
  const box=new THREE.BoxGeometry(1,1,1), plane=new THREE.PlaneGeometry(1,1);
  const buildingMat=new THREE.MeshStandardMaterial({color:0x1b1b2a,roughness:.72,metalness:.3});
  const facades=['#ff4944','#986bff','#65d9ed'].map((color,i)=>{
    const map=facadeTexture(40+i*29,color);
    return new THREE.MeshBasicMaterial({map,color:0x666578});
  });
  const trimMat=new THREE.MeshBasicMaterial({color:0xffffff});
  const transforms=[], trims=[], facadeInstances=[[],[],[]], dummy=new THREE.Object3D();
  for(let row=0;row<5;row++){
    for(let n=0;n<18;n++){
      let x,z;
      if(row<2){x=(row===0?-1:1)*(20+rng()*25);z=18-n*5-rng()*4;}
      else{x=-43+n*5+rng()*2;z=-35-(row-2)*13-rng()*9;}
      const w=2.3+rng()*4.5,d=2.5+rng()*4.5,h=4+rng()*23;
      transforms.push({x,z,w,d,h});
      const facadeIndex=Math.floor(rng()*facades.length);
      facadeInstances[facadeIndex].push({x,y:h/2,z:z+d/2+.015,w:w*.93,h:h*.97});
      trims.push({x,y:h+.02,z:z+d/2,w:w*.92,color:[0xff423b,0xa763ff,0x55d9ec][Math.floor(rng()*3)]});
    }
  }
  facadeInstances.forEach((items,i)=>{
    const mesh=new THREE.InstancedMesh(plane,facades[i],items.length);
    items.forEach((b,n)=>{dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w,b.h,1);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);});
    city.add(mesh);
  });
  const buildings=new THREE.InstancedMesh(box,buildingMat,transforms.length);
  transforms.forEach((b,i)=>{dummy.position.set(b.x,b.h/2,b.z);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();buildings.setMatrixAt(i,dummy.matrix);});
  city.add(buildings);
  const trim=new THREE.InstancedMesh(box,trimMat,trims.length);
  trims.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w,.055,.07);dummy.updateMatrix();trim.setMatrixAt(i,dummy.matrix);trim.setColorAt(i,new THREE.Color(b.color));});
  city.add(trim);
  // Neon building signs use a small set of shared textures.
  const signMaterials=['NEXUS','ARCADE','GRID / 07'].map((label,i)=>{
    const c=canvasOf(256,80),g=c.getContext('2d');
    const color=['#ff655b','#a493ff','#64e0ed'][i];
    g.fillStyle='#171323';g.fillRect(0,0,256,80);
    g.strokeStyle=color;g.lineWidth=2;g.strokeRect(3,3,250,74);
    g.shadowColor=color;g.shadowBlur=12;g.fillStyle=color;
    g.font='bold 32px monospace';g.textAlign='center';g.textBaseline='middle';
    g.fillText(label,128,40);g.shadowBlur=0;
    for(let y=8;y<78;y+=5){g.fillStyle='#0003';g.fillRect(5,y,246,1);}
    return new THREE.MeshBasicMaterial({map:texture(c),side:THREE.DoubleSide});
  });
  for(let i=0;i<18;i++){
    const b=transforms[(i*7+3)%transforms.length];
    const sign=new THREE.Mesh(plane,signMaterials[i%3]);
    sign.scale.set(b.w*.76,Math.min(1.4,b.w*.24),1);
    sign.position.set(b.x,b.h*(.57+(i%3)*.09),b.z+b.d/2+.04);
    city.add(sign);
  }
  scene.add(city);
  const reflection=city.clone(true);reflection.scale.y=-1;scene.add(reflection);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),
    new THREE.MeshBasicMaterial({color:0x101018,transparent:true,opacity:.49,depthWrite:false,side:THREE.DoubleSide}));
  floor.rotation.x=-Math.PI/2;floor.position.y=.005;floor.renderOrder=2;scene.add(floor);
  // Broken highlights on the polished ground soften the mirrored skyline.
  const streakGeo=new THREE.PlaneGeometry(1,1);
  const streakMat=new THREE.MeshBasicMaterial({transparent:true,opacity:.30,depthWrite:false,side:THREE.DoubleSide});
  const streaks=new THREE.InstancedMesh(streakGeo,streakMat,1100);
  const streakDummy=new THREE.Object3D();
  for(let i=0;i<1100;i++){
    streakDummy.position.set((rng()-.5)*78,.018+rng()*.005,18-rng()*73);
    streakDummy.rotation.set(-Math.PI/2,0,0);
    streakDummy.scale.set(.04+rng()*1.8,.008+rng()*.033,1);streakDummy.updateMatrix();
    streaks.setMatrixAt(i,streakDummy.matrix);
    streaks.setColorAt(i,new THREE.Color([0xff4c48,0x726dff,0x5de2f2,0xe74882][Math.floor(rng()*4)]));
  }
  streaks.renderOrder=3;scene.add(streaks);
  const grid=new THREE.GridHelper(150,100,0x782e3c,0x392437);
  grid.position.y=.025;grid.material.transparent=true;grid.material.opacity=.15;grid.renderOrder=3;scene.add(grid);
  // Small, distant traffic stays above the project displays.
  const carBody=new THREE.MeshStandardMaterial({color:0x30233d,metalness:.5,roughness:.35});
  const carGlass=new THREE.MeshBasicMaterial({color:0x64dce8});
  for(let i=0;i<6;i++){
    const car=new THREE.Group();
    const body=new THREE.Mesh(box,carBody);body.scale.set(1.35,.23,.55);car.add(body);
    const glass=new THREE.Mesh(box,carGlass);glass.scale.set(.62,.16,.43);glass.position.set(.04,.16,0);car.add(glass);
    const tail=glow(i%2?0xff4b53:0x66ddeb,1.4,-.65,0,0,.6);car.add(tail);
    scene.add(car);airTraffic.push({car,phase:i*1.1,lane:-26-i*2.4,height:7+(i%3)*1.5});
  }
  for(const color of [0xff5149,0x756cff]){
    const lamp=new THREE.PointLight(color,2.2,15);
    lamp.position.set(color===0xff5149?-9:9,5,-20);
    scene.add(lamp);cityLights.push(lamp);
  }
  const floorGlows=new THREE.Group();
  for(let i=0;i<20;i++){
    const s=glow(i%3===0?0x5b68ff:0xff3437,4+rng()*5,(rng()-.5)*40,.05,12-rng()*55,.22);
    s.material.depthTest=false;floorGlows.add(s);
  }
  scene.add(floorGlows);
  // Small suspended displays add depth behind the project screens.
  function hudTexture(index) {
    const c=canvasOf(512,256),g=c.getContext('2d'),r=random(700+index*31);
    const col=['#ff536b','#a591ff','#61efff','#80ddeb'][index%4];
    const bg=g.createLinearGradient(0,0,512,256);
    bg.addColorStop(0,'#101527');bg.addColorStop(.55,'#152431');bg.addColorStop(1,'#16132a');
    g.fillStyle=bg;g.fillRect(0,0,512,256);
    g.strokeStyle=col;g.fillStyle=col;g.lineWidth=1;g.globalAlpha=.65;g.strokeRect(4,4,504,248);
    g.font='bold 13px monospace';g.fillText(['VISUAL FEED','SYSTEM / 09','VIRTUAL INDEX','DATA STREAM'][index%4],14,21);
    g.font='9px monospace';g.fillText('AK / '+String(index+1).padStart(3,'0')+'   •   LIVE',364,21);
    g.fillRect(14,28,484,1);
    if(index%4===0){
      // Contact sheet of small, independently colored image studies.
      for(let y=0;y<2;y++)for(let x=0;x<4;x++){
        const px=15+x*122,py=39+y*96;
        const grad=g.createLinearGradient(px,py,px+105,py+78);
        const colors=['#fb567b','#50deff','#b37bff','#ffab74'];
        grad.addColorStop(0,colors[(x+y+index)%4]);grad.addColorStop(1,'#15152b');
        g.globalAlpha=1;g.fillStyle=grad;g.fillRect(px,py,111,74);
        for(let k=0;k<8;k++){
          g.globalAlpha=.2+r()*.5;g.strokeStyle=colors[Math.floor(r()*4)];g.lineWidth=2;
          g.beginPath();g.ellipse(px+55,py+37,8+k*5,6+k*3,r()*3,0,Math.PI*2);g.stroke();
        }
        g.globalAlpha=.8;g.fillStyle=col;g.fillRect(px,py+78,35+r()*65,2);
      }
    } else {
      g.globalAlpha=.32;g.lineWidth=1;g.strokeStyle=col;
      for(let x=15;x<500;x+=14){g.beginPath();g.moveTo(x,39);g.lineTo(x,219);g.stroke();}
      for(let y=39;y<220;y+=14){g.beginPath();g.moveTo(15,y);g.lineTo(498,y);g.stroke();}
      g.globalAlpha=.9;g.lineWidth=2;
      if(index%4===1){
        for(let i=0;i<13;i++){
          g.beginPath();g.ellipse(143,125,15+i*7,78,0,0,Math.PI*2);g.stroke();
          g.beginPath();g.ellipse(143,125,88,8+i*5,0,0,Math.PI*2);g.stroke();
        }
      } else {
        for(let j=0;j<4;j++){
          g.beginPath();
          for(let x=19;x<267;x+=3){
            const y=65+j*42+Math.sin(x*.09+index+j)*9+Math.sin(x*.24+j)*4;
            x===19?g.moveTo(x,y):g.lineTo(x,y);
          }g.stroke();
        }
      }
      g.font='bold 10px monospace';g.fillStyle=col;
      for(let i=0;i<11;i++){
        g.globalAlpha=.48+r()*.5;g.fillText(['SYNC','FRAME','LATENCY','BUFFER'][i%4]+' '+Math.floor(r()*900+100),290,47+i*16);
        g.fillRect(421,42+i*16,15+r()*55,3);
      }
    }
    g.globalAlpha=.8;g.fillStyle=col;g.fillRect(14,231,484,1);
    g.font='9px monospace';g.fillText('PORTFOLIO   /   INTERACTIVE SYSTEMS',14,244);
    return texture(c);
  }
  for(let i=0;i<21;i++){
    const x=-25+(i%7)*8.3,z=-21-Math.floor(i/7)*8-(i%3)*1.2,y=4.5+(i%3)*2.7+Math.floor(i/7)*2.2;
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(4.5,2.25),new THREE.MeshBasicMaterial({map:hudTexture(i),color:new THREE.Color(1.5,1.5,1.5),side:THREE.DoubleSide}));
    panel.position.set(x,y,z);panel.rotation.y=(i%2?.12:-.12);scene.add(panel);

    const mirror=panel.clone();mirror.position.y=-y;mirror.scale.y=-1;scene.add(mirror);
  }
  // Lower, staggered holograms fill the space between the project displays.
  for(let i=0;i<10;i++){
    const x=-23+i*5.1,z=-25-(i%3)*1.7,y=2.2+(i%2)*1.1;
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(4.1,2.05),
      new THREE.MeshBasicMaterial({map:hudTexture(i+31),color:new THREE.Color(1.3,1.5,1.5),side:THREE.DoubleSide}));
    panel.position.set(x,y,z);panel.rotation.y=(i%3-1)*.09;scene.add(panel);
    const reflected=panel.clone();reflected.position.y=-y;reflected.scale.y=-1;scene.add(reflected);

  }
  const screenMaterial=new THREE.MeshBasicMaterial({color:0x11111a});
  works.forEach((work,i)=>{
    const group=new THREE.Group();group.position.set(work.x,0,work.z);
    const frameMesh=new THREE.Mesh(new THREE.BoxGeometry(7.7,4.45,.35),screenMaterial);
    frameMesh.position.y=3.45;group.add(frameMesh);
    const outline=new THREE.LineSegments(new THREE.EdgesGeometry(frameMesh.geometry),new THREE.LineBasicMaterial({color:work.color,transparent:true,opacity:.9}));
    outline.position.copy(frameMesh.position);group.add(outline);
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(7.35,4.02),
      new THREE.MeshBasicMaterial({map:artFor(work,i),side:THREE.DoubleSide}));
    screen.position.set(0,3.45,.19);screen.userData.work=i;group.add(screen);screens.push(screen);
    const post=new THREE.Mesh(new THREE.BoxGeometry(.12,1.3,.12),new THREE.MeshStandardMaterial({color:0x333341,metalness:.7}));
    post.position.y=.65;group.add(post);
    group.add(glow(work.color,4.8,0,1.15,.3,.55));
    group.add(glow(work.color,10,0,3.45,-.3,.29));
    scene.add(group);
    const mirror=group.clone(true);mirror.scale.y=-1;
    mirror.traverse(o=>{
      if(o.material&&!Array.isArray(o.material)){
        o.material=o.material.clone();o.material.transparent=true;o.material.opacity=o.isLineSegments?.10:o.isSprite?.12:.20;o.material.depthWrite=false;
      }
    });
    scene.add(mirror);workGroups.push({group,mirror});
    const reflectionGlow=new THREE.Mesh(new THREE.PlaneGeometry(8,9),new THREE.MeshBasicMaterial({
      map:glowMap,color:work.color,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide
    }));
    reflectionGlow.rotation.x=-Math.PI/2;reflectionGlow.position.set(work.x,.04,work.z+3.5);scene.add(reflectionGlow);
    const signal=new THREE.Mesh(new THREE.OctahedronGeometry(.25),new THREE.MeshBasicMaterial({color:work.accent}));
    signal.position.set(work.x,1.1,work.z+5);scene.add(signal);
    const halo=glow(work.accent,1.5,work.x,1.1,work.z+5,.65);scene.add(halo);
    signals.push({mesh:signal,halo,taken:false,x:work.x,z:work.z+5});
  });
  // A rounded, dark cat with a luminous face. The face points along +Z.
  player=new THREE.Group();
  const fur=new THREE.MeshStandardMaterial({color:0x37303b,emissive:0x120d17,roughness:.66,metalness:.12});
  const earInside=new THREE.MeshStandardMaterial({color:0x563039,roughness:.8});
  const sphere=new THREE.SphereGeometry(1,32,20);
  const rim=new THREE.ShaderMaterial({
    uniforms:{tint:{value:new THREE.Color(0xc34a56)}},
    vertexShader:`
      varying vec3 n; varying vec3 v;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}
    `,
    fragmentShader:`
      uniform vec3 tint;varying vec3 n;varying vec3 v;
      void main(){float f=pow(1.-max(dot(normalize(n),normalize(v)),0.),3.5);gl_FragColor=vec4(tint,f*.27);}
    `,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
  });
  function catRim(x,y,z,sx,sy,sz){
    const m=new THREE.Mesh(sphere,rim);m.position.set(x,y,z);m.scale.set(sx,sy,sz);player.add(m);
  }

  function oval(parent,material,x,y,z,sx,sy,sz) {
    const m=new THREE.Mesh(sphere,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  }
  oval(player,fur,0,.64,0,.56,.58,.43);
  oval(player,fur,0,1.06,.025,.51,.39,.39);
  catRim(0,.64,0,.566,.586,.436);
  catRim(0,1.06,.025,.516,.396,.396);
  for(const side of [-1,1]){
    oval(player,fur,side*.27,.14,.10,.13,.13,.18);
    const earShape=new THREE.Shape();
    earShape.moveTo(side*.12,1.30);earShape.lineTo(side*.47,1.27);
    earShape.quadraticCurveTo(side*.49,1.49,side*.39,1.70);
    earShape.quadraticCurveTo(side*.26,1.55,side*.12,1.30);
    const ear=new THREE.Mesh(new THREE.ExtrudeGeometry(earShape,{
      depth:.15,bevelEnabled:true,bevelThickness:.028,bevelSize:.028,bevelSegments:3,steps:1
    }),fur);
    ear.position.z=-.05;player.add(ear);
    const innerShape=new THREE.Shape();
    innerShape.moveTo(side*.22,1.35);innerShape.lineTo(side*.42,1.34);
    innerShape.quadraticCurveTo(side*.43,1.48,side*.38,1.59);
    innerShape.lineTo(side*.22,1.35);
    const inner=new THREE.Mesh(new THREE.ShapeGeometry(innerShape),earInside);
    inner.material.side=THREE.DoubleSide;inner.position.z=.132;player.add(inner);
  }
  const tailCurve=new THREE.CatmullRomCurve3([
    new THREE.Vector3(.27,.47,-.24),new THREE.Vector3(.52,.24,-.40),
    new THREE.Vector3(.70,.29,-.48),new THREE.Vector3(.72,.48,-.49)
  ]);
  player.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve,24,.08,10,false),fur));
  oval(player,fur,.72,.48,-.49,.08,.08,.08);
  eyes=new THREE.Group();player.add(eyes);
  const hot=new THREE.MeshBasicMaterial({color:0xffe6df});
  const red=new THREE.MeshBasicMaterial({color:0xff3831});
  for(const x of [-.165,.165]){
    oval(eyes,red,x,1.115,.373,.080,.091,.043);
    oval(eyes,hot,x,1.12,.407,.049,.060,.027);
    eyes.add(glow(0xff3026,.40,x,1.12,.43,.65));
  }
  const mouthCurve=new THREE.CurvePath();
  const mouthPoints=[[-.12,.975,.401],[-.06,.926,.413],[0,.975,.423],[.06,.926,.413],[.12,.975,.401]];
  for(let i=1;i<mouthPoints.length;i++){
    mouthCurve.add(new THREE.LineCurve3(new THREE.Vector3(...mouthPoints[i-1]),new THREE.Vector3(...mouthPoints[i])));
  }
  player.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurve,32,.018,8,false),red));
  player.add(new THREE.Mesh(new THREE.TubeGeometry(mouthCurve,32,.008,8,false),
    new THREE.MeshBasicMaterial({color:0xffa18e})));
  player.add(glow(0xff3026,.23,0,.955,.43,.30));
  scene.add(player);
  const playerLight=new THREE.PointLight(0xff322b,1.2,3);playerLight.position.set(0,1,.6);player.add(playerLight);
  playerMirror=new THREE.Group();
  const reflectedCat=player.clone(true);
  const clonedLights=[];reflectedCat.traverse(o=>{if(o.isLight)clonedLights.push(o);});
  clonedLights.forEach(o=>o.removeFromParent());
  reflectedCat.traverse(o=>{
    if(!o.material)return;
    if(o.material.isShaderMaterial){o.visible=false;return;}
    o.material=o.material.clone();o.material.transparent=true;
    o.material.opacity=o.material.isMeshStandardMaterial?.20:o.isSprite?.38:.55;o.material.depthWrite=false;
  });
  playerMirror.add(reflectedCat);playerMirror.scale.y=-1;scene.add(playerMirror);
  // Repeated distant cats use instanced meshes.
  const crowd=new THREE.Group(),catPositions=[];
  for(let i=0;i<17;i++)catPositions.push({
    x:-18+i*2.25+(rng()-.5)*.6,z:-8-rng()*12,scale:.32+rng()*.30,angle:(rng()-.5)*1.1
  });
  const parts=[
    {geo:new THREE.SphereGeometry(1,12,8),mat:fur,offset:[0,.66,0],size:[.55,.60,.42]},
    {geo:new THREE.SphereGeometry(1,12,8),mat:fur,offset:[0,1.07,.02],size:[.50,.37,.38]},
    ...[-1,1].map(side=>({geo:new THREE.ConeGeometry(.17,.32,3),mat:fur,offset:[side*.3,1.40,.015],size:[1,1,1]})),
    ...[-1,1].map(side=>({geo:new THREE.SphereGeometry(1,10,6),mat:hot,offset:[side*.165,1.12,.39],size:[.065,.08,.045]}))
  ];
  for(const part of parts){
    const mesh=new THREE.InstancedMesh(part.geo,part.mat,catPositions.length);
    catPositions.forEach((cat,i)=>{
      const offset=new THREE.Vector3(...part.offset).multiplyScalar(cat.scale).applyAxisAngle(new THREE.Vector3(0,1,0),cat.angle);
      dummy.position.set(cat.x,0,cat.z).add(offset);dummy.rotation.set(0,cat.angle,0);
      dummy.scale.set(...part.size).multiplyScalar(cat.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    crowd.add(mesh);
  }
  for(const cat of catPositions){
    crowd.add(glow(0xff3026,cat.scale*.9,cat.x,cat.scale*1.12,cat.z+.2,.7));
  }
  scene.add(crowd);
  const crowdMirror=crowd.clone(true);crowdMirror.scale.y=-1;scene.add(crowdMirror);
  portal=new THREE.Mesh(new THREE.TorusGeometry(1.15,.09,12,64),new THREE.MeshBasicMaterial({color:0xff4a42}));
  portal.position.set(0,1.3,-39);scene.add(portal);
  portalLight=glow(0xff3932,5,0,1.3,-39,.6);scene.add(portalLight);
  const stars=new THREE.BufferGeometry(), points=[];
  for(let i=0;i<800;i++)points.push((rng()-.5)*140,4+rng()*32,-20-rng()*90);
  stars.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  dust=new THREE.Points(stars,new THREE.PointsMaterial({color:0xa6a5c9,size:.055,fog:true}));
  scene.add(dust);
  attach(preview);select(0);return true;
}
function showFallback() {
  const canvas=canvasOf(1024,560);canvas.className='fallback-art';preview.append(canvas);
  const g=canvas.getContext('2d'), img=artFor(works[selected],selected).image;g.drawImage(img,0,0);
}
function attach(host) {
  if(!renderer)return;
  host.append(renderer.domElement);resize();
}
function resize() {
  if(!renderer)return;
  const host=playing?worldView:preview;
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  const ratio=renderer.getPixelRatio();
  renderTarget.setSize(Math.round(w*ratio),Math.round(h*ratio));
  postMaterial.uniforms.pixel.value.set(1/(w*ratio),1/(h*ratio));
  blurA.setSize(Math.max(1,Math.round(w*ratio/2)),Math.max(1,Math.round(h*ratio/2)));
  blurB.setSize(blurA.width,blurA.height);
  camera.aspect=w/h;camera.updateProjectionMatrix();
}
function select(index) {
  selected=(index+works.length)%works.length;
  const w=works[selected], code='0'+(selected+1);
  $('#preview-title').textContent=w.name;$('#preview-category').textContent=w.kind;
  $('#preview-code').textContent='WORK / '+code;$('#carousel-count').textContent=code+' / 03';
  $('#world-selected').textContent=(selected+1)+'. '+w.name;
  $('#world-info-title').textContent=w.name;
  $('#world-info-kind').textContent=w.kind;
  document.querySelectorAll('[data-level]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
  if(!renderer){
    const canvas=preview.querySelector('canvas');
    if(canvas)canvas.getContext('2d').drawImage(artFor(w,selected).image,0,0);
  }
}
function beep(hz=500) {
  if(!sound)return;
  try {
    audio=audio||new AudioContext();if(audio.state==='suspended')audio.resume();
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
    o.frequency.value=hz;g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);
    o.connect(g);g.connect(audio.destination);o.start();o.stop(t+.13);
  }catch(_){}
}
function updateHud() {
  $('#game-score').textContent='Signals '+collected+' / 3';
  const s=Math.floor(elapsed);
  $('#game-time').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function resetGame() {
  const work=works[selected];
  position.set(work.x,0,work.z+13);yaw=0;pitch=4.4;velocity=jumping=elapsed=collected=0;
  player.rotation.y=0;
  camera.position.set(position.x,2.3,position.z+6.5);
  keys.clear();keyTimes.clear();touch.clear();
  signals.forEach(s=>{s.taken=false;s.mesh.visible=s.halo.visible=true;});
  updateHud();
}
function setMode(value) {
  mode=value;keys.clear();keyTimes.clear();touch.clear();activePointer=null;
  const sceneMode=value==='playing'||value==='gallery';
  overlay.hidden=sceneMode;
  $('#world-menu').hidden=true;
  $('#world-work-art').hidden=value!=='work';
  $('#world-info').hidden=value!=='gallery';
  dialog.dataset.mode=value;
  document.querySelectorAll('[data-world-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.worldMode===(value==='playing'?'explore':value))));
  $('#pause-game').textContent=value==='playing'?'Pause':'Resume';
  if(sceneMode){worldView.focus({preventScroll:true});last=0;}
  else $('#resume-game').focus({preventScroll:true});
}
function showPause() {
  $('#overlay-title').textContent='Paused';$('#overlay-text').textContent='Your session is paused.';
  $('#resume-game').textContent='Resume';$('#restart-game').hidden=false;setMode('paused');
}
function openWork(index) {
  returnMode=mode==='gallery'?'gallery':'playing';
  select(index);const w=works[selected];
  const art=$('#world-work-art');art.getContext('2d').drawImage(screens[selected].material.map.image,0,0,art.width,art.height);
  $('#overlay-title').textContent=w.name;$('#overlay-text').textContent=w.description;
  $('#resume-game').textContent=returnMode==='gallery'?'Back to works':'Back to world';$('#restart-game').hidden=true;
  setMode('work');beep(620);
}
function complete() {
  $('#overlay-title').textContent='District complete';
  $('#overlay-text').textContent='All three signals recovered. You reached the exit.';
  $('#resume-game').textContent='Play again';$('#restart-game').hidden=false;setMode('complete');beep(820);
}
function openGame() {
  if(!renderer){alert('The 3D district needs WebGL in your browser. You can still browse the projects on this page.');return;}
  dialog.showModal();playing=true;attach(worldView);resetGame();mode='playing';
  setMode('playing');$('#pause-game').textContent='Pause';
  document.querySelectorAll('[data-world-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.worldMode==='explore')));
  worldView.focus({preventScroll:true});last=0;requestFrame();
}
function closeGame() {
  playing=false;mode='idle';keys.clear();touch.clear();activePointer=null;
  if(sound){sound=false;$('#sound-toggle').setAttribute('aria-pressed','false');$('#sound-toggle').setAttribute('aria-label','Enable ambient sound');updateAmbient();}
  attach(preview);last=0;requestFrame();$('#open-game').focus({preventScroll:true});
}
function move(dt) {
  // Clear a held key if the browser misses its key-up event.
  const now=performance.now();
  for(const [key,time] of keyTimes){
    if(now-time>1000){keys.delete(key);keyTimes.delete(key);}
  }
  const forward=Number(keys.has('forward')||touch.has('forward'))-Number(keys.has('back')||touch.has('back'));
  const side=Number(keys.has('right')||touch.has('right'))-Number(keys.has('left')||touch.has('left'));
  if(forward||side){
    const n=Math.hypot(forward,side),f=forward/n,s=side/n;
    const dx=s*Math.cos(yaw)-f*Math.sin(yaw),dz=-s*Math.sin(yaw)-f*Math.cos(yaw);
    position.x=clamp(position.x+dx*7*dt,-16,16);
    position.z=clamp(position.z+dz*7*dt,-42,13);
    player.rotation.y=Math.atan2(dx,dz);
  }
  if(jumping>0||velocity>0){velocity-=16*dt;jumping=Math.max(0,jumping+velocity*dt);if(jumping===0)velocity=0;}
  for(const s of signals){
    if(!s.taken&&Math.hypot(position.x-s.x,position.z-s.z)<1.5){
      s.taken=true;s.mesh.visible=s.halo.visible=false;collected++;beep(700);updateHud();
    }
  }
  if(collected===3&&Math.hypot(position.x,position.z+39)<1.8)complete();
}
function updateCamera(dt,t) {
  const galleryView=playing&&mode==='gallery';
  for(const {group,mirror} of workGroups){
    const scale=galleryView?1:.78,offset=galleryView?0:-.20;
    group.scale.setScalar(scale);group.position.y=offset;
    mirror.scale.set(scale,-scale,scale);mirror.position.y=-offset;
  }
  if(playing&&mode==='playing'){
    move(dt);
    player.visible=true;player.position.set(position.x,jumping,position.z);
    cameraTarget.set(position.x+Math.sin(yaw)*6.5,2.3+jumping+pitch-4.4,position.z+Math.cos(yaw)*6.5);
    camera.position.lerp(cameraTarget,1-Math.exp(-dt*10)||1);
    target.set(position.x-Math.sin(yaw)*4,1.65+jumping*.35,position.z-Math.cos(yaw)*4);
    camera.lookAt(target);
  } else {
    const w=works[selected],drift=reduced.matches?0:Math.sin(t*.35)*.45;
    const gallery=playing&&mode==='gallery';
    const scroll=!playing&&!reduced.matches?previewScroll:0;
    cameraTarget.set(w.x+(gallery?.55:1.3)+drift+scroll*1.4,(gallery?3.65:3.8)+scroll*.45,w.z+(gallery?11.1:11.5)+scroll*.75);
    if(!cameraInitialized||reduced.matches)camera.position.copy(cameraTarget);
    else camera.position.lerp(cameraTarget,1-Math.exp(-dt*5));
    cameraInitialized=true;
    target.set(w.x-(gallery?1.1:0)+scroll*.35,gallery?3.25:2.9,w.z+1);
    camera.lookAt(target);
    player.visible=!gallery;player.position.set(w.x+2.3,0,w.z+3.8);player.rotation.y=0;
  }
  playerMirror.visible=player.visible;playerMirror.scale.y=-.78;
  playerMirror.position.set(player.position.x,-player.position.y,player.position.z);
  playerMirror.children[0].rotation.y=player.rotation.y;
  if(eyes){
    const blink=(t+1.1)%5.3;
    eyes.scale.y=blink<.13?Math.max(.08,Math.abs(blink-.065)/.065):1;
  }
  signals.forEach((s,i)=>{
    if(s.taken)return;
    s.mesh.position.y=1.1+Math.sin(t*2.5+i)*.16;s.mesh.rotation.y=t*.8;
    s.halo.position.y=s.mesh.position.y;
  });
  const color=collected===3?0x65d9ed:0xff4a42;
  portal.material.color.setHex(color);portalLight.material.color.setHex(color);
}
function updateCity(time,dt) {
  const t=reduced.matches?0:time;
  previewScroll+=(previewScrollTarget-previewScroll)*(reduced.matches?1:1-Math.exp(-dt*5));
  airTraffic.forEach(({car,phase,lane,height})=>{
    const angle=t*.12+phase;
    car.position.set(Math.sin(angle)*39,height+Math.sin(t*.5+phase)*.16,lane+Math.cos(angle)*2);
    car.rotation.y=Math.atan2(Math.sin(angle)*2,Math.cos(angle)*39);
  });
  cityLights.forEach((lamp,i)=>{
    lamp.intensity=2.1+Math.sin(t*1.4+i*2)*.35;
  });
  if(dust){dust.rotation.y=Math.sin(t*.035)*.025;dust.position.y=Math.sin(t*.22)*.25;}
}
function render(time) {
  frame=0;
  if(!renderer||(!playing&&!visible))return;
  const dt=last?Math.min(.05,(time-last)/1000):.016;last=time;
  const t=reduced.matches&&!playing?0:time*.001;
  if(playing&&mode==='playing'){elapsed+=dt;updateHud();}
  updateCity(t,dt);
  updateCamera(dt,t);
  postMaterial.uniforms.time.value=t;
  renderer.setRenderTarget(renderTarget);renderer.render(scene,camera);
  blurMaterial.uniforms.image.value=renderTarget.texture;
  blurMaterial.uniforms.threshold.value=1;
  blurMaterial.uniforms.stepSize.value.set(2/blurA.width,0);
  renderer.setRenderTarget(blurA);renderer.render(blurScene,postCamera);
  blurMaterial.uniforms.image.value=blurA.texture;
  blurMaterial.uniforms.threshold.value=0;
  blurMaterial.uniforms.stepSize.value.set(0,2/blurA.height);
  renderer.setRenderTarget(blurB);renderer.render(blurScene,postCamera);
  renderer.setRenderTarget(null);renderer.render(postScene,postCamera);
  if(playing||!reduced.matches)requestFrame();
}
function requestFrame() { if(!frame&&renderer)frame=requestAnimationFrame(render); }
function projectAt(event) {
  const rect=worldView.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  raycaster.setFromCamera(pointer,camera);
  const hit=raycaster.intersectObjects(screens,false)[0];return hit?hit.object.userData.work:-1;
}
const map={KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
window.addEventListener('keydown',e=>{
  if(!dialog.open||mode!=='playing')return;
  if(map[e.code]){e.preventDefault();keys.add(map[e.code]);keyTimes.set(map[e.code],performance.now());}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat&&jumping===0&&velocity===0){velocity=6.7;beep(380);}}
  if(e.code==='KeyE'&&!e.repeat){
    let nearest=-1,distance=Infinity;
    works.forEach((w,i)=>{const d=Math.hypot(position.x-w.x,position.z-w.z);if(d<distance){nearest=i;distance=d;}});
    if(distance<9)openWork(nearest);
  }
});
window.addEventListener('keyup',e=>{if(map[e.code]){keys.delete(map[e.code]);keyTimes.delete(map[e.code]);}});
window.addEventListener('blur',()=>{keys.clear();touch.clear();if(playing&&mode==='playing')showPause();});
worldView.addEventListener('pointerdown',e=>{
  if(mode!=='playing'&&mode!=='gallery')return;
  activePointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};
  worldView.setPointerCapture(e.pointerId);
});
worldView.addEventListener('pointermove',e=>{
  if(activePointer&&activePointer.id===e.pointerId){
    const dx=e.clientX-activePointer.lastX,dy=e.clientY-activePointer.lastY;
    if(Math.hypot(e.clientX-activePointer.x,e.clientY-activePointer.y)>5)activePointer.moved=true;
    if(activePointer.moved&&mode==='playing'){yaw-=dx*.007;pitch=clamp(pitch+dy*.025,2.5,8);}
    activePointer.lastX=e.clientX;activePointer.lastY=e.clientY;
  } else if(playing&&mode==='playing')worldView.style.cursor=projectAt(e)>=0?'pointer':'grab';
});
worldView.addEventListener('pointerup',e=>{
  if(!activePointer||activePointer.id!==e.pointerId)return;
  const moved=activePointer.moved;activePointer=null;
  if(!moved&&(mode==='playing'||mode==='gallery')){const i=projectAt(e);if(i>=0)openWork(i);}
});
worldView.addEventListener('pointercancel',()=>activePointer=null);
document.querySelectorAll('[data-control]').forEach(b=>{
  const c=b.dataset.control;
  b.addEventListener('pointerdown',e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);if(mode!=='playing')return;
    if(c==='jump'){if(!jumping&&!velocity){velocity=6.7;beep(380);}}else touch.add(c);
  });
  const release=()=>touch.delete(c);
  b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
});
$('#level-prev').addEventListener('click',()=>select(selected-1));
$('#level-next').addEventListener('click',()=>select(selected+1));
document.querySelectorAll('[data-level]').forEach((b,i)=>b.addEventListener('click',()=>select(i)));
$('.arcade-browser').addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(selected+(e.key==='ArrowRight'?1:-1));}
});
$('#open-game').addEventListener('click',openGame);
$('.arcade-preview').addEventListener('click',e=>{if(!e.target.closest('button'))openGame();});
$('#close-game').addEventListener('click',()=>dialog.close());
$('#pause-game').addEventListener('click',()=>{if(mode==='playing')showPause();else if(mode==='paused')setMode('playing');});
$('#resume-game').addEventListener('click',()=>{
  if(mode==='complete'){resetGame();}
  if(mode==='work'){setMode(returnMode);return;}
  setMode('playing');
});
$('#restart-game').addEventListener('click',()=>{resetGame();setMode('playing');});
function updateAmbient() {
  if(!sound){
    if(ambientGain&&audio)ambientGain.gain.setTargetAtTime(0,audio.currentTime,.15);
    return;
  }
  try{
    audio=audio||new AudioContext();
    if(audio.state==='suspended')audio.resume();
    if(!ambientGain){
      ambientGain=audio.createGain();ambientGain.gain.value=0;ambientGain.connect(audio.destination);
      const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=480;filter.connect(ambientGain);
      for(const [i,hz] of [55,82.41,110,164.81].entries()){
        const osc=audio.createOscillator(),level=audio.createGain();
        osc.type=i===1?'triangle':'sine';osc.frequency.value=hz;level.gain.value=.13/(i+1);
        osc.connect(level);level.connect(filter);osc.start();ambientNodes.push(osc);
      }
      const lfo=audio.createOscillator(),depth=audio.createGain();
      lfo.frequency.value=.18;depth.gain.value=85;lfo.connect(depth);depth.connect(filter.frequency);lfo.start();ambientNodes.push(lfo);
    }
    ambientGain.gain.setTargetAtTime(.20,audio.currentTime,.25);
  }catch(_){}
}
$('#sound-toggle').addEventListener('click',()=>{
  sound=!sound;$('#sound-toggle').setAttribute('aria-pressed',String(sound));
  $('#sound-toggle').setAttribute('aria-label',sound?'Mute ambient sound':'Enable ambient sound');
  updateAmbient();beep();
});
function focusWork(index) {
  select(index);setMode('gallery');beep(520);
}
$('#world-prev').addEventListener('click',()=>focusWork(selected-1));
$('#world-next').addEventListener('click',()=>focusWork(selected+1));
$('#world-open').addEventListener('click',()=>openWork(selected));
$('#world-info-open').addEventListener('click',()=>openWork(selected));
document.querySelectorAll('[data-world-mode]').forEach(button=>button.addEventListener('click',()=>{
  const destination=button.dataset.worldMode;
  if(destination==='explore'){setMode('playing');return;}
  if(destination==='gallery'){focusWork(selected);return;}
  $('#restart-game').hidden=true;$('#resume-game').textContent='Back to world';
  $('#overlay-title').textContent='About the district';
  $('#overlay-text').textContent='Explore Abhishek Kumar’s interactive portfolio. Move with WASD or the arrow keys, jump with Space, and drag to look around. Click a project screen or press E nearby to open its overview.';
  setMode('about');
}));
dialog.addEventListener('cancel',e=>{
  if(mode==='playing'){e.preventDefault();showPause();}
  else if(mode!=='idle'){e.preventDefault();setMode('playing');}
});
dialog.addEventListener('close',closeGame);
new IntersectionObserver(entries=>{
  visible=entries[0].isIntersecting;
  if(visible&&!playing){last=0;updatePreviewScroll();requestFrame();}
}).observe(preview);
function updatePreviewScroll(){
  if(!visible||reduced.matches)return;
  const rect=preview.getBoundingClientRect();
  previewScrollTarget=clamp((rect.top+rect.height/2-innerHeight/2)/innerHeight,-1,1);
}
window.addEventListener('scroll',updatePreviewScroll,{passive:true});
window.addEventListener('resize',updatePreviewScroll,{passive:true});
new ResizeObserver(()=>{resize();if(!playing&&reduced.matches)requestFrame();}).observe(preview);
new ResizeObserver(resize).observe(worldView);
if(init())requestFrame();else select(0);
