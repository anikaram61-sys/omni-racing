(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const speedEl=document.getElementById('speed'),mapTitle=document.getElementById('mapTitle'),surfaceTag=document.getElementById('surfaceTag');
const cars=[
 {name:'City Hatch',type:'CITY / FWD',color:'#f05b48',mass:980,power:11000,spring:118000,damp:1450,travel:25,grip:1.08,wheel:13},
 {name:'Street Sedan',type:'SPORT / RWD',color:'#4c91d8',mass:1320,power:9000,spring:145000,damp:1750,travel:23,grip:1.12,wheel:14},
 {name:'Muscle V8',type:'MUSCLE / RWD',color:'#d99a43',mass:1680,power:12000,spring:175000,damp:2100,travel:20,grip:1.02,wheel:15},
 {name:'Sport GT',type:'GT / AWD',color:'#d7dce1',mass:1450,power:11500,spring:190000,damp:2200,travel:19,grip:1.2,wheel:14},
 {name:'Super GT',type:'SUPERCAR / AWD',color:'#e4c64e',mass:1510,power:14000,spring:215000,damp:2450,travel:17,grip:1.25,wheel:14},
 {name:'Hyper R',type:'HYPER / AWD',color:'#a77be6',mass:1390,power:16500,spring:235000,damp:2600,travel:16,grip:1.3,wheel:14},
 {name:'Rally X',type:'RALLY / AWD',color:'#f1f0e9',mass:1280,power:7600,spring:125000,damp:1250,travel:34,grip:1.18,wheel:14},
 {name:'Desert 4x4',type:'OFF-ROAD / 4WD',color:'#d4a36a',mass:1980,power:10500,spring:105000,damp:1050,travel:43,grip:1.1,wheel:17},
 {name:'Offroad Pickup',type:'PICKUP / 4WD',color:'#68a58a',mass:2240,power:11800,spring:132000,damp:1400,travel:39,grip:1.08,wheel:17},
 {name:'Snow Rally',type:'RALLY / AWD',color:'#7eb9d5',mass:1360,power:10800,spring:138000,damp:1450,travel:31,grip:1.24,wheel:14}
];
const maps={city:{title:'City Circuit',tag:'ASPHALT',base:390,amp:9,rough:0.22,grip:1.05,sky:'#263c4b',ground:'#303b43',accent:'#e5b95e'},offroad:{title:'Wildlands Run',tag:'DIRT / MUD / ROCK',base:390,amp:35,rough:1.5,grip:.76,sky:'#8a755e',ground:'#564334',accent:'#b5a078'},snow:{title:'Frostline Pass',tag:'SNOW / ICE',base:390,amp:24,rough:.85,grip:.55,sky:'#7896a8',ground:'#d8e6eb',accent:'#ffffff'}};
let map='city',carIndex=6,keys={gas:false,brake:false},terrain=[],cameraX=0,last=0,player,aiX=0,isNight=false;
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);Object.values(maps).forEach(m=>m.base=r.height*.72);if(!player)reset();} 
function terrainY(x){const i=Math.floor(x/35),f=x/35-i;const a=terrain[Math.max(0,Math.min(terrain.length-1,i))]??390,b=terrain[Math.max(0,Math.min(terrain.length-1,i+1))]??a;const s=f*f*(3-2*f);return a+(b-a)*s}
function makeTerrain(){terrain=[];const m=maps[map];let y=m.base;for(let i=0;i<800;i++){let wave=Math.sin(i*.22)*m.amp*.45+Math.sin(i*.071)*m.amp*.55;let bump=(Math.random()-.5)*m.rough*12;if(map==='city')bump=(i%21===12?10:0)+(Math.random()-.5)*2; if(map==='offroad'&&i%27===15)bump+=25;if(map==='snow'&&i%33===18)bump+=15;y=m.base+wave+bump;terrain.push(y)}}
function reset(){makeTerrain();player={x:170,y:terrainY(170)-65,vx:0,vy:0,angle:0,av:0,rot:0,wheels:[{spin:0},{spin:0}]};cameraX=0;aiX=55}
function selectCar(i){carIndex=i;document.querySelectorAll('.car-card').forEach((el,n)=>el.classList.toggle('selected',n===i));reset()}
function selectMap(m){map=m;document.querySelectorAll('.map-card').forEach(el=>el.classList.toggle('selected',el.dataset.map===m));mapTitle.textContent=maps[m].title;surfaceTag.textContent=maps[m].tag;reset()}
function buildGarage(){const grid=document.getElementById('carGrid');grid.innerHTML='';cars.forEach((c,i)=>{const b=document.createElement('button');b.className='car-card'+(i===carIndex?' selected':'');b.innerHTML='<span class="car-swatch"><i class="mini-car" style="--car:'+c.color+'"></i></span><b>'+String(i+1).padStart(2,'0')+' / '+c.name+'</b><small>'+c.type+'</small>';b.addEventListener('click',()=>selectCar(i));grid.appendChild(b)})}
function point(x,y,a,lx,ly){return{x:x+lx*Math.cos(a)-ly*Math.sin(a),y:y+lx*Math.sin(a)+ly*Math.cos(a)}}
function physics(dt){const c=cars[carIndex],m=maps[map],p=player;dt=Math.min(dt,.025);const sub=3,h=dt/sub;for(let s=0;s<sub;s++){
 let forceX=0,forceY=c.mass*9.8,torque=0;
 const wheelBase=78,anchorY=7,rest=35;
 p.wheels.forEach((w,i)=>{const lx=i===0?-wheelBase/2:wheelBase/2;const anchor=point(p.x,p.y,p.angle,lx,anchorY);const ground=terrainY(anchor.x);const wheelY=ground-12;const dx=wheelY-anchor.y;const verticalVelocity=p.vy+p.av*lx;const compression=Math.max(-c.travel,Math.min(c.travel,rest-dx));const springForce=Math.max(-c.spring*c.travel/1000,Math.min(c.spring*c.travel/1000,c.spring*compression/1000+c.damp*verticalVelocity/100));forceY-=springForce;torque+=-lx*springForce;const wheelWorld=point(p.x,p.y,p.angle,lx,anchorY+rest);const slope=(terrainY(anchor.x+8)-terrainY(anchor.x-8))/16;const traction=(keys.gas?c.power:0)-(keys.brake?c.power*.8:0);const rolling=-p.vx*180;const fx=(traction+rolling)*m.grip*c.grip/Math.max(1,c.mass/1000);forceX+=fx/2;torque+=-Math.sin(p.angle)*fx*lx*.04;w.spin+=p.vx/12;});
 if(keys.brake&&!keys.gas)forceX-=p.vx*900;
 forceX-=p.vx*55;forceY-=p.vy*45;p.vx+=forceX/c.mass*h*100;p.vy+=forceY/c.mass*h*100;p.av+=(torque/(c.mass*0.006))*h*.00075;p.av*=.997;p.x+=p.vx*h;p.y+=p.vy*h;p.angle+=p.av*h;
 const floor=terrainY(p.x);if(p.y>floor-43){p.y=floor-43;if(p.vy>0)p.vy*=-.12;p.av*=.94}
 p.x=Math.max(100,p.x);if(p.y>700){p.y=terrainY(p.x)-60;p.vy=0}
 }
 cameraX=Math.max(0,p.x-260);speedEl.textContent=Math.round(Math.abs(p.vx)*.72)+' KM/H';
}
function drawCar(x,y,a,c,scale=1,ghost=false){
 const idx=cars.findIndex(v=>v.name===c.name),kind=idx<0?1:idx;
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(scale,scale);ctx.globalAlpha=ghost?.58:1;
 // grounded shadow
 ctx.fillStyle='#07101888';ctx.beginPath();ctx.ellipse(0,24,64,11,0,0,Math.PI*2);ctx.fill();
 const low=[3,4,5].includes(kind),suv=[7,8].includes(kind),rally=[6,9].includes(kind);
 // chassis silhouette varies by class
 ctx.fillStyle=c.color;ctx.strokeStyle='#111820';ctx.lineWidth=2.2;ctx.beginPath();
 if(suv){ctx.moveTo(-58,7);ctx.lineTo(-56,-17);ctx.quadraticCurveTo(-55,-24,-43,-25);ctx.lineTo(30,-25);ctx.quadraticCurveTo(43,-24,49,-12);ctx.lineTo(59,-8);ctx.lineTo(61,8)}
 else if(low){ctx.moveTo(-62,7);ctx.lineTo(-58,-7);ctx.lineTo(-34,-12);ctx.lineTo(-18,-24);ctx.quadraticCurveTo(-8,-31,10,-30);ctx.lineTo(37,-25);ctx.lineTo(53,-12);ctx.lineTo(62,-8);ctx.lineTo(61,7)}
 else if(rally){ctx.moveTo(-57,7);ctx.lineTo(-54,-13);ctx.lineTo(-35,-17);ctx.lineTo(-20,-32);ctx.quadraticCurveTo(-12,-37,8,-36);ctx.lineTo(30,-32);ctx.lineTo(46,-15);ctx.lineTo(57,-10);ctx.lineTo(60,7)}
 else{ctx.moveTo(-57,7);ctx.lineTo(-53,-10);ctx.lineTo(-31,-15);ctx.lineTo(-15,-30);ctx.quadraticCurveTo(-8,-35,7,-34);ctx.lineTo(27,-31);ctx.lineTo(44,-14);ctx.lineTo(56,-9);ctx.lineTo(59,7)}
 ctx.closePath();ctx.fill();ctx.stroke();
 // windows and pillars
 ctx.fillStyle='#182b38';ctx.strokeStyle='#9fb7c455';ctx.lineWidth=1.2;
 if(suv){ctx.beginPath();ctx.moveTo(-30,-19);ctx.lineTo(-17,-31);ctx.lineTo(25,-31);ctx.lineTo(37,-18);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#a9d0dc';ctx.fillRect(-5,-29,2,11);ctx.fillRect(25,-28,2,10)}
 else{ctx.beginPath();ctx.moveTo(-19,-17);ctx.lineTo(-8,-29);ctx.lineTo(5,-29);ctx.lineTo(9,-17);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(13,-28);ctx.lineTo(26,-26);ctx.lineTo(37,-16);ctx.lineTo(13,-16);ctx.closePath();ctx.fill();ctx.stroke()}
 // hood, grille, lights and trim
 ctx.fillStyle='#ffffff18';ctx.fillRect(13,-10,28,2);ctx.fillStyle='#0c1319';ctx.fillRect(49,-7,8,7);
 ctx.fillStyle='#f8e6ad';ctx.fillRect(53,-7,7,4);ctx.fillStyle='#f04e45';ctx.fillRect(-57,-7,6,5);
 ctx.fillStyle='#111820';ctx.fillRect(-37,8,74,3);
 // suspension arms and wheels
 [-37,37].forEach((wx,i)=>{const wheel=player.wheels[i];const comp=terrainY((x-cameraX)+wx)-y-19;const wy=Math.max(9,Math.min(34,comp*.22+20));ctx.save();ctx.translate(wx,wy);ctx.strokeStyle='#aebbc3';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(0,-7);ctx.stroke();ctx.strokeStyle='#64727b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-4,-15);ctx.lineTo(4,-11);ctx.lineTo(-4,-7);ctx.stroke();ctx.rotate(wheel.spin);ctx.fillStyle='#0b1015';ctx.beginPath();ctx.arc(0,0,suv?16:14,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#596873';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#aab5bd';ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#29343d';ctx.fillRect(-1,-12,2,24);ctx.fillRect(-12,-1,24,2);ctx.restore()});
 // roof spoiler / off-road rack
 if(low||rally){ctx.fillStyle='#171e24';ctx.fillRect(-42,-18,9,3)}
 if(suv){ctx.fillStyle='#1b252c';ctx.fillRect(-26,-28,48,3);ctx.fillRect(-23,-31,3,4);ctx.fillRect(19,-31,3,4)}
 ctx.restore()
}
function drawCloud(x,y,k=1){ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.fillStyle='#ffffff18';ctx.beginPath();ctx.arc(0,0,13,Math.PI,0);ctx.arc(16,-7,18,Math.PI,0);ctx.arc(37,0,13,Math.PI,0);ctx.lineTo(49,8);ctx.lineTo(-12,8);ctx.closePath();ctx.fill();ctx.restore()}
function render(){
 const w=canvas.clientWidth,h=canvas.clientHeight,m=maps[map];ctx.clearRect(0,0,w,h);
 const sky=ctx.createLinearGradient(0,0,0,h);
 if(isNight){sky.addColorStop(0,'#050b1b');sky.addColorStop(.58,map==='snow'?'#233b52':'#17263b');sky.addColorStop(1,'#26313b')}
 else{sky.addColorStop(0,map==='city'?'#142d42':map==='snow'?'#6c91aa':'#b77d52');sky.addColorStop(.62,map==='city'?'#8295a0':map==='snow'?'#d7e5ec':'#e0b17a');sky.addColorStop(1,map==='snow'?'#c5d8e2':'#9b795a')}
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 // sun glow and drifting clouds
 const sunX=w*.78-cameraX*.035,sunY=h*.19;
 if(isNight){ctx.fillStyle='#f0f3ff';ctx.beginPath();ctx.arc(sunX,sunY,15,0,Math.PI*2);ctx.fill();ctx.fillStyle='#101d31';ctx.beginPath();ctx.arc(sunX+7,sunY-5,13,0,Math.PI*2);ctx.fill();
  for(let i=0;i<65;i++){const sx=(i*83+19)%w,sy=(i*47+11)%(h*.48);ctx.fillStyle=i%4?'#dceaff99':'#ffffff';ctx.fillRect(sx,sy,i%5===0?2:1,i%5===0?2:1)}
 }else{const glow=ctx.createRadialGradient(sunX,sunY,5,sunX,sunY,85);glow.addColorStop(0,map==='snow'?'#ffffffbb':'#ffe6ad88');glow.addColorStop(1,'#ffffff00');ctx.fillStyle=glow;ctx.fillRect(sunX-90,sunY-90,180,180);ctx.fillStyle=map==='snow'?'#f8fcff':'#ffe4b2';ctx.beginPath();ctx.arc(sunX,sunY,19,0,Math.PI*2);ctx.fill()}
 for(let i=0;i<6;i++)drawCloud(((i*177-cameraX*.08)%(w+180)+w+180)%(w+180)-70,35+(i%3)*37,.7+(i%3)*.18);
 // far horizon silhouettes
 ctx.save();ctx.translate(-cameraX*.12,0);
 if(map==='city'){
  for(let i=0;i<32;i++){const x=i*95,bh=65+(i*43%115),top=h*.53-bh;ctx.fillStyle=isNight?(i%3===0?'#101b2b':i%3===1?'#18263a':'#0c1726'):(i%3===0?'#344b5a':i%3===1?'#405766':'#293f4d');ctx.fillRect(x,top,75,bh+90);ctx.fillStyle=isNight?'#ffd77a': '#f5dca066';for(let yy=top+13;yy<top+bh;yy+=19)for(let xx=x+10;xx<x+66;xx+=17){if(!isNight||((xx+yy+i)%3!==0))ctx.fillRect(xx,yy,7,9)}ctx.fillStyle=isNight?'#24354a':'#263743';ctx.fillRect(x+32,top-12,3,12)}
  ctx.fillStyle=isNight?'#27394b':'#526873';ctx.fillRect(0,h*.66,w*3,3);
 }else{
  for(let i=0;i<28;i++){const x=i*145,peak=h*.35-(i%4)*19;ctx.fillStyle=map==='snow'?(i%2?'#9fb8c5':'#829eae'):(i%2?'#75634d':'#5d5847');ctx.beginPath();ctx.moveTo(x,h*.75);ctx.lineTo(x+65,peak);ctx.lineTo(x+145,h*.75);ctx.closePath();ctx.fill();if(map==='snow'){ctx.fillStyle='#edf6f8';ctx.beginPath();ctx.moveTo(x+65,peak);ctx.lineTo(x+43,peak+49);ctx.lineTo(x+83,peak+43);ctx.closePath();ctx.fill()}}
 }
 ctx.restore();
 // foreground terrain body
 ctx.beginPath();ctx.moveTo(0,h);for(let sx=0;sx<=w;sx+=4)ctx.lineTo(sx,terrainY(sx+cameraX));ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=m.ground;ctx.fill();
 ctx.strokeStyle=map==='snow'?'#f7ffff':map==='city'?'#d0d5d4':'#c6a078';ctx.lineWidth=5;ctx.stroke();
 // road surface detail / ruts / snow flecks
 if(map==='city'){
  // raised curb, road edge and broken center divider following the road profile
  for(let sx=0;sx<w;sx+=8){const gy=terrainY(sx+cameraX);ctx.fillStyle=isNight?'#d4dce055':'#f1f0dc88';ctx.fillRect(sx,gy+17,8,2)}
  for(let sx=0;sx<w;sx+=1){const wx=sx+cameraX;if(Math.floor(wx/76)%2===0){const gy=terrainY(wx);ctx.fillStyle=isNight?'#e8e7c9cc':'#f3edc9';ctx.fillRect(sx,gy+42,Math.min(38,w-sx),3)}}
 }
 for(let sx=0;sx<w;sx+=18){const wx=sx+cameraX,gy=terrainY(wx);if(map==='city'){ctx.fillStyle=isNight?'#9caab044':'#ffffff17';ctx.fillRect(sx,gy+9,11,2);if(Math.floor(wx/18)%7===0){ctx.fillStyle=isNight?'#f4c85a':'#f4d36a';ctx.fillRect(sx,gy+23,9,2)}}else if(map==='offroad'){ctx.fillStyle=Math.sin(wx*.13)>.55?'#c7a77b66':'#34291f55';ctx.beginPath();ctx.ellipse(sx,gy+8,5+(Math.sin(wx)*2),2.5,0,0,Math.PI*2);ctx.fill();if(Math.floor(wx/18)%9===0){ctx.fillStyle='#887b69';ctx.beginPath();ctx.ellipse(sx+7,gy+3,7,4,.2,0,Math.PI*2);ctx.fill()}}else{ctx.fillStyle='#ffffff88';ctx.fillRect(sx,gy+8,12,2);ctx.fillStyle='#a9c5d2';ctx.fillRect(sx+4,gy+16,4,1)}}
 // roadside objects with parallax
 if(map==='city'){for(let i=0;i<14;i++){const sx=((i*155-cameraX*.72)%(w+180)+w+180)%(w+180)-40;const gy=terrainY(sx+cameraX*.72);ctx.fillStyle='#25343b';ctx.fillRect(sx,gy-48,4,48);ctx.fillStyle=isNight?'#fff0a0':'#f6d87a';ctx.fillRect(sx-8,gy-49,20,3);if(isNight){const lamp=ctx.createRadialGradient(sx,gy-48,1,sx,gy-48,34);lamp.addColorStop(0,'#ffe9a866');lamp.addColorStop(1,'#ffe9a800');ctx.fillStyle=lamp;ctx.fillRect(sx-34,gy-82,68,68)}}}
 else{for(let i=0;i<15;i++){const sx=((i*133-cameraX*.72)%(w+160)+w+160)%(w+160)-30;const gy=terrainY(sx+cameraX*.72);if(map==='snow'){ctx.fillStyle='#4b6a75';ctx.fillRect(sx,gy-32,3,32);ctx.fillStyle='#d9e8e9';ctx.beginPath();ctx.arc(sx,gy-40,13,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(sx-8,gy-31,10,0,Math.PI*2);ctx.fill()}else{ctx.fillStyle='#4b3828';ctx.fillRect(sx,gy-24,5,24);ctx.fillStyle='#4c6847';ctx.beginPath();ctx.arc(sx+2,gy-31,17,0,Math.PI*2);ctx.fill();ctx.fillStyle='#62784d';ctx.beginPath();ctx.arc(sx-7,gy-24,11,0,Math.PI*2);ctx.fill()}}}
 // Night ambience and warm headlight beams, kept behind the vehicles
 if(isNight){
  ctx.fillStyle='#06101d55';ctx.fillRect(0,0,w,h);
  const hx=player.x-cameraX+50,hy=player.y-8;
  const beam=ctx.createLinearGradient(hx,hy,hx+260,hy+20);beam.addColorStop(0,'#fff2bd55');beam.addColorStop(1,'#fff2bd00');
  ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(hx,hy-8);ctx.lineTo(hx+270,hy-85);ctx.lineTo(hx+270,hy+90);ctx.lineTo(hx,hy+5);ctx.closePath();ctx.fill();
 }
 const ai={...player,x:player.x+Math.max(150,aiX),y:terrainY(player.x+aiX)-60};drawCar(ai.x-cameraX,ai.y,0,{...cars[1],color:'#aeb9c4'},.82,true);drawCar(player.x-cameraX,player.y,player.angle,cars[carIndex]);
 // speed streaks at high speed
 if(Math.abs(player.vx)>150){ctx.strokeStyle='#ffffff25';ctx.lineWidth=1;for(let i=0;i<9;i++){const yy=h*.25+i*13;ctx.beginPath();ctx.moveTo((i*71+cameraX*.5)%w,yy);ctx.lineTo((i*71+cameraX*.5)%w-24,yy);ctx.stroke()}}
 ctx.fillStyle='#071018bb';ctx.fillRect(w-146,12,132,42);ctx.fillStyle='#c8f05a';ctx.font='700 9px DM Sans';ctx.fillText('SUSPENSION LOAD',w-135,27);ctx.fillStyle='#eaf0f3';ctx.font='700 15px Barlow Condensed';ctx.fillText(cars[carIndex].travel+' MM TRAVEL',w-135,45);
}function loop(t){const dt=(t-last)/1000||0;last=t;physics(dt);render();requestAnimationFrame(loop)}
function bindHold(id,key){const el=document.getElementById(id);const down=e=>{e.preventDefault();keys[key]=true;el.classList.add('active')},up=e=>{e.preventDefault();keys[key]=false;el.classList.remove('active')};el.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,up))}
bindHold('gas','gas');bindHold('brake','brake');const lightBtn=document.getElementById('timeMode');if(lightBtn)lightBtn.addEventListener('click',()=>{isNight=!isNight;lightBtn.textContent=isNight?'☀ DAY':'☾ NIGHT';lightBtn.setAttribute('aria-pressed',String(isNight))});document.getElementById('reset').addEventListener('click',reset);document.querySelectorAll('.map-card').forEach(b=>b.addEventListener('click',()=>selectMap(b.dataset.map)));window.addEventListener('keydown',e=>{if(['ArrowRight','d','D'].includes(e.key))keys.gas=true;if(['ArrowLeft','a','A'].includes(e.key))keys.brake=true});window.addEventListener('keyup',e=>{if(['ArrowRight','d','D'].includes(e.key))keys.gas=false;if(['ArrowLeft','a','A'].includes(e.key))keys.brake=false});window.addEventListener('blur',()=>keys={gas:false,brake:false});buildGarage();reset();new ResizeObserver(resize).observe(canvas);requestAnimationFrame(loop);
})();