/* ---------- your shuttle: the safe place between missions ---------- */
var SHIPTH={n:'Your shuttle',wall:0xa8b4c4,wall2:0x9caabc,top:0x3a4658,floor:0x566274,floor2:0x4c586a,fog:0x101828,far:60,glow:0x40d0ff};
function buildShip(){
  clearWorld();mood.th=HUB;mood.fight=false;
  scene.background.setHex(0x03050c);scene.fog.color.setHex(0x101828);scene.fog.near=30;scene.fog.far=80;hemi.intensity=.8;sun.intensity=.45;lamp.intensity=.5;
  var W=7,HT=6,g=[],x,y;for(y=0;y<HT;y++){g.push([]);for(x=0;x<W;x++)g[y].push(x===0||y===0||x===W-1||y===HT-1?1:0);}
  baseLevel('ship',W,HT,g,SHIPTH);L.name='Your shuttle';starfield(W*T/2,HT*T/2);deckAndWalls(SHIPTH,W,HT,g);
  var hull=grp(0,0,0,world),w=W*T,h=HT*T;box(w+1,2.6,h+1,0xc8d2de,w/2,-1.6,h/2,hull);
  [-1,1].forEach(function(s){var wx=w/2+s*(w/2+4);box(9,.4,9,H.color,wx,-1,h*.62,hull);var e=cyl(1.4,1.7,9,0x5a6474,w/2+s*(w/2+8),-.8,h*.62,hull,14);e.rotation.x=Math.PI/2;glow(0x60c0ff,8,w/2+s*(w/2+8),-.8,h*.62+6,world,.8);});
  var nose=cone(8,11,0xc8d2de,w/2,-1.4,-5.5,hull,4);nose.rotation.set(-Math.PI/2,Math.PI/4,0);nose.scale.set(1.3,1,.18);bakeStatic(hull);
  function spot(px,pz,r,t,fn){L.spots.push({x:px,z:pz,r:r,label:t,fn:fn});}
  function lab(t,px,py,pz){label(t,px,py,pz).scale.set(3.9,.73,1);}
  /* cockpit: the big window, two seats and the star map */
  var c=mid(3),f=grp(c,0,T+.06,world);picture(9,1.9,spaceTex(),0,1.95,0,f);box(9.3,.18,.3,0x343c48,0,2.95,.05,f);box(9.3,.18,.3,0x343c48,0,.95,.05,f);[-4.6,-1.5,1.5,4.6].forEach(function(o){box(.16,2.1,.3,0x343c48,o,1.95,.05,f);});
  box(8,.8,.9,0x4a5668,0,.42,.6,f);for(var i=0;i<20;i++)box(.18,.05,.1,[0xff5040,0x60ff80,0xffd040,0x40d0ff][i%4],-3.6+i*.38,.85,.5+(i%2)*.25,f,true);
  [-1,1].forEach(function(s){box(1.1,.25,1.1,0x343c48,s*2.6,.55,2.4,f);box(1.1,1.2,.25,H.color,s*2.6,1.1,2.9,f);block2(c+s*2.6,T+2.5,.8);});bakeStatic(f);
  var tb=grp(c,0,mid(2)+.6,world);cyl(1.25,1,.8,0x4a5668,0,.4,0,tb,16);cyl(1.2,1.2,.06,0x103048,0,.83,0,tb,16);ring(1.22,.06,0x40e0ff,0,.85,0,tb,true).rotation.x=Math.PI/2;bakeStatic(tb);
  var holo=grp(0,1.75,0,tb);orb(.42,0x3f88c8,0,0,0,holo).material=new THREE.MeshBasicMaterial({color:0x40a0ff,wireframe:true});holo.children[0].userData.keep=1;[.75,1].forEach(function(r,k){var q=ring(r,.018,k?0xffb040:0x40e0ff,0,0,0,holo,true);q.rotation.set(1.3,k*.5,0);ball(.08,k?0xffb040:0x60ffa0,r,0,0,q,true);});glow(0x40c0ff,3.4,0,0,0,holo,.5);L.holo=holo;
  block2(c,mid(2)+.6,1.2);lab('Star map',c,3.3,mid(2)+.6);spot(c,mid(2)+.6,3.1,'🗺️ Choose where to fly',function(){panelNav();});
  for(var a=1;a<6;a++){block2(a*T+1,T+.7,1);block2(a*T+3,T+.7,1);}
  /* weapon bench */
  var b=grp(T+1,0,mid(2)+1,world);b.rotation.y=Math.PI/2;box(4.6,.16,1.4,0x707c8e,0,1,0,b);[-2,2].forEach(function(s){box(.3,1,1.2,0x343c48,s,.5,0,b);});box(4.6,1.7,.14,0x343c48,0,2,-.8,b);bakeStatic(b);
  GUNS.forEach(function(q,k){if(!ownsGun(q,H))return;var m=gunModel(q.id);bake(m,'gun-'+q.id);m.position.set(-1.6+(k%4)*1.08,2.55-Math.floor(k/4)*.5,-.66);m.rotation.y=Math.PI/2;m.scale.setScalar(.72);b.add(m);});
  var on=gunModel(H.gun);bake(on,'gun-'+H.gun);on.position.set(0,1.2,.1);on.rotation.y=1.9;on.scale.setScalar(1.3);b.add(on);glow(0xffc060,2.5,0,1.4,.2,b,.3);
  [-1.4,0,1.4].forEach(function(o){block2(T+1,mid(2)+1+o,.9);});lab('Weapon bench',T+1.3,3.9,mid(2)+1);spot(T+1.6,mid(2)+1,3.2,'🔧 Upgrade weapons',function(){panelBench();});
  /* suit locker */
  var k=grp(w-T-.7,0,mid(2)+1,world);k.rotation.y=-Math.PI/2;[-1.25,0,1.25].forEach(function(o,i){box(1.15,2.8,.9,i===1?0x24303e:0x5a6a80,o,1.4,0,k);box(.9,.06,.1,0x40e0ff,o,2.6,.46,k,true);});bakeStatic(k);
  var suit=heroModel(H,H.gun);suit.hold.visible=false;suit.g.position.set(0,.05,.45);suit.g.rotation.y=Math.PI;k.add(suit.g);[-1.3,0,1.3].forEach(function(o){block2(w-T-.9,mid(2)+1+o,.95);});
  lab('Suit locker',w-T-1.2,3.9,mid(2)+1);spot(w-T-1.6,mid(2)+1,3.2,'🧑‍🚀 Suit locker',function(){panelLocker();});
  /* med bay */
  var md=grp(w-T-1.5,0,mid(4)-.2,world);box(3.4,.6,1.6,0xdce6f0,0,.3,0,md);box(3.2,.2,1.4,0x60c0a0,0,.7,0,md);box(.7,.2,1.1,0xffffff,-1.1,.88,0,md);box(.12,2,.12,0x8a96a8,1.9,1,-.6,md);box(.5,.16,.06,0xff4050,0,1.9,-.9,md,true);box(.16,.5,.06,0xff4050,0,1.9,-.9,md,true);bakeStatic(md);block2(w-T-2.5,mid(4)-.2,1);block2(w-T-.7,mid(4)-.2,1);
  lab('Med bay',w-T-1.5,3.3,mid(4)-.2);spot(w-T-1.8,mid(4)-.4,3.1,'💚 Med bay',function(){P.hp=maxHp();P.sh=maxSh();SFX.heal();panelMed();});
  /* trophies: one claw for each kind of boss beaten */
  var tr=grp(T+1.4,0,mid(4)+.4,world);box(3.6,.9,1.1,0x4a5668,0,.45,0,tr);['queen','titan','kraken','overmind'].forEach(function(q,i){var tx=-1.3+i*.87;cyl(.3,.34,.1,0xc8a040,tx,.95,0,tr,10);if(H.seen[q]){bone(tr,[tx,1,0],[tx+.06,1.3,0],.13,.1,MOBS[q].col);spike(tr,[tx+.06,1.3,0],[tx-.16,1.75,-.05],.1,shade(MOBS[q].col,1.5));glow(MOBS[q].shot,1.2,tx,1.4,0,tr,.4);}});bakeStatic(tr);block2(T+.6,mid(4)+.4,.9);block2(T+2.2,mid(4)+.4,.9);
  lab('Alien log',T+1.4,2.9,mid(4)+.4);spot(T+1.6,mid(4)+.2,3,'👾 Alien log',function(){panelLog();});
  P.x=c;P.z=mid(4);P.yaw=0;
}
function block2(x,z,r){L.blocks.push({x:x,z:z,r:r});}

/* ---------- the flight to the next station ---------- */
var fly=null;
function makeFly(d,col,vis){
  var sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(window.innerWidth<window.innerHeight?80:55,window.innerWidth/window.innerHeight,.1,900),th=THEMES[d.th],r=mulberry(d.seed%99999),i;
  sc.background=new THREE.Color(0x03050f);sc.add(new THREE.HemisphereLight(0xc8d8ff,0x281c40,.7));var s=new THREE.DirectionalLight(0xfff0dd,.9);s.position.set(6,6,4);sc.add(s);
  var ship=shuttleModel(col,vis);bakeStatic(ship);sc.add(ship);
  var tgt=targetModel(d.k,th.glow);tgt.scale.setScalar(d.k==='ship'?2.2:2);tgt.position.set(5,1,-330);if(d.k==='ship')tgt.rotation.y=2.3;bakeStatic(tgt);sc.add(tgt);
  var pl=new THREE.Mesh(new THREE.SphereGeometry(60,32,20),new THREE.MeshPhongMaterial({color:new THREE.Color().setHSL(r(),.45,.42),shininess:8}));pl.position.set(-110,-45,-420);sc.add(pl);
  var rg=new THREE.Mesh(new THREE.RingGeometry(78,112,48),new THREE.MeshBasicMaterial({color:0xe8d0a0,transparent:true,opacity:.35,side:THREE.DoubleSide}));rg.position.copy(pl.position);rg.rotation.set(1.9,.3,0);sc.add(rg);
  var pts=[];for(i=0;i<900;i++){var a=r()*6.283,q=130+r()*320;pts.push(Math.cos(a)*q,Math.sin(a)*q,-r()*800+60);}
  var sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));sc.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.8,map:glowTex,transparent:true,depthWrite:false})));
  var streaks=[];for(i=0;i<70;i++){var m=box(.05,.05,5,i%4?0xa0c8ff:0xffffff,(r()-.5)*50,(r()-.5)*34,-r()*160+20,sc,true);if(Math.hypot(m.position.x,m.position.y)<5)m.position.y+=9;streaks.push(m);}
  return {sc:sc,cam:cam,ship:ship,tgt:tgt,streaks:streaks,t:0,dur:7};
}
function startFlight(){
  var d=H.dest;fly=makeFly(d,H.color,H.visor);releaseInput();mood.th=FLY;SFX.launch();
  $('#fly').hidden=false;$('#flyn').textContent=d.n;$('#flys').textContent=KINDS[d.k].n+', sector '+H.sector;document.body.classList.add('flying');
}
/* the shuttle cruising behind the title */
var cruise=null;
function stepTitle(dt){
  if(!cruise){cruise=makeFly({k:'station',th:0,seed:7},COLORS[1],VISORS[0]);cruise.tgt.position.set(-26,9,-95);}
  var f=cruise,w=window.innerWidth,h=window.innerHeight;f.t+=dt;f.cam.aspect=w/h;f.cam.fov=w<h?80:55;f.cam.updateProjectionMatrix();
  f.ship.position.set(Math.sin(f.t*.5)*.8+(w>h?6.5:0),Math.sin(f.t*.8)*.4+(w>h?-1.2:-5),0);f.ship.rotation.z=Math.cos(f.t*.5)*-.2;f.tgt.rotation.y+=dt*.08;
  f.streaks.forEach(function(s){s.position.z+=70*dt;s.scale.z=.7;if(s.position.z>25)s.position.z-=190;});
  f.cam.position.set(Math.sin(f.t*.13)*2,3,14);f.cam.lookAt(0,0,-8);renderer.clear();renderer.render(f.sc,f.cam);
}
function stepFlight(dt){
  var f=fly;f.t+=dt;var k=clamp(f.t/f.dur,0,1),e=k*k*(3-2*k),sp=Math.sin(Math.min(1,k*1.15)*Math.PI)*170+20;
  f.ship.position.set(Math.sin(f.t*.9)*.7+e*3,Math.sin(f.t*1.3)*.35,0);f.ship.rotation.z=Math.cos(f.t*.9)*-.16;f.ship.rotation.x=Math.sin(f.t*1.3)*.04;
  f.tgt.position.z=-330+e*285;f.tgt.rotation.y+=dt*.08;
  f.streaks.forEach(function(s){s.position.z+=sp*dt;s.scale.z=.3+sp/90;if(s.position.z>25)s.position.z-=190;});
  var a=.9-e*.75;f.cam.position.set(Math.sin(a)*10,3+e*1.6,Math.cos(a)*10+1);f.cam.lookAt(e*2.4,.4,-3-e*7);
  renderer.clear();renderer.render(f.sc,f.cam);
  if(k>=1)endFlight();
}
function endFlight(){if(!fly)return;fly.sc.traverse(function(o){if(o.userData.geoOwn||o.isPoints)o.geometry.dispose();});fly=null;$('#fly').hidden=true;document.body.classList.remove('flying');H.place='station';P.hp=maxHp();buildLevel();save();updateHud();SFX.door();arrive();}
