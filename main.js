
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const $=id=>document.getElementById(id), stage=$('stage');
const scene=new T.Scene();
scene.background=new T.Color(0x302b35);
scene.fog=new T.Fog(0x302b35,22,65);
const camera=new T.PerspectiveCamera(58,1,.1,100);
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
stage.append(renderer.domElement);
scene.add(new T.HemisphereLight(0xd8faff,0x53617e,2.2));
const sun=new T.DirectionalLight(0xffffff,2);
sun.position.set(10,25,8);
scene.add(sun);

const N=25,S=3;
const grid=Array.from({length:N},(_,z)=>Array.from({length:N},(_,x)=>
x===0||z===0||x===N-1||z===N-1||
((x===8||x===16)&&![3,4,11,12,19,20].includes(z))||
((z===8||z===16)&&![3,4,11,12,19,20].includes(x))));
const pos=i=>(i+.5)*S;
const open=(x,z)=>x>=0&&z>=0&&x<N&&z<N&&!grid[z][x];
const cell=v=>Math.floor(v/S);
const safe=(x,z)=>Math.hypot(x-pos(2),z-pos(2))<3.4;
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.75});
const wall=mat(0xb7a28b),white=mat(0xe6f5f5),blue=mat(0x286c87);

function box(w,h,d,m,x,y,z,parent=scene){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);
 o.position.set(x,y,z);parent.add(o);return o;
}
function ball(r,m,x,y,z,parent){
 const o=new T.Mesh(new T.SphereGeometry(r,16,10),m);
 o.position.set(x,y,z);parent.add(o);return o;
}
function cylinder(r,h,m,x,y,z,parent){
 const o=new T.Mesh(new T.CylinderGeometry(r,r,h,12),m);
 o.position.set(x,y,z);parent.add(o);return o;
}

box(N*S,.2,N*S,mat(0x695347),N*S/2,-.12,N*S/2);
const floors=[mat(0x78665b),mat(0x857367)];
for(let z=0;z<N;z++)for(let x=0;x<N;x++){
 if(grid[z][x]){
 box(S,3.1,S,wall,pos(x),1.55,pos(z));
 box(S,.12,S,blue,pos(x),3.15,pos(z));
 }else{
 box(S-.04,.03,S-.04,floors[(x+z)%2],pos(x),.01,pos(z));
 }
}

const wood=mat(0x69452d),brass=mat(0xb28a48);
const glassColors=[0x168eaa,0x338e55,0xa94537,0xd6aa4c].map(mat);

for(let z=1;z<N-1;z++)for(let x=1;x<N-1;x++){
 if(grid[z][x]&&(x+z)%3===0){
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
 if(!open(x+dx,z+dz))continue;
 const shelf=new T.Group();
 shelf.position.set(pos(x)+dx*1.51,0,pos(z)+dz*1.51);
 shelf.rotation.y=Math.atan2(dx,dz);
 scene.add(shelf);
 for(const y of [.65,1.55,2.45]){
 box(2.55,.12,.42,wood,0,y,.19,shelf);
 for(let j=0;j<4;j++){
 let xx=-.9+j*.6,m=glassColors[(x+z+j)%4];
 ball(.16,m,xx,y+.24,.19,shelf);
 cylinder(.065,.19,m,xx,y+.44,.19,shelf);
 cylinder(.075,.06,brass,xx,y+.56,.19,shelf);
 }
 }
 }
 }
}

const loader=new T.TextureLoader();

function picture(name,w,h){
 const tex=loader.load('assets/'+name+'.png');
 tex.colorSpace=T.SRGBColorSpace;
 const sp=new T.Sprite(new T.SpriteMaterial({
 map:tex,transparent:true
 }));
 sp.scale.set(w,h,1);return sp;
}

function label(text,w=3){
 const c=document.createElement('canvas');
 c.width=512;c.height=160;
 const g=c.getContext('2d');
 g.fillStyle='#16364b';g.fillRect(0,0,512,160);
 g.strokeStyle='#85dbe8';g.lineWidth=8;
 g.strokeRect(5,5,502,150);
 g.fillStyle='white';g.font='bold 44px Arial';
 g.textAlign='center';g.textBaseline='middle';
 g.fillText(text,256,80,470);
 const tex=new T.CanvasTexture(c);
 tex.colorSpace=T.SRGBColorSpace;
 const sp=new T.Sprite(new T.SpriteMaterial({map:tex}));
 sp.scale.set(w,w*160/512,1);return sp;
}

function collectible(text,shape){
 const g=new T.Group();
 g.add(picture(shape,1.65,1.65));
 return g;
}

for(const [x,z] of [[5,5],[13,5],[21,5],[5,13],[13,13],[21,13],[5,21],[13,21],[21,21]]){
 grid[z][x]=true;
 box(2.6,.18,2.6,white,pos(x),1.15,pos(z));
 for(const a of [-1,1])for(const b of [-1,1])
 box(.14,1.1,.14,blue,pos(x)+a,.55,pos(z)+b);
 for(let j=0;j<3;j++)
 cylinder(.15,.65,mat([0x62d8df,0xc493ff,0xf3b56c][j]),pos(x)-.7+j*.7,1.55,pos(z),scene);
}

const safeTile=new T.Mesh(
 new T.CircleGeometry(3.4,48),
 new T.MeshBasicMaterial({color:0x4ee8c1,transparent:true,opacity:.35})
);
safeTile.rotation.x=-Math.PI/2;
safeTile.position.set(pos(2),.05,pos(2));
scene.add(safeTile);

const exit=new T.Group();
exit.position.set(pos(22),0,pos(22));scene.add(exit);
const gold=new T.MeshBasicMaterial({color:0xffdc83});
const portal=box(2.1,3.2,.12,gold,0,1.6,0,exit);
portal.visible=false;
for(const x of [-1.15,1.15])
 box(.22,3.4,.35,wood,x,1.7,0,exit);
box(2.5,.22,.35,wood,0,3.35,0,exit);
const hinge=new T.Group();
hinge.position.set(-1.03,0,.15);exit.add(hinge);
box(2.06,3.12,.18,wood,1.03,1.56,0,hinge);
for(const y of [.8,2.1])
 box(1.65,.85,.08,mat(0x936a47),1.03,y,.13,hinge);
ball(.09,brass,1.8,1.5,.17,hinge);
const glow=new T.PointLight(0xffc45a,0,10);
glow.position.set(0,1.5,1);exit.add(glow);
const exitTag=label('EXIT / יציאה',3);
exitTag.position.y=3.8;exit.add(exitTag);

const defs=[
 ['P','1 atm',null,1],
 ['V','24.6 L',null,1],
 ['n','1 mol',null,1],
 ['T','300 K',null,1],
 ['P','760 mmHg','pressure'],
 ['V','24600 mL','volume'],
 ['n','1000 mmol','mmol'],
 ['T','27 °C','temp'],
 ['n','32 g O₂','mass'],
 ['n','0.032 kg O₂','kg+mass'],
 ['n','6.02×10²³ particles','particles'],
 ['key','mmHg ÷ 760','pressure'],
 ['key','mL ÷ 1000','volume'],
 ['key','mmol ÷ 1000','mmol'],
 ['key','°C + 273','temp'],
 ['key','M(O₂) = 32 g/mol','mass'],
 ['key','kg × 1000','kg'],
 ['key','N ÷ Nₐ','particles'],
 ['T','80.6 °F','invalid'],
 ['m','32000 mg','invalid'],
 ['P','1.01325 bar','invalid'],
 ['V','24600000 µL','invalid']
];

const locations=[
 [21,3],[3,21],[22,21],[12,19],
 [3,5],[11,3],[19,11],[5,19],
 [19,5],[11,21],[21,13],[2,5],
 [5,11],[11,5],[19,3],[3,13],
 [13,19],[21,19],
 [6,6],[14,6],[6,14],[14,22]
];

const shapes=['potion1','potion2','crystal','orb'];

const items=defs.map((d,i)=>{
 const [x,z]=locations[i];
 const symbol=d[0]==='n'&&['mass','kg+mass'].includes(d[2])
 ?'m':d[2]==='particles'?'N':d[0];
 const o=d[0]==='key'
 ?picture(d[2],2.6,1.8)
 :collectible(symbol+', '+d[1],shapes[Math.floor(Math.random()*4)]);
 o.position.set(pos(x),1.65,pos(z));scene.add(o);
 return {d,o,x:pos(x),z:pos(z),alive:true};
});

let player,limbs=[],running=false,paused=false;
let score=0,lives=3,time=0,immune=0,yaw=0;
let found={},keys=new Set(),extras=[];
let last=performance.now(),toastUntil=0;
let modal=false,pending=null;
const pressed=new Set();

function scientist(f){
 const g=new T.Group();
 const skin=mat(0xeab18a),hair=mat(0x50301e);
 const cloth=mat(f?0x865ac4:0x285d98),shoe=mat(0xffffff);
 function ell(r,m,x,y,z,sx,sy,sz,parent=g){
 let o=ball(r,m,x,y,z,parent);
 o.scale.set(sx,sy,sz);return o;
 }
 ell(.5,white,0,1.15,0,.85,1.1,.55);
 box(.24,.55,.08,cloth,0,1.4,.26,g);
 for(let i=0;i<3;i++)
 ball(.035,mat(0xbfcbd1),0,1.25-i*.17,.29,g);
 limbs=[];
 for(const x of [-.2,.2]){
 let leg=new T.Group();
 leg.position.set(x,.83,0);g.add(leg);
 ell(.23,cloth,0,-.29,0,.65,1.6,.7,leg);
 ell(.19,shoe,0,-.69,.09,.85,.5,1.25,leg);
 limbs.push(leg);
 }
 for(const x of [-.48,.48]){
 let arm=new T.Group();
 arm.position.set(x,1.55,0);g.add(arm);
 ell(.19,white,0,-.27,0,.8,1.8,.8,arm);
 ball(.13,cloth,0,-.58,0,arm);
 limbs.push(arm);
 }
 ell(.43,skin,0,1.99,0,1,1.08,.88);
 ell(.43,hair,0,2.19,-.1,1.05,.73,.95);
 if(f)ball(.23,hair,0,2.48,-.22,g);
 else ell(.29,hair,-.14,2.35,.06,1.2,.55,.8);
 for(const x of [-.17,.17]){
 ball(.13,white,x,2.04,.34,g);
 ball(.075,hair,x,2.04,.45,g);
 ball(.026,white,x-.02,2.07,.51,g);
 let rim=new T.Mesh(
 new T.TorusGeometry(.155,.025,8,24),
 mat(0xb8e1e8));
 rim.position.set(x,2.04,.39);g.add(rim);
 }
 box(.09,.035,.04,white,0,2.04,.41,g);
 ball(.065,skin,0,1.94,.4,g);
 ell(.075,mat(0x9e5545),0,1.82,.35,1,.25,.5);
 scene.add(g);return g;
}

function ray(x,z,a,len){
 for(let d=.15;d<len;d+=.15)
 if(!open(cell(x+Math.sin(a)*d),cell(z+Math.cos(a)*d)))
 return d;
 return len;
}

function path(x,z,tx,tz){
 let a=[cell(x),cell(z)],b=[cell(tx),cell(tz)];
 let q=[a],seen=new Map([[a.join(),null]]);
 for(let i=0;i<q.length;i++){
 let p=q[i];
 if(p.join()===b.join()){
 let out=[];
 while(p){out.unshift(p);p=seen.get(p.join())}
 return out.slice(1);
 }
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
 let n=[p[0]+dx,p[1]+dz];
 if(open(...n)&&!seen.has(n.join())&&!safe(pos(n[0]),pos(n[1]))){
 seen.set(n.join(),p);q.push(n);
 }
 }
 }
 return [];
}

const guards=[
 [11,11,[[11,11],[19,11],[19,3],[11,3]]],
 [3,19,[[3,19],[11,19],[11,11],[3,11]]],
 [21,19,[[21,19],[21,11],[13,11],[12,19]]],
 [19,5,[[19,5],[19,12],[11,12],[11,5]]],
 [5,3,[[5,3],[5,11],[3,13],[3,5]]],
 [12,21,[[12,21],[19,21],[19,19],[11,19]]]
].map(([x,z,route],i)=>{
 let g=new T.Group();
 let colors=[0xe85b68,0x6fa9ff,0xa99aef,0xe85b68];
 for(let j=0;j<(i===2||i===5?3:2);j++)
 ball(.48,mat(colors[i%4]),(j-.5)*.65,1.2,0,g);
 for(const a of [-.2,.2]){
 ball(.12,white,a,1.38,.45,g);
 ball(.05,mat(0x172c44),a,1.38,.55,g);
 }
 cylinder(.16,.4,mat(0xffdc86),0,.85,.5,g);
 let tag=label(['O₂','N₂','CO₂','O₂','N₂','CO₂'][i],1.3);
 tag.position.y=2.1;g.add(tag);
 g.position.set(pos(x),0,pos(z));scene.add(g);
 let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(26*3),3));
 let idx=[];
 for(let k=1;k<25;k++)idx.push(0,k,k+1);
 geo.setIndex(idx);
 let cone=new T.Mesh(geo,new T.MeshBasicMaterial({
 color:0xffdd78,transparent:true,opacity:.32,
 side:T.DoubleSide,depthWrite:false
 }));
 cone.frustumCulled=false;scene.add(cone);
 return {g,cone,route,i:0,a:0,p:[],repath:0,chase:0};
});

function toast(s){
 $('toast').textContent=s;
 $('toast').style.opacity=1;toastUntil=time+3;
}

function hud(){
 $('stats').textContent=`ניקוד: ${score} | חיים: ${'♥'.repeat(lives)} | ${Math.floor(time)} שנ׳`;
 $('eq').textContent=`${found.P||'P □'} × ${found.V||'V □'} = ${found.n||'n □'} × R × ${found.T||'T □'}`;
 if($('keys').dataset.count!==String(keys.size)){
 $('keys').dataset.count=keys.size;
 $('keys').replaceChildren(...[...keys].map(k=>{
 let b=document.createElement('button');
 let im=document.createElement('img');
 im.src='assets/'+k+'.png';im.alt=k;
 b.append(im);b.onclick=()=>showKey(k,null);return b;
 }));
 }
 $('extra').textContent=extras.join(' • ')||'—';
 $('hint').textContent=Object.keys(found).length===4
 ?'כל הפרמטרים נמצאו! גשו ליציאה בדרום־מזרח.'
 :'אספו נתונים והתחמקו מהאור. לחצו על מפתח קרוב או E.';
 let c=$('map'),g=c.getContext('2d'),s=7;
 g.clearRect(0,0,c.width,c.height);
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
 g.fillStyle=grid[z][x]?'#577386':'#173348';
 g.fillRect(x*s,z*s,s-1,s-1);
 }
 g.fillStyle='#64e5b8';g.fillRect(2*s,2*s,s,s);
 g.fillStyle='#ffe17b';g.fillRect(22*s,22*s,s,s);
 g.fillStyle='white';
 g.fillRect(player.position.x/S*s-2,player.position.z/S*s-2,5,5);
 g.fillStyle='#ff6475';
 for(const a of guards)
 g.fillRect(a.g.position.x/S*s-2,a.g.position.z/S*s-2,4,4);
}

function finish(win){
 running=false;$('end').hidden=false;
 $('result').textContent=win?'הצלחתם לברוח!':'המשחק הסתיים';
 $('report').textContent=`ניקוד: ${score} | זמן: ${Math.floor(time)} שניות | פרמטרים: ${Object.entries(found).map(([k,v])=>k+' = '+v).join(', ')||'—'} | מפתחות: ${keys.size}`;
}

function collect(it){
 if(!it.alive)return;
 let [v,t,k,direct]=it.d;
 it.alive=false;scene.remove(it.o);
 if(v==='key'){
 keys.add(k);score+=25;toast('מפתח המרה! +25');return;
 }
 if(!direct)extras.push(t);
 if(direct||k.split('+').every(a=>keys.has(a))){
 if(!found[v]){
 found[v]=defs.find(d=>d[0]===v&&d[3])[1];
 score+=100;toast('פרמטר מתאים! +100');
 }else toast('הפרמטר כבר נאסף');
 }else{
 score-=50;
 toast('יחידה לא מתאימה ללא מפתח המרה: −50');
 }
}

function move(o,dx,dz){
 const p=o.position;
 const valid=(x,z)=>[-.35,.35].every(a=>
 [-.35,.35].every(b=>open(cell(x+a),cell(z+b))));
 if(valid(p.x+dx,p.z))p.x+=dx;
 if(valid(p.x,p.z+dz))p.z+=dz;
}

function tick(now){
 requestAnimationFrame(tick);
 let dt=Math.min(.05,(now-last)/1000);last=now;
 if(running&&!paused&&!modal){
 time+=dt;immune=Math.max(0,immune-dt);
 let p=player.position;
 let x=Number(pressed.has('ArrowRight')||pressed.has('d'))
 -Number(pressed.has('ArrowLeft')||pressed.has('a'));
 let z=Number(pressed.has('ArrowDown')||pressed.has('s'))
 -Number(pressed.has('ArrowUp')||pressed.has('w'));
 if(x||z){
 let a=Math.atan2(x,z)+yaw;
 let sp=pressed.has('Shift')?8.5:4.2;
 move(player,Math.sin(a)*sp*dt,Math.cos(a)*sp*dt);
 player.rotation.y=a;
 limbs.forEach((l,i)=>l.rotation.x=Math.sin(time*12+i*Math.PI)*.4);
 }else limbs.forEach(l=>l.rotation.x=0);

 for(const it of items)if(it.alive){
 it.o.position.y=1.6+Math.sin(time*2+it.x)*.15;
 }

 for(const a of guards){
 let g=a.g.position;
 let dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);
 let ang=Math.atan2(dx,dz);
 let delta=Math.atan2(Math.sin(ang-a.a),Math.cos(ang-a.a));
 let visible=d<8&&Math.abs(delta)<.48&&
 ray(g.x,g.z,ang,d)>=d&&!safe(p.x,p.z)&&immune<=0;
 if(visible){
 a.chase=3;lives--;immune=4;
 player.position.set(pos(2),0,pos(2));
 toast('נתפסת! חזרה לאזור הבטוח');
 if(!lives){finish(false);break}
 }
 a.chase=Math.max(0,a.chase-dt);
 a.repath-=dt;
 let target=a.route[a.i];
 if(a.repath<=0||!a.p.length){
 a.repath=.5;
 if(Math.hypot(g.x-pos(target[0]),g.z-pos(target[1]))<.6){
 a.i=(a.i+1)%a.route.length;target=a.route[a.i];
 }
 a.p=path(g.x,g.z,a.chase?p.x:pos(target[0]),a.chase?p.z:pos(target[1]));
 }
 if(a.p.length){
 let [cx,cz]=a.p[0];
 let vx=pos(cx)-g.x,vz=pos(cz)-g.z,dd=Math.hypot(vx,vz);
 if(dd<.2)a.p.shift();
 else{
 a.a=Math.atan2(vx,vz);
 move(a.g,vx/dd*dt*2.5,vz/dd*dt*2.5);
 }
 }else a.a+=dt*.6;
 a.g.rotation.y=a.a;
 let attr=a.cone.geometry.attributes.position;
 attr.setXYZ(0,g.x,.08,g.z);
 for(let j=0;j<25;j++){
 let b=a.a-.48+.96*j/24,r=ray(g.x,g.z,b,8);
 attr.setXYZ(j+1,g.x+Math.sin(b)*r,.08,g.z+Math.cos(b)*r);
 }
 attr.needsUpdate=true;
 }

 const unlocked=Object.keys(found).length===4;
 hinge.rotation.y=unlocked?-1.25:0;
 portal.visible=unlocked;
 glow.intensity=unlocked?12:0;
 if(running&&unlocked&&Math.hypot(p.x-pos(22),p.z-pos(22))<1.6){
 score+=200;finish(true);
 }
 if(time>toastUntil)$('toast').style.opacity=0;
 hud();
 camera.position.set(p.x+Math.sin(yaw)*11,13,p.z+Math.cos(yaw)*11);
 camera.lookAt(p.x,0,p.z);
 }
 renderer.render(scene,camera);
}

function resize(){
 renderer.setSize(stage.clientWidth,stage.clientHeight);
 camera.aspect=stage.clientWidth/stage.clientHeight;
 camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();
camera.position.set(20,35,35);
camera.lookAt(20,0,20);

document.querySelectorAll('[data-character]').forEach(b=>{
 b.onclick=()=>{
 player=scientist(+b.dataset.character);
 player.position.set(pos(2),0,pos(2));
 $('intro').hidden=true;$('hud').hidden=false;
 running=true;hud();
 toast('אזור בטוח — צאו לחפש פרמטרים');
 };
});

$('load').textContent='המעבדה מוכנה';

addEventListener('keydown',e=>{
 pressed.add(e.key.length===1?e.key.toLowerCase():e.key);
 if(e.key.startsWith('Arrow'))e.preventDefault();
});
addEventListener('keyup',e=>
 pressed.delete(e.key.length===1?e.key.toLowerCase():e.key));
addEventListener('blur',()=>pressed.clear());

$('pause').onclick=()=>{
 paused=!paused;pressed.clear();
 $('pause').textContent=paused?'המשך':'השהיה';
};

function showKey(k,it){
 if(!running||modal)return;
 modal=true;pending=it;pressed.clear();
 $('keyImage').src='assets/'+k+'.png';
 $('keyModal').hidden=false;
 $('keyConfirm').textContent=it?'איסוף המפתח':'חזרה למשחק';
}

$('keyConfirm').onclick=$('keyImage').onclick=()=>{
 if(pending)collect(pending);
 pending=null;modal=false;
 $('keyModal').hidden=true;hud();
};

const caster=new T.Raycaster();
let down=null;

stage.addEventListener('pointerdown',e=>{
 down=[e.clientX,e.clientY];
});

stage.addEventListener('pointerup',e=>{
 if(!running||paused||modal||!down||
 Math.hypot(e.clientX-down[0],e.clientY-down[1])>8)return;
 const r=renderer.domElement.getBoundingClientRect();
 caster.setFromCamera(new T.Vector2(
 (e.clientX-r.left)/r.width*2-1,
 -(e.clientY-r.top)/r.height*2+1),camera);
 const candidates=items.filter(it=>
 it.alive&&it.d[0]==='key'&&
 Math.hypot(player.position.x-it.x,player.position.z-it.z)<5&&
 ray(player.position.x,player.position.z,
 Math.atan2(it.x-player.position.x,it.z-player.position.z),
 Math.hypot(player.position.x-it.x,player.position.z-it.z))
 >=Math.hypot(player.position.x-it.x,player.position.z-it.z));
 const hit=caster.intersectObjects(candidates.map(it=>it.o))[0];
 if(hit){
 const it=candidates.find(i=>i.o===hit.object);
 showKey(it.d[2],it);
 }
});

addEventListener('keydown',e=>{
 if(e.key.toLowerCase()==='e'&&running&&!paused&&!modal){
 const it=items.filter(i=>
 i.alive&&i.d[0]==='key'&&
 Math.hypot(player.position.x-i.x,player.position.z-i.z)<2
 ).sort((a,b)=>
 Math.hypot(player.position.x-a.x,player.position.z-a.z)-
 Math.hypot(player.position.x-b.x,player.position.z-b.z))[0];
 if(it)showKey(it.d[2],it);
 }
});

let drag=false;
stage.onpointerdown=()=>drag=true;
addEventListener('pointerup',()=>drag=false);
stage.onpointermove=e=>{
 if(drag&&e.pointerType==='mouse')yaw-=e.movementX*.008;
};

document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{
 e.preventDefault();
 b.setPointerCapture(e.pointerId);
 pressed.add(b.dataset.key);
 };
 b.onpointerup=b.onpointercancel=()=>pressed.delete(b.dataset.key);
});

requestAnimationFrame(tick);

// VERSION 3 — ITEM INTERACTION

let selectedItem = null;

function itemDescription(it){
 const [v,t,k] = it.d;

 let symbol = v;

 if(k === 'mass' || k === 'kg+mass'){
  symbol = 'm';
 }

 if(k === 'particles'){
  symbol = 'N';
 }

 return symbol + ' = ' + t;
}

function showItem(it){
 if(!running || paused || modal || !it.alive) return;

 selectedItem = it;
 modal = true;
 pressed.clear();

 $('itemText').textContent = itemDescription(it);
 $('itemModal').hidden = false;
}

function relocateItem(it){
 const candidates = [];

 for(let z=1; z<N-1; z++){
  for(let x=1; x<N-1; x++){

   if(!open(x,z)) continue;

   const px = pos(x);
   const pz = pos(z);

   if(safe(px,pz)) continue;

   if(Math.hypot(px-it.x,pz-it.z)<15)
    continue;

   if(Math.hypot(
    px-player.position.x,
    pz-player.position.z
   )<12) continue;

   if(Math.hypot(
    px-pos(22),
    pz-pos(22)
   )<4) continue;

   if(items.some(other =>
    other!==it &&
    other.alive &&
    Math.hypot(other.x-px,other.z-pz)<3
   )) continue;

   candidates.push([px,pz]);
  }
 }

 if(candidates.length){
  const [x,z] = candidates[
   Math.floor(Math.random()*candidates.length)
  ];

  it.x=x;
  it.z=z;
  it.o.position.set(x,1.65,z);
 }
}

function closeItem(){
 $('itemModal').hidden=true;
 selectedItem=null;
 pressed.clear();
 modal=false;
 hud();
}

$('itemAccept').onclick=()=>{
 if(selectedItem) collect(selectedItem);
 closeItem();
};

$('itemReject').onclick=()=>{
 if(selectedItem) relocateItem(selectedItem);
 closeItem();
};

function interactV3(){
 if(!running || paused || modal) return;

 const p=player.position;

 const candidates=items.filter(it=>{
  if(!it.alive) return false;

  const dx=it.x-p.x;
  const dz=it.z-p.z;
  const d=Math.hypot(dx,dz);

  if(d>3) return false;

  return ray(
   p.x,p.z,Math.atan2(dx,dz),d
  )>=d;
 });

 candidates.sort((a,b)=>
  Math.hypot(a.x-p.x,a.z-p.z)-
  Math.hypot(b.x-p.x,b.z-p.z)
 );

 const it=candidates[0];

 if(!it){
  toast('התקרבו לחפץ כדי לבדוק אותו');
  return;
 }

 if(it.d[0]==='key'){
  showKey(it.d[2],it);
 }else{
  showItem(it);
 }
}

addEventListener('keydown',e=>{
 if(e.code==='KeyE'){
  e.preventDefault();
  e.stopImmediatePropagation();

  if(!e.repeat) interactV3();
 }

 if(e.code==='ShiftLeft' ||
    e.code==='ShiftRight'){
  pressed.add('Shift');
 }
},true);

addEventListener('keyup',e=>{
 if(e.code==='ShiftLeft' ||
    e.code==='ShiftRight'){
  pressed.delete('Shift');
 }
},true);

$('touchAction').onclick=interactV3;

// VERSION 3.1

// Key collection interface

const originalShowKey = showKey;

showKey = function(k,it){
 if(!running || modal) return;

 originalShowKey(k,it);

 $('keyQuestion').hidden = !it;
 $('keyReject').hidden = !it;

 $('keyConfirm').textContent =
  it ? 'לאסוף' : 'חזרה למשחק';
};

// Prevent accidental collection by clicking the image

$('keyImage').onclick = null;

// Reject a conversion key

$('keyReject').onclick = ()=>{
 if(pending){
  relocateItem(pending);
 }

 pending = null;
 modal = false;
 pressed.clear();

 $('keyModal').hidden = true;
 hud();
};

// Check that an item is in an accessible location

function accessibleItemPosition(x,z){

 if(!open(cell(x),cell(z))) return false;

 for(const dx of [-0.7,0,0.7]){
  for(const dz of [-0.7,0,0.7]){
   if(!open(cell(x+dx),cell(z+dz))){
    return false;
   }
  }
 }

 if(safe(x,z)) return false;

 return path(pos(2),pos(2),x,z).length > 0;
}

// Correct inaccessible starting positions

for(const it of items){
 if(!accessibleItemPosition(it.x,it.z)){

  const candidates = [];

  for(let z=1;z<N-1;z++){
   for(let x=1;x<N-1;x++){

    const px=pos(x);
    const pz=pos(z);

    if(!accessibleItemPosition(px,pz))
     continue;

    if(Math.hypot(
     px-pos(22),pz-pos(22)
    )<4) continue;

    if(items.some(other =>
     other!==it &&
     other.alive &&
     Math.hypot(
      other.x-px,other.z-pz
     )<3
    )) continue;

    candidates.push([px,pz]);
   }
  }

  if(candidates.length){
   const [x,z]=candidates[
    Math.floor(Math.random()*candidates.length)
   ];

   it.x=x;
   it.z=z;
   it.o.position.set(x,1.65,z);
  }
 }
}

// Relocate rejected items to accessible positions

relocateItem = function(it){

 const candidates=[];

 for(let z=1;z<N-1;z++){
  for(let x=1;x<N-1;x++){

   const px=pos(x);
   const pz=pos(z);

   if(!accessibleItemPosition(px,pz))
    continue;

   if(Math.hypot(
    px-it.x,pz-it.z
   )<15) continue;

   if(Math.hypot(
    px-player.position.x,
    pz-player.position.z
   )<12) continue;

   if(Math.hypot(
    px-pos(22),pz-pos(22)
   )<4) continue;

   if(items.some(other =>
    other!==it &&
    other.alive &&
    Math.hypot(
     other.x-px,other.z-pz
    )<3
   )) continue;

   candidates.push([px,pz]);
  }
 }

 if(candidates.length){
  const [x,z]=candidates[
   Math.floor(Math.random()*candidates.length)
  ];

  it.x=x;
  it.z=z;
  it.o.position.set(x,1.65,z);
 }
};
