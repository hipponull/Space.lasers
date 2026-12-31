/* ---------- save ---------- */
function defSave(){return {spacelasers:1,opt:{music:2,sfx:true,view:'third'},cur:null,heroes:[]};}
function num(v,d,a,b){v=+v;return isFinite(v)?clamp(v,a,b):d;}
function int(v,d,a,b){return Math.floor(num(v,d,a,b));}
function ints(a,n){return (Array.isArray(a)?a:[]).filter(Number.isInteger).slice(0,n);}
/* every hero passes through here, from storage or from a file, so bad data can't break the game */
function cleanHero(h){
  if(!h||typeof h!=='object')return null;
  var o={id:String(h.id||'').replace(/[^a-z0-9]/gi,'').slice(0,20)||newId(),name:String(h.name||'Hero').slice(0,18),suit:byId(SUITS,h.suit).id,
    color:COLORS.indexOf(h.color)>=0?h.color:COLORS[0],visor:VISORS.indexOf(h.visor)>=0?h.visor:VISORS[0],helm:byId(HELMS,h.helm).id,pack:byId(PACKS,h.pack).id,own:[],
    level:int(h.level,1,1,99),xp:int(h.xp,0,0,1e9),coins:int(h.coins,0,0,1e9),meds:int(h.meds,2,0,99),gun:byId(GUNS,h.gun).id,up:{},
    arm:int(h.arm,0,0,8),shd:int(h.shd,0,0,8),sector:int(h.sector,1,1,999),deep:int(Math.max(num(h.deep,1,1,999),num(h.sector,1,1,999)),1,1,999),nav:int(h.nav,1,1,2147483647),
    dest:null,kills:int(h.kills,0,0,1e9),seen:{},won:!!h.won,jet:!!h.jet||!!(h.dest&&h.dest.big),played:num(h.played,0,0,4e12),run:null,place:'ship'};
  HELMS.concat(PACKS).forEach(function(t){if(Array.isArray(h.own)&&h.own.indexOf(t.id)>=0)o.own.push(t.id);});
  GUNS.forEach(function(g){var n=int(h.up&&h.up[g.id],0,0,10);if(n)o.up[g.id]=n;});
  Object.keys(MOBS).forEach(function(k){var n=int(h.seen&&h.seen[k],0,0,1e9);if(n)o.seen[k]=n;});
  if(!ownsGun(byId(GUNS,o.gun),o))o.gun='pistol';
  var d=h.dest;if(d&&KINDS[d.k])o.dest={k:d.k,th:int(d.th,0,0,THEMES.length-1),seed:int(d.seed,1,1,2147483647),n:String(d.n||'Station').slice(0,30),big:!!d.big,jp:!!d.jp};
  var u=h.run;
  if(o.dest&&h.place==='station')o.place='station';
  if(o.dest&&u&&typeof u==='object')o.run={killed:ints(u.killed,99),opened:ints(u.opened,99),boom:ints(u.boom,99),x:num(u.x,0,0,400),z:num(u.z,0,0,400),yaw:num(u.yaw,0,-1e4,1e4),hp:num(u.hp,1,1,1e5),bh:num(u.bh,1,.05,1),seen:typeof u.seen==='string'?u.seen.slice(0,1500):''};
  return o;
}
function cleanSave(raw){
  var s=defSave();if(!raw||!Array.isArray(raw.heroes))return s;
  s.heroes=raw.heroes.map(cleanHero).filter(Boolean).slice(0,200);
  var o=raw.opt||{};s.opt.music=int(o.music,2,0,3);s.opt.sfx=o.sfx!==false;s.opt.mini=o.mini===true;s.opt.ministat=o.ministat===true;s.opt.map=int(o.map,1,0,2);s.opt.mprev=int(o.mprev,2,1,3);s.opt.view=o.view==='first'?'first':'third';
  s.cur=raw.cur||null;return s;
}
function newId(){return Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);}
var SAVE;try{SAVE=cleanSave(JSON.parse(localStorage.getItem(SKEY)));}catch(e){SAVE=defSave();}
var H=null; /* the hero being played */

function save(){
  if(H&&L&&!L.done){
    H.place=L.type;H.played=Date.now();
    if(L.type==='station'){
      var nap=P.hp<=0; /* closed while knocked out: wake at the airlock */
      H.run={killed:L.killed,opened:L.opened,boom:L.boom,x:nap?L.start.x:+P.x.toFixed(2),z:nap?L.start.z:+P.z.toFixed(2),yaw:+P.yaw.toFixed(2),hp:nap?maxHp():Math.max(1,Math.round(P.hp)),bh:bossLeft(),seen:packSeen()};
    }
  }
  try{localStorage.setItem(SKEY,JSON.stringify(SAVE));}catch(e){toast('Could not save on this device. Use Save to file.');}
}
/* bosses stay hurt if you are knocked out or leave */
function bossLeft(){return L.boss?+clamp(L.boss.hp/L.boss.max,.05,1).toFixed(3):1;}
function packSeen(){var s='';for(var i=0;i<L.seen.length;i+=4)s+=((L.seen[i]|0)|(L.seen[i+1]|0)<<1|(L.seen[i+2]|0)<<2|(L.seen[i+3]|0)<<3).toString(16);return s;}

/* ---------- hero stats ---------- */
function ownsGun(g,h){return g.id==='star'?!!h.won:h.level>=g.lv;}
function myGuns(){return GUNS.filter(function(g){return ownsGun(g,H);});}
function maxHp(){return byId(SUITS,H.suit).hp+(H.level-1)*9;}
function maxSh(){return byId(SUITS,H.suit).sh+(H.level-1)*2+H.shd*14;}
function power(){return byId(SUITS,H.suit).dmg*(1+.1*(H.level-1));}
function gunPow(g){return g.dmg*power()*(1+.15*(H.up[g.id]||0));}
function xpNeed(){return Math.round(28*Math.pow(H.level,1.4));}
function gainXp(n){
  H.xp+=Math.round(n);
  while(H.level<99&&H.xp>=xpNeed()){H.xp-=xpNeed();H.level++;P.hp=maxHp();P.sh=maxSh();SFX.level();burst(P.x,1.6,P.z,0x60ffe0,30,6);
    var g=GUNS.filter(function(q){return q.lv===H.level;})[0];
    if(g){if(g.id!=='hole'){H.gun=g.id;gunChanged();}pendingGun=g;}else toast('Level '+H.level+'! Stronger suit, stronger lasers.');}
}
var pendingJet=false,pendingGun=null; /* shown once the shooting stops */
function addCoins(n){n=Math.round(n);H.coins+=n;return n;}
function gunChanged(){if(P.model)setGun(P.model,H.gun);if(vm){vm.remove(vm.userData.w);var w=gunModel(H.gun);bake(w,'gun-'+H.gun);vm.add(w);vm.userData.w=w;}showGun();}
function pickGun(id){var g=byId(GUNS,id);if(!H||!ownsGun(g,H)||H.gun===g.id)return;if(H.gun!=='hole')P.lastGun=H.gun;H.gun=g.id;P.cool=Math.max(P.cool,.12);SFX.swap();gunChanged();save();}

/* ---------- renderer ---------- */
var canvas=document.getElementById('view'),renderer;
renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.autoClear=false;
var scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.1,260);
scene.background=new THREE.Color(0x03050c);scene.fog=new THREE.Fog(0x0c1422,14,50);
var hemi=new THREE.HemisphereLight(0xdce8ff,0x283040,.9);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xffffff,.45);sun.position.set(5,12,3);scene.add(sun);
var lamp=new THREE.PointLight(0xe8f4ff,.7,18);scene.add(lamp);
var flash=new THREE.PointLight(0x40e0ff,0,12);scene.add(flash); /* muzzle flashes and explosions */
/* first person weapon is drawn in its own pass so it never pokes into walls */
var vmScene=new THREE.Scene(),vmCam=new THREE.PerspectiveCamera(55,1,.05,10),vm=null;
vmScene.add(new THREE.HemisphereLight(0xffffff,0x5a6a88,.95));var vmSun=new THREE.DirectionalLight(0xffffff,.5);vmSun.position.set(-2,4,2);vmScene.add(vmSun);
function resize(){var w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=vmCam.aspect=w/h;
  camera.fov=w<h?78:62;camera.updateProjectionMatrix();vmCam.updateProjectionMatrix();if(fly){fly.cam.aspect=w/h;fly.cam.fov=w<h?80:55;fly.cam.updateProjectionMatrix();}if(preview)framePreview();}
window.addEventListener('resize',resize);
/* small pictures of weapons and aliens for the menus, drawn once with the same models */
var THUMBS={};
function thumb(kind,id){
  var k=kind+id;if(THUMBS[k])return THUMBS[k];
  var sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,kind==='gun'?1.6:1,.1,60),m;
  sc.add(new THREE.HemisphereLight(0xffffff,0x4a5a78,1.05));var d=new THREE.DirectionalLight(0xffffff,.7);d.position.set(-3,4,-4);sc.add(d);sc.background=new THREE.Color(0x132036);
  if(kind==='gun'){m=gunModel(id);m.rotation.y=Math.PI/2;m.position.x=id==='pistol'?.17:.14;var q0=id==='pistol'?1.15:1.85;cam.position.set(.2,.26*q0/1.85,q0);cam.lookAt(0,-.02,0);}
  else if(kind==='mob'){var r=mobModel(id);m=r.g;m.rotation.y=.5;if(r.hide)r.lid.rotation.x=.7;var h=r.h,q=Math.max(h,MOBS[id].boss?3.7:1.9);cam.position.set(0,h*.62,-q*2.35);cam.lookAt(0,h*.5,0);}
  else if(kind==='helm'){m=helmModel(id,H.color,H.visor);m.rotation.y=.45;cam.position.set(0,.25,-2.4);cam.lookAt(0,.08,0);}
  else if(kind==='jet'){m=heroModel(Object.assign({},H,{jet:true}),H.gun).g;m.rotation.y=Math.PI-.55;cam.position.set(0,1.7,-3.6);cam.lookAt(0,1.2,0);}
  else{m=packModel(id,H.color,H.visor);m.rotation.y=Math.PI+.5;cam.position.set(0,.2,-2.9);cam.lookAt(0,-.08,0);}
  sc.add(m);var pr=renderer.getPixelRatio(),h2=128,w2=kind==='gun'?204:128,vp=new THREE.Vector4();renderer.getViewport(vp);
  renderer.setViewport(0,0,w2,h2);renderer.setScissor(0,0,w2,h2);renderer.setScissorTest(true);renderer.clear();renderer.render(sc,cam);renderer.setScissorTest(false);renderer.setViewport(vp);
  var c=document.createElement('canvas');c.width=w2;c.height=h2;c.getContext('2d').drawImage(canvas,0,canvas.height-h2*pr,w2*pr,h2*pr,0,0,w2,h2);
  var url=c.toDataURL();if(kind==='gun'||kind==='mob')THUMBS[k]=url;return url;
}

/* ---------- station layout: corridors, rooms and sliding doors on a tile grid ---------- */
function genStation(sec,dest){
  var K=KINDS[dest.k],rnd=mulberry(dest.seed+sec*7919),nx=Math.min(9,5+Math.ceil(sec*.4)),ny=nx;
  if(dest.k==='ship'){nx=Math.min(11,nx+3);ny=Math.max(3,ny-1);}
  var W=nx*2+1,HT=ny*2+1,g=[],x,y;
  for(y=0;y<HT;y++){g.push([]);for(x=0;x<W;x++)g[y].push(1);}
  /* with a jetpack, a huge open hall cuts the place in two: cut = the column of cells it sits before */
  var cut=dest.big?Math.max(2,Math.floor(nx/2)):0,vis={},st=[];
  function dig(sx){vis[sx+',0']=1;st=[[sx,0]];g[1][sx*2+1]=0;
  while(st.length){
    var c=st[st.length-1],opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(function(d){var a=c[0]+d[0],b=c[1]+d[1];return a>=0&&b>=0&&a<nx&&b<ny&&!vis[a+','+b]&&(!cut||(a<cut)===(c[0]<cut));});
    if(!opts.length){st.pop();continue;}
    var d=opts[Math.floor(rnd()*opts.length)],cx=c[0]+d[0],cy=c[1]+d[1];
    g[c[1]*2+1+d[1]][c[0]*2+1+d[0]]=0;g[cy*2+1][cx*2+1]=0;vis[cx+','+cy]=1;st.push([cx,cy]);
  }}
  dig(0);if(cut)dig(cut);
  for(y=1;y<HT-1;y++)for(x=1;x<W-1;x++)if(g[y][x]&&((x+y)&1)&&rnd()<.2&&(!cut||x!==cut*2))g[y][x]=0; /* loops, so you can dodge round */
  var rooms=[];
  function room(rx,ry,w,h){if(cut&&rx*2+1<=cut*2&&rx*2+w>=cut*2)return;for(var j=0;j<h;j++)for(var i=0;i<w;i++)g[ry*2+1+j][rx*2+1+i]=0;rooms.push([rx*2+1,ry*2+1,w,h]);}
  room(0,0,3,3);
  for(var r=0;r<2+Math.floor(sec/2);r++){var big=rnd()<.45,rw=big&&nx>3?5:3,rh=big&&rnd()<.4&&ny>3?5:3;room(Math.floor(rnd()*(nx-(rw-1)/2)),Math.floor(rnd()*(ny-(rh-1)/2)),rw,rh);}
  var boss=bossFor(sec),dist=flood(g,1,1),cells=[],doors=[];
  for(y=1;y<HT-1;y++)for(x=1;x<W-1;x++)if(!g[y][x]){
    if((x&1)&&(y&1))cells.push([x,y,dist[y][x]]);
    else if(dist[y][x]>3){var ns=g[y-1][x]&&g[y+1][x]&&!g[y][x-1]&&!g[y][x+1],ew=g[y][x-1]&&g[y][x+1]&&!g[y-1][x]&&!g[y+1][x];if((ns||ew)&&rnd()<.42)doors.push({x:x,y:y,ns:ns});}
  }
  var hall=null;
  if(cut){ /* open the grid at the cut and slide the hall in: ledges each side, islands in the middle, space below */
    var HW=11+(sec>6?2:0),xa=cut*2,add=HW+1;
    g.forEach(function(row,yy){var mid=[];for(var i=0;i<add;i++)mid.push(yy===0||yy===HT-1||i===HW?1:i===0||i===HW-1?0:2);row.splice.apply(row,[xa+1,0].concat(mid));});
    W+=add;doors.forEach(function(o){if(o.x>xa)o.x+=add;});
    hall={x0:xa+1,x1:xa+HW,isl:[]};
    for(var iy=2;iy<HT-2;iy+=4)for(var ic=0;ic<2;ic++){var ix=xa+(ic?HW-4:4)+Math.floor(rnd()*2)-(ic?1:0),jy=clamp(iy+Math.floor(rnd()*3)-1,1,HT-3),iw=2+(rnd()<.3?1:0);
      for(var a1=0;a1<2;a1++)for(var b1=0;b1<iw;b1++)if(g[jy+a1][ix+b1]===2)g[jy+a1][ix+b1]=0;hall.isl.push([ix+(iw-1)/2,jy+.5]);}
    [[xa,0],[xa+add,1]].forEach(function(e){var ry=1+2*Math.floor(rnd()*ny),r2=1+2*Math.floor(rnd()*ny);[ry,r2].forEach(function(yy,k){if(k&&Math.abs(yy-ry)<3)return;g[yy][e[0]]=0;doors.push({x:e[0],y:yy,ns:true});});});
    dist=flood(g,1,1,true);cells=[];for(y=1;y<HT-1;y+=2)for(x=1;x<W-1;x+=2)if(!g[y][x]&&(x<xa||x>xa+add))cells.push([x,y,dist[y][x]]);
  }
  cells.sort(function(a,b){return b[2]-a[2];});
  var exit=cells.filter(function(q){return hall?q[0]===W-2||q[0]>hall.x1&&(q[1]===1||q[1]===HT-2):q[0]===1||q[1]===1||q[0]===W-2||q[1]===HT-2;})[0]; /* the shuttle docks on the hull */
  if(boss){var bx=clamp((exit[0]-1)/2-(exit[0]>1?1:0),0,nx-2),by=clamp((exit[1]-1)/2-(exit[1]>1?1:0),0,ny-2);room(bx,by,3,3);doors=doors.filter(function(o){return o.x<bx*2||o.x>bx*2+4||o.y<by*2||o.y>by*2+4;});}
  var used={};[[1,1],[3,1],[1,3],[3,3],exit].forEach(function(q){used[q[0]+','+q[1]]=1;});
  var mix=cells.filter(function(q){return q[2]>4;});
  for(var i=mix.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),t=mix[i];mix[i]=mix[j];mix[j]=t;}
  function take(){while(mix.length){var q=mix.pop(),k=q[0]+','+q[1];if(!used[k]){used[k]=1;return q;}}return null;}
  var mobs=[],chests=[],barrels=[],q;
  if(boss){var bc=[bx*2+2,by*2+2];used[(bx*2+1)+','+(by*2+1)]=used[(bx*2+3)+','+(by*2+3)]=1;mobs.push({t:boss,x:bc[0]+.0,y:bc[1]});}
  for(i=0;i<3+Math.min(3,Math.floor(sec/3))&&(q=take());i++){if(sec>1&&rnd()<.16)mobs.push({t:'mimic',x:q[0],y:q[1]});else chests.push({x:q[0],y:q[1]});}
  for(i=0;i<2+Math.min(5,sec)&&(q=take());i++)barrels.push({x:q[0],y:q[1],ox:(rnd()<.5?-1:1)*1.1,oy:(rnd()<.5?-1:1)*1.1});
  if(dest.jp&&chests.length)chests[0].jet=true;
  if(hall){ /* something on every island, and wings in between */
    hall.isl.forEach(function(s,i){if(i===Math.floor(hall.isl.length/2))chests.push({x:s[0],y:s[1],gold:true});else mobs.push({t:['spitter','skitter','pod','hulker'][Math.floor(rnd()*(sec>2?4:2))],x:s[0],y:s[1]});});
    for(i=0;i<4+Math.floor(sec/3);i++)mobs.push({t:i%3===2?'drifter':'swooper',x:hall.x0+2+rnd()*(hall.x1-hall.x0-4),y:1+rnd()*(HT-3)});
  }
  var kinds=['skitter','gloop','skitter','spitter'];if(sec>1)kinds.push('drifter','gloop');if(sec>2)kinds.push('hulker','pod','drifter');if(sec>5)kinds.push('hulker','spitter');
  var want=Math.min(30,Math.round((8+sec*1.7)*K.mobs*(boss?.6:hall?.75:1))),spots=mix.filter(function(v){return !used[v[0]+','+v[1]];});
  if(!spots.length)spots=cells.filter(function(v){return v[2]>5;});
  for(i=0;i<want;i++){var sp=spots[i%spots.length],k2=kinds[Math.floor(rnd()*kinds.length)];if(i<2&&sec<2)k2=i?'gloop':'skitter';mobs.push({t:k2,x:sp[0]+(i>=spots.length?.3:0),y:sp[1]+(i>=spots.length?.25:0)});}
  return {g:g,W:W,HT:HT,exit:exit,boss:boss,mobs:mobs,chests:chests,barrels:barrels,doors:doors,rooms:rooms,hall:hall,rnd:rnd};
}
/* grid: 0 deck, 1 wall, 2 open space. air = may cross open space */
function flood(g,sx,sy,air){
  var d=g.map(function(r){return r.map(function(){return 9999;});}),q=[[sx,sy]],h=0;if(!d[sy]||d[sy][sx]===undefined)return d;
  d[sy][sx]=0;
  while(h<q.length){var c=q[h++];[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(s){var x=c[0]+s[0],y=c[1]+s[1];if(g[y]&&(g[y][x]===0||air&&g[y][x]===2)&&d[y][x]>d[c[1]][c[0]]+1){d[y][x]=d[c[1]][c[0]]+1;q.push([x,y]);}});}
  return d;
}
function tileOf(v){return Math.floor(v/T);}
function mid(t){return (t+.5)*T;}
function isWall(x,z){var tx=tileOf(x),ty=tileOf(z),r=L.g[ty];if(!r||r[tx]===undefined||r[tx]===1)return true;
  var d=L.doorAt[ty*L.W+tx];return !!d&&d.open<.6&&Math.abs(d.ns?x-d.x:z-d.z)<.3;}
function isVoid(x,z){var r=L.g[tileOf(z)];return !!r&&r[tileOf(x)]===2;}
function blocked(x,z,r,o){
  if(L.hall&&o!==P&&!(o&&o.d&&o.d.fly)&&(isVoid(x-r,z-r)||isVoid(x+r,z-r)||isVoid(x-r,z+r)||isVoid(x+r,z+r)))return true;
  for(var i=0;i<L.blocks.length;i++){var b=L.blocks[i];if(Math.hypot(x-b.x,z-b.z)<b.r+r*.6)return true;}
  return isWall(x-r,z-r)||isWall(x+r,z-r)||isWall(x-r,z+r)||isWall(x+r,z+r);}
function moveBy(o,dx,dz,r){
  var n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.4));
  for(var i=0;i<n;i++){if(!blocked(o.x+dx/n,o.z,r,o))o.x+=dx/n;if(!blocked(o.x,o.z+dz/n,r,o))o.z+=dz/n;}
}
function sees(ax,az,bx,bz){var d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.28);for(var i=1;i<n;i++)if(isWall(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;return true;}

/* ---------- level ---------- */
var L=null,world=null;
var P={x:0,z:0,y:0,fuel:1,fall:0,safe:null,yaw:0,face:0,hp:1,sh:0,shT:0,cool:0,heat:{},spcd:0,spcdMax:1,inv:0,recoil:0,walk:0,dash:0,slam:0,aim:null,aimT:0,model:null};
var ents=[],shots=[],parts=[],puffs=[],segs=[],coinsFx=[];

function clearWorld(){
  if(world){scene.remove(world);world.traverse(function(o){
    if(o.isInstancedMesh){o.material.dispose();o.dispose&&o.dispose();}
    else if(o.userData.tex){o.material.map.dispose();o.material.dispose();}
    else if(o.userData.geoOwn)o.geometry.dispose();
    else if(o.userData.own){o.geometry.dispose();o.material.map&&o.material.map.dispose();o.material.dispose();}});}
  world=new THREE.Group();scene.add(world);ents=[];shots=[];parts=[];puffs=[];segs=[];coinsFx=[];
}
function baseLevel(type,W,HT,g,th){
  L={type:type,g:g,W:W,HT:HT,theme:th,blocks:[],labels:[],triggers:[],spots:[],chests:[],barrels:[],strikes:[],bots:[],doors:[],doorAt:{},killed:[],opened:[],boom:[],seen:new Array(W*HT).fill(type==='ship'?1:0),deco:{},done:false,clear:false,field:null,fieldT:0,boss:null,start:{x:mid(2),z:mid(2)}};
}
function buildLevel(){
  if(H.place==='station'&&H.dest)buildStation();else{H.place='ship';buildShip();}
  setupHero();
  if(!(P.hp>0))P.hp=maxHp();P.hp=Math.min(P.hp,maxHp());P.sh=maxSh();P.shT=0;P.heat={};
  P.y=0;P.fuel=1;P.fall=0;P.safe=null;P.face=P.yaw;P.cool=0;P.spcd=0;P.inv=2;P.recoil=0;P.dash=0;P.slam=0;P.aimT=0;P.faceT=0;
  document.body.classList.toggle('peace',H.place==='ship');document.body.classList.toggle('nojet',!H.jet);showGun();
}
function setupHero(){
  if(P.model)scene.remove(P.model.g);
  P.model=heroModel(H,H.gun);scene.add(P.model.g);
  if(vm)vmScene.remove(vm);
  vm=new THREE.Group();var w=gunModel(H.gun);bake(w,'gun-'+H.gun);vm.add(w);vm.userData.w=w;
  var hand=grp(0,0,0,vm),c=H.color;bone(hand,[.02,-.16,.12],[.14,-.42,.62],.085,.13,c);ball(.085,0x2c343f,.01,-.13,.1,hand);bone(hand,[-.03,-.12,-.26],[-.34,-.42,.4],.075,.12,c);ball(.08,0x2c343f,-.02,-.1,-.27,hand);bake(hand,'');
  vmScene.add(vm);
}
function starfield(cx,cz){
  var r=mulberry(77),pts=[];for(var s=0;s<900;s++){var a=r()*6.283,d=50+r()*110;pts.push(cx+Math.cos(a)*d,-70+r()*90,cz+Math.sin(a)*d);}
  for(s=0;s<400;s++)pts.push(cx+(r()-.5)*220,-60-r()*20,cz+(r()-.5)*220);
  var sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  var st=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.9,fog:false,map:glowTex,transparent:true,depthWrite:false}));st.userData.geoOwn=1;world.add(st);
}
/* deck (or ceiling, facing down) with the open hall left out */
function holed(g,W,HT,skip,down){
  var p=[],n=[],u=[],h=L.hall;
  for(var y=0;y<HT;y++)for(var x=0;x<W;x++){if(down?x>=h.x0&&x<=h.x1:g[y][x]===skip)continue;
    var a=[x*T,y*T],b=[x*T+T,y*T+T],q=[[a[0],a[1]],[a[0],b[1]],[b[0],b[1]],[a[0],a[1]],[b[0],b[1]],[b[0],a[1]]];if(down)q.reverse();
    q.forEach(function(v){p.push(v[0],0,v[1]);n.push(0,down?-1:1,0);u.push(v[0]/T/W,v[1]/T/HT);});}
  var b2=new THREE.BufferGeometry();b2.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b2.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));b2.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return b2;
}
/* the great hall: floating platforms with lit edges, and light shafts rising out of the dark */
function buildHall(m,th){
  var h=m.hall,g=grp(0,0,0,world),r=mulberry(H.dest.seed%7777),x,y,i;
  for(y=1;y<m.HT-1;y++)for(x=h.x0;x<=h.x1;x++)if(m.g[y][x]===0){box(T,.6,T,0x4a5668,mid(x),-.32,mid(y),g);box(T+.1,.12,T+.1,th.glow,mid(x),-.14,mid(y),g,true);}
  h.isl.forEach(function(s){var cx=mid(0)+s[0]*T,cz=mid(0)+s[1]*T;cone(2.6,3.4,0x343c48,cx,-2.3,cz,g,6).rotation.x=Math.PI;cyl(.9,.5,1,th.glow,cx,-3.8,cz,g,8,true);glow(th.glow,6,cx,-4.6,cz,world,.5);});
  for(i=0;i<7;i++){var px=(h.x0+1.5+r()*(h.x1-h.x0-2))*T,pz=(1+r()*(m.HT-2))*T,c2=cyl(.18,.18,60,th.glow,px,-34,pz,g,6,true);glow(th.glow,3,px,-4,pz,world,.35);}
  [0,m.HT*T].forEach(function(z){for(i=0;i<5;i++)box((h.x1-h.x0+1)*T,.5,.6,i%2?0x343c48:0x566274,(h.x0+h.x1+1)/2*T,-1.5-i*2.6,z,g);});
  bakeStatic(g);
}
function deckAndWalls(th,W,HT,g){
  var fl=new THREE.Mesh(L.hall?holed(g,W,HT,2,false):new THREE.PlaneGeometry(W*T,HT*T),new THREE.MeshPhongMaterial({map:floorTexture(th,W,HT),color:0xffffff,shininess:10,specular:0x14181c}));
  if(!L.hall){fl.rotation.x=-Math.PI/2;fl.position.set(W*T/2,0,HT*T/2);}fl.userData.own=1;world.add(fl);
  /* the ceiling only shows from below, so the view from above stays open */
  var ce=new THREE.Mesh(L.hall?holed(g,W,HT,0,true):new THREE.PlaneGeometry(W*T,HT*T),new THREE.MeshLambertMaterial({map:floorTexture({floor:shade(th.wall,.5),floor2:shade(th.wall,.42),glow:0xffffff},W,HT),color:0xffffff,emissive:0x141a22}));
  if(L.hall)ce.position.y=WH;else{ce.rotation.x=Math.PI/2;ce.position.set(W*T/2,WH,HT*T/2);}ce.userData.own=1;world.add(ce);
  var walls=[];for(var y=0;y<HT;y++)for(var x=0;x<W;x++)if(g[y][x]===1)walls.push([x,y]);
  var n=walls.length,mx=new THREE.Matrix4(),col=new THREE.Color(),r=mulberry(3),none=new THREE.Matrix4().makeScale(0,0,0);
  function inst(gm,m){var i=new THREE.InstancedMesh(gm,m,n);i.frustumCulled=false;world.add(i);return i;}
  var bg=geo('wall',function(){return new THREE.BoxGeometry(T,WH,T);}),cg=geo('cap2',function(){return new THREE.BoxGeometry(T,.24,T);});
  var body=inst(bg,new THREE.MeshPhongMaterial({color:0xffffff,map:panelTex(),shininess:30,specular:0x2a3038})),cap=inst(cg,new THREE.MeshPhongMaterial({color:0xffffff,shininess:20}));
  var strip=inst(geo('strip',function(){return new THREE.BoxGeometry(T+.05,.09,T+.05);}),new THREE.MeshBasicMaterial({color:th.glow}));
  var skirt=inst(geo('skirt',function(){return new THREE.BoxGeometry(T+.12,.26,T+.12);}),new THREE.MeshPhongMaterial({color:shade(th.wall,.4)}));
  /* see-through twins, empty until a wall gets between the camera and the hero */
  var ghost=inst(bg,new THREE.MeshPhongMaterial({color:0xffffff,map:panelTex(),transparent:true,opacity:.2,depthWrite:false})),ghostCap=inst(cg,new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.25,depthWrite:false}));
  L.wallSets=[[body,ghost,WH/2],[cap,ghostCap,WH+.12],[strip,null,2.72],[skirt,null,.13]];
  L.walls=walls.map(function(w,i){
    L.wallSets.forEach(function(s){mx.makeTranslation(mid(w[0]),s[2],mid(w[1]));s[0].setMatrixAt(i,mx);if(s[1])s[1].setMatrixAt(i,none);});
    col.setHex(r()<.5?th.wall:th.wall2);body.setColorAt(i,col);ghost.setColorAt(i,col);
    col.setHex(th.top).multiplyScalar(.85+r()*.2);cap.setColorAt(i,col);ghostCap.setColorAt(i,col);
    return {x:mid(w[0]),z:mid(w[1]),k:w[1]*W+w[0],see:false};});
}
/* things fixed to the walls */
function decorate(th,m){
  var r=mulberry(H.dest.seed%9999+7),glows=0,W=m.W;
  for(var y=0;y<m.HT;y++)for(var x=0;x<W;x++){
    if(m.g[y][x]!==1)continue;
    var faces=[[1,0],[-1,0],[0,1],[0,-1]].filter(function(d){return m.g[y+d[1]]&&m.g[y+d[1]][x+d[0]]===0;});
    var hull=x===0||y===0||x===W-1||y===m.HT-1;
    if(!faces.length||r()>(hull?.5:.36))continue;
    var f=faces[Math.floor(r()*faces.length)];if(x+f[0]===m.exit[0]&&y+f[1]===m.exit[1])continue;
    var g=grp(mid(x)+f[0]*(T/2+.05),0,mid(y)+f[1]*(T/2+.05),world),i;g.rotation.y=Math.atan2(f[0],f[1]);L.deco[y*W+x]=g;
    if(hull&&r()<.75){picture(2.5,1.35,spaceTex(),0,1.72,.03,g);box(2.75,.13,.14,0x343c48,0,2.45,.04,g);box(2.75,.13,.14,0x343c48,0,1,.04,g);[-1.3,0,1.3].forEach(function(o){box(.12,1.5,.14,0x343c48,o,1.72,.04,g);});}
    else if(r()<.24){box(1.5,1,.16,0x2c343f,0,1.7,.06,g);picture(1.36,.86,screenTex(Math.floor(r()*3)),0,1.7,.15,g);box(1.5,.12,.5,0x3c4654,0,.98,.24,g).rotation.x=.35;for(i=0;i<6;i++)box(.1,.04,.08,[0xff5040,0x60ff80,0xffd040][i%3],-.5+i*.2,1.06,.27,g,true);if(glows++<30)glow(0x40c0ff,1.8,0,1.6,.4,g,.25);}
    else if(th.deco==='pipes'||r()<.16){[-.9,-.55,.7].forEach(function(o,k){cyl(.13-k*.02,.13-k*.02,WH,[0xb06a30,0x6a7484,0x8a8f98][k],o,WH/2,.14,g);[.6,1.9].forEach(function(h){cyl(.18,.18,.12,0x343c48,o,h,.14,g);});});var vl=ring(.2,.04,0xe04030,.1,1.5,.18,g);box(.36,.03,.03,0xe04030,.1,1.5,.18,g);}
    else if(th.deco==='plants'){box(1.7,.4,.5,0xdce4ec,0,.24,.28,g);for(i=0;i<9;i++){var px=-.7+i*.175,h2=.5+r()*.9;bone(g,[px,.4,.28],[px+(r()-.5)*.4,.4+h2,.3+r()*.25],.035,.02,0x3a8a48);var lf=ball(.14,i%3?0x48b058:0x80d060,px+(r()-.5)*.35,.4+h2,.32,g);lf.scale.set(1,.5,.8);if(i%4===0)ball(.08,[0xff70a0,0xffc040,0xa070ff][i%3],px,.55+h2,.36,g,true);}}
    else if(th.deco==='ice'){for(i=0;i<5;i++){var s=cone(.13+r()*.1,.5+r()*.9,i%2?0xc8f0ff:0x90d8ff,(i-2)*.32,.3+r()*.2,.2,g,5,i===2);s.rotation.z=(i-2)*-.18;}box(.9,1.7,.3,0xdcecf6,.0,1.4,.05,g);box(.6,1.2,.06,0x60c0f0,0,1.45,.2,g,true);}
    else if(th.deco==='cores'){cyl(.42,.42,2.5,0x343c48,0,1.3,.2,g);for(i=0;i<5;i++)cyl(.45,.45,.16,i%2?0xff5060:0xffa040,0,.5+i*.42,.2,g,14,true);if(glows++<30)glow(0xff5060,2.6,0,1.4,.6,g,.35);}
    else if(th.deco==='slime'){for(i=0;i<5;i++){var a=(i-2)*.42;bone(g,[a,WH-.1,.05],[a+(r()-.5)*.3,1.3+r()*.9,.14],.16,.05,i%2?0x7a3a9a:0x9a4ab8);}for(i=0;i<3;i++){var e=ball(.24,0x5a2a78,(i-1)*.5,.25,.3,g);e.scale.y=1.3;ball(.1,0xb0ff60,(i-1)*.5,.42,.5,g,true);}if(glows++<30)glow(0xb0ff60,1.6,0,.5,.5,g,.3);}
    else{box(1,2.1,.24,0x5a6678,0,1.1,.1,g);box(.86,.9,.05,0x6a788c,0,1.6,.24,g);for(i=0;i<4;i++)box(.6,.05,.04,0x2c343f,0,.4+i*.14,.24,g);box(.12,.12,.04,th.glow,.3,2,.24,g,true);}
    bakeStatic(g);
  }
}
function makeDoor(d){
  var g=grp(mid(d.x),0,mid(d.y),world);if(d.ns)g.rotation.y=Math.PI/2;
  var f=grp(0,0,0,g);[-1,1].forEach(function(s){box(.35,WH,.7,0x343c48,s*1.83,WH/2,0,f);box(.06,2.4,.74,L.theme.glow,s*1.63,1.4,0,f,true);});box(T,.55,.7,0x343c48,0,WH-.27,0,f);box(1.2,.12,.74,0xffc040,0,WH-.3,0,f,true);bakeStatic(f);
  var l=grp(0,0,0,g),r=grp(0,0,0,g);[l,r].forEach(function(p,i){var s=i?1:-1;box(1.64,2.85,.2,0x7c8898,s*.82,1.43,0,p).material=gloss(0x7c8898);box(1.2,.7,.24,0x5a6678,s*.82,2,0,p);box(.12,2.85,.26,0xffb030,s*.1,1.43,0,p);box(1.2,.1,.24,0x343c48,s*.82,.8,0,p);bakeStatic(p);});
  var o={x:mid(d.x),z:mid(d.y),ns:d.ns,open:0,l:l,r:r};L.doors.push(o);L.doorAt[d.y*L.W+d.x]=o;
}
/* outside the hull: solar panels, engines, and the shuttle waiting at its dock */
function outside(m){
  var w=m.W*T,h=m.HT*T,g=grp(0,0,0,world),i;
  if(m.hall){var l1=m.hall.x0*T,r1=(m.hall.x1+1)*T;box(l1,3,h+.6,0x3c4654,l1/2,-1.75,h/2,g);box(w-r1,3,h+.6,0x3c4654,(w+r1)/2,-1.75,h/2,g);}
  else box(w+.6,3,h+.6,0x3c4654,w/2,-1.75,h/2,g);
  if(H.dest.k==='ship'){var n=cone(h*.52,14,0x6a7688,w+6.8,-1.4,h/2,g,4);n.rotation.set(0,0,-Math.PI/2);n.scale.set(.18,1,1);n.rotation.x=0;for(i=0;i<3;i++){var ez=h*(i+.5)/3;var e=cyl(2.2,1.6,4,0x4a5466,-2.2,-1.3,ez,g,14);e.rotation.z=Math.PI/2;glow(0x60c0ff,9,-5,-1.3,ez,world,.75);}}
  else [[-1,0],[1,0],[0,-1],[0,1]].forEach(function(d){var cx=w/2+d[0]*(w/2+7),cz=h/2+d[1]*(h/2+7);box(d[0]?12:.5,.4,d[1]?12:.5,0x8a96a8,w/2+d[0]*(w/2+5),-1.5,h/2+d[1]*(h/2+5),g);for(var k=-1;k<2;k+=2){box(d[0]?5:9,.15,d[1]?5:9,0x2848a0,cx+(d[1]?k*5.4:2*d[0]),-1.2,cz+(d[0]?k*5.4:2*d[1]),g);for(var q=-1;q<2;q++)box(d[0]?5:.12,.18,d[1]?5:.12,0x9ab0e0,cx+(d[1]?k*5.4+q*2.6:2*d[0]),-1.18,cz+(d[0]?k*5.4+q*2.6:2*d[1]),g);}});
  bakeStatic(g);
}
function buildStation(){
  var de=H.dest,th=THEMES[de.th],m=genStation(H.sector,de),run=H.run;
  clearWorld();mood.th=th;mood.fight=false;
  scene.background.setHex(0x03050c);scene.fog.color.setHex(th.fog);scene.fog.near=13;scene.fog.far=th.far;hemi.intensity=th.light+.12;sun.intensity=.42;lamp.intensity=.75;
  baseLevel('station',m.W,m.HT,m.g,th);L.m=m;L.name=de.n;L.hall=m.hall;
  if(run){L.killed=run.killed.slice();L.opened=run.opened.slice();L.boom=run.boom.slice();
    for(var i=0;i<run.seen.length;i++){var v=parseInt(run.seen[i],16)||0;for(var b=0;b<4;b++)if(i*4+b<L.seen.length)L.seen[i*4+b]=(v>>b)&1;}}
  starfield(m.W*T/2,m.HT*T/2);deckAndWalls(th,m.W,m.HT,m.g);decorate(th,m);m.doors.forEach(makeDoor);outside(m);if(m.hall)buildHall(m,th);
  /* dock at the far end */
  var ex=mid(m.exit[0]),ez=mid(m.exit[1]),dir=m.exit[0]===1?[-1,0]:m.exit[0]===m.W-2?[1,0]:m.exit[1]===1?[0,-1]:[0,1],dk=grp(ex,0,ez,world);dk.rotation.y=Math.atan2(-dir[0],-dir[1]);
  var fr=grp(0,0,-T/2+.1,dk);box(3,.35,.5,0x343c48,0,2.95,0,fr);[-1,1].forEach(function(s){box(.35,3,.5,0x343c48,s*1.4,1.5,0,fr);});box(2.5,2.7,.2,0x4a5668,0,1.4,-.05,fr);ring(.75,.12,0xb8c4d4,0,1.45,.1,fr);bakeStatic(fr);
  var led=box(2.2,.14,.1,0xff4040,0,2.6,-T/2+.3,dk,true),pad=ring(1.35,.08,0xff4040,0,.05,0,dk,true);pad.rotation.x=Math.PI/2;led.userData.keep=pad.userData.keep=1;
  var gl=glow(0xff4040,4,0,1.5,-T/2+.6,dk,.5);
  L.dock={x:ex,z:ez,led:led,pad:pad,gl:gl,on:false};
  var sh=shuttleModel(H.color,H.visor);sh.scale.setScalar(1.5);sh.position.set(ex+dir[0]*10,.6,ez+dir[1]*10);sh.rotation.y=Math.atan2(-dir[0],-dir[1]);world.add(bakeStatic(sh));
  var lb=label('Shuttle dock',ex+dir[0]*1.8,4.2,ez+dir[1]*1.8);lb.scale.set(4.4,.82,1);
  /* the airlock you came in by */
  var ap=grp(mid(1),0,mid(1),world);var ar=ring(1.2,.08,0x40d0ff,0,.05,0,ap,true);ar.rotation.x=Math.PI/2;glow(0x40d0ff,3,0,.4,0,ap,.35);label('Airlock',mid(1),4,0.4).scale.set(3.4,.64,1);
  L.spots.push({x:mid(1),z:mid(1),r:2,label:'🚀 Back to the shuttle',fn:function(){enter('ship');}});
  m.chests.forEach(function(c,i){
    var fine=c.gold||c.jet,g=chestModel(fine);g.position.set(mid(c.x),0,mid(c.y));g.rotation.y=(i*1.7)%6.28;var lid=g.userData.lid;bake(g,fine?'goldcrate':'crate');if(fine)g.scale.setScalar(1.25);world.add(g);
    var ch={i:i,gold:c.gold,jet:c.jet,x:mid(c.x),z:mid(c.y),g:g,lid:lid,open:L.opened.indexOf(i)>=0};if(ch.open)lid.rotation.x=1.7;else ch.gl=glow(0xffe27a,fine?3.6:1.8,0,1.1,0,g,.5);L.chests.push(ch);});
  m.barrels.forEach(function(c,i){if(L.boom.indexOf(i)>=0)return;var x=mid(c.x)+c.ox,z=mid(c.y)+c.oy,g=barrelModel();g.position.set(x,0,z);bake(g,'barrel');world.add(g);var bl={x:x,z:z,r:.45};L.blocks.push(bl);L.barrels.push({i:i,x:x,z:z,g:g,b:bl,hp:14});});
  m.mobs.forEach(function(s,i){if(L.killed.indexOf(i)<0)spawn(s.t,mid(s.x),mid(s.y),i);});
  if(run&&L.boss&&run.bh<1){L.boss.hp=L.boss.max*run.bh;L.boss.bar.visible=true;L.boss.bar.userData.fg.scale.x=1.22*run.bh;}
  if(run){P.x=run.x;P.z=run.z;P.yaw=run.yaw;P.hp=Math.min(run.hp,maxHp());}
  if(!run||blocked(P.x,P.z,.5,P)){P.x=L.start.x;P.z=L.start.z;P.yaw=-Math.PI*.75;P.hp=run?P.hp:maxHp();}
  checkClear(true);
}
function mobScale(){return 1.5+.38*(H.sector-1);}
/* green dudes grow from tiny to huge: about 25 seconds once they spot you, and only a little before that */
var GROW_T=25;
function growMob(e,dt){
  if(dt)e.big=e.aggro?Math.min(1,e.big+dt/GROW_T):e.big<.3?Math.min(.3,e.big+dt/300):e.big;
  var b=e.big,max=e.hp0*(1+2.4*b),s=.62+1.2*b;e.hp+=max-e.max;e.max=max;
  e.r=.45+.5*b;e.pow=1.2+1.5*b;e.quick=1-.28*b;e.md.h=e.h0*s;e.md.g.scale.setScalar(s);
  if(b>=1&&!e.full){e.full=true;if(Math.hypot(e.x-P.x,e.z-P.z)<16){SFX.roar();floatText(e.x,e.md.h+.4,e.z,'Full size!','#9dff60');}}
}
function spawn(t,x,z,i){
  var d=MOBS[t],md=mobModel(t),s=mobScale()*(H.dest.k==='distress'?1.12:1)*(d.boss?3.6:2);
  if(H.sector>FINAL&&d.boss)d=Object.assign({},d,{n:d.n.replace('The ','The Elder ')});
  md.g.position.set(x,0,z);world.add(md.g);var bar=glowBar();bar.position.y=md.h+.3;if(d.boss){bar.scale.setScalar(1.6);bar.userData.off=true;bar.children.forEach(function(q){q.visible=false;});}md.g.add(bar);
  var e={i:i,t:t,d:d,md:md,x:x,z:z,hx:x,hz:z,hp:d.hp*s,max:d.hp*s,px:x,pz:z,bar:bar,cool:1,wind:0,stun:0,hit:0,burn:0,burnD:0,chill:0,aggro:i<0,yaw:Math.random()*6.28,ph:Math.random()*6,r:d.r,brood:3,kids:0,pat:0,pow:d.boss?1.2:1.45};
  if(d.grow){e.hp0=e.max;e.h0=md.h;e.big=0;growMob(e,0);}
  ents.push(e);if(d.boss)L.boss=e;return e;
}
function glowBar(){
  var g=new THREE.Group();function sp(c){var k='bar'+c;return new THREE.Sprite(MATS[k]||(MATS[k]=new THREE.SpriteMaterial({color:c,depthTest:false,fog:false})));}
  var bg=sp(0x101828),fg=sp(0xff4a5a);bg.scale.set(1.3,.17,1);fg.scale.set(1.22,.11,1);bg.renderOrder=5;fg.renderOrder=6;g.add(bg);g.add(fg);g.userData.fg=fg;g.visible=false;return g;
}
function label(text,x,y,z){var s=textSprite(text);s.position.set(x,y,z);world.add(s);L.labels.push(s);return s;}
/* aliens still hiding in crates don't count */
function left(){var n=0;ents.forEach(function(e){if(e.t!=='mimic'||e.aggro)n++;});return n;}
function checkClear(quiet){
  if(L.clear||left())return;L.clear=true;var d=L.dock;[d.led,d.pad].forEach(function(o){o.material=mat(0x50ff90,true);});d.gl.material=glowMat(0x50ff90,.7);
  if(!quiet){SFX.level();toast(L.chests.some(function(c){return c.jet&&!c.open;})&&!H.jet?'All clear! There is still a golden crate on board. Find it before you leave.':'All clear! Your shuttle is waiting at the dock. Follow the arrow.');}
}
/* walls between the camera and the hero turn partly see-through */
var cutM=new THREE.Matrix4(),cutNone=new THREE.Matrix4().makeScale(0,0,0);
function cutWalls(f){
  var changed=false;
  L.walls.forEach(function(w,i){
    var dx=w.x-P.x,dz=w.z-P.z,along=f?dx*f.x+dz*f.z:0,side=f?Math.abs(dx*f.z-dz*f.x):0,see=along<-1&&along>-16&&side<10;
    if(w.see===see)return;
    w.see=see;changed=true;
    L.wallSets.forEach(function(set){cutM.makeTranslation(w.x,set[2],w.z);set[0].setMatrixAt(i,see?cutNone:cutM);if(set[1])set[1].setMatrixAt(i,see?cutM:cutNone);});
    if(L.deco[w.k])L.deco[w.k].visible=!see;
  });
  if(changed)L.wallSets.forEach(function(set){set[0].instanceMatrix.needsUpdate=true;if(set[1])set[1].instanceMatrix.needsUpdate=true;});
}

/* ---------- effects ---------- */
function burst(x,y,z,color,n,speed){
  for(var i=0;i<n&&parts.length<200;i++){
    var m=new THREE.Mesh(geo('bit',function(){return new THREE.BoxGeometry(.12,.12,.12);}),mat(color,true));m.position.set(x,y,z);world.add(m);
    parts.push({m:m,vx:(Math.random()-.5)*speed,vy:Math.random()*speed*.8+1,vz:(Math.random()-.5)*speed,t:.6+Math.random()*.5});}
}
/* soft glowing puff: flames, smoke rings, frost, engine wash */
function puff(x,y,z,vx,vy,vz,c,size,life,op){if(puffs.length>170)return;var s=glow(c,size,x,y,z,world,op||.6);puffs.push({s:s,vx:vx,vy:vy,vz:vz,t:life,life:life,size:size});}
/* a bright bar between two points that fades at once: beams and lightning */
var segM=new THREE.Vector3();
function seg(a,b,w,c,life,look){
  segM.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);var len=segM.length();if(len<.05)return;
  var m=new THREE.Mesh(geo('unit',function(){return new THREE.BoxGeometry(1,1,1);}),look||mat(c,true));if(look)m.renderOrder=look.userData.ro;m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.scale.set(w,len,w);m.quaternion.setFromUnitVectors(UP,segM.normalize());world.add(m);segs.push({m:m,t:life,w:w,life:life});
}
function bolt(a,b,w,c){var p=a,n=5;for(var i=1;i<=n;i++){var k=i/n,j=i<n?.45:0,q=[a[0]+(b[0]-a[0])*k+(Math.random()-.5)*j,a[1]+(b[1]-a[1])*k+(Math.random()-.5)*j,a[2]+(b[2]-a[2])*k+(Math.random()-.5)*j];seg(p,q,w,c,.11);seg(p,q,w*.4,0xffffff,.11);p=q;}}
function light(x,y,z,c,i){flash.color.setHex(c);flash.position.set(x,y,z);flash.intensity=i;}
function boom(x,z,r,c){
  for(var i=0;i<16;i++){var a=Math.random()*6.283,s=Math.random()*r*2.2;puff(x,1,z,Math.cos(a)*s,Math.random()*3,Math.sin(a)*s,i%3?c:0xffe080,1.4+Math.random()*1.4,.35+Math.random()*.3,.8);}
  puff(x,1.1,z,0,0,0,0xffffff,r*2.2,.2,.9);burst(x,1,z,c,16,r*2.2);light(x,2,z,c,3.2);shake=Math.max(shake,clamp(1.2-Math.hypot(x-P.x,z-P.z)/16,0,1)*.35);SFX.boom();
}
var shake=0;
function coinShower(x,z,n){for(var i=0;i<n;i++){var m=mesh(geo('chip',function(){return new THREE.OctahedronGeometry(.16);}),0x50f0d0,x,1,z,world,true);coinsFx.push({m:m,vx:(Math.random()-.5)*5,vy:4+Math.random()*3,vz:(Math.random()-.5)*5,t:0});}}

/* ---------- combat ---------- */
function nearest(range,cone){
  var best=null,bd=1e9;
  ents.forEach(function(e){if(e.t==='mimic'&&!e.aggro)return;var d=Math.hypot(e.x-P.x,e.z-P.z)-e.r*.6;if(d>range)return;var off=cone?Math.abs(angDiff(yawTo(e.x,e.z),P.yaw)):0;if(cone&&off>cone)return;
    var sc=d+off*8;if(sc<bd&&sees(P.x,P.z,e.x,e.z)){bd=sc;best=e;}});
  return best;
}
function yawTo(x,z){return Math.atan2(-(x-P.x),-(z-P.z));}
function angDiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
function hurtMob(e,dmg,push,soft){
  if(e.hp<=0||e.sucked)return;
  dmg*=.88+Math.random()*.24;e.hp-=dmg;e.hit=.12;if(!e.aggro){e.aggro=true;checkMimic(e);}
  e.sum=(e.sum||0)+dmg;if(e.sum>=e.max*.06||e.hp<=0||!soft){floatText(e.x+(Math.random()-.5)*.6,e.md.h+.2,e.z,Math.max(1,Math.round(e.sum)),'#fff');e.sum=0;}
  if(!soft){burst(e.x,1,e.z,e.d.col,3,4);SFX.hit();}
  if(push&&!e.d.boss&&!e.d.still){var d=Math.hypot(e.x-P.x,e.z-P.z)||1;moveBy(e,(e.x-P.x)/d*push,(e.z-P.z)/d*push,.5);}
  e.bar.visible=true;e.bar.userData.fg.scale.x=1.22*Math.max(0,e.hp/e.max);
  if(e.hp<=0)defeat(e);
  else if(e.d.boss&&!L.holeTold&&e.hp<=e.max*HOLE_AT&&ownsGun(byId(GUNS,'hole'),H)){L.holeTold=true;SFX.level();toast(e.d.n+' is weak enough for the Black Hole Gun!');}
}
function checkMimic(e){if(e.t==='mimic'){toast('That crate has legs!');SFX.roar();}}
function defeat(e){
  if(e.i>=0)L.killed.push(e.i);else if(e.mum)e.mum.kids--;
  H.kills++;H.seen[e.t]=(H.seen[e.t]||0)+1;world.remove(e.md.g);ents.splice(ents.indexOf(e),1);
  SFX.poof();burst(e.x,1.2,e.z,e.d.col,e.d.boss?60:16,e.d.boss?10:6);burst(e.x,1,e.z,0xb0ff60,8,5);
  var k=KINDS[H.dest.k],grown=1+1.5*(e.big||0),got=addCoins(e.d.coin*grown*(1+.22*(H.sector-1))*k.pay*(.8+Math.random()*.4));
  coinShower(e.x,e.z,e.d.boss?14:e.i<0?1:3);floatText(e.x,1.4,e.z,'+'+got,'#60f0d8');SFX.coin();
  if(e.t==='gloop'&&!e.sucked)for(var q=-1;q<2;q+=2){var w=spawn('mini',e.x,e.z,-1);moveBy(w,q*.7,.3*q,.4);}
  if(e.d.boss){boom(e.x,e.z,5,e.d.shot);L.boss=null;H.meds=Math.min(99,H.meds+2);toast(e.d.n+' is defeated! Two med kits recovered.');SFX.roar();}
  else if(Math.random()<.035&&e.i>=0){H.meds=Math.min(99,H.meds+1);toast('Found a med kit.');}
  gainXp(e.d.xp*grown*(1+.17*(H.sector-1)));checkClear();save();
}
function gunHeat(){var g=byId(GUNS,H.gun);return P.heat[g.id]||(P.heat[g.id]={v:0,lock:false});}
/* where shots appear to leave from: the muzzle, beside the hero */
function muzzle(dir){var m=muzzle0(dir);m[1]+=P.y;return m;}
function muzzle0(dir){var f=SAVE.opt.view==='first',s=f?.26:.24,d=f?.9:1.15;return [P.x-Math.sin(dir)*d+Math.cos(dir)*s,f?1.42:1.2,P.z-Math.cos(dir)*d-Math.sin(dir)*s];}
var aimed=null;
function aimDir(range){
  var first=SAVE.opt.view==='first',tg=nearest(range,first?.75:0),dir=tg?yawTo(tg.x,tg.z):(first?P.yaw:P.face);
  aimed=tg;P.face=dir;P.faceT=.4;if(tg&&first){P.aim=dir;P.aimT=.2;}return {dir:dir,tg:tg};
}
function attack(){
  if(P.cool>0||!L||L.type!=='station')return;
  var g=byId(GUNS,H.gun),ht=gunHeat();
  if(g.kind==='hole'){P.cool=g.cool;fireHole(g);return;}
  if(ht.lock){P.cool=.25;SFX.dry();return;}
  var a=aimDir(g.range+1.5),dir=a.dir,dmg=gunPow(g),mz=muzzle(dir),i;
  P.cool=g.cool;P.recoil=1;ht.v+=g.heat;if(ht.v>=1){ht.v=1;ht.lock=true;SFX.over();floatText(P.x,2.6,P.z,'Too hot!','#ff9050');}
  light(mz[0],1.6,mz[2],g.col,g.cool<.15?1.1:1.8);
  if(g.kind==='bolt'){SFX[g.id==='ak'?'rat':g.id==='scatter'?'blast':g.id==='plasma'?'plasma':'zap']();
    for(i=0;i<g.n2;i++)shoot(g,dir+(g.n2>1?(i/(g.n2-1)-.5)*g.spread*2:(Math.random()-.5)*g.spread*2),dmg,mz);}
  else if(g.kind==='rocket'){SFX.launch();shoot(g,dir,dmg,mz);}
  else if(g.kind==='flame'||g.kind==='frost'){
    var fr=g.kind==='frost';fr?SFX.frost():SFX.flame();
    for(i=0;i<3;i++){var d2=dir+(Math.random()-.5)*.42,v=g.range*(1.5+Math.random()*.5);puff(mz[0],mz[1],mz[2],-Math.sin(d2)*v,(Math.random()-.3)*1.2,-Math.cos(d2)*v,fr?(i?0x90e8ff:0xffffff):[0xffe070,0xff8a20,0xff4a10][i],.7+Math.random()*.6,.42+Math.random()*.14,.55);}
    coneHit(dir,g.range,.38,function(e){hurtMob(e,dmg,0,true);if(e.hp<=0)return;
      if(fr){e.chill+=(e.d.boss?.035:.085);if(e.chill>=1){e.chill=0;e.stun=e.d.boss?1:2.8;e.wind=0;floatText(e.x,e.md.h,e.z,'Frozen!','#a0ecff');burst(e.x,1,e.z,0xa0ecff,14,4);}}
      else{e.burn=3;e.burnD=dmg*1.6;}});}
  else if(g.kind==='beam'){SFX.beam();var len=reach(dir,g.range),ex=P.x-Math.sin(dir)*len,ez=P.z-Math.cos(dir)*len;
    seg(mz,[ex,1.15,ez],.15,g.col,.1);seg(mz,[ex,1.15,ez],.06,0xffffff,.1);puff(ex,1.15,ez,0,1,0,g.col,1.2,.18,.8);
    lineHit(dir,len,function(e){hurtMob(e,dmg,0,true);if(Math.random()<.3)burst(e.x,1.1,e.z,g.col,2,4);});}
  else if(g.kind==='arc'){ /* a tiny spark marks the spot; the sky does the rest */
    SFX.arc();var tg=a.tg,l2=reach(dir,7)-.4,tx=tg?tg.x:P.x-Math.sin(dir)*l2,tz=tg?tg.z:P.z-Math.cos(dir)*l2;
    bolt(mz,[tx,1.1+(tg&&tg.y||0),tz],.035,g.col);callStrike(tx,tz,tg,dmg,g.col);}
}
/* a portal opens over the target, then a huge bolt drops out of it */
var STRIKE_AT=.24,STRIKE_END=.6;
function callStrike(x,z,e,dmg,col){
  var tx=tileOf(x),open=L.hall&&tx>=L.hall.x0&&tx<=L.hall.x1,h=SAVE.opt.view==='first'?(open?5.4:3.2):3.9;
  var g=grp(x,h,z,world),sp=grp(0,0,0,g);
  [[1.5,.1,col],[1.22,.07,0xffffff],[.95,.06,0x7040ff]].forEach(function(q){ring(q[0],q[1],q[2],0,0,0,sp,true).rotation.x=Math.PI/2;});
  for(var i=0;i<9;i++){var a=i/9*6.283,s=spike(sp,[Math.cos(a)*1.5,0,Math.sin(a)*1.5],[Math.cos(a+.5)*2.1,0,Math.sin(a+.5)*2.1],.09,col);s.material=mat(col,true);}
  var disc=cyl(1.45,1.45,.03,0x1a0a48,0,.05,0,g,24,true);glow(0x6a50ff,5.5,0,0,0,g,.6);g.scale.setScalar(.01);
  L.strikes.push({g:g,sp:sp,x:x,z:z,h:h,e:e,dmg:dmg,col:col,t:0,hit:false,fl:0});
}
/* the big bolt: wide violet haze, blue sheath, white-hot core drawn over both */
function boltLook(c,op,ro){var k='bl'+ro;if(!MATS[k]){MATS[k]=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false,fog:false});MATS[k].userData.ro=ro;}return MATS[k];}
function hugeBolt(s){
  var H1=boltLook(0x5a28ff,.3,2),H2=boltLook(0x2f6bff,.6,3),H3=boltLook(0xffffff,1,4);
  var y=s.y||0,p=[s.x+(Math.random()-.5)*.6,s.h,s.z+(Math.random()-.5)*.6],n=6,i,q,k;
  for(i=1;i<=n;i++){k=i/n;var j=i<n?1.5:0;q=[s.x+(Math.random()-.5)*j,s.h+(y+.1-s.h)*k,s.z+(Math.random()-.5)*j];
    seg(p,q,1.25,0,.11,H1);seg(p,q,.66,0,.11,H2);seg(p,q,.27,0,.13,H3);
    if(i<n&&Math.random()<.75){var a=Math.random()*6.283,r=1+Math.random()*1.4,m=[q[0]+Math.cos(a)*r*.5,q[1]-.5,q[2]+Math.sin(a)*r*.5];seg(q,m,.3,0,.1,H2);seg(q,m,.12,0,.1,H3);seg(m,[q[0]+Math.cos(a+.4)*r,Math.max(.1,q[1]-1.3),q[2]+Math.sin(a+.4)*r],.1,0,.1,H3);}
    p=q;}
}
function updateStrikes(dt){
  for(var i=L.strikes.length-1;i>=0;i--){var s=L.strikes[i];s.t+=dt;
    if(!s.hit&&s.e&&s.e.hp>0){s.x=s.e.x;s.z=s.e.z;s.y=s.e.y||0;s.g.position.set(s.x,s.h,s.z);}
    var k=s.t<STRIKE_AT?s.t/STRIKE_AT:s.t>STRIKE_END?Math.max(.01,1-(s.t-STRIKE_END)/.25):1;s.g.scale.setScalar(Math.max(.01,k));s.sp.rotation.y+=dt*9;
    if(s.t>=STRIKE_AT&&s.t<STRIKE_END){s.fl-=dt;if(s.fl<=0){s.fl=.06;hugeBolt(s);light(s.x,2.4,s.z,0x5078ff,2.1);}}
    if(!s.hit&&s.t>=STRIKE_AT){s.hit=true;strikeHit(s);}
    if(s.t>STRIKE_END+.25){world.remove(s.g);L.strikes.splice(i,1);}
  }
}
function strikeHit(s){
  SFX.thunder();shake=Math.max(shake,.38*clamp(1.3-Math.hypot(s.x-P.x,s.z-P.z)/18,.2,1));
  puff(s.x,(s.y||0)+.6,s.z,0,0,0,0x6a8cff,4.5,.3,.7);burst(s.x,(s.y||0)+.5,s.z,s.col,18,8);
  for(var i=0;i<14;i++){var a=i/14*6.283;puff(s.x,.4,s.z,Math.cos(a)*9,.3,Math.sin(a)*9,s.col,1.2,.32,.7);}
  var near=[];
  ents.slice().forEach(function(e){if(e===s.e||e.t==='mimic'&&!e.aggro)return;var d=Math.hypot(e.x-s.x,e.z-s.z)-e.r;if(d<5.5&&sees(s.x,s.z,e.x,e.z))near.push([d,e]);});
  if(s.e&&s.e.hp>0){if(!s.e.d.boss)s.e.stun=Math.max(s.e.stun,.5);hurtMob(s.e,s.dmg,.6);}
  /* the ground strike catches anything close, then arcs jump on from there */
  near.sort(function(p,q){return p[0]-q[0];}).slice(0,5).forEach(function(q){var e=q[1];if(e.hp<=0)return;bolt([s.x,1,s.z],[e.x,1.1+(e.y||0),e.z],.13,0x4f86ff);hurtMob(e,s.dmg*(q[0]<2.2?.6:.35),.4);});
  L.barrels.slice().forEach(function(b){if(Math.hypot(b.x-s.x,b.z-s.z)<2.6)hitBarrel(b,99);});
}
/* ---------- black hole: bosses only, once a quarter of their health is gone ---------- */
function holeReady(){return !!(L.boss&&!L.hole&&L.boss.hp<=L.boss.max*HOLE_AT&&ownsGun(byId(GUNS,'hole'),H));}
function fireHole(g){
  var b=L.boss;if(L.hole)return;
  if(!b){SFX.dry();toast('The Black Hole Gun is saved for big bosses. There is one every third sector.');return;}
  if(b.hp>b.max*HOLE_AT){SFX.dry();toast(b.d.n+' is still too strong. Shoot its health bar down to the purple mark first.');return;}
  if(Math.hypot(b.x-P.x,b.z-P.z)>g.range||!sees(P.x,P.z,b.x,b.z)){SFX.dry();toast('Get '+b.d.n+' in sight first.');return;}
  var dir=yawTo(b.x,b.z);P.face=dir;P.faceT=.8;if(SAVE.opt.view==='first'){P.aim=dir;P.aimT=.4;}
  P.recoil=1.6;shake=.2;SFX.plasma();SFX.hole();
  /* open it beside the boss, clear of the walls, so you see it dragged in */
  var x=b.x,z=b.z;for(var i=0;i<8;i++){var a=dir+Math.PI/2+i*.785,tx=b.x-Math.sin(a)*2.8,tz=b.z-Math.cos(a)*2.8;if(sees(b.x,b.z,tx,tz)&&!isWall(tx-1,tz-1)&&!isWall(tx+1,tz+1)&&!isWall(tx-1,tz+1)&&!isWall(tx+1,tz-1)){x=tx;z=tz;break;}}
  var m=muzzle(dir),s=holeModel();s.g.position.set(m[0],m[1],m[2]);s.g.scale.setScalar(.12);world.add(s.g);
  L.hole={m:s,x:x,z:z,y:2,from:m,t:0,caught:[],size:0};
}
function holeTex(){return canvasTex('holedisc',function(c,r){
  c.clearRect(0,0,256,256);c.translate(128,128);
  for(var i=0;i<420;i++){var d=44+Math.pow(r(),1.5)*82,a=r()*6.283,k=1-(d-44)/84;c.strokeStyle='rgba('+(k>.6?'255,245,225':k>.3?'255,170,80':'180,80,255')+','+(.12+k*.5)+')';c.lineWidth=1+r()*2.5;c.beginPath();c.arc(0,0,d,a,a+.4+r()*1.4);c.stroke();}
  c.setTransform(1,0,0,1,0,0);});}
function holeModel(){
  var g=new THREE.Group();function mt(k,o){return MATS[k]||(MATS[k]=new THREE.MeshBasicMaterial(o));}
  glow(0x8030ff,9,0,0,0,g,.55);
  var tilt=grp(0,0,0,g);tilt.rotation.x=-1.15;
  var disc=new THREE.Mesh(geo('hdisc',function(){return new THREE.PlaneGeometry(7.4,7.4);}),mt('hdisc',{map:holeTex(),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false}));disc.renderOrder=3;tilt.add(disc);
  var d2=new THREE.Mesh(disc.geometry,disc.material);d2.scale.setScalar(.8);d2.position.z=.06;d2.renderOrder=3;tilt.add(d2);
  var core=new THREE.Mesh(geo('hcore',function(){return new THREE.SphereGeometry(1.12,28,20);}),mt('hcore',{color:0x000000,fog:false}));g.add(core);
  var rim=new THREE.Mesh(geo('hrim',function(){return new THREE.TorusGeometry(1.17,.055,8,48);}),mt('hrim',{color:0xfff0d8,fog:false}));g.add(rim);
  return {g:g,disc:disc,d2:d2,rim:rim};
}
var HOLE_FLY=.55,HOLE_OPEN=.5,HOLE_PULL=3.2;
function updateHole(dt){
  var h=L.hole;if(!h)return;h.t+=dt;P.inv=Math.max(P.inv,.3);
  var m=h.m,g=m.g;m.disc.rotation.z-=dt*7;m.d2.rotation.z-=dt*11;m.rim.lookAt(camera.position);
  if(h.t<HOLE_FLY){var k=h.t/HOLE_FLY;g.position.set(h.from[0]+(h.x-h.from[0])*k,h.from[1]+(h.y-h.from[1])*k+Math.sin(k*3.14)*.5,h.from[2]+(h.z-h.from[2])*k);g.scale.setScalar(.12+k*.1);puff(g.position.x,g.position.y,g.position.z,0,0,0,0xa040ff,1.2,.3,.7);return;}
  var t=h.t-HOLE_FLY,end=t-HOLE_OPEN-HOLE_PULL,sz=t<HOLE_OPEN?.22+.78*t/HOLE_OPEN:end>0?Math.max(.01,1-end/.3):1+Math.sin(t*9)*.03;
  g.position.set(h.x,h.y,h.z);g.scale.setScalar(sz);shake=Math.max(shake,.09);
  if(!h.open){h.open=true;ents.forEach(function(e){if(e.t==='mimic'&&!e.aggro)return;var d=Math.hypot(e.x-h.x,e.z-h.z);if(e===L.boss||d<10&&sees(h.x,h.z,e.x,e.z)){e.sucked=true;e.wind=0;h.caught.push({e:e,r:Math.max(.6,d),a:Math.atan2(e.z-h.z,e.x-h.x),y:e.y||0,s:e.md.g.scale.x,t:0,at:e.d.boss?HOLE_PULL:.8+d*.17});}});}
  /* everything loose spirals down */
  for(var i=0;i<2;i++){var pa=Math.random()*6.283,pr=2.5+Math.random()*3.5;if(end<0)puff(h.x+Math.cos(pa)*pr,h.y+(Math.random()-.5)*3,h.z+Math.sin(pa)*pr,-Math.cos(pa)*pr*2-Math.sin(pa)*4,0,-Math.sin(pa)*pr*2+Math.cos(pa)*4,Math.random()<.5?0xff9a40:0xa050ff,.7,.42,.7);}
  for(i=shots.length-1;i>=0;i--){var q=shots[i];if(!q.mine&&Math.hypot(q.x-h.x,q.z-h.z)<9){world.remove(q.g);shots.splice(i,1);}}
  if(t>HOLE_OPEN*.5)h.caught.slice().forEach(function(c){
    c.t+=dt;var k=Math.min(1,c.t/c.at),pull=k*k;if(!c.yelled&&c.t>(c.e.d.boss?c.at-1.75:.1+c.r*.05)){c.yelled=true;SFX.scream(c.e.d.boss);}
    var r=c.r*(1-pull),o=c.e.md.g,f=Math.max(.02,1-Math.pow(k,3));
    var a=c.a+pull*(c.e.d.boss?9:6),sh=c.e.d.boss&&k<.45?Math.sin(c.t*38)*.07:0;
    c.e.x=h.x+Math.cos(a)*r+sh;c.e.z=h.z+Math.sin(a)*r;var y=c.y+(h.y-c.y)*pull-c.e.md.h*.5*pull*f;
    o.visible=true;o.position.set(c.e.x,y,c.e.z);o.scale.set(c.s*f,c.s*f*(1+pull*.9),c.s*f);o.rotation.z=pull*4;o.rotation.y+=dt*(1+pull*16);
    c.e.ph+=dt*4;c.e.md.arms.forEach(function(q2,n){if(q2.el)q2.sh.rotation.x=2.4+Math.sin(c.t*17+n*2)*.6;});
    if(k>=1){h.caught.splice(h.caught.indexOf(c),1);SFX.gulp();light(h.x,2,h.z,0xb060ff,2.4);floatText(h.x,3.6,h.z,c.e.d.boss?'SWALLOWED!':'Gulp!','#d8a0ff');if(ents.indexOf(c.e)>=0){c.e.hp=0;defeat(c.e);}}
  });
  if(end>.3){world.remove(g);L.hole=null;for(i=0;i<26;i++){var b=i/26*6.283;puff(h.x,1.6,h.z,Math.cos(b)*13,0,Math.sin(b)*13,i%2?0xffb060:0xa050ff,1.5,.45,.8);}light(h.x,2.5,h.z,0xffffff,3);shake=.45;SFX.boom();
    if(H.gun==='hole'){var back=P.lastGun&&ownsGun(byId(GUNS,P.lastGun),H)?P.lastGun:'pistol';pickGun(back);}}
}
function reach(dir,max){for(var d=.4;d<max;d+=.3)if(isWall(P.x-Math.sin(dir)*d,P.z-Math.cos(dir)*d))return d;return max;}
function coneHit(dir,range,half,fn){
  ents.slice().forEach(function(e){var d=Math.hypot(e.x-P.x,e.z-P.z);if(d-e.r<range&&Math.abs(angDiff(yawTo(e.x,e.z),dir))<half+e.r/Math.max(1,d)&&sees(P.x,P.z,e.x,e.z))fn(e);});
  L.barrels.slice().forEach(function(b){var d=Math.hypot(b.x-P.x,b.z-P.z);if(d<range&&Math.abs(angDiff(yawTo(b.x,b.z),dir))<half&&sees(P.x,P.z,b.x,b.z))hitBarrel(b,3);});
}
function lineHit(dir,len,fn){var sx=-Math.sin(dir),sz=-Math.cos(dir);function off(o,r){var dx=o.x-P.x,dz=o.z-P.z,al=dx*sx+dz*sz;return al>-.3&&al<len+r&&Math.abs(dx*sz-dz*sx)<r+.25;}
  ents.slice().forEach(function(e){if(off(e,e.r))fn(e);});L.barrels.slice().forEach(function(b){if(off(b,.45))hitBarrel(b,3);});}
function shoot(g,dir,dmg,mz){
  var m=new THREE.Group(),r=g.kind==='rocket';
  if(r){tube(.1,.5,0xdce4ec,0,0,0,m);cone(.1,.2,0xe04030,0,0,-.34,m,8).rotation.x=-Math.PI/2;glow(0xffa030,1.1,0,0,.35,m,.9);}
  else if(g.home){for(var i=0;i<2;i++){var b=box(.36,.1,.1,0xfff0a0,0,0,0,m,true);b.rotation.y=i*1.57;}glow(g.col,1.1,0,0,0,m,.8);}
  else if(g.big){ball(g.big,0xe8ffe8,0,0,0,m,true);glow(g.col,2.4,0,0,0,m,.85);}
  else{box(.075,.075,.75,0xffffff,0,0,0,m,true);box(.13,.13,.9,g.col,0,0,.06,m,true);glow(g.col,.9,0,0,-.2,m,.6);}
  m.rotation.y=dir;m.position.set(mz[0],mz[1],mz[2]);world.add(m);
  /* flies along the centre line; the picture starts at the muzzle and drifts in */
  shots.push({g:m,x:P.x,z:P.z,ox:mz[0]-P.x+Math.sin(dir)*.9,oz:mz[2]-P.z+Math.cos(dir)*.9,y:mz[1],ty:aimed&&aimed.hp>0&&aimed.d.fly?1.3+(aimed.y||0):1.15,age:0,dir:dir,v:g.v,life:g.range/g.v+.08,dmg:dmg,mine:true,pierce:g.pierce,hits:[],rocket:r,home:g.home,rad:g.big?.3:0,col:g.col});
}
function explode(x,z,r,dmg,col,byHero){
  boom(x,z,r,col);
  ents.slice().forEach(function(e){var d=Math.hypot(e.x-x,e.z-z)-e.r;if(d<r&&(d<1||sees(x,z,e.x,e.z)))hurtMob(e,dmg*(1-.45*Math.max(0,d)/r),.8);});
  L.barrels.slice().forEach(function(b){if(Math.hypot(b.x-x,b.z-z)<r)setTimeout(function(){hitBarrel(b,99);},140);});
  if(!byHero&&Math.hypot(P.x-x,P.z-z)<r*.65)hurtHero(8,'An exploding fuel barrel');
}
function hitBarrel(b,n){if(!L||L.barrels.indexOf(b)<0)return;b.hp-=n;if(b.hp>0)return;L.barrels.splice(L.barrels.indexOf(b),1);L.blocks.splice(L.blocks.indexOf(b.b),1);L.boom.push(b.i);world.remove(b.g);explode(b.x,b.z,4.2,70*(1+.25*(H.sector-1)),0xff8a20,false);}
function around(r,fn){ents.slice().forEach(function(e){if(Math.hypot(e.x-P.x,e.z-P.z)-e.r*.6<r&&(e.t!=='mimic'||e.aggro)&&sees(P.x,P.z,e.x,e.z))fn(e);});}
function ringBurst(r,color){for(var i=0;i<24;i++){var a=i/24*6.283;puff(P.x,.7,P.z,Math.cos(a)*r*2.3,.4,Math.sin(a)*r*2.3,color,1.3,.42,.7);}light(P.x,2,P.z,color,2.6);}
function special(){
  if(P.spcd>0||!L||L.type!=='station')return;
  var C=byId(SUITS,H.suit),dmg=power()*15,a=aimDir(13),dir=a.dir,tg=a.tg;
  P.spcd=P.spcdMax=C.spcd;SFX.special();
  if(H.suit==='trooper'){var d=tg?Math.hypot(tg.x-P.x,tg.z-P.z):reach(dir,8),mz=muzzle(dir),gm=new THREE.Group();ball(.17,0x3c4a38,0,0,0,gm);ring(.17,.04,0xff5030,0,0,0,gm,true);world.add(gm);
    shots.push({g:gm,x:P.x,z:P.z,lob:1,tx:P.x-Math.sin(dir)*d,tz:P.z-Math.cos(dir)*d,sx:mz[0],sz:mz[2],age:0,life:.5,dmg:dmg*4.2,mine:true});}
  else if(H.suit==='scout'){var hit=[];P.inv=Math.max(P.inv,.9);P.dash=.35;for(var s=0;s<14;s++){moveBy(P,-Math.sin(dir)*.7,-Math.cos(dir)*.7,.55);puff(P.x,.9,P.z,0,.6,0,s%2?0xff8a20:0x60d0ff,1.4,.3+s*.02,.7);around(2,function(e){if(hit.indexOf(e)<0){hit.push(e);hurtMob(e,dmg*2.4);e.burn=3;e.burnD=dmg*.5;}});}}
  else if(H.suit==='heavy'){P.slam=.4;shake=.4;ringBurst(5.5,0xffb040);SFX.boom();around(6,function(e){e.stun=Math.max(e.stun,e.d.boss?.6:1.4);e.wind=0;hurtMob(e,dmg*2.5,2.4);});}
  else if(H.suit==='engineer'){var x=P.x-Math.sin(dir)*1.4,z=P.z-Math.cos(dir)*1.4;if(blocked(x,z,.4)){x=P.x;z=P.z;}var g=turretModel();g.position.set(x,0,z);world.add(g);L.bots.push({x:x,z:z,g:g,t:13,cool:.4});burst(x,.8,z,0x60d0ff,12,4);}
  else{var h=Math.round(maxHp()*.35);P.hp=Math.min(maxHp(),P.hp+h);P.sh=maxSh();floatText(P.x,2.6,P.z,'+'+h,'#7dffb0');SFX.heal();ringBurst(5.5,0x60ffa0);around(6,function(e){hurtMob(e,dmg*1.7,1);});}
}
function turretModel(){var g=new THREE.Group();[0,1,2].forEach(function(i){var a=i*2.09;bone(g,[0,.55,0],[Math.cos(a)*.5,.02,Math.sin(a)*.5],.06,.05,0x5a6678);});cyl(.2,.26,.2,0x343c48,0,.62,0,g);var h=grp(0,.92,0,g);box(.5,.36,.5,H.color,0,0,0,h).material=gloss(H.color);ball(.09,H.visor,0,.05,-.25,h,true);[-.2,.2].forEach(function(s){tube(.05,.5,0x343c48,s,-.06,-.42,h);});box(.03,.3,.03,0xc8d0dc,.18,.32,.15,h);ball(.05,0xff5040,.18,.5,.15,h,true);g.userData.head=h;bake(g,'');return g;}
function drink(){
  if(!L)return;
  if(H.meds<1){toast('No med kits left. Buy more in the shuttle med bay.');return;}
  if(P.hp>=maxHp()){toast('You are already at full health.');return;}
  H.meds--;P.hp=Math.min(maxHp(),P.hp+maxHp()*.6);SFX.heal();burst(P.x,1.4,P.z,0x7dffb0,16,4);
}
function hurtHero(d,from){
  if(P.inv>0||P.fall>0||L.done||P.hp<=0)return;
  d=Math.max(1,Math.round(d*1.75*(1+.17*(H.sector-1))*(1-.07*H.arm)));P.inv=.6;P.shT=4.5;
  var s=Math.min(P.sh,d);P.sh-=s;d-=s;
  if(s>0){SFX.shield();puff(P.x,1.2,P.z,0,0,0,0x40b0ff,3,.25,.6);floatText(P.x,2.5,P.z,'-'+Math.round(s),'#70c8ff');}
  if(d<=0)return;
  P.hp-=d;SFX.hurt();shake=Math.max(shake,.15);floatText(P.x,2.3,P.z,'-'+Math.round(d),'#ff8a9a');document.body.classList.remove('ouch');void document.body.offsetWidth;document.body.classList.add('ouch');
  if(P.hp<=0){P.hp=0;panelNap(from);}
}
function openChest(c){
  c.open=true;L.opened.push(c.i);c.lid.rotation.x=1.7;if(c.gl)c.gl.visible=false;SFX.chest();burst(c.x,1.2,c.z,0x50f0d0,18,5);coinShower(c.x,c.z,7);
  if(c.jet&&!H.jet){H.jet=true;setupHero();document.body.classList.remove('nojet');pendingJet=true;SFX.level();coinShower(c.x,c.z,12);save();return;}
  var got=addCoins((18+Math.random()*18)*(c.gold?3.5:1)*(1+.28*(H.sector-1))*KINDS[H.dest.k].pay),msg=(c.gold?'Golden crate: ':'Supply crate: ')+got+' credits';
  if(Math.random()<.25){H.meds=Math.min(99,H.meds+1);msg+=' and a med kit';}
  var mine=GUNS.filter(function(g){return ownsGun(g,H)&&g.id!=='hole'&&(H.up[g.id]||0)<10;});
  if((c.gold||Math.random()<.22)&&mine.length){var g=byId(GUNS,H.gun);if(mine.indexOf(g)<0)g=pick(mine);H.up[g.id]=(H.up[g.id]||0)+1;msg+='. Power chip! '+g.n+' is now stronger';}
  toast(msg);save();
}
