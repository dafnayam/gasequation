
// GAS LAB ESCAPE — VERSION 4

import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const $ = id => document.getElementById(id);
const stage = $('stage');

const mobile = matchMedia(
 '(pointer: coarse), (max-width: 700px)'
);

const DURATION = 240;
const N = 25;
const S = 3;

const scene = new T.Scene();
scene.background = new T.Color(0x302b35);
scene.fog = new T.Fog(0x302b35, 24, 70);

const camera = new T.PerspectiveCamera(58, 1, .1, 100);

const renderer = new T.WebGLRenderer({
 antialias: true
});

renderer.setPixelRatio(
 Math.min(devicePixelRatio, mobile.matches ? 1.5 : 2)
);

stage.append(renderer.domElement);

scene.add(new T.HemisphereLight(
 0xd8faff, 0x53617e, 2.2
));

const sun = new T.DirectionalLight(0xffffff, 2);
sun.position.set(10, 25, 8);
scene.add(sun);

// GAME STATE

let player = null;
let limbs = [];
let running = false;
let paused = false;
let modal = null;

let score = 0;
let lives = 3;
let time = 0;
let immune = 0;
let yaw = 0;

let found = {};
let keys = new Set();
let extras = [];

let selectedItem = null;
let pendingKey = null;

let last = performance.now();
let toastUntil = 0;

const pressed = new Set();

const joy = {
 x: 0,
 z: 0,
 pointer: null
};

// LAB MAP

const grid = Array.from(
 {length: N},
 (_,z) => Array.from(
  {length: N},
  (_,x) =>
   x === 0 || z === 0 ||
   x === N-1 || z === N-1 ||

   ((x === 8 || x === 16) &&
    ![3,4,11,12,19,20].includes(z)) ||

   ((z === 8 || z === 16) &&
    ![3,4,11,12,19,20].includes(x))
 )
);

const pos = i => (i + .5) * S;
const cell = v => Math.floor(v / S);

const open = (x,z) =>
 x >= 0 && z >= 0 &&
 x < N && z < N &&
 !grid[z][x];

const safe = (x,z) =>
 Math.hypot(
  x-pos(2),
  z-pos(2)
 ) < 3.4;

const mat = c =>
 new T.MeshStandardMaterial({
  color:c,
  roughness:.75
 });

const wall = mat(0xb7a28b);
const white = mat(0xe6f5f5);
const blue = mat(0x286c87);
const wood = mat(0x69452d);
const brass = mat(0xb28a48);

function box(w,h,d,m,x,y,z,parent=scene){
 const o = new T.Mesh(
  new T.BoxGeometry(w,h,d),m
 );

 o.position.set(x,y,z);
 parent.add(o);
 return o;
}

function ball(r,m,x,y,z,parent=scene){
 const o = new T.Mesh(
  new T.SphereGeometry(r,16,10),m
 );

 o.position.set(x,y,z);
 parent.add(o);
 return o;
}

function cylinder(r,h,m,x,y,z,parent=scene){
 const o = new T.Mesh(
  new T.CylinderGeometry(r,r,h,12),m
 );

 o.position.set(x,y,z);
 parent.add(o);
 return o;
}

// FLOOR AND WALLS

box(
 N*S,.2,N*S,
 mat(0x695347),
 N*S/2,-.12,N*S/2
);

const floors = [
 mat(0x78665b),
 mat(0x857367)
];

for(let z=0;z<N;z++){
 for(let x=0;x<N;x++){

  if(grid[z][x]){

   box(
    S,3.1,S,wall,
    pos(x),1.55,pos(z)
   );

   box(
    S,.12,S,blue,
    pos(x),3.15,pos(z)
   );

  }else{

   box(
    S-.04,.03,S-.04,
    floors[(x+z)%2],
    pos(x),.01,pos(z)
   );
  }
 }
}

// LAB SHELVES

const glassColors = [
 0x168eaa,
 0x338e55,
 0xa94537,
 0xd6aa4c
].map(mat);

for(let z=1;z<N-1;z++){
 for(let x=1;x<N-1;x++){

  if(!grid[z][x] || (x+z)%3!==0)
   continue;

  for(const [dx,dz] of [
   [1,0],[-1,0],[0,1],[0,-1]
  ]){

   if(!open(x+dx,z+dz)) continue;

   const shelf = new T.Group();

   shelf.position.set(
    pos(x)+dx*1.51,
    0,
    pos(z)+dz*1.51
   );

   shelf.rotation.y = Math.atan2(dx,dz);
   scene.add(shelf);

   for(const y of [.65,1.55,2.45]){

    box(
     2.55,.12,.42,wood,
     0,y,.19,shelf
    );

    for(let j=0;j<4;j++){

     const xx = -.9+j*.6;
     const m = glassColors[(x+z+j)%4];

     ball(.16,m,xx,y+.24,.19,shelf);

     cylinder(
      .065,.19,m,
      xx,y+.44,.19,shelf
     );

     cylinder(
      .075,.06,brass,
      xx,y+.56,.19,shelf
     );
    }
   }
  }
 }
}

// LAB TABLES

for(const [x,z] of [
 [5,5],[13,5],[21,5],
 [5,13],[13,13],[21,13],
 [5,21],[13,21],[21,21]
]){

 grid[z][x] = true;

 box(
  2.6,.18,2.6,white,
  pos(x),1.15,pos(z)
 );

 for(const a of [-1,1]){
  for(const b of [-1,1]){

   box(
    .14,1.1,.14,blue,
    pos(x)+a,.55,pos(z)+b
   );
  }
 }

 for(let j=0;j<3;j++){

  cylinder(
   .15,.65,
   mat([0x62d8df,0xc493ff,0xf3b56c][j]),
   pos(x)-.7+j*.7,
   1.55,pos(z)
  );
 }
}

// SAFE ZONE

const safeTile = new T.Mesh(
 new T.CircleGeometry(3.4,48),

 new T.MeshBasicMaterial({
  color:0x4ee8c1,
  transparent:true,
  opacity:.35
 })
);

safeTile.rotation.x = -Math.PI/2;

safeTile.position.set(
 pos(2),.05,pos(2)
);

scene.add(safeTile);

// TEXTURES AND SPRITES

const loader = new T.TextureLoader();

function picture(name,w,h){

 const tex = loader.load(
  'assets/'+name+'.png'
 );

 tex.colorSpace = T.SRGBColorSpace;

 const sp = new T.Sprite(
  new T.SpriteMaterial({
   map:tex,
   transparent:true
  })
 );

 sp.scale.set(w,h,1);
 return sp;
}

function label(text,w=3){

 const c = document.createElement('canvas');
 c.width = 512;
 c.height = 160;

 const g = c.getContext('2d');

 g.fillStyle = '#16364b';
 g.fillRect(0,0,512,160);

 g.strokeStyle = '#85dbe8';
 g.lineWidth = 8;
 g.strokeRect(5,5,502,150);

 g.fillStyle = 'white';
 g.font = 'bold 44px Arial';
 g.textAlign = 'center';
 g.textBaseline = 'middle';

 g.fillText(text,256,80,470);

 const tex = new T.CanvasTexture(c);
 tex.colorSpace = T.SRGBColorSpace;

 const sp = new T.Sprite(
  new T.SpriteMaterial({map:tex})
 );

 sp.scale.set(w,w*160/512,1);

 return sp;
}

// EXIT DOOR

const exit = new T.Group();

exit.position.set(
 pos(22),0,pos(22)
);

scene.add(exit);

const gold = new T.MeshBasicMaterial({
 color:0xffdc83
});

const portal = box(
 2.1,3.2,.12,gold,
 0,1.6,0,exit
);

portal.visible = false;

for(const x of [-1.15,1.15]){

 box(
  .22,3.4,.35,wood,
  x,1.7,0,exit
 );
}

box(
 2.5,.22,.35,wood,
 0,3.35,0,exit
);

const hinge = new T.Group();

hinge.position.set(-1.03,0,.15);
exit.add(hinge);

box(
 2.06,3.12,.18,wood,
 1.03,1.56,0,hinge
);

for(const y of [.8,2.1]){

 box(
  1.65,.85,.08,
  mat(0x936a47),
  1.03,y,.13,hinge
 );
}

ball(.09,brass,1.8,1.5,.17,hinge);

const glow = new T.PointLight(
 0xffc45a,0,10
);

glow.position.set(0,1.5,1);
exit.add(glow);

const exitTag = label('EXIT',3);
exitTag.position.y = 3.8;
exit.add(exitTag);

// PATHFINDING

function path(x,z,tx,tz,avoidSafe=false){

 const a = [cell(x),cell(z)];
 const b = [cell(tx),cell(tz)];

 if(!open(...a) || !open(...b))
  return [];

 const q = [a];
 const seen = new Map([[a.join(),null]]);

 for(let i=0;i<q.length;i++){

  let p = q[i];

  if(p.join()===b.join()){

   const out = [];

   while(p){
    out.unshift(p);
    p = seen.get(p.join());
   }

   return out.slice(1);
  }

  for(const [dx,dz] of [
   [1,0],[-1,0],[0,1],[0,-1]
  ]){

   const n = [p[0]+dx,p[1]+dz];

   if(!open(...n)) continue;
   if(seen.has(n.join())) continue;

   if(
    avoidSafe &&
    safe(pos(n[0]),pos(n[1]))
   ) continue;

   seen.set(n.join(),p);
   q.push(n);
  }
 }

 return [];
}

function ray(x,z,a,len){

 for(let d=.15;d<len;d+=.15){

  if(!open(
   cell(x+Math.sin(a)*d),
   cell(z+Math.cos(a)*d)
  )) return d;
 }

 return len;
}

function visibleBetween(x,z,tx,tz){

 const dx = tx-x;
 const dz = tz-z;
 const d = Math.hypot(dx,dz);

 return ray(
  x,z,
  Math.atan2(dx,dz),
  d
 ) >= d;
}

// ACCESSIBLE ITEM LOCATIONS

const availableCells = [];

for(let z=1;z<N-1;z++){
 for(let x=1;x<N-1;x++){

  if(!open(x,z)) continue;

  const px = pos(x);
  const pz = pos(z);

  if(safe(px,pz)) continue;

  if(
   Math.hypot(
    px-pos(22),pz-pos(22)
   ) < 4
  ) continue;

  if(
   !path(pos(2),pos(2),px,pz).length
  ) continue;

  availableCells.push([px,pz]);
 }
}

// CHEMISTRY ITEMS

const defs = [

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

const shapes = [
 'potion1','potion2','crystal','orb'
];

const items = [];

function randomLocation(it=null){

 let candidates = availableCells.filter(
  ([x,z]) => {

   if(
    items.some(other =>
     other!==it &&
     other.alive &&
     Math.hypot(
      other.x-x,other.z-z
     )<3
    )
   ) return false;

   if(
    it &&
    Math.hypot(it.x-x,it.z-z)<12
   ) return false;

   if(
    player &&
    Math.hypot(
     player.position.x-x,
     player.position.z-z
    )<10
   ) return false;

   return true;
  }
 );

 if(!candidates.length){

  candidates = availableCells.filter(
   ([x,z]) =>
    (!it || x!==it.x || z!==it.z) &&
    !items.some(other =>
     other!==it &&
     other.alive &&
     Math.hypot(other.x-x,other.z-z)<3
    )
  );
 }

 return candidates[
  Math.floor(Math.random()*candidates.length)
 ];
}

for(const d of defs){

 const shape = shapes[
  Math.floor(Math.random()*shapes.length)
 ];

 const o = d[0]==='key'
  ? picture(d[2],2.6,1.8)
  : picture(shape,1.65,1.65);

 const location = randomLocation();

 if(!location) continue;

 const [x,z] = location;

 o.position.set(x,1.65,z);
 scene.add(o);

 items.push({
  d,o,x,z,alive:true
 });
}

function relocateItem(it){

 const location = randomLocation(it);

 if(!location) return;

 const [x,z] = location;

 it.x = x;
 it.z = z;

 it.o.position.set(x,1.65,z);
}

// SCIENTIST MODEL

function scientist(f){

 const g = new T.Group();

 const skin = mat(0xeab18a);
 const hair = mat(0x50301e);
 const cloth = mat(
  f ? 0x865ac4 : 0x285d98
 );

 const shoe = mat(0xffffff);

 function ell(
  r,m,x,y,z,sx,sy,sz,parent=g
 ){

  const o = ball(r,m,x,y,z,parent);
  o.scale.set(sx,sy,sz);

  return o;
 }

 ell(.5,white,0,1.15,0,.85,1.1,.55);

 box(
  .24,.55,.08,cloth,
  0,1.4,.26,g
 );

 for(let i=0;i<3;i++){

  ball(
   .035,mat(0xbfcbd1),
   0,1.25-i*.17,.29,g
  );
 }

 limbs = [];

 for(const x of [-.2,.2]){

  const leg = new T.Group();

  leg.position.set(x,.83,0);
  g.add(leg);

  ell(
   .23,cloth,
   0,-.29,0,
   .65,1.6,.7,leg
  );

  ell(
   .19,shoe,
   0,-.69,.09,
   .85,.5,1.25,leg
  );

  limbs.push(leg);
 }

 for(const x of [-.48,.48]){

  const arm = new T.Group();

  arm.position.set(x,1.55,0);
  g.add(arm);

  ell(
   .19,white,
   0,-.27,0,
   .8,1.8,.8,arm
  );

  ball(.13,cloth,0,-.58,0,arm);
  limbs.push(arm);
 }

 ell(.43,skin,0,1.99,0,1,1.08,.88);
 ell(.43,hair,0,2.19,-.1,1.05,.73,.95);

 if(f){

  ball(.23,hair,0,2.48,-.22,g);

 }else{

  ell(
   .29,hair,
   -.14,2.35,.06,
   1.2,.55,.8
  );
 }

 for(const x of [-.17,.17]){

  ball(.13,white,x,2.04,.34,g);
  ball(.075,hair,x,2.04,.45,g);

  ball(
   .026,white,
   x-.02,2.07,.51,g
  );

  const rim = new T.Mesh(
   new T.TorusGeometry(.155,.025,8,24),
   mat(0xb8e1e8)
  );

  rim.position.set(x,2.04,.39);
  g.add(rim);
 }

 box(.09,.035,.04,white,0,2.04,.41,g);

 ball(.065,skin,0,1.94,.4,g);

 ell(
  .075,mat(0x9e5545),
  0,1.82,.35,
  1,.25,.5
 );

 scene.add(g);
 return g;
}

// MOLECULE GUARDS

const guards = [

 [11,11,[[11,11],[19,11],[19,3],[11,3]]],

 [3,19,[[3,19],[11,19],[11,11],[3,11]]],

 [21,19,[[21,19],[21,11],[13,11],[12,19]]],

 [19,5,[[19,5],[19,12],[11,12],[11,5]]],

 [5,3,[[5,3],[5,11],[3,13],[3,5]]],

 [12,21,[[12,21],[19,21],[19,19],[11,19]]]

].map(([x,z,route],i)=>{

 const g = new T.Group();

 const colors = [
  0xe85b68,
  0x6fa9ff,
  0xa99aef,
  0xe85b68
 ];

 const count = i===2 || i===5 ? 3 : 2;

 for(let j=0;j<count;j++){

  ball(
   .48,mat(colors[i%4]),
   (j-(count-1)/2)*.65,
   1.2,0,g
  );
 }

 for(const a of [-.2,.2]){

  ball(.12,white,a,1.38,.45,g);

  ball(
   .05,mat(0x172c44),
   a,1.38,.55,g
  );
 }

 cylinder(
  .16,.4,mat(0xffdc86),
  0,.85,.5,g
 );

 const tag = label(
  ['O₂','N₂','CO₂','O₂','N₂','CO₂'][i],
  1.3
 );

 tag.position.y = 2.1;
 g.add(tag);

 g.position.set(pos(x),0,pos(z));
 scene.add(g);

 const geo = new T.BufferGeometry();

 geo.setAttribute(
  'position',
  new T.BufferAttribute(
   new Float32Array(26*3),3
  )
 );

 const idx = [];

 for(let k=1;k<25;k++){
  idx.push(0,k,k+1);
 }

 geo.setIndex(idx);

 const cone = new T.Mesh(
  geo,
  new T.MeshBasicMaterial({
   color:0xffdd78,
   transparent:true,
   opacity:.32,
   side:T.DoubleSide,
   depthWrite:false
  })
 );

 cone.frustumCulled = false;
 scene.add(cone);

 return {
  g,cone,route,
  i:0,a:0,p:[],repath:0
 };
});

// MOVEMENT

function move(o,dx,dz){

 const p = o.position;

 const valid = (x,z) =>
  [-.35,.35].every(a =>
   [-.35,.35].every(b =>
    open(cell(x+a),cell(z+b))
   )
  );

 if(valid(p.x+dx,p.z))
  p.x += dx;

 if(valid(p.x,p.z+dz))
  p.z += dz;
}

function clearControls(){

 pressed.clear();

 joy.x = 0;
 joy.z = 0;
 joy.pointer = null;

 $('joystickKnob').style.transform =
  'translate(-50%, -50%)';
}

// NOTIFICATIONS

function toast(s){

 $('toast').textContent = s;
 $('toast').style.opacity = 1;

 toastUntil = time+3;
}

function formatTime(t){

 const seconds = Math.max(
  0,Math.ceil(t)
 );

 const m = Math.floor(seconds/60);
 const s = seconds%60;

 return String(m).padStart(2,'0')+
  ':'+
  String(s).padStart(2,'0');
}

// HUD

function hud(){

 if(!player) return;

 const remaining = DURATION-time;

 $('scoreValue').textContent = score;

 $('timerValue').textContent =
  formatTime(remaining);

 $('timerValue').classList.toggle(
  'urgent',remaining<=30
 );

 $('livesValue').textContent =
  '♥'.repeat(lives)+
  '♡'.repeat(3-lives);

 for(const [symbol,id] of [
  ['P','eqP'],
  ['V','eqV'],
  ['n','eqN'],
  ['T','eqT']
 ]){

  const el = $(id);

  el.textContent = found[symbol]
   ? symbol+' ✓'
   : symbol+' □';

  el.classList.toggle(
   'found',Boolean(found[symbol])
  );

  el.title = found[symbol] || '';
 }

 $('keyCount').textContent =
  '('+keys.size+'/7)';

 if(
  $('keys').dataset.count !==
  String(keys.size)
 ){

  $('keys').dataset.count = keys.size;

  $('keys').replaceChildren(
   ...[...keys].map(k=>{

    const b = document.createElement('button');
    const im = document.createElement('img');

    im.src = 'assets/'+k+'.png';
    im.alt = k;

    b.append(im);
    b.onclick = ()=>showKey(k,null);

    return b;
   })
  );

  if(!keys.size){
   $('keys').textContent = '—';
  }
 }

 $('extra').textContent =
  extras.join(' • ') || '—';

 const c = $('map');
 const g = c.getContext('2d');
 const s = c.width/N;

 g.clearRect(0,0,c.width,c.height);

 for(let z=0;z<N;z++){
  for(let x=0;x<N;x++){

   g.fillStyle = grid[z][x]
    ? '#577386'
    : '#173348';

   g.fillRect(
    x*s,z*s,s-1,s-1
   );
  }
 }

 g.fillStyle = '#64e5b8';
 g.fillRect(2*s,2*s,s,s);

 g.fillStyle = '#ffe17b';
 g.fillRect(22*s,22*s,s,s);

 g.fillStyle = 'white';

 g.beginPath();

 g.arc(
  player.position.x/S*s,
  player.position.z/S*s,
  3.5,0,Math.PI*2
 );

 g.fill();

 g.fillStyle = '#ff6475';

 for(const a of guards){

  g.fillRect(
   a.g.position.x/S*s-2,
   a.g.position.z/S*s-2,
   4,4
  );
 }
}

// SCORING

function collect(it){

 if(!it || !it.alive) return;

 const [v,t,k,direct] = it.d;

 it.alive = false;
 scene.remove(it.o);

 if(v==='key'){

  keys.add(k);
  score += 25;

  toast('מפתח המרה! +25');
  hud();
  return;
 }

 if(!direct){
  extras.push(t);
 }

 const valid =
  Boolean(direct) ||
  (
   k &&
   k!=='invalid' &&
   k.split('+').every(a=>keys.has(a))
  );

 if(valid){

  if(!found[v]){

   found[v] = defs.find(
    d=>d[0]===v && d[3]
   )[1];

   score += 100;

   toast('פרמטר מתאים! +100');

   if(Object.keys(found).length===4){

    toast(
     'כל הפרמטרים נמצאו! דלת היציאה פתוחה'
    );
   }

  }else{

   score += 50;
   toast('פרמטר מתאים נוסף! +50');
  }

 }else{

  score -= 50;

  toast(
   'יחידה לא מתאימה או חסר מפתח: −50'
  );
 }

 hud();
}

// ITEM INTERACTION

function itemDescription(it){

 const [v,t,k] = it.d;

 let symbol = v;

 if(k==='mass' || k==='kg+mass'){
  symbol = 'm';
 }

 if(k==='particles'){
  symbol = 'N';
 }

 return symbol+' = '+t;
}

function showItem(it){

 if(!running || paused || modal)
  return;

 selectedItem = it;
 modal = 'item';

 clearControls();

 $('itemText').textContent =
  itemDescription(it);

 $('itemModal').hidden = false;
}

function closeItem(accept){

 if(selectedItem){

  if(accept){
   collect(selectedItem);
  }else{
   relocateItem(selectedItem);
  }
 }

 selectedItem = null;
 modal = null;

 $('itemModal').hidden = true;

 clearControls();
 hud();
}

$('itemAccept').onclick =
 ()=>closeItem(true);

$('itemReject').onclick =
 ()=>closeItem(false);

// KEY INTERACTION

function showKey(k,it){

 if(!running || paused || modal)
  return;

 pendingKey = it;
 modal = 'key';

 clearControls();

 $('keyImage').src =
  'assets/'+k+'.png';

 $('keyQuestion').hidden = !it;
 $('keyReject').hidden = !it;

 $('keyConfirm').innerHTML = it
  ? 'לאסוף <small class="desktop-only">E</small>'
  : 'חזרה למשחק';

 $('keyModal').hidden = false;
}

function closeKey(accept){

 if(pendingKey){

  if(accept){
   collect(pendingKey);
  }else{
   relocateItem(pendingKey);
  }
 }

 pendingKey = null;
 modal = null;

 $('keyModal').hidden = true;

 clearControls();
 hud();
}

$('keyConfirm').onclick =
 ()=>closeKey(true);

$('keyReject').onclick =
 ()=>closeKey(false);

// INTERACTION BUTTON

function interact(){

 if(!running || paused || modal)
  return;

 const p = player.position;

 const candidates = items.filter(it=>

  it.alive &&

  Math.hypot(
   it.x-p.x,it.z-p.z
  ) <= 3 &&

  visibleBetween(
   p.x,p.z,it.x,it.z
  )
 );

 candidates.sort((a,b)=>

  Math.hypot(
   a.x-p.x,a.z-p.z
  ) -

  Math.hypot(
   b.x-p.x,b.z-p.z
  )
 );

 const it = candidates[0];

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

$('touchAction').onclick = interact;

// KEYBOARD CONTROLS

addEventListener('keydown',e=>{

 const code = e.code;

 if([
  'ArrowUp','ArrowDown',
  'ArrowLeft','ArrowRight',
  'KeyW','KeyA','KeyS','KeyD',
  'KeyE','KeyQ','Space'
 ].includes(code)){

  if(running) e.preventDefault();
 }

 if(!running) return;

 if(code==='KeyE'){

  if(e.repeat) return;

  if(modal==='item'){

   closeItem(true);

  }else if(modal==='key'){

   closeKey(true);

  }else if(!modal && !paused){

   interact();
  }

  return;
 }

 if(code==='KeyQ'){

  if(e.repeat) return;

  if(modal==='item'){
   closeItem(false);
  }

  if(modal==='key'){
   closeKey(false);
  }

  return;
 }

 if(code==='Escape'){

  if(e.repeat) return;

  if(modal==='help'){

   closeHelp();

  }else if(paused){

   resumeGame();

  }else if(!modal){

   pauseGame();
  }

  return;
 }

 if(!modal && !paused){

  pressed.add(code);
 }
});

addEventListener('keyup',e=>{

 pressed.delete(e.code);
});

addEventListener('blur',clearControls);

// JOYSTICK

const joystick = $('joystick');
const knob = $('joystickKnob');

function updateJoystick(e){

 const r = joystick.getBoundingClientRect();

 const max = Math.max(
  1,r.width/2-20
 );

 let x = e.clientX-r.left-r.width/2;
 let z = e.clientY-r.top-r.height/2;

 const d = Math.hypot(x,z);

 if(d>max){

  x *= max/d;
  z *= max/d;
 }

 joy.x = x/max;
 joy.z = z/max;

 knob.style.transform =
  `translate(-50%, -50%) translate(${x}px,${z}px)`;
}

joystick.addEventListener(
 'pointerdown',e=>{

  if(!running || paused || modal)
   return;

  e.preventDefault();
  e.stopPropagation();

  joy.pointer = e.pointerId;

  joystick.setPointerCapture(
   e.pointerId
  );

  updateJoystick(e);
 }
);

joystick.addEventListener(
 'pointermove',e=>{

  if(joy.pointer===e.pointerId){

   updateJoystick(e);
  }
 }
);

function resetJoystick(e){

 if(
  joy.pointer!==null &&
  joy.pointer!==e.pointerId
 ) return;

 joy.pointer = null;
 joy.x = 0;
 joy.z = 0;

 knob.style.transform =
  'translate(-50%, -50%)';
}

joystick.addEventListener(
 'pointerup',resetJoystick
);

joystick.addEventListener(
 'pointercancel',resetJoystick
);

joystick.addEventListener(
 'lostpointercapture',resetJoystick
);

// CAMERA ROTATION

let cameraPointer = null;
let cameraX = 0;

stage.addEventListener(
 'pointerdown',e=>{

  if(!running || paused || modal)
   return;

  if(cameraPointer!==null)
   return;

  cameraPointer = e.pointerId;
  cameraX = e.clientX;

  stage.setPointerCapture(
   e.pointerId
  );
 }
);

stage.addEventListener(
 'pointermove',e=>{

  if(
   cameraPointer!==e.pointerId ||
   paused || modal
  ) return;

  const dx = e.clientX-cameraX;

  yaw -= dx*.008;
  cameraX = e.clientX;
 }
);

function stopCamera(e){

 if(cameraPointer===e.pointerId){
  cameraPointer = null;
 }
}

stage.addEventListener(
 'pointerup',stopCamera
);

stage.addEventListener(
 'pointercancel',stopCamera
);

stage.addEventListener(
 'lostpointercapture',stopCamera
);

// PAUSE AND HELP

function pauseGame(){

 if(!running || modal || paused)
  return;

 paused = true;

 clearControls();

 $('pauseModal').hidden = false;
}

function resumeGame(){

 paused = false;

 $('pauseModal').hidden = true;

 clearControls();
}

$('pause').onclick = pauseGame;
$('resume').onclick = resumeGame;

function showHelp(){

 if(!running || paused || modal)
  return;

 modal = 'help';

 clearControls();

 $('helpModal').hidden = false;
}

function closeHelp(){

 $('helpModal').hidden = true;
 modal = null;

 clearControls();
}

$('help').onclick = showHelp;
$('helpClose').onclick = closeHelp;

// END OF GAME

function finish(reason){

 if(!running) return;

 running = false;

 clearControls();

 $('touch').hidden = true;

 const win = reason==='win';

 $('result').textContent = win
  ? 'הצלחתם לברוח!'
  : reason==='time'
   ? 'הזמן נגמר!'
   : 'המשחק הסתיים';

 const report = $('report');

 report.replaceChildren();

 const rows = [

  'ניקוד סופי: '+score,

  'זמן משחק: '+formatTime(time),

  'פרמטרים שנמצאו: '+
   Object.keys(found).length+'/4',

  'מפתחות המרה: '+keys.size+'/7',

  'חיים שנותרו: '+lives
 ];

 for(const [k,v] of Object.entries(found)){

  rows.push(k+' = '+v);
 }

 for(const text of rows){

  const line = document.createElement('div');
  line.textContent = text;
  report.append(line);
 }

 $('end').hidden = false;
 hud();
}

// PLAYER UPDATE

function updatePlayer(dt){

 let x =
  Number(
   pressed.has('ArrowRight') ||
   pressed.has('KeyD')
  ) -

  Number(
   pressed.has('ArrowLeft') ||
   pressed.has('KeyA')
  );

 let z =
  Number(
   pressed.has('ArrowDown') ||
   pressed.has('KeyS')
  ) -

  Number(
   pressed.has('ArrowUp') ||
   pressed.has('KeyW')
  );

 let magnitude = Math.hypot(x,z);

 let speed = (
  pressed.has('ShiftLeft') ||
  pressed.has('ShiftRight')
 ) ? 8.5 : 4.2;

 const joyMagnitude =
  Math.min(1,Math.hypot(joy.x,joy.z));

 if(joyMagnitude>.08){

  x = joy.x;
  z = joy.z;

  magnitude = joyMagnitude;

  speed = joyMagnitude>.8
   ? 8.5
   : 4.2*joyMagnitude;
 }

 if(magnitude>.08){

  const a = Math.atan2(x,z)+yaw;

  move(
   player,
   Math.sin(a)*speed*dt,
   Math.cos(a)*speed*dt
  );

  player.rotation.y = a;

  limbs.forEach((l,i)=>{

   l.rotation.x = Math.sin(
    time*(speed>5?19:12)+i*Math.PI
   )*.4;
  });

 }else{

  limbs.forEach(l=>{

   l.rotation.x = 0;
  });
 }

 player.visible =
  immune<=0 ||
  Math.floor(time*8)%2===0;
}

// GUARD UPDATE

function updateGuards(dt){

 const p = player.position;

 for(const a of guards){

  const g = a.g.position;

  const dx = p.x-g.x;
  const dz = p.z-g.z;

  const d = Math.hypot(dx,dz);
  const ang = Math.atan2(dx,dz);

  const delta = Math.atan2(
   Math.sin(ang-a.a),
   Math.cos(ang-a.a)
  );

  const detected =
   d<8 &&
   Math.abs(delta)<.48 &&
   ray(g.x,g.z,ang,d)>=d &&
   !safe(p.x,p.z) &&
   immune<=0;

  if(detected){

   lives--;
   immune = 4;

   player.position.set(
    pos(2),0,pos(2)
   );

   clearControls();

   toast(
    'נתפסת! חזרה לאזור הבטוח'
   );

   if(lives<=0){

    finish('caught');
    return;
   }
  }

  a.repath -= dt;

  let target = a.route[a.i];

  if(a.repath<=0 || !a.p.length){

   a.repath = .5;

   if(
    Math.hypot(
     g.x-pos(target[0]),
     g.z-pos(target[1])
    )<.6
   ){

    a.i = (a.i+1)%a.route.length;
    target = a.route[a.i];
   }

   a.p = path(
    g.x,g.z,
    pos(target[0]),
    pos(target[1]),
    true
   );

   if(!a.p.length){

    a.i = (a.i+1)%a.route.length;
   }
  }

  if(a.p.length){

   const [cx,cz] = a.p[0];

   const vx = pos(cx)-g.x;
   const vz = pos(cz)-g.z;

   const dd = Math.hypot(vx,vz);

   if(dd<.2){

    a.p.shift();

   }else{

    a.a = Math.atan2(vx,vz);

    move(
     a.g,
     vx/dd*dt*2.5,
     vz/dd*dt*2.5
    );
   }

  }else{

   a.a += dt*.6;
  }

  a.g.rotation.y = a.a;

  const attr =
   a.cone.geometry.attributes.position;

  attr.setXYZ(0,g.x,.08,g.z);

  for(let j=0;j<25;j++){

   const b = a.a-.48+.96*j/24;

   const r = ray(g.x,g.z,b,8);

   attr.setXYZ(
    j+1,
    g.x+Math.sin(b)*r,
    .08,
    g.z+Math.cos(b)*r
   );
  }

  attr.needsUpdate = true;
 }
}

// MAIN GAME LOOP

function tick(now){

 requestAnimationFrame(tick);

 const elapsed = Math.max(
  0,(now-last)/1000
 );

 const dt = Math.min(.05,elapsed);

 last = now;

 if(running && !paused && !modal){

  time = Math.min(
   DURATION,time+elapsed
  );

  immune = Math.max(
   0,immune-dt
  );

  if(time>=DURATION){

   finish('time');

  }else{

   updatePlayer(dt);

   for(const it of items){

    if(!it.alive) continue;

    it.o.position.y =
     1.65+Math.sin(time*2+it.x)*.15;
   }

   updateGuards(dt);

   const unlocked =
    Object.keys(found).length===4;

   hinge.rotation.y =
    unlocked ? -1.25 : 0;

   portal.visible = unlocked;

   glow.intensity =
    unlocked ? 12 : 0;

   if(
    running &&
    unlocked &&
    Math.hypot(
     player.position.x-pos(22),
     player.position.z-pos(22)
    )<1.6
   ){

    score += 200;
    finish('win');
   }

   if(time>toastUntil){

    $('toast').style.opacity = 0;
   }

   hud();
  }
 }

 if(player){

  const p = player.position;

  const distance =
   mobile.matches ? 10 : 11;

  const height =
   mobile.matches ? 15 : 13;

  camera.position.set(
   p.x+Math.sin(yaw)*distance,
   height,
   p.z+Math.cos(yaw)*distance
  );

  camera.lookAt(p.x,0,p.z);
 }

 renderer.render(scene,camera);
}

// SCREEN SIZE

function resize(){

 const w = Math.max(1,stage.clientWidth);
 const h = Math.max(1,stage.clientHeight);

 renderer.setSize(w,h);

 camera.aspect = w/h;
 camera.updateProjectionMatrix();
}

addEventListener('resize',resize);

if(typeof ResizeObserver!=='undefined'){

 new ResizeObserver(resize).observe(stage);
}

function updateDevice(){

 if(mobile.matches){

  $('extraPanel').open = false;
  $('keysPanel').open = false;

 }else{

  $('extraPanel').open = true;
  $('keysPanel').open = true;
 }

 $('touch').hidden =
  !running || !mobile.matches;

 resize();
}

mobile.addEventListener(
 'change',updateDevice
);

// Only one mobile inventory panel open

$('extraPanel').addEventListener(
 'toggle',()=>{

  if(
   mobile.matches &&
   $('extraPanel').open
  ){

   $('keysPanel').open = false;
  }
 }
);

$('keysPanel').addEventListener(
 'toggle',()=>{

  if(
   mobile.matches &&
   $('keysPanel').open
  ){

   $('extraPanel').open = false;
  }
 }
);

// START GAME

document.querySelectorAll(
 '[data-character]'
).forEach(b=>{

 b.disabled = false;

 b.onclick = ()=>{

  if(running) return;

  player = scientist(
   Number(b.dataset.character)
  );

  player.position.set(
   pos(2),0,pos(2)
  );

  $('intro').hidden = true;
  $('hud').hidden = false;

  running = true;
  last = performance.now();

  updateDevice();
  hud();

  toast(
   'אזור בטוח — צאו לחפש פרמטרים'
  );
 };
});

// INITIALIZATION

camera.position.set(20,35,35);
camera.lookAt(20,0,20);

resize();

$('load').textContent =
 'המעבדה מוכנה!';

requestAnimationFrame(tick);



/* =========================================
   VERSION 4.1 - ONLINE LEADERBOARD
   ========================================= */

const LEADERBOARD_URL =
  'https://script.google.com/macros/s/AKfycbwV4QtmGvtCOKZAVDmoPlcSg7LrYuEOySo5fyPwVG022hI4eesovRvWnQ3694gkWPAY/exec';

let playerNickname = '';
let correctCount = 0;
let incorrectCount = 0;
let savePromise = null;
let leaderboardRequest = 0;


/* Player name */

function normalizePlayerName(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
}

function validPlayerName(name) {
  return name.length > 0 &&
         name.length <= 24 &&
         !/^[=+\-@]/.test(name);
}

try {
  $('playerName').value =
    localStorage.getItem('gasLabPlayerName') || '';
} catch (error) {
  // The game can continue without local storage.
}

$('playerName').addEventListener('input', () => {
  $('nameError').hidden = true;
});


/* Require a name before starting */

document.querySelectorAll('[data-character]')
  .forEach(button => {

    const originalStart = button.onclick;

    button.onclick = function(event) {

      if (running) return;

      const name = normalizePlayerName(
        $('playerName').value
      );

      if (!validPlayerName(name)) {
        $('nameError').hidden = false;
        $('playerName').focus();
        return;
      }

      $('nameError').hidden = true;

      playerNickname = name;
      correctCount = 0;
      incorrectCount = 0;
      savePromise = null;

      $('personalRank').hidden = true;
      $('saveStatus').textContent = '';

      try {
        localStorage.setItem(
          'gasLabPlayerName',
          playerNickname
        );
      } catch (error) {
        // Continue without saving the name locally.
      }

      originalStart.call(button, event);
    };
  });


/* Count correct and incorrect answers */

const originalCollect = collect;

collect = function(it) {

  if (!it || !it.alive) return;

  const previousScore = score;

  originalCollect(it);

  if (it.d[0] !== 'key') {

    if (score > previousScore) {
      correctCount++;
    }

    if (score < previousScore) {
      incorrectCount++;
    }
  }
};


/* Format game time */

function leaderboardTime(seconds) {

  const total = Math.max(
    0,
    Math.ceil(Number(seconds) || 0)
  );

  const minutes = Math.floor(total / 60);
  const remainder = total % 60;

  return String(minutes).padStart(2, '0') +
    ':' +
    String(remainder).padStart(2, '0');
}


/* Save game results */

async function submitGameResult(reason) {

  $('saveStatus').textContent =
    'שומר תוצאה בטבלת האלופים…';

  $('personalRank').hidden = true;

  const result = {

    name: playerNickname,
    score: score,

    time: Math.max(
      0,
      Math.min(240, time)
    ),

    P: Boolean(found.P),
    V: Boolean(found.V),
    n: Boolean(found.n),
    T: Boolean(found.T),

    keys: keys.size,

    correct: correctCount,
    incorrect: incorrectCount,

    lives: lives,

    escaped: reason === 'win'
  };

  try {

    const response = await fetch(
      LEADERBOARD_URL,
      {
        method: 'POST',

        headers: {
          'Content-Type':
            'text/plain;charset=UTF-8'
        },

        body: JSON.stringify(result),

        redirect: 'follow'
      }
    );

    if (!response.ok) {
      throw new Error('HTTP error');
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(
        data.error || 'Saving failed'
      );
    }

    $('saveStatus').textContent =
      '✓ התוצאה נשמרה בהצלחה!';

    if (data.rank > 0) {

      $('personalRank').textContent =
        '🏆 הדירוג שלך: מקום ' +
        data.rank +
        ' — לפי התוצאה הטובה ביותר שלך';

      $('personalRank').hidden = false;
    }

  } catch (error) {

    console.error(
      'Leaderboard save error:',
      error
    );

    $('saveStatus').textContent =
      'לא ניתן לאשר את שמירת התוצאה. ' +
      'אפשר לבדוק בהיכל האלופים אם היא נקלטה.';
  }
}


/* Automatically save when the game ends */

const originalFinish = finish;

finish = function(reason) {

  if (!running) return;

  originalFinish(reason);

  savePromise = submitGameResult(reason);
};


/* Display leaderboard */

function renderLeaderboard(players) {

  const body = $('leaderboardBody');

  body.replaceChildren();

  const currentName = normalizePlayerName(
    playerNickname || $('playerName').value
  ).toLowerCase();

  const topTen = players.slice(0, 10);

  const medals = ['🥇', '🥈', '🥉'];

  topTen.forEach((entry, index) => {

    const row = document.createElement('tr');

    const isMe =
      currentName !== '' &&
      normalizePlayerName(entry.name)
        .toLowerCase() === currentName;

    if (isMe) {
      row.classList.add('my-row');
    }

    const rankText = index < 3
      ? medals[index] + ' ' + entry.rank
      : String(entry.rank);

    const values = [

      rankText,

      entry.name,

      entry.score,

      entry.parameters + '/4',

      leaderboardTime(entry.time),

      entry.escaped ? '✓' : '✗'
    ];

    values.forEach((value, column) => {

      const cell = document.createElement('td');

      cell.textContent = String(value);

      if (column !== 1) {
        cell.dir = 'ltr';
      }

      if (column === 5) {

        cell.style.color = entry.escaped
          ? '#8cdbac'
          : '#ff8995';
      }

      row.appendChild(cell);
    });

    body.appendChild(row);
  });

  $('leaderboardTable').hidden =
    topTen.length === 0;

  $('leaderboardStatus').textContent =
    topTen.length === 0
      ? 'עדיין אין תוצאות. מי יהיה האלוף הראשון?'
      : '';

  const personalResult = currentName
    ? players.find(entry =>
        normalizePlayerName(entry.name)
          .toLowerCase() === currentName
      )
    : null;

  $('leaderboardPersonal').hidden =
    !personalResult;

  if (personalResult) {

    $('leaderboardPersonal').textContent =
      '🏆 הדירוג שלך: מקום ' +
      personalResult.rank +
      ' | שיא אישי: ' +
      personalResult.score +
      ' נקודות';
  }
}


/* Load results from Google Sheets */

async function loadLeaderboard() {

  const request = ++leaderboardRequest;

  $('leaderboardStatus').textContent =
    'טוען תוצאות…';

  $('leaderboardTable').hidden = true;
  $('leaderboardPersonal').hidden = true;
  $('refreshLeaderboard').disabled = true;

  try {

    if (savePromise) {
      await savePromise;
    }

    const response = await fetch(
      LEADERBOARD_URL + '?t=' + Date.now(),
      {
        cache: 'no-store',
        redirect: 'follow'
      }
    );

    if (!response.ok) {
      throw new Error('HTTP error');
    }

    const data = await response.json();

    if (!data.success ||
        !Array.isArray(data.leaderboard)) {

      throw new Error(
        'Unable to load leaderboard'
      );
    }

    if (request !== leaderboardRequest) {
      return;
    }

    renderLeaderboard(data.leaderboard);

  } catch (error) {

    if (request !== leaderboardRequest) {
      return;
    }

    console.error(
      'Leaderboard loading error:',
      error
    );

    $('leaderboardStatus').textContent =
      'לא ניתן לטעון את התוצאות כרגע. ' +
      'נסו לרענן את הטבלה.';

  } finally {

    if (request === leaderboardRequest) {
      $('refreshLeaderboard').disabled = false;
    }
  }
}


/* Leaderboard buttons */

function openLeaderboardModal() {

  $('leaderboardModal').hidden = false;

  loadLeaderboard();
}

$('openLeaderboard').addEventListener(
  'click',
  openLeaderboardModal
);

$('endLeaderboard').addEventListener(
  'click',
  openLeaderboardModal
);

$('refreshLeaderboard').addEventListener(
  'click',
  loadLeaderboard
);

$('closeLeaderboard').addEventListener(
  'click',
  () => {
    $('leaderboardModal').hidden = true;
  }
);

/* End of version 4.1 update */
