import * as THREE from './vendor/three.module.min.js';
import {createRoomScenes,roomProjects,contactLinks} from './room-scenes.js?v=finite-exit';
import { facadeArt, floorArt, wallArt, doorArt, introArt, portraitArt, frameArt, projectSketch, plantArt, wallDetail, gateArt, lightArt } from './sketch-art.js?v=finite-exit';

const $ = s => document.querySelector(s);
const dialog=$('#corridor-dialog'), surface=$('#corridor-world'), sheet=$('#room-sheet');
const menu=$('#corridor-menu'), menuButton=$('#corridor-menu-toggle'), hint=$('#corridor-hint-text');
const rooms=[
  {id:'gallery',name:'The Gallery',distance:15,side:-1,accent:'#719bbb'},
  {id:'about',name:'About',distance:43,side:-1,accent:'#d5b75c'},
  {id:'studio',name:'The Studio',distance:31,side:1,accent:'#a497b4'},
  {id:'contact',name:'Contact',distance:58,side:1,accent:'#c88c65'}
];
const projects=[
  ['Forma Studio','An editorial studio website concept with a bold visual identity, responsive gallery and clear navigation.'],
  ['Atlas Dashboard','A dashboard concept for exploring key metrics through clear hierarchy, filters and accessible charts.'],
  ['Orbit Mobile','A mobile app concept focused on smooth onboarding, reusable components and a focused daily experience.']
];
const facade=$('#facade-art');facade.getContext('2d').drawImage(facadeArt(),0,0);
let renderer,scene,camera,raycaster,doorMeshes=[],posters=[],portraits=[],gates=[],paintDoors=[],ready=false,frame=0,last=0;
let distance=0,goal=0,pending=null,activeRoom=null,hover=null,lookX=0,lookY=0,drag=null,pointerPosition=null;
let sound=false,audio=null,ambient=null;
let pendingAt=0,atFacade=true,inspectIndex=-1,inspectLink='',facadeStarted=0,facadeOffset=11.5;
let entranceTimer=0;
const facadeStage=$('#facade-stage'),sceneCanvas=$('#room-scene'),hotspots=$('#scene-hotspots');
dialog.addEventListener('animationend',e=>{
  if(e.target===dialog&&e.animationName==='corridor-reveal')dialog.classList.remove('reveal-from-page');
});
const inspector=$('#project-inspector'),awards=$('#achievement-panel'),awardButton=$('#corridor-awards');
const sceneRooms=createRoomScenes(sceneCanvas,hotspots,sceneAction);
const achievements=[
 ['Explorer','Enter the corridor'],['Wanderer','Scroll to explore the corridor'],
 ['Sky Walker','Scroll to fly through my story'],['Director','Drag to rotate and browse'],
 ['Art Critic','Click a project to inspect'],['Sociable','Find a contact method']
];
let unlocked=new Set();
try{unlocked=new Set(JSON.parse(localStorage.getItem('portfolio-corridor-achievements')||'[]'));}catch(_){}
function unlock(n){
 if(unlocked.has(n))return;
 unlocked.add(n);try{localStorage.setItem('portfolio-corridor-achievements',JSON.stringify([...unlocked]));}catch(_){}
}
function updateAwards(){
 const list=$('#achievement-list');list.replaceChildren();
 achievements.forEach(([name,desc],i)=>{
  const row=document.createElement('div');row.className='achievement-row'+(unlocked.has(i)?'':' locked');
  const icon=document.createElement('i');icon.textContent=unlocked.has(i)?'✓':'♙';
  const text=document.createElement('div'),title=document.createElement('strong'),small=document.createElement('small');
  title.textContent=name;small.textContent=desc;text.append(title,small);row.append(icon,text);list.append(row);
 });
 $('#achievement-count').textContent=unlocked.size+' / '+achievements.length+' explored';
}
function closePanels(){
 menu.hidden=true;menuButton.setAttribute('aria-expanded','false');
 awards.hidden=true;awardButton.setAttribute('aria-expanded','false');
}
function wipe(){
 const w=$('#scene-wipe');w.classList.remove('play');void w.offsetWidth;w.classList.add('play');
 clearTimeout(wipe.timer);wipe.timer=setTimeout(()=>w.classList.remove('play'),1050);
}
function sceneAction(action,value){
 if(action==='activity'){unlock(value==='director'?3:2);return;}
 if(action==='project'){
  unlock(4);inspectIndex=value;
  const p=roomProjects[value];$('#inspect-description').textContent=p.desc;
  $('#inspector-title').textContent='Project details';
  $('#inspect-tech-heading').hidden=false;
  $('#inspect-tech').replaceChildren(...p.tech.map(t=>{const el=document.createElement('span');el.textContent=t;return el;}));
  $('#inspect-open').textContent='Open project ↗';inspector.hidden=false;$('#inspect-close').focus();
 }else if(action==='contact'){
  unlock(5);inspectIndex=-1;
  $('#inspector-title').textContent=value;
  $('#inspect-tech-heading').hidden=true;
  inspectLink=contactLinks[value]||'';
  $('#inspect-description').textContent=value==='Message'?'Send a message through the portfolio contact section.':inspectLink?'Visit my '+value+' profile.':'The '+value+' profile link has not been added yet. Visit the contact section for the available contact method.';
  $('#inspect-tech').replaceChildren();$('#inspect-open').textContent=inspectLink?'Open profile ↗':'Visit contact ↗';
  inspector.hidden=false;$('#inspect-close').focus();
 }
}
$('#inspect-close').addEventListener('click',()=>{inspector.hidden=true;hotspots.focus({preventScroll:true});});
$('#inspect-open').addEventListener('click',()=>{
 inspector.hidden=true;
 if(inspectIndex>=0){
  const i=inspectIndex;dialog.close();document.querySelectorAll('[data-project]')[i]?.click();
 }else if(inspectLink){
  window.open(inspectLink,'_blank','noopener,noreferrer');inspectLink='';
 }else{dialog.close();location.hash='contact';}
});
const pointer=new THREE.Vector2(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const EXIT_DISTANCE=69.5;
let exitStartRequested=false;
let pageTransition=null;
function capturePageTransition(direction){
  pageTransition?.remove();pageTransition=null;
  if(reduced.matches||!ready)return;
  const copy=document.createElement('canvas');
  const source=activeRoom?sceneCanvas:surface;
  copy.width=source.width;copy.height=source.height;
  try{
    if(!activeRoom)renderer.render(scene,camera);
    copy.getContext('2d').drawImage(source,0,0);
  }catch(_){return;}
  copy.className='corridor-page-transition '+direction;
  copy.setAttribute('aria-hidden','true');
  document.body.append(copy);pageTransition=copy;
  const remove=()=>{copy.remove();if(pageTransition===copy)pageTransition=null;};
  copy.addEventListener('animationend',remove,{once:true});
  setTimeout(remove,1000);
}
function moveAlong(amount){
  goal=Math.max(0,Math.min(EXIT_DISTANCE,goal+amount));
  exitStartRequested=amount<0&&goal===0&&!atFacade;
}
function exitToNextSection(){
  capturePageTransition('toward-next');
  dialog.close();
  history.replaceState(null,'','#nexus');
  document.querySelector('#nexus').scrollIntoView({behavior:'instant'});
}
function exitToPreviousSection(){
  capturePageTransition('toward-previous');
  dialog.close();
  history.replaceState(null,'','#corridor');
  document.querySelector('#corridor').scrollIntoView({block:'end',behavior:'instant'});
}
function closeCorridor(){
  capturePageTransition('toward-previous');
  dialog.close();
}
function mapOf(c,rx=1,ry=1){
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;
}
function basic(c,opts={}){return new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,...opts});}
function addPlane(w,h,mat,x,y,z,rx=0,ry=0){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);
  m.rotation.set(rx,ry,0);scene.add(m);return m;
}
function init(){
  if(ready)return true;
  try{renderer=new THREE.WebGLRenderer({canvas:surface,antialias:true,powerPreference:'high-performance'});}
  catch(_){return false;}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xf0f0ee);
  scene.fog=new THREE.Fog(0xf0f0ee,8,34);
  camera=new THREE.PerspectiveCamera(61,1,.05,190);
  raycaster=new THREE.Raycaster();
  const floor=basic(0xffffff,{map:mapOf(floorArt(),1,22.5)});
  const wall=basic(0xffffff,{map:mapOf(wallArt(),30,1)});
  const ceil=basic(0xffffff,{map:mapOf(wallArt(),3,22.5)});
  // One hall ends at the exit gate.
  addPlane(6.6,180,floor,0,0,-78,-Math.PI/2);
  addPlane(6.6,180,ceil,0,4.25,-78,Math.PI/2);
  addPlane(180,4.25,wall,-3.3,2.125,-78,0,Math.PI/2);
  addPlane(180,4.25,wall,3.3,2.125,-78,0,-Math.PI/2);
  const seamMat=new THREE.LineBasicMaterial({color:0x756f64,transparent:true,opacity:.025});
  for(const x of [-3.285,3.285])for(const y of [.015,4.235]){
    const points=[new THREE.Vector3(x,y,12),new THREE.Vector3(x,y,-168)];
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),seamMat));
  }
  const doorMaps=rooms.map((r,i)=>mapOf(doorArt(r.name,i+1,r.accent)));
  const paintedMaps=doorMaps.map(t=>{
    const c=document.createElement('canvas');c.width=t.image.width;c.height=t.image.height;
    const g=c.getContext('2d');g.drawImage(t.image,0,0);
    // Color only the wood, leaving the sign, frame and pinned paper in graphite.
    g.save();g.beginPath();g.rect(117,228,278,523);
    g.rect(149,253,215,261);g.rect(154,548,194,156);g.clip('evenodd');
    g.globalCompositeOperation='multiply';g.fillStyle='#d5ad79';g.fillRect(0,0,c.width,c.height);
    g.globalCompositeOperation='source-over';g.strokeStyle='rgba(100,72,39,.19)';g.lineWidth=.8;
    for(let i=0;i<260;i++){
      const x=117+(i*71%278),y=228+(i*137%523),len=12+(i*19%55);
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(i)*2,y+len/2,x+Math.cos(i)*1.5,y+len);g.stroke();
    }
    g.restore();return mapOf(c);
  });
  function paintOverlay(base,paintMap,side){
    const uniforms={center:{value:new THREE.Vector2(.5,.5)},radius:{value:0}};
    const mat=basic(0xffffff,{map:paintMap,transparent:true,depthWrite:false});
    mat.onBeforeCompile=shader=>{
      shader.uniforms.paintCenter=uniforms.center;shader.uniforms.paintRadius=uniforms.radius;
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nuniform vec2 paintCenter; uniform float paintRadius;')
        .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a *= 1.0 - smoothstep(max(0.0,paintRadius-0.10), max(0.001,paintRadius), distance(vMapUv,paintCenter));');
    };
    const overlay=new THREE.Mesh(base.geometry,mat);
    overlay.position.copy(base.position);
    overlay.position.x+=Math.sin(base.rotation.y)*.014;
    overlay.position.z+=Math.cos(base.rotation.y)*.014;
    overlay.rotation.copy(base.rotation);overlay.renderOrder=3;scene.add(overlay);
    const paint={uniforms,amount:0,base};base.userData.paint=paint;paintDoors.push(paint);
  }
  const intro=mapOf(introArt()), portrait=mapOf(portraitArt());
  const art=mapOf(wallDetail('art')),empty=mapOf(wallDetail('empty')),vent=mapOf(wallDetail('vent'));
  const plant=mapOf(plantArt()),table=mapOf(plantArt(true)),gate=mapOf(gateArt()),lamp=mapOf(lightArt());
  for(let repeat=0;repeat<1;repeat++){
    const base=repeat*72;
    const poster=addPlane(6.4,4.0,basic(0xffffff,{map:intro,transparent:true,depthWrite:false}),0,2.0,-base-7);
    poster.renderOrder=1;posters.push(poster);
    const figure=addPlane(1.285,2.5,basic(0xffffff,{map:portrait,transparent:true,depthWrite:false}),0,1.27,-base-3.6);
    figure.renderOrder=2;portraits.push(figure);
    rooms.forEach((room,i)=>{
      // Turn each door slightly toward the approaching visitor.
      const x=room.side*2.90, z=-base-room.distance;
      const turn=-room.side*(Math.PI/2-.35);
      const m=addPlane(2.2,3.3,basic(0xffffff,{map:doorMaps[i],transparent:true}),x,1.65,z,0,turn);
      m.userData.room=room.id;m.userData.distance=base+room.distance;doorMeshes.push(m);
      paintOverlay(m,paintedMaps[i],room.side);
    });
    // Framed studies and ventilation grilles mounted flush to the walls.
    for(const [d,side,map,w,h,y] of [
      [21,-1,art,2.45,1.65,1.95],[10,1,vent,1.05,.55,3.05],
      [25,1,vent,1.05,.55,3.05],[36,-1,art,2.45,1.65,1.95],
      [50,-1,empty,2.45,1.65,1.95],[55,1,vent,1.05,.55,3.05],
      [64,-1,art,2.1,1.5,1.95]
    ]){
      addPlane(w,h,basic(0xffffff,{map,transparent:true,opacity:map===vent ? .48 : .8,depthWrite:false}),side*3.25,y,-base-d,0,-side*Math.PI/2);
    }
    // Freestanding pencil drawings, angled slightly into the hallway.
    for(const [d,side,map,w,h] of [
      [26,-1,table,1.25,1.7],[39,1,table,1.25,1.7],
      [49,-1,plant,1.5,2.25],[64,1,plant,1.5,2.25]
    ]){
      addPlane(w,h,basic(0xffffff,{map,transparent:true,depthWrite:false}),side*2.38,h/2,-base-d,0,-side*.25);
    }
    // The exit leads to the next portfolio section.
    const gateMesh=addPlane(2.05,3.08,basic(0xffffff,{map:gate,transparent:true}),0,1.54,-base-70);
    gateMesh.userData.room='exit';doorMeshes.push(gateMesh);gates.push(gateMesh);
    for(const x of [-2.18,2.18])addPlane(2.25,4.25,basic(0xffffff,{map:mapOf(wallArt())}),x,2.125,-base-70.04);
    addPlane(2.15,1.18,basic(0xffffff,{map:mapOf(wallArt())}),0,3.66,-base-70.04);
    // Pencil-drawn ceiling panel seams.
    const seamPoints=[];
    for(let d=0;d<72;d+=4){
      const z=-base-d;
      for(let k=0;k<4;k++){
        const x=-3.3+k*1.65;
        seamPoints.push(new THREE.Vector3(x,4.238,z),new THREE.Vector3(x+1.65,4.238,z+.015*Math.sin(d+k)));
      }
    }
    for(const x of [-1.65,0,1.65]){
      seamPoints.push(new THREE.Vector3(x,4.238,-base),new THREE.Vector3(x,4.238,-base-72));
    }
    const ceilingLines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seamPoints),
      new THREE.LineBasicMaterial({color:0x918e86,transparent:true,opacity:.025}));
    scene.add(ceilingLines);
    // Pencil-drawn overhead light fixtures.
    for(let d=3;d<72;d+=9){
      const geom=new THREE.EdgesGeometry(new THREE.BoxGeometry(2.3,.025,.38));
      const light=new THREE.LineSegments(geom,new THREE.LineBasicMaterial({color:0x8f887c,transparent:true,opacity:.8}));
      light.position.set(0,4.21,-base-d);scene.add(light);
      addPlane(2.3,.38,basic(0xffffff,{map:lamp}),0,4.205,-base-d,Math.PI/2);
    }
  }
  ready=true;resize();return true;
}
function resize(){
  if(!ready||!dialog.open)return;
  const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
function draw(time){
  frame=0;if(!dialog.open||!ready)return;
  const dt=last?Math.min(.05,(time-last)/1000):.016;last=time;
  const atExit=goal<=0||goal>=EXIT_DISTANCE;
  const ease=reduced.matches?1:1-Math.exp(-dt*(atExit?12:6));
  if(!atFacade)distance+=(goal-distance)*ease;
  if(Math.abs(goal-distance)<.002)distance=goal;
  const local=distance;
  if(!atFacade&&!activeRoom&&!pending&&goal>=EXIT_DISTANCE&&distance>EXIT_DISTANCE-.08){
    exitToNextSection();return;
  }
  if(!atFacade&&!activeRoom&&!pending&&exitStartRequested&&distance<.08){
    exitToPreviousSection();return;
  }
  if(atFacade){
    const progress=facadeStarted?Math.min(1,(time-facadeStarted)/950):0;
    const eased=progress*progress*(3-2*progress);
    facadeOffset=11.5*(1-eased);
  }else facadeOffset=0;
  camera.position.set(0,1.65,-local+facadeOffset);
  let yaw=lookX*.16,pitch=lookY*.055;
  if(pending){
    const room=rooms.find(r=>r.id===pending);
    const close=Math.max(0,1-Math.abs(goal-distance)/5);
    const turn=room.side*Math.atan2(2.90,3.4);
    yaw=yaw*(1-close)+turn*close;
    if(Math.abs(goal-distance)<.08){
      if(!pendingAt)pendingAt=time;
      if(reduced.matches||time-pendingAt>650){
        const id=pending;pending=null;pendingAt=0;showRoom(id);
      }
    }
  }
  for(const poster of posters){
    const ahead=camera.position.z-poster.position.z;
    poster.material.opacity=Math.max(0,Math.min(1,(ahead-4.8)/1.7));
    poster.visible=ahead>4.8;
  }
  for(const figure of portraits){
    const ahead=camera.position.z-figure.position.z;
    figure.material.opacity=Math.max(0,Math.min(1,(ahead-1.1)/1.3));
    figure.visible=ahead>1.1;
  }
  for(const gate of gates){
    const ahead=camera.position.z-gate.position.z;
    gate.material.opacity=Math.max(0,Math.min(1,(ahead-.3)/1.6));
    gate.visible=ahead>0;
  }
  for(const paint of paintDoors){
    const wanted=hover===paint.base||pending===paint.base.userData.room?1.35:0;
    paint.amount+=(wanted-paint.amount)*(reduced.matches?1:Math.min(1,dt*8));
    paint.uniforms.radius.value=paint.amount;
  }
  dialog.classList.toggle('has-traveled',Math.abs(distance)>1);
  camera.rotation.order='YXZ';camera.rotation.y=-yaw;camera.rotation.x=pitch;
  if(pointerPosition&&!drag&&!activeRoom&&!atFacade&&!pending&&menu.hidden&&awards.hidden){
    camera.updateMatrixWorld();
    hover=hit(pointerPosition);surface.style.cursor=hover?'pointer':'grab';
  }
  if(!activeRoom){
    renderer.render(scene,camera);

  }
  const pin=$('#map-pin');
  if(pin&&!menu.hidden)pin.setAttribute('transform','translate(230 '+(418-local/72*350)+')');
  $('#corridor-progress-bar').style.width=(local/72*100)+'%';
  if(!activeRoom&&!pending){
    const nearby=rooms.map(r=>({...r,delta:Math.abs(local-r.distance)})).sort((a,b)=>a.delta-b.delta)[0];
    hint.textContent=nearby.delta<4?'Select '+nearby.name+' to enter':'Scroll to explore the corridor';
  }
  frame=requestAnimationFrame(draw);
}
function start(){if(!frame&&ready&&dialog.open)frame=requestAnimationFrame(draw);}
function open(){
  pageTransition?.remove();pageTransition=null;
  dialog.classList.remove('reveal-from-page');
  if(!reduced.matches)dialog.classList.add('reveal-from-page');
  dialog.showModal();distance=goal=0;pending=activeRoom=null;lookX=lookY=0;last=0;pendingAt=0;
  exitStartRequested=false;
  atFacade=true;facadeStarted=0;facadeOffset=11.5;facadeStage.hidden=false;facadeStage.classList.remove('opening');
  dialog.classList.add('at-facade');sheet.hidden=true;closePanels();inspector.hidden=true;
  $('#corridor-fallback').hidden=init();
  if(!ready){
    atFacade=false;facadeStage.hidden=true;dialog.classList.remove('at-facade');
    $('#corridor-fallback button').focus({preventScroll:true});return;
  }
  const facadeContext=$('#facade-full').getContext('2d');
  facadeContext.clearRect(0,0,1280,720);
  facadeContext.drawImage(facadeArt(),0,0);
  // The doorway is transparent so the live corridor fills it at the correct perspective.
  facadeContext.clearRect(540,300,198,251);
  resize();start();
  enterFacade();
}
function enterFacade(){
  if(facadeStage.classList.contains('opening'))return;
  facadeStarted=performance.now();facadeStage.classList.add('opening');
  entranceTimer=setTimeout(()=>{
    if(!dialog.open)return;
    atFacade=false;facadeStage.hidden=true;dialog.classList.remove('at-facade');unlock(0);
    surface.focus({preventScroll:true});
  },reduced.matches?0:950);
}
$('#facade-enter').addEventListener('click',enterFacade);
function toggleMenu(show){
  closePanels();menu.hidden=!show;menuButton.setAttribute('aria-expanded',String(show));
}
function travelTo(id,fromMap=false){
  hover=null;pointerPosition=null;pendingAt=0;closePanels();inspector.hidden=true;
  if(id==='exit'){
    exitToNextSection();return;
  }
  const room=rooms.find(r=>r.id===id);if(!room)return;
  sheet.hidden=true;
  if(!ready){$('#corridor-fallback').hidden=true;showRoom(id);return;}
  const delta=room.distance-3.4-distance;
  if(fromMap||reduced.matches){
    distance=goal=distance+delta;pending=null;showRoom(id);return;
  }
  goal=distance+delta;pending=id;
}
function showRoom(id){
  const room=rooms.find(r=>r.id===id);if(!room)return;
  activeRoom=id;pending=null;dialog.classList.add('in-room');closePanels();sheet.hidden=true;
  sceneRooms.enter(id);$('#room-back').hidden=false;unlock(0);wipe();
  hotspots.focus({preventScroll:true});
}
function backToHall(){
  const wasInRoom=!!activeRoom;
  activeRoom=null;sceneRooms.exit();inspector.hidden=true;sheet.hidden=true;
  $('#room-back').hidden=true;dialog.classList.remove('in-room');lookX=lookY=0;
  closePanels();
  if(!ready)$('#corridor-fallback').hidden=false;
  if(wasInRoom)wipe();surface.focus({preventScroll:true});
}
function hit(event){
  if(!ready)return null;
  const r=surface.getBoundingClientRect();
  pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  const result=raycaster.intersectObjects(doorMeshes,false)[0];
  if(result?.object.userData.paint&&result.uv)result.object.userData.paint.uniforms.center.value.copy(result.uv);
  return result?.object||null;
}
$('#enter-corridor').addEventListener('click',()=>{
  open();
});
$('#corridor-close').addEventListener('click',closeCorridor);
$('#room-back').addEventListener('click',backToHall);
menuButton.addEventListener('click',()=>toggleMenu(menu.hidden));
document.querySelectorAll('[data-room]').forEach(b=>b.addEventListener('click',()=>travelTo(b.dataset.room,true)));
document.querySelectorAll('[data-panel-close]').forEach(b=>b.addEventListener('click',closePanels));
awardButton.addEventListener('click',()=>{
 const show=awards.hidden;closePanels();if(show){updateAwards();awards.hidden=false;awardButton.setAttribute('aria-expanded','true');}
});
dialog.addEventListener('wheel',e=>{
  if((atFacade&&!facadeStarted)||!menu.hidden||!awards.hidden||!inspector.hidden||!ready)return;
  if(activeRoom){
    if(sceneRooms.wheel(e.deltaY)){e.preventDefault();if(activeRoom==='about')unlock(2);}
    return;
  }
  e.preventDefault();pending=null;pendingAt=0;hover=null;lookX=lookY=0;unlock(1);
  const unit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;
  moveAlong(Math.max(-150,Math.min(150,e.deltaY*unit))*.022);
},{passive:false});
surface.addEventListener('pointermove',e=>{
  if(!menu.hidden||!awards.hidden||activeRoom||atFacade)return;
  if(drag&&e.pointerId===drag.id){
    const dy=drag.y-e.clientY,dx=e.clientX-drag.x;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>7)drag.moved=true;
    if(e.pointerType==='touch'&&drag.moved){moveAlong(dy*.035);pending=null;drag.y=e.clientY;}
    else if(drag.moved){
      lookX=Math.max(-1,Math.min(1,lookX+dx/innerWidth*2));
      lookY=Math.max(-1,Math.min(1,lookY+(e.clientY-drag.y)/innerHeight*2));
      drag.x=e.clientX;drag.y=e.clientY;
    }
  }else if(e.pointerType==='mouse'){
    pointerPosition={clientX:e.clientX,clientY:e.clientY};
    lookX=(e.clientX/innerWidth-.5)*.2;
    lookY=(.5-e.clientY/innerHeight)*.2;
    hover=hit(e);surface.style.cursor=hover?'pointer':'grab';
  }
});
surface.addEventListener('pointerdown',e=>{
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
  surface.setPointerCapture(e.pointerId);
});
surface.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved){
    if(!activeRoom&&!atFacade){
      const door=hit(e);if(door)travelTo(door.userData.room);
    }
  }
  drag=null;
});
surface.addEventListener('pointercancel',()=>drag=null);
surface.addEventListener('pointerleave',()=>{lookX=lookY=0;hover=null;pointerPosition=null;});
dialog.addEventListener('keydown',e=>{
  if(atFacade||e.target.tagName==='BUTTON')return;
  if(activeRoom&&['ArrowDown','ArrowUp','PageDown','PageUp','w','s'].includes(e.key)){
    if(sceneRooms.wheel(['ArrowDown','PageDown','s'].includes(e.key)?100:-100)){e.preventDefault();if(activeRoom==='about')unlock(2);}return;
  }
  if(activeRoom||!menu.hidden||!awards.hidden)return;
  if(['ArrowUp','w','W','PageDown','ArrowDown','s','S','PageUp','Home','End'].includes(e.key)){
    e.preventDefault();pending=null;
    if(e.key==='Home')goal=0;
    else if(e.key==='End')goal=EXIT_DISTANCE;
    else moveAlong(['ArrowUp','w','W','PageDown'].includes(e.key)?2:-2);
  }
});
dialog.addEventListener('cancel',e=>{
  if(!inspector.hidden){e.preventDefault();inspector.hidden=true;}
  else if(!menu.hidden||!awards.hidden){e.preventDefault();closePanels();}
  else if(activeRoom){e.preventDefault();backToHall();}
  else{e.preventDefault();closeCorridor();}
});
function setSound(on){
  sound=on;const b=$('#corridor-sound');b.setAttribute('aria-pressed',String(on));
  b.setAttribute('aria-label',on?'Mute ambient sound':'Enable ambient sound');
  if(!on){if(ambient&&audio)ambient.gain.setTargetAtTime(0,audio.currentTime,.1);return;}
  try{
    audio=audio||new AudioContext();audio.resume();
    if(!ambient){
      ambient=audio.createGain();ambient.gain.value=0;ambient.connect(audio.destination);
      const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=350;filter.connect(ambient);
      for(const f of [65.4,98,130.8]){
        const o=audio.createOscillator();o.type='sine';o.frequency.value=f;o.connect(filter);o.start();
      }
    }
    ambient.gain.setTargetAtTime(.012,audio.currentTime,.3);
  }catch(_){}
}
$('#corridor-sound').addEventListener('click',()=>setSound(!sound));
dialog.addEventListener('close',()=>{
  clearTimeout(entranceTimer);entranceTimer=0;
  dialog.classList.remove('reveal-from-page');
  cancelAnimationFrame(frame);frame=0;last=0;pending=activeRoom=null;drag=null;sceneRooms.exit();
  pointerPosition=null;facadeStage.hidden=true;inspector.hidden=true;closePanels();$('#room-back').hidden=true;
  dialog.classList.remove('in-room','at-facade');
  if(sound)setSound(false);
  $('#enter-corridor').focus({preventScroll:true});
});
new ResizeObserver(resize).observe(surface);
