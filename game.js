import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
(()=>{'use strict';
const canvas=document.getElementById('game'),speedEl=document.getElementById('speed'),mapTitle=document.getElementById('mapTitle'),surfaceTag=document.getElementById('surfaceTag');
const cars=[['Porsha 911','SPORTS COUPE','#d7dce1',385,1.18,'gt',293],['Bavaro M4','SPORT SEDAN','#4c91d8',510,1.12,'sedan',290],['Mustan GT','MUSCLE COUPE','#d99a43',480,.98,'muscle',250],['Lambora Huraka','MID-ENGINE SUPERCAR','#e4c64e',640,1.2,'super',325],['Nissar GT-R','AWD PERFORMANCE','#a77be6',565,1.22,'hyper',315],['Toyora Supra','TUNER COUPE','#e65a46',382,1.08,'drift',250],['Chevra Camara','MUSCLE COUPE','#cf7545',455,1.0,'muscle2',250],['Audra R8','MID-ENGINE GT','#b9c5ce',620,1.17,'super2',330],['Mclaren 720Sx','EXOTIC HYPERCAR','#a77be6',720,1.24,'hyper2',341],['Range Rovar Sport','LUXURY SUV','#68a58a',523,1.05,'suv',250],['Jeepa Wranglar','OFF-ROAD 4X4','#d4a36a',285,1.08,'rally',180],['Dodja Chargar','PERFORMANCE SEDAN','#7eb9d5',485,.99,'sedan2',315],['Merceda G63','LUXURY 4X4','#c3b9a2',577,1.08,'suv2',220],['Land Cruzer 300','FULL-SIZE 4X4','#6d91a8',409,1.06,'dunetruck',210],['Ferrara F8','EXOTIC SUPERCAR','#e9a1a7',710,1.23,'super3',340]].map(a=>({name:a[0],type:a[1],color:a[2],power:a[3],grip:a[4],style:a[5],maxSpeed:a[6]}));
const maps={city:{title:'City Circuit',tag:'ASPHALT',road:0x343a40,ground:0x344b42,sky:0x7898a8,grip:1},offroad:{title:'Wildlands Run',tag:'DIRT / ROCK',road:0x806044,ground:0x62503d,sky:0xb3916c,grip:.78},snow:{title:'Frostline Pass',tag:'SNOW / ICE',road:0xd8e2e5,ground:0xd5e4e9,sky:0x9bb9c9,grip:.58}};
let map='city',carIndex=6,isNight=false,keys={gas:false,brake:false,left:false,right:false},speed=0,distance=0,steer=0,last=0,worldTravel=0;
const scene=new THREE.Scene();scene.background=new THREE.Color(maps[map].sky);scene.fog=new THREE.Fog(maps[map].sky,28,95);
const camera=new THREE.PerspectiveCamera(42,1,.1,180);camera.position.set(0,5.1,21);camera.lookAt(0,1.6,0);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.physicallyCorrectLights=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;renderer.shadowMap.autoUpdate=true;
scene.add(new THREE.HemisphereLight(0xcfe8ff,0x4b3b2b,2.1));
const sun=new THREE.DirectionalLight(0xffedcf,3.2);sun.position.set(-5,12,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-22;sun.shadow.camera.right=22;sun.shadow.camera.top=14;sun.shadow.camera.bottom=-12;scene.add(sun);
const fill=new THREE.DirectionalLight(0x9bcaff,1.25);fill.position.set(5,5,-8);scene.add(fill);
const mat=(color,rough=.7,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
function makeGrainTexture(){
  const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
  ctx.fillStyle='#b8b8b8';ctx.fillRect(0,0,512,512);
  for(let i=0;i<10500;i++){const v=90+Math.random()*125;ctx.fillStyle='rgba('+v+','+v+','+v+','+(Math.random()*.22)+')';const s=Math.random()*2.2+.3;ctx.fillRect(Math.random()*512,Math.random()*512,s,s)}
  for(let i=0;i<180;i++){ctx.strokeStyle='rgba(35,38,40,.12)';ctx.lineWidth=Math.random()*1.5+.3;ctx.beginPath();const x=Math.random()*512,y=Math.random()*512;ctx.moveTo(x,y);ctx.lineTo(x+(Math.random()-.5)*35,y+(Math.random()-.5)*12);ctx.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const roadGrain=makeGrainTexture();
const groundMat=mat(maps[map].ground),roadMat=mat(maps[map].road,.96),lineMat=mat(0xece7d4,.7),rubberMat=mat(0x101419,.92),rimMat=mat(0x9ba8b1,.28,.8),glassMat=new THREE.MeshPhysicalMaterial({color:0x9fc3d6,roughness:.16,metalness:.28,transparent:true,opacity:.76});
roadMat.map=roadGrain;roadMat.bumpMap=roadGrain;roadMat.bumpScale=.035;roadMat.needsUpdate=true;groundMat.map=roadGrain;groundMat.needsUpdate=true;
const ground=new THREE.Mesh(new THREE.BoxGeometry(180,1.1,28),groundMat);ground.position.set(0,-.8,-1);ground.receiveShadow=true;scene.add(ground);
const trackGroup=new THREE.Group();scene.add(trackGroup);const segments=[];
function createSegment(i){const g=new THREE.Group();const slab=new THREE.Mesh(new THREE.BoxGeometry(13,.42,7.5),roadMat);slab.position.y=.05;slab.castShadow=true;slab.receiveShadow=true;g.add(slab);for(let z of [-3.35,3.35]){const curb=new THREE.Mesh(new THREE.BoxGeometry(13,.18,.28),mat(map==='snow'?0xffffff:map==='offroad'?0xb69a71:0xb8c1c6));curb.position.set(0,.32,z);g.add(curb)}const stripe=new THREE.Mesh(new THREE.BoxGeometry(3,.025,.11),lineMat);stripe.position.set(0,.275,0);g.add(stripe);g.position.x=i*12.7;trackGroup.add(g);segments.push(g)}
for(let i=0;i<18;i++)createSegment(i);
const scenery=new THREE.Group();scene.add(scenery);const sceneryItems=[];
function addBuilding(x){const h=3+Math.random()*9,w=2+Math.random()*3;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,2),mat(map==='snow'?0x829ba8:0x52636e));b.position.set(x,h/2-0.1,-7-Math.random()*5);b.castShadow=true;scenery.add(b);if(map==='city'){for(let y=1;y<h-.5;y+=1.3)for(let xx=-w/2+.4;xx<w/2-.2;xx+=.75){const win=new THREE.Mesh(new THREE.BoxGeometry(.32,.45,.04),mat(isNight?0xffd98a:0x9db7c2,.35));win.position.set(x+xx,y,-5.95);scenery.add(win);sceneryItems.push(win)}}sceneryItems.push(b)}
function addTree(x){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,1.4,7),mat(0x57412f));trunk.position.set(x,.7,-6);scenery.add(trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.05,2.5,7),mat(map==='snow'?0xe2edf0:0x42634a));crown.position.set(x,2.4,-6);crown.castShadow=true;scenery.add(crown);sceneryItems.push(trunk,crown)}
for(let i=0;i<35;i++){let x=i*7-110;if(map==='city')addBuilding(x);else addTree(x)}
function clearScenery(){while(scenery.children.length){const o=scenery.children[scenery.children.length-1];scenery.remove(o);o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()}sceneryItems.length=0;for(let i=0;i<35;i++){let x=i*7-110;if(map==='city')addBuilding(x);else addTree(x)}}
const carRoot=new THREE.Group();scene.add(carRoot);
function extrudedShape(points,depth,material,z=0){const s=new THREE.Shape();s.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)s.lineTo(points[i][0],points[i][1]);s.closePath();const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.055,bevelThickness:.05}),material);mesh.position.z=z-depth/2;mesh.castShadow=true;mesh.receiveShadow=true;return mesh}
let wheels=[],springs=[],carParts=[],importedWheels=false,assetVersion=0;
const gltfLoader=new GLTFLoader(),assetPromises=new Map();
const carAssetUrls=[
 'rear-engine-sports-coupe.glb','sport-sedan.glb','muscle-coupe.glb',
 'mid-engine-supercar.glb','electric-fastback.glb','grand-tourer.glb',
 'muscle-coupe.glb','mid-engine-supercar.glb','mid-engine-supercar.glb',
 'luxury-suv.glb','boxy-off-roader.glb','executive-sedan.glb',
 'boxy-off-roader.glb','luxury-suv.glb','mid-engine-supercar.glb'
].map(file=>'https://models.vinish.dev/realistic-cars/'+file);
function loadLicensedCar(index,token){
 const url=carAssetUrls[index];
 let request=assetPromises.get(url);
 if(!request){request=gltfLoader.loadAsync(url);assetPromises.set(url,request);}
 request.then(gltf=>{
  if(token!==assetVersion||index!==carIndex)return;
  while(carRoot.children.length){
   const o=carRoot.children[carRoot.children.length-1];carRoot.remove(o);
   o.traverse?.(n=>{if(n.geometry&&!n.userData.sharedAsset)n.geometry.dispose();if(n.material&&!n.userData.sharedAsset){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose();}});
  }
  const model=gltf.scene.clone(true);model.rotation.y=Math.PI/2;
  let bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());
  if(!Number.isFinite(size.x)||size.x<.01)throw new Error('Invalid car model bounds');
  model.scale.setScalar(5.1/size.x);
  bounds=new THREE.Box3().setFromObject(model);const center=bounds.getCenter(new THREE.Vector3());
  model.position.x-=center.x;model.position.y-=bounds.min.y;model.position.z-=center.z;
  model.traverse(n=>{n.userData.sharedAsset=true;if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
  carRoot.add(model);
  wheels=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'].map(name=>model.getObjectByName(name)).filter(Boolean);
  wheels.forEach(w=>w.rotation.reorder('YXZ'));
  importedWheels=true;springs=[];
  carRoot.position.set(0,.15,0);
 }).catch(err=>{if(token===assetVersion)console.warn('Licensed car model unavailable; using built-in model.',err);});
}
function coil(a,b,color=0xe6c44b){const pts=[],axis=new THREE.Vector3().subVectors(b,a),len=axis.length(),dir=axis.clone().normalize(),u=new THREE.Vector3(0,0,1),v=new THREE.Vector3().crossVectors(dir,u).normalize();for(let i=0;i<=48;i++){let t=i/48,ang=t*Math.PI*10,rad=.17;let p=a.clone().addScaledVector(dir,len*t).addScaledVector(u,Math.cos(ang)*rad).addScaledVector(v,Math.sin(ang)*rad);pts.push(p)}const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,.035,6,false);const mesh=new THREE.Mesh(geo,mat(color,.35,.55));mesh.castShadow=true;return mesh}
function buildCar(){
  const thisAssetVersion=++assetVersion;
  while(carRoot.children.length){
    const o=carRoot.children[carRoot.children.length-1];carRoot.remove(o);
    o.traverse?.(n=>{if(n.geometry&&!n.userData.sharedAsset)n.geometry.dispose();if(n.material&&!n.userData.sharedAsset){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose();}});
  }
  wheels=[];springs=[];carParts=[];importedWheels=false;
  const c=cars[carIndex];
  const profiles={
    gt:{body:[[-2.5,.78],[-2.42,1.18],[-1.95,1.42],[-1.08,1.5],[-.72,1.96],[.58,1.96],[1.08,1.52],[1.95,1.4],[2.48,1.16],[2.52,.8]],roof:[[-.9,1.6],[-.58,1.91],[.5,1.91],[.9,1.6]],wheel:.54,axles:[-1.58,1.58]},
    hatch:{body:[[-2.15,.82],[-2.1,1.35],[-1.55,1.55],[-.92,1.63],[-.55,2.24],[.42,2.24],[.92,1.62],[1.75,1.52],[2.12,1.3],[2.18,.85]],roof:[[-.84,1.68],[-.5,2.18],[.4,2.18],[.82,1.68]],wheel:.51,axles:[-1.34,1.34]},
    sedan:{body:[[-2.35,.84],[-2.3,1.28],[-1.8,1.52],[-1.18,1.57],[-.72,2.08],[.48,2.08],[1.02,1.58],[1.95,1.5],[2.32,1.23],[2.35,.85]],roof:[[-.9,1.65],[-.62,2.02],[.43,2.02],[.83,1.65]],wheel:.5,axles:[-1.52,1.52]},
    muscle:{body:[[-2.42,.82],[-2.4,1.25],[-1.9,1.48],[-.85,1.55],[-.58,2.0],[.5,2.0],[.9,1.56],[1.95,1.48],[2.4,1.26],[2.42,.84]],roof:[[-.72,1.61],[-.47,1.94],[.43,1.94],[.78,1.61]],wheel:.55,axles:[-1.52,1.52]},
    gt:{body:[[-2.42,.82],[-2.35,1.22],[-1.9,1.46],[-1.12,1.57],[-.75,2.04],[.52,2.04],[1.03,1.62],[1.9,1.48],[2.38,1.22],[2.42,.84]],roof:[[-.92,1.67],[-.59,1.99],[.44,1.99],[.86,1.67]],wheel:.52,axles:[-1.52,1.52]},
    super:{body:[[-2.5,.78],[-2.48,1.12],[-1.9,1.42],[-1.08,1.5],[-.72,1.88],[.42,1.88],[.95,1.5],[1.92,1.4],[2.48,1.12],[2.5,.8]],roof:[[-.83,1.54],[-.52,1.83],[.36,1.83],[.8,1.54]],wheel:.53,axles:[-1.55,1.55]},
    hyper:{body:[[-2.55,.76],[-2.52,1.08],[-1.95,1.37],[-1.05,1.45],[-.66,1.78],[.4,1.78],[.92,1.45],[1.96,1.36],[2.55,1.1],[2.58,.78]],roof:[[-.77,1.5],[-.48,1.74],[.32,1.74],[.74,1.5]],wheel:.54,axles:[-1.6,1.6]},
    rally:{body:[[-2.3,.86],[-2.24,1.42],[-1.8,1.62],[-1.1,1.7],[-.82,2.2],[.45,2.2],[.98,1.72],[1.88,1.62],[2.25,1.4],[2.3,.88]],roof:[[-.92,1.78],[-.58,2.15],[.4,2.15],[.82,1.78]],wheel:.56,axles:[-1.42,1.42]},
    suv:{body:[[-2.42,.9],[-2.4,1.62],[-1.9,1.8],[-1.35,1.83],[-1.05,2.48],[.75,2.48],[1.12,1.83],[2.05,1.76],[2.4,1.5],[2.42,.9]],roof:[[-1.02,1.9],[-.84,2.4],[.65,2.4],[.92,1.9]],wheel:.59,axles:[-1.52,1.52]},
    pickup:{body:[[-2.5,.88],[-2.5,1.58],[-1.95,1.78],[-1.22,1.82],[-.9,2.38],[.22,2.38],[.62,1.84],[1.35,1.78],[2.45,1.72],[2.5,.88]],roof:[[-.96,1.9],[-.72,2.32],[.16,2.32],[.46,1.9]],wheel:.6,axles:[-1.55,1.55]},
    snow:{body:[[-2.3,.86],[-2.24,1.4],[-1.8,1.6],[-1.1,1.67],[-.78,2.15],[.44,2.15],[.96,1.68],[1.9,1.58],[2.28,1.36],[2.3,.86]],roof:[[-.88,1.74],[-.55,2.1],[.4,2.1],[.82,1.74]],wheel:.56,axles:[-1.44,1.44]},
    roadster:{body:[[-2.38,.8],[-2.32,1.22],[-1.8,1.43],[-.9,1.48],[-.35,1.82],[.55,1.82],[1.02,1.46],[1.9,1.4],[2.38,1.18],[2.42,.82]],roof:[[-.42,1.54],[-.22,1.7],[.48,1.7],[.72,1.54]],wheel:.54,axles:[-1.52,1.52]},
    wagon:{body:[[-2.48,.84],[-2.42,1.34],[-1.9,1.58],[-1.25,1.65],[-.82,2.14],[1.22,2.14],[1.52,1.66],[2.05,1.55],[2.45,1.28],[2.48,.84]],roof:[[-.94,1.73],[-.68,2.08],[1.08,2.08],[1.3,1.73]],wheel:.53,axles:[-1.55,1.55]},
    van:{body:[[-2.48,.88],[-2.46,1.68],[-2.05,1.92],[-1.55,2.42],[1.28,2.42],[1.62,1.88],[2.35,1.62],[2.48,.88]],roof:[[-1.5,1.98],[-1.32,2.35],[1.12,2.35],[1.42,1.98]],wheel:.57,axles:[-1.58,1.58]},
    drift:{body:[[-2.42,.8],[-2.38,1.2],[-1.9,1.48],[-.95,1.55],[-.62,1.98],[.48,1.98],[.96,1.55],[1.95,1.48],[2.42,1.2],[2.44,.82]],roof:[[-.78,1.62],[-.5,1.93],[.42,1.93],[.82,1.62]],wheel:.56,axles:[-1.55,1.55]},
    dunetruck:{body:[[-2.55,.88],[-2.5,1.62],[-1.95,1.85],[-1.18,1.9],[-.82,2.42],[.25,2.42],[.68,1.9],[1.35,1.82],[2.48,1.72],[2.55,.88]],roof:[[-.9,1.98],[-.68,2.36],[.18,2.36],[.48,1.98]],wheel:.64,axles:[-1.62,1.62]}
  };
  const variant=(base,sx,sy,roofX=1)=>({...base,body:base.body.map(([x,y])=>[x*sx,y*sy]),roof:base.roof.map(([x,y])=>[x*roofX,y*sy])});
  profiles.muscle2=variant(profiles.muscle,1.04,.98,1.02);
  profiles.super2=variant(profiles.super,.94,.96,.9);
  profiles.hyper2=variant(profiles.hyper,1.06,.94,1.08);
  profiles.sedan2=variant(profiles.sedan,1.04,1.02,1.02);
  profiles.suv2=variant(profiles.suv,1.02,1.08,1.04);
  profiles.super3=variant(profiles.super,1.02,1.03,1.04);
  const profile=profiles[c.style]||profiles.hatch;
  const paint=new THREE.MeshPhysicalMaterial({color:new THREE.Color(c.color),roughness:.22,metalness:.72,clearcoat:1,clearcoatRoughness:.12});
  const dark=mat(0x10161b,.42,.35),rubber=mat(0x111315,.94),chrome=mat(0xb9c6cc,.2,.9);
  const blackGlass=new THREE.MeshPhysicalMaterial({color:0x182b38,roughness:.12,metalness:.22,transparent:true,opacity:.68,clearcoat:1});
  const glassEdge=mat(0x27343d,.3,.5);
  const lampMat=new THREE.MeshPhysicalMaterial({color:0xfff0c4,emissive:0xffd77b,emissiveIntensity:isNight?2.4:.22,roughness:.12,metalness:.1});
  const tailMat=new THREE.MeshStandardMaterial({color:0xff2525,emissive:0xc90000,emissiveIntensity:isNight?1.8:.35});
  const brakeMat=mat(0x7d8589,.3,.85),caliperMat=mat(0xb52f27,.42,.55);
  const add=(geo,material,x,y,z,rz=0)=>{const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.rotation.z=rz;o.castShadow=true;o.receiveShadow=true;carRoot.add(o);return o};
  const box=(x,y,z,sx,sy,sz,material,rz=0)=>add(new THREE.BoxGeometry(sx,sy,sz),material,x,y,z,rz);
  const body=extrudedShape(profile.body,1.18,paint);
  carRoot.add(body);carParts.push(body);
  // Sculpted roof and two separate side windows.
  const roof=extrudedShape(profile.roof,1.02,paint);
  carRoot.add(roof);
  const sideWindowMat=new THREE.MeshPhysicalMaterial({color:0x8db5c8,roughness:.13,metalness:.2,transparent:true,opacity:.48,clearcoat:1,side:THREE.DoubleSide});
  const sidePane=(pts,z)=>{const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);pts.slice(1).forEach(p=>s.lineTo(p[0],p[1]));s.closePath();const o=new THREE.Mesh(new THREE.ShapeGeometry(s),sideWindowMat);o.position.z=z;o.castShadow=false;carRoot.add(o);return o};
  const winY=profile.roof[1][1]-.08,winBase=profile.roof[0][1]+.08;
  sidePane([[profile.roof[0][0]+.13,winBase],[profile.roof[1][0]+.1,winY],[ -.08,winY],[-.08,winBase]],.603);
  sidePane([[.03,winBase],[.03,winY],[profile.roof[2][0]-.08,winY],[profile.roof[3][0]-.12,winBase]],.603);
  // Cabin interior, seats, dashboard and steering wheel visible through glazing.
  box(-.18,1.48,.05,.92,.16,.72,dark);
  for(const x of [-.42,.34]){
    box(x,1.72,-.02,.34,.58,.34,mat(0x242d35,.8),-.08);
    box(x,2.0,-.02,.32,.2,.34,mat(0x303b43,.8));
  }
  box(.63,1.55,.02,.4,.12,.66,dark,-.12);
  const steering=new THREE.Mesh(new THREE.TorusGeometry(.13,.025,8,24),dark);steering.position.set(-.42,1.72,.52);carRoot.add(steering);
  // Door seams, handle, mirror and lower sill.
  const seamMat=mat(0x29343b,.48,.35);
  const seam=(pts)=>{const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],.602)));const line=new THREE.Mesh(new THREE.TubeGeometry(curve,32,.012,5,false),seamMat);carRoot.add(line)};
  seam([[-.05,1.55],[-.02,1.23],[-.02,.96],[.72,.94],[.82,1.38]]);
  box(.22,1.43,.615,.22,.035,.025,chrome);
  box(-.79,1.69,.67,.24,.1,.22,paint,-.2);
  box(-.12,.91,.61,1.75,.12,.07,dark);
  // Front grille, bumpers, trim and realistic light clusters.
  box(2.12,1.08,.02,.18,.27,1.05,chrome);
  box(2.17,1.17,.54,.055,.22,.18,lampMat);
  box(2.17,1.17,-.54,.055,.22,.18,lampMat);
  box(2.205,.99,.0,.04,.16,.46,dark);
  for(let z=-.16;z<=.16;z+=.08)box(2.23,1.0,z,.025,.018,.055,chrome);
  box(-2.16,1.18,.53,.06,.2,.17,tailMat);
  box(-2.16,1.18,-.53,.06,.2,.17,tailMat);
  box(-2.17,.94,0,.14,.13,1.05,dark);
  // Wheels: tire sidewalls, alloy spokes, brake rotors and red calipers.
  for(const x of profile.axles){
    const group=new THREE.Group();group.position.set(x,.79,.64);carRoot.add(group);
    const tire=new THREE.Mesh(new THREE.CylinderGeometry(profile.wheel,profile.wheel,.3,40,1),rubber);tire.rotation.x=Math.PI/2;tire.castShadow=true;group.add(tire);
    const sidewall=new THREE.Mesh(new THREE.TorusGeometry(profile.wheel*.79,.055,10,40),rubber);sidewall.position.z=.158;group.add(sidewall);
    const rotor=new THREE.Mesh(new THREE.CylinderGeometry(profile.wheel*.62,.32,.035,32),brakeMat);rotor.rotation.x=Math.PI/2;rotor.position.z=.17;group.add(rotor);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(profile.wheel*.55,.285,.32,32),rimMat);rim.rotation.x=Math.PI/2;group.add(rim);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.34,20),chrome);hub.rotation.x=Math.PI/2;group.add(hub);
    for(let k=0;k<10;k++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.43,.045),chrome);spoke.rotation.z=k*Math.PI/5;spoke.position.z=.18;group.add(spoke)}
    const caliper=new THREE.Mesh(new THREE.BoxGeometry(.12,.25,.09),caliperMat);caliper.position.set(.22,.06,.2);group.add(caliper);
    wheels.push(group);
    const springMesh=coil(new THREE.Vector3(x,.96,.78),new THREE.Vector3(x*.86,profile.roof[1][1]>.2&&c.style==='suv'?1.68:1.48,.78),0xd8bd65);carRoot.add(springMesh);springs.push(springMesh);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.78,.075,.1),dark);arm.position.set(x*.92,1.02,.77);arm.rotation.z=x>0?.16:-.16;carRoot.add(arm);
  }
  // Mirror, roof antenna, exhaust tips and a soft contact shadow.
  box(.77,1.63,.69,.19,.12,.16,paint,-.15);
  if(c.style==='muscle'||c.style==='super'||c.style==='hyper'){box(-2.22,1.47,.02,.28,.12,.9,paint,.05);box(-2.36,1.39,.02,.08,.2,.9,dark)}
  if(c.style==='pickup'){box(1.48,1.55,0,1.45,.12,1.08,paint);box(1.5,1.82,-.48,1.35,.5,.08,dark);box(1.5,1.82,.48,1.35,.5,.08,dark);box(2.15,1.82,0,.08,.5,.92,dark)}
  if(c.style==='suv'){box(-.1,2.51,0,1.7,.07,1.12,dark);box(1.65,1.52,0,.16,.12,1.15,chrome)}
  if(c.style==='rally'||c.style==='snow'){box(-2.05,1.85,0,.18,.12,1.3,dark);box(-2.2,1.98,0,.12,.07,1.4,paint)}
  if(c.style==='hyper'){box(1.5,1.45,0,.48,.12,1.3,paint);box(2.15,1.1,0,.12,.12,1.22,dark)}
  box(-.55,2.37,0,.08,.08,.08,dark);
  for(const z of [-.34,.34]){const exhaust=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.12,16),chrome);exhaust.rotation.x=Math.PI/2;exhaust.position.set(-2.18,.88,z);carRoot.add(exhaust)}
  const under=new THREE.Mesh(new THREE.BoxGeometry(2.95,.13,.86),dark);under.position.set(0,.88,0);carRoot.add(under);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(2.15,40),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.3}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.025,0);carRoot.add(shadow);
  const headGlow=new THREE.PointLight(0xffdca0,isNight?2.8:0,7,2);headGlow.position.set(2.2,1.2,.5);carRoot.add(headGlow);
  const tailGlow=new THREE.PointLight(0xff2020,isNight?1.3:0,3,2);tailGlow.position.set(-2.2,1.2,.5);carRoot.add(tailGlow);
  carRoot.position.set(0,.15,0);
  loadLicensedCar(carIndex,thisAssetVersion);
}
function buildGarage(){const grid=document.getElementById('carGrid');grid.innerHTML='';cars.forEach((c,i)=>{const b=document.createElement('button');b.className='car-card'+(i===carIndex?' selected':'');b.innerHTML='<span class="car-swatch"><i class="mini-car" style="--car:'+c.color+'"></i></span><b>'+String(i+1).padStart(2,'0')+' / '+c.name+'</b><small>'+c.type+'</small><small class="car-stats">'+c.power+' HP · TOP SPEED '+c.maxSpeed+' KM/H</small>';b.onclick=()=>{carIndex=i;buildGarage();buildCar()};grid.appendChild(b)})}
function setMap(m){map=m;mapTitle.textContent=maps[m].title;surfaceTag.textContent=maps[m].tag;document.querySelectorAll('.map-card').forEach(e=>e.classList.toggle('selected',e.dataset.map===m));roadMat.color.setHex(maps[m].road);groundMat.color.setHex(maps[m].ground);scene.background.setHex(isNight?0x081321:maps[m].sky);scene.fog.color.copy(scene.background);segments.forEach((g)=>g.children.forEach((o,i)=>{if(i===0)o.material=roadMat;else if(i>0)o.material.color.setHex(m==='snow'?0xffffff:m==='offroad'?0xb69a71:0xb8c1c6)}));clearScenery();reset()}
function reset(){speed=distance=worldTravel=steer=0;segments.forEach((s,i)=>s.position.x=i*12.7);carRoot.position.y=.15}
function setNight(){isNight=!isNight;const b=document.getElementById('timeMode');b.textContent=isNight?'☀ DAY':'☾ NIGHT';b.setAttribute('aria-pressed',String(isNight));scene.background.setHex(isNight?0x071322:maps[map].sky);scene.fog.color.copy(scene.background);sun.intensity=isNight?.45:3.2;fill.intensity=isNight?.25:1;scene.children.forEach(o=>{if(o.isHemisphereLight)o.intensity=isNight?.65:2.1});sceneryItems.forEach(o=>{if(o.material?.color&&o.geometry?.type==='BoxGeometry')o.material.color.setHex(isNight?0x253342:0x52636e)});carRoot.traverse(o=>{if(o.isPointLight)o.intensity=isNight?(o.color.r>.8?2.8:1.3):0;if(o.material?.emissive)o.material.emissiveIntensity=isNight?2:.25})}
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
function hold(id,key){const el=document.getElementById(id);if(!el)return;const down=e=>{e.preventDefault();keys[key]=true;el.classList.add('active')},up=e=>{e.preventDefault();keys[key]=false;el.classList.remove('active')};el.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,up))}
[['gas','gas'],['brake','brake'],['steerLeft','left'],['steerRight','right']].forEach(a=>hold(...a));
document.getElementById('timeMode').addEventListener('click',setNight);document.getElementById('reset').addEventListener('click',reset);document.querySelectorAll('.map-card').forEach(b=>b.addEventListener('click',()=>setMap(b.dataset.map)));
window.addEventListener('keydown',e=>{if(['ArrowRight','d','D'].includes(e.key))keys.right=true;if(['ArrowLeft','a','A'].includes(e.key))keys.left=true;if(['ArrowUp','w','W',' '].includes(e.key))keys.gas=true;if(['ArrowDown','s','S'].includes(e.key))keys.brake=true});window.addEventListener('keyup',e=>{if(['ArrowRight','d','D'].includes(e.key))keys.right=false;if(['ArrowLeft','a','A'].includes(e.key))keys.left=false;if(['ArrowUp','w','W',' '].includes(e.key))keys.gas=false;if(['ArrowDown','s','S'].includes(e.key))keys.brake=false});window.addEventListener('blur',()=>keys={gas:false,brake:false,left:false,right:false});
function update(dt){dt=Math.min(dt,.04);const c=cars[carIndex],m=maps[map];speed+=(keys.gas?(c.power/450)*9:0)*dt;speed-=(keys.brake?390:0)*dt;speed-=speed*(.18+(Math.abs(steer)>.7?.08:0))*dt;speed=Math.max(0,Math.min(c.maxSpeed,speed));const input=(keys.right?1:0)-(keys.left?1:0);steer+=(input-steer)*Math.min(1,dt*6);const roll=Math.sin(worldTravel*.9)*.035+steer*.09;worldTravel+=speed*dt*.045;distance+=speed*dt*.85;const move=speed*dt*.095;
segments.forEach(s=>{s.position.x-=move;if(s.position.x< -13)s.position.x+=segments.length*12.7});
scenery.position.x-=move*.34;if(scenery.position.x< -25)scenery.position.x+=35;
const bump=Math.sin(worldTravel*1.6)*.08+(map==='offroad'?Math.sin(worldTravel*4.7)*.13:map==='snow'?Math.sin(worldTravel*2.7)*.045:Math.sin(worldTravel*3)*.025);
carRoot.position.y=.12+bump+Math.abs(steer)*.025;carRoot.rotation.z=roll;wheels.forEach((w,i)=>{if(importedWheels){w.rotation.x+=(i%2?-1:1)*move*1.7;}else{w.rotation.z-=move*1.7;w.position.y=.79+bump*.45+Math.sin(worldTravel*2+i)*.025;}});springs.forEach((s,i)=>{s.scale.y=1+bump*.4+Math.sin(worldTravel*2+i)*.04});
speedEl.textContent=Math.round(speed)+' KM/H';}
function animate(t){requestAnimationFrame(animate);const dt=(t-last)/1000||0;last=t;update(dt);renderer.render(scene,camera)}
buildGarage();buildCar();resize();reset();new ResizeObserver(resize).observe(canvas);requestAnimationFrame(animate);
})();