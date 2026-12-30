/* ---------- low-poly models built from primitives ---------- */
var MATS={},GEOS={};
/* glow=true: unlit. Everything else is slightly shiny, for metal, visors and wet alien skin */
function mat(c,glow){var k=c+(glow?'g':'');return MATS[k]||(MATS[k]=glow?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshPhongMaterial({color:c,flatShading:true,shininess:34,specular:0x3a4048}));}
function gloss(c){var k=c+'s';return MATS[k]||(MATS[k]=new THREE.MeshPhongMaterial({color:c,shininess:70,specular:0x8a94a4}));}
function geo(k,fn){return GEOS[k]||(GEOS[k]=fn());}
function mesh(g,c,x,y,z,parent,glow){var m=new THREE.Mesh(g,mat(c,glow));m.position.set(x||0,y||0,z||0);if(parent)parent.add(m);return m;}
function ball(r,c,x,y,z,p,glow){return mesh(geo('s'+r,function(){return new THREE.SphereGeometry(r,10,8);}),c,x,y,z,p,glow);}
function orb(r,c,x,y,z,p){var m=new THREE.Mesh(geo('o'+r,function(){return new THREE.SphereGeometry(r,20,14);}),gloss(c));m.position.set(x,y,z);p.add(m);return m;}
function box(w,h,d,c,x,y,z,p,glow){return mesh(geo('b'+w+','+h+','+d,function(){return new THREE.BoxGeometry(w,h,d);}),c,x,y,z,p,glow);}
function cyl(a,b,h,c,x,y,z,p,n,glow){n=n||12;return mesh(geo('c'+a+','+b+','+h+','+n,function(){return new THREE.CylinderGeometry(a,b,h,n);}),c,x,y,z,p,glow);}
function cone(r,h,c,x,y,z,p,n,glow){n=n||10;return mesh(geo('k'+r+','+h+','+n,function(){return new THREE.ConeGeometry(r,h,n);}),c,x,y,z,p,glow);}
function ring(r,t,c,x,y,z,p,glow){return mesh(geo('t'+r+','+t,function(){return new THREE.TorusGeometry(r,t,6,22);}),c,x,y,z,p,glow);}
/* a tube lying along z, for gun barrels */
function tube(r,len,c,x,y,z,p,glow){var m=cyl(r,r,len,c,x,y,z,p,10,glow);m.rotation.x=Math.PI/2;return m;}
function grp(x,y,z,p){var g=new THREE.Group();g.position.set(x||0,y||0,z||0);if(p)p.add(g);return g;}
function shade(c,f){var col=new THREE.Color(c);col.multiplyScalar(f);col.r=Math.min(1,col.r);col.g=Math.min(1,col.g);col.b=Math.min(1,col.b);return col.getHex();}

var glowTex=(function(){var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
/* sprite materials are shared by colour and strength, so rapid fire costs nothing */
function glowMat(c,op){var k='glow'+c+','+op;return MATS[k]||(MATS[k]=new THREE.SpriteMaterial({map:glowTex,color:c,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));}
function glow(c,s,x,y,z,p,op){var sp=new THREE.Sprite(glowMat(c,op||.8));sp.scale.set(s,s,1);sp.position.set(x||0,y||0,z||0);if(p)p.add(sp);return sp;}

function canvasTex(key,draw){return geo('tex'+key,function(){var c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'),mulberry(key.length*31+7));var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;});}
function grime(x,r,n){for(var i=0;i<n;i++){var v=r()<.6?0:255;x.fillStyle='rgba('+v+','+v+','+v+','+(r()*.07)+')';x.fillRect(r()*256,r()*256,1+r()*7,1+r()*3);}}
function plate(x,px,py,w,h,v){
  x.fillStyle='rgb('+v+','+v+','+v+')';x.fillRect(px+2,py+2,w-4,h-4);
  x.fillStyle='rgba(255,255,255,.35)';x.fillRect(px+2,py+2,w-4,2);x.fillRect(px+2,py+2,2,h-4);
  x.fillStyle='rgba(0,0,0,.4)';x.fillRect(px+2,py+h-4,w-4,2);x.fillRect(px+w-4,py+2,2,h-4);
  x.fillStyle='rgba(0,0,0,.45)';[[8,8],[w-10,8],[8,h-10],[w-10,h-10]].forEach(function(q){x.beginPath();x.arc(px+q[0],py+q[1],2.2,0,7);x.fill();});
}
/* wall panels: a tall plate each side of a ribbed column, with a vent low down */
function panelTex(){return canvasTex('panel',function(x,r){
  x.fillStyle='#20242a';x.fillRect(0,0,256,256);
  plate(x,0,0,100,150,212);plate(x,156,0,100,150,204);plate(x,0,150,100,106,186);plate(x,156,150,100,106,192);
  plate(x,100,0,56,256,160);for(var i=0;i<11;i++){x.fillStyle=i%2?'rgba(0,0,0,.35)':'rgba(255,255,255,.2)';x.fillRect(112,14+i*21,32,9);}
  for(var j=0;j<5;j++){x.fillStyle='rgba(0,0,0,.6)';x.fillRect(18,176+j*13,64,6);}
  x.fillStyle='rgba(0,0,0,.25)';x.fillRect(172,20,68,60);x.fillStyle='rgba(255,255,255,.2)';x.fillRect(176,24,60,4);
  grime(x,r,700);});}
function floorTexture(th,W,HT){
  var c=document.createElement('canvas'),s=256;c.width=c.height=s;var x=c.getContext('2d'),r=mulberry(5);
  x.fillStyle='#10141a';x.fillRect(0,0,s,s);
  for(var j=0;j<2;j++)for(var i=0;i<2;i++){var px=i*128,py=j*128;x.fillStyle=hexs((i+j)%2?th.floor:th.floor2);x.fillRect(px+3,py+3,122,122);
    x.fillStyle='rgba(255,255,255,.12)';x.fillRect(px+3,py+3,122,3);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(px+3,py+122,122,3);
    if((i+j)%2){for(var k=0;k<7;k++){x.fillStyle='rgba(0,0,0,.28)';x.fillRect(px+22,py+24+k*12,84,5);}}
    else{x.strokeStyle='rgba(255,255,255,.09)';x.lineWidth=3;x.strokeRect(px+22,py+22,84,84);}}
  x.fillStyle=hexs(th.glow);x.globalAlpha=.5;[[4,4],[244,4],[4,244],[244,244]].forEach(function(q){x.fillRect(q[0],q[1],8,8);});x.globalAlpha=1;
  grime(x,r,500);
  var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(W,HT);t.anisotropy=4;return t;
}
/* the view out of a porthole */
function spaceTex(){return canvasTex('space!',function(x,r){
  var g=x.createLinearGradient(0,0,256,256);g.addColorStop(0,'#060a1c');g.addColorStop(.6,'#1a1440');g.addColorStop(1,'#0a2038');x.fillStyle=g;x.fillRect(0,0,256,256);
  for(var i=0;i<130;i++){x.fillStyle='rgba(255,255,255,'+(.3+r()*.7)+')';var s=r()<.12?3:1.5;x.fillRect(r()*256,r()*256,s,s);}
  var p=x.createRadialGradient(165,95,5,185,115,62);p.addColorStop(0,'#ffc890');p.addColorStop(.6,'#c86048');p.addColorStop(1,'#3a1830');x.fillStyle=p;x.beginPath();x.arc(185,115,54,0,7);x.fill();
  x.strokeStyle='rgba(255,220,170,.7)';x.lineWidth=5;x.beginPath();x.ellipse(185,115,88,17,-.35,0,7);x.stroke();});}
function texBox(w,h,d,c,x,y,z,p,tex){var k='tm'+c+tex.uuid;var m=new THREE.Mesh(geo('b'+w+','+h+','+d,function(){return new THREE.BoxGeometry(w,h,d);}),MATS[k]||(MATS[k]=new THREE.MeshPhongMaterial({color:c,map:tex,shininess:30,specular:0x2a3038})));m.position.set(x,y,z);p.add(m);return m;}
function screenTex(i){return canvasTex('screen'+['','a','bb'][i],function(x,r){
  x.fillStyle='#04141c';x.fillRect(0,0,256,256);var col=['#40e0ff','#60ff90','#ffb040'][i];x.strokeStyle=x.fillStyle=col;x.lineWidth=4;
  if(i===0){x.beginPath();for(var k=0;k<=16;k++)x.lineTo(k*16,130+Math.sin(k*1.3)*50*r());x.stroke();for(k=0;k<6;k++)x.fillRect(20,20+k*10,40+r()*120,4);}
  else if(i===1){for(k=0;k<9;k++){var h=30+r()*150;x.fillRect(18+k*25,236-h,16,h);}}
  else{x.beginPath();x.arc(128,128,86,0,7);x.moveTo(128,42);x.lineTo(128,214);x.moveTo(42,128);x.lineTo(214,128);x.stroke();for(k=0;k<7;k++){x.beginPath();x.arc(60+r()*136,60+r()*136,7,0,7);x.fill();}}
  x.fillStyle='rgba(0,0,0,.25)';for(k=0;k<64;k++)x.fillRect(0,k*4,256,1.5);});}
function picture(w,h,tex,x,y,z,p){var k='pic'+tex.uuid,m=new THREE.Mesh(geo('q'+w+','+h,function(){return new THREE.PlaneGeometry(w,h);}),MATS[k]||(MATS[k]=new THREE.MeshBasicMaterial({map:tex})));m.position.set(x,y,z);p.add(m);return m;}

/* ---------- weapons: held level, barrel towards -z. tip = muzzle distance ---------- */
function gunModel(id){
  var g=new THREE.Group(),dk=0x2a3038,md=0x566070,lt=0xb8c2d0,q=byId(GUNS,id),c=q.col,tip=.6;
  function grip(z){box(.07,.2,.1,0x1a1e24,0,-.13,z,g).rotation.x=.25;}
  function o(m){m.material=gloss(m.material.color.getHex());return m;}
  if(id==='pistol'){o(box(.1,.13,.4,lt,0,0,-.05,g));tube(.045,.24,dk,0,.01,-.34,g);box(.11,.03,.26,c,0,.045,-.05,g,true);ball(.045,c,0,.01,-.46,g,true);grip(.08);tip=.5;}
  else if(id==='ak'){o(box(.11,.15,.52,md,0,0,.02,g));tube(.035,.5,dk,0,.03,-.46,g);tube(.026,.38,lt,0,.09,-.38,g);o(box(.12,.11,.26,0xb0642c,0,-.01,-.34,g));
    [0,1,2].forEach(function(i){box(.07,.13,.12,dk,0,-.13-i*.09,-.12-i*.04,g).rotation.x=-.2-i*.18;});
    o(box(.07,.13,.34,0xb0642c,0,-.04,.42,g));box(.03,.1,.03,dk,0,.12,-.66,g);box(.12,.025,.3,c,0,.085,.02,g,true);grip(.16);tip=.75;}
  else if(id==='scatter'){o(box(.2,.17,.45,md,0,0,.05,g));[-.055,.055].forEach(function(s){tube(.052,.42,dk,s,.03,-.36,g);var r=ring(.055,.014,c,s,.03,-.57,g,true);});o(box(.17,.1,.2,0xd87030,0,-.06,-.32,g));o(box(.08,.13,.28,0xd87030,0,-.04,.38,g));grip(.14);tip=.6;}
  else if(id==='flame'){o(box(.14,.17,.42,0xc84a28,0,0,.05,g));tube(.05,.46,dk,0,.03,-.36,g);tube(.085,.12,md,0,.03,-.58,g);[-.13,.13].forEach(function(s){var t=o(cyl(.075,.075,.36,0xe8a030,s,-.03,.12,g));t.rotation.x=Math.PI/2;});ball(.045,0x60a0ff,0,-.06,-.63,g,true);tube(.018,.4,lt,0,-.06,-.42,g);grip(.18);tip=.66;}
  else if(id==='beam'){o(box(.13,.15,.5,lt,0,0,.05,g));[0,1,2,3].forEach(function(i){ring(.075,.02,c,0,.02,-.26-i*.11,g,true);});tube(.04,.52,dk,0,.02,-.42,g);cone(.07,.14,c,0,.02,-.72,g,8,true).rotation.x=-Math.PI/2;o(box(.05,.09,.22,dk,0,.13,.05,g));grip(.16);tip=.8;}
  else if(id==='freeze'){o(box(.14,.16,.42,0xdcecf6,0,0,.05,g));orb(.11,0x70c8f0,0,.13,.06,g);tube(.045,.4,lt,0,.02,-.34,g);[0,1,2].forEach(function(i){var a=i*2.09;var s=spike(g,[Math.cos(a)*.05,.02+Math.sin(a)*.05,-.48],[Math.cos(a)*.13,.02+Math.sin(a)*.13,-.68],.035,c);s.material=mat(c,true);});grip(.16);tip=.66;}
  else if(id==='rocket'){var t=o(tube(.13,1.05,0x5a7048,0,.08,-.08,g));ring(.13,.03,c,0,.08,-.6,g,true);ring(.14,.03,dk,0,.08,.42,g);cone(.09,.2,0xe04030,0,.08,-.62,g,8).rotation.x=-Math.PI/2;box(.05,.14,.16,dk,-.14,.2,-.1,g);grip(.05);tip=.7;}
  else if(id==='arc'){o(box(.13,.16,.46,0x3a3458,0,0,.05,g));[-.1,.1].forEach(function(s){var b=box(.035,.06,.5,lt,s,.03,-.4,g);b.rotation.y=s*.6;ball(.04,c,s*1.3,.03,-.66,g,true);});for(var i=0;i<4;i++)ring(.06,.016,c,0,.03,-.2-i*.08,g,true);grip(.16);tip=.7;}
  else if(id==='plasma'){o(box(.22,.22,.5,md,0,0,.08,g));orb(.13,c,0,.06,-.04,g).material=mat(c,true);tube(.12,.34,dk,0,.02,-.36,g);ring(.12,.035,c,0,.02,-.54,g,true);[-.14,.14].forEach(function(s){o(box(.05,.12,.6,lt,s,.02,-.14,g));});grip(.18);tip=.6;}
  else if(id==='hole'){o(box(.24,.22,.46,0x2a2438,0,0,.12,g));var bh=ball(.15,0x000000,0,.05,-.34,g,true);[0,1,2].forEach(function(i){var a=i*2.09+.5,b=box(.05,.05,.62,0x6a5a90,Math.cos(a)*.2,.05+Math.sin(a)*.2,-.3,g);o(b);});ring(.2,.03,c,0,.05,-.6,g,true);ring(.2,.03,c,0,.05,-.1,g,true);var ar=ring(.2,.018,0xffb050,0,.05,-.34,g,true);ar.rotation.x=1.2;glow(c,.9,0,.05,-.34,g,.55);[-.15,.15].forEach(function(s){box(.03,.05,.36,c,s,.06,.12,g,true);});grip(.18);tip=.65;}
  else{o(box(.17,.18,.5,0xf0c850,0,0,.06,g));tube(.09,.4,0xfff0c0,0,.03,-.36,g);for(var k=0;k<5;k++){var a2=k/5*6.283+1.57;var sp=spike(g,[Math.cos(a2)*.08,.03+Math.sin(a2)*.08,-.5],[Math.cos(a2)*.26,.03+Math.sin(a2)*.26,-.42],.06,0xfff0a0);sp.material=mat(0xfff0a0,true);}glow(c,.7,0,.03,-.56,g,.6);grip(.18);tip=.65;}
  g.userData.tip=tip;return g;
}

/* ---------- the hero's space suit; faces -z ---------- */
function helmModel(id,c,v){
  var g=new THREE.Group(),dk=shade(c,.45);
  function visor(w,h,y,col){var m=new THREE.Mesh(geo('visor'+w+h,function(){return new THREE.SphereGeometry(.355,20,10,Math.PI*1.5-w,w*2,Math.PI/2-h,h*2);}),MATS['v'+col]||(MATS['v'+col]=new THREE.MeshPhongMaterial({color:shade(col,.75),emissive:shade(col,.35),shininess:120,specular:0xffffff})));m.position.y=y;g.add(m);return m;}
  if(id==='bubble'){
    var k='dome';var d=new THREE.Mesh(geo('dome',function(){return new THREE.SphereGeometry(.42,22,16);}),MATS[k]||(MATS[k]=new THREE.MeshPhongMaterial({color:0xbfe8ff,transparent:true,opacity:.26,shininess:120,specular:0xffffff,depthWrite:false})));
    ball(.23,0xf0c09a,0,-.02,0,g);ball(.245,0x5a3420,0,.06,.05,g);[-1,1].forEach(function(s){ball(.035,0x141820,s*.085,0,-.215,g);});box(.09,.02,.03,0x8a4038,0,-.1,-.21,g);d.renderOrder=2;g.add(d);
    var cr=ring(.34,.05,c,0,-.27,0,g);cr.rotation.x=Math.PI/2;return g;
  }
  orb(.345,c,0,0,0,g);visor(id==='slit'?1.25:1.12,id==='slit'?.17:.52,id==='slit'?.05:-.01,v);
  [-1,1].forEach(function(s){var e=cyl(.1,.1,.08,dk,s*.34,-.02,0,g);e.rotation.z=Math.PI/2;var l=cyl(.045,.045,.1,v,s*.36,-.02,0,g,8,true);l.rotation.z=Math.PI/2;});
  if(id==='slit'){box(.1,.09,.56,dk,0,.33,.02,g);box(.3,.12,.12,dk,0,-.24,-.27,g);[-.08,0,.08].forEach(function(x){box(.03,.09,.02,0x10141a,x,-.24,-.335,g);});}
  if(id==='std'){box(.09,.06,.5,dk,0,.325,.05,g);}
  if(id==='ant'){[-1,1].forEach(function(s){bone(g,[s*.3,.1,.08],[s*.38,.62,.14],.016,.01,0xd0d8e4);ball(.045,s<0?0xff5040:0x60ff80,s*.38,.64,.14,g,true);});var di=cone(.14,.09,0xd0d8e4,0,.42,.1,g,12);di.rotation.x=2.6;}
  if(id==='fin'){var f=mesh(geo('fin',function(){var b=new THREE.ConeGeometry(.24,.5,4);return b;}),dk,0,.42,.12,g);f.scale.x=.18;f.rotation.x=.45;for(var i=-3;i<4;i++)cone(.03,.07,0xffffff,i*.055,-.17,-.33+Math.abs(i)*.014,g,4).rotation.x=Math.PI;}
  if(id==='horn')[-1,1].forEach(function(s){bone(g,[s*.24,.2,0],[s*.46,.38,-.04],.075,.055,0xe8dcc0);spike(g,[s*.46,.38,-.04],[s*.46,.72,-.18],.055,0xe8dcc0);});
  if(id==='gold'){cyl(.33,.31,.1,0xf0c040,0,.2,0,g,14);for(var j=0;j<7;j++){var a=j/7*6.283-1.57;cone(.06,.26,0xf0c040,Math.cos(a)*.3,.36,Math.sin(a)*.3,g,5);ball(.03,0xff60ff,Math.cos(a)*.3,.5,Math.sin(a)*.3,g,true);}glow(0xffd860,1.3,0,.3,0,g,.4);}
  return g;
}
function packModel(id,c,v){
  var g=new THREE.Group(),dk=0x343c48;g.userData.jets=[];
  if(id==='cape'){var cp=box(.8,1.05,.05,0xc02838,0,-.28,.12,g);cp.rotation.x=-.16;box(.5,.1,.1,0xe8b840,0,.25,.04,g);return g;}
  var m=box(.46,.56,.2,dk,0,0,.06,g);m.material=gloss(dk);
  if(id==='reactor'){var r=ring(.17,.05,0xc8d0dc,0,.03,.19,g);ball(.13,v,0,.03,.17,g,true);glow(v,1.1,0,.03,.3,g,.7);[-1,1].forEach(function(s){for(var i=0;i<4;i++)box(.1,.04,.16,0xc8d0dc,s*.27,-.18+i*.11,.06,g);});}
  else [-1,1].forEach(function(s){var t=cyl(.115,.115,.5,c,s*.18,.04,.2,g,14);t.material=gloss(c);orb(.115,c,s*.18,.29,.2,g);cyl(.06,.11,.13,0x1c2028,s*.18,-.27,.2,g);});
  if(id==='wing')[-1,1].forEach(function(s){[0,1,2].forEach(function(i){var w=box(.62-i*.13,.13,.035,i%2?v:0xe0e8f4,s*(.5+(.62-i*.13)*.22),.22-i*.17,.2,g,i%2===1);w.rotation.z=s*(.5-i*.22);});});
  [-1,1].forEach(function(s){var f=cone(.07,.34,0x70d0ff,s*.18,-.5,.2,g,8,true);f.rotation.x=Math.PI;f.visible=false;f.userData.keep=1;g.userData.jets.push(f);});
  return g;
}
function heroModel(c,gun){
  var g=new THREE.Group(),body=grp(0,0,0,g),col=c.color,v=c.visor,dk=0x2c343f,jn=0x49525f,lt=shade(col,.72),big=c.suit==='heavy'?1.16:c.suit==='scout'?.93:1,legs=[],arms=[],big2=[];
  function o(m){m.material=gloss(m.material.color.getHex());return m;}
  [-1,1].forEach(function(s){var l=grp(s*.17,.78,0,body);bone(l,[0,.04,0],[0,-.3,0],.135,.11,jn);o(box(.19,.24,.21,col,0,-.16,-.015,l));
    var k=grp(0,-.33,0,l);ball(.115,dk,0,0,0,k);o(box(.15,.13,.06,col,0,0,-.11,k));bone(k,[0,0,0],[0,-.32,0],.115,.12,lt);o(box(.23,.16,.36,dk,0,-.38,-.05,k));box(.24,.035,.37,v,0,-.42,-.05,k,true);l.userData.knee=k;legs.push(l);});
  o(cyl(.27,.25,.2,jn,0,.86,0,body));o(cyl(.36,.28,.44,col,0,1.14,0,body,12));orb(.34,col,0,1.3,0,body).scale.set(1.05,.5,.85);
  var belt=cyl(.3,.3,.09,dk,0,.93,0,body,12);[-.2,0,.2].forEach(function(x){box(.11,.12,.07,0x6a7484,x,.92,-.28,body);});
  o(box(.34,.26,.1,dk,0,1.2,-.29,body));box(.09,.09,.03,v,-.08,1.24,-.345,body,true);box(.12,.025,.03,0xff6040,.08,1.27,-.345,body,true);box(.12,.025,.03,0x60ff80,.08,1.22,-.345,body,true);
  [-1,1].forEach(function(s){
    orb(.17,col,s*.42,1.38,0,body).scale.set(1.1,.85,1.1);box(.03,.05,.2,v,s*.575,1.38,0,body,true);
    var a=grp(s*.41,1.32,0,body);bone(a,[0,0,0],[s*.03,-.28,0],.1,.09,jn);var el=grp(s*.03,-.28,0,a);ball(.1,dk,0,0,0,el);o(bone(el,[0,-.03,0],[0,-.26,0],.115,.09,col));ball(.095,dk,0,-.31,0,el);
    a.userData.el=el;arms.push(a);});
  if(c.suit==='heavy')[-1,1].forEach(function(s){o(box(.3,.16,.36,lt,s*.45,1.5,0,body));});
  if(c.suit==='medic'){box(.18,.055,.02,0xff4050,0,1.1,-.35,body,true);box(.055,.18,.02,0xff4050,0,1.1,-.35,body,true);}
  if(c.suit==='engineer'){box(.1,.3,.08,0xf0b030,-.33,.78,.05,body);bone(body,[.36,.95,0],[.36,.6,0],.03,.03,0xc0c8d4);}
  var cr=ring(.25,.05,dk,0,1.47,0,body);cr.rotation.x=Math.PI/2;
  var head=grp(0,1.74,0,body);head.add(helmModel(c.helm,col,v));head.scale.setScalar(.94);
  var pk=packModel(c.pack,col,v);pk.position.set(0,1.2,.27);body.add(pk);
  if(c.jet)[-1,1].forEach(function(s){var n=grp(s*.4,1.2,.36,body);o(cyl(.1,.13,.44,0xf0b030,0,0,0,n,12));o(cone(.1,.18,0xe04030,0,.31,0,n,12));cyl(.08,.12,.1,0x1c2028,0,-.27,0,n);box(.26,.07,.07,0x343c48,-s*.12,.08,-.04,n);var f=cone(.12,.7,0x70d0ff,0,-.66,0,n,8,true);f.rotation.x=Math.PI;f.userData.keep=1;f.visible=false;big2.push(f);});
  /* both hands on the gun */
  var hold=grp(.2,1.12,-.42,body);hold.scale.setScalar(1.25);
  body.scale.set(big,big>1?1.05:1,big);
  var rig={g:g,body:body,legs:legs,arms:arms,head:head,hold:hold,jets:big2,eye:1.78};
  bake(g,'');setGun(rig,gun||'pistol');return rig;
}
function setGun(rig,id){while(rig.hold.children.length)rig.hold.remove(rig.hold.children[0]);rig.gun=gunModel(id);bake(rig.gun,'gun-'+id);rig.hold.add(rig.gun);}

/* ---------- aliens: jointed creatures, all facing -z ---------- */
var UP=new THREE.Vector3(0,1,0);
function bone(p,a,b,r1,r2,c){
  var d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length();
  var m=mesh(geo('n'+r1+','+r2+','+len.toFixed(3),function(){return new THREE.CylinderGeometry(r2,r1,len,8);}),c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);
  m.quaternion.setFromUnitVectors(UP,d.normalize());return m;
}
function blob(p,r,c,x,y,z,sx,sy,sz){var m=ball(r,c,x,y,z,p);m.scale.set(sx||1,sy||1,sz||1);return m;}
function spike(p,a,b,r,c){return bone(p,a,b,r,.004,c);}
/* two-part leg with a knee and clawed toes. back=true gives the reversed, animal-like knee */
function leg(p,x,y,z,len,r,c,rig,phase,back){
  var u=len*.5,hip=grp(x,y,z,p),kz=back?.16:-.05;ball(r*1.1,c,0,0,0,hip);bone(hip,[0,0,0],[0,-u,kz],r,r*.72,c);
  var knee=grp(0,-u,kz,hip);ball(r*.8,shade(c,.8),0,0,0,knee);bone(knee,[0,0,0],[0,-u+.05,-kz],r*.72,r*.45,c);
  var ft=grp(0,-u+.06,-kz,knee);[-1,0,1].forEach(function(t){spike(ft,[t*r*.4,0,0],[t*r*1.5,-.04,-r*2.6],r*.5,shade(c,.6));});spike(ft,[0,0,0],[0,-.04,r*1.6],r*.4,shade(c,.6));
  rig.legs.push({hip:hip,knee:knee,ph:phase});
}
/* arm with elbow and three claws */
function arm(p,x,y,z,len,r,c,side,rest,bend,claw){
  var u=len*.5,sh=grp(x,y,z,p);ball(r*1.2,c,0,0,0,sh);bone(sh,[0,0,0],[side*.08,-u,0],r,r*.75,c);
  var el=grp(side*.08,-u,0,sh);ball(r*.85,shade(c,.8),0,0,0,el);bone(el,[0,0,0],[0,-u,0],r*.8,r*.6,c);
  var hand=grp(0,-u,0,el);ball(r*.8,shade(c,.85),0,0,0,hand);[-1,0,1].forEach(function(t){spike(hand,[t*r*.5,-r*.4,0],[t*r*1.1,-r*.6-(claw||.16),-r*.7],r*.36,0xe8e0cc);});
  sh.rotation.x=rest;el.rotation.x=bend;sh.rotation.z=side*.16;return {sh:sh,el:el,hand:hand,rest:rest,bend:bend};
}
/* insect leg: up and out to a high knee, then down to a point */
function crawl(p,s,z,reach,high,r,c,rig,phase){
  var hip=grp(s*.18,0,z,p),kx=s*reach*.55;bone(hip,[0,0,0],[kx,high,z*.35],r,r*.75,c);ball(r*.95,shade(c,.75),kx,high,z*.35,hip);
  var knee=grp(kx,high,z*.35,hip);var y0=p.userData.h||.5;spike(knee,[0,0,0],[s*reach*.5,-high-y0,z*.45],r*.75,shade(c,.7));
  rig.crawl.push({hip:hip,ph:phase,s:s});
}
/* a chain of joints that sways: tentacles and tails */
function tentacle(p,x,y,z,n,len,r,c,rig,phase,rx,rz){
  var j=grp(x,y,z,p),list=[],top=j;j.rotation.set(rx||0,0,rz||0);
  for(var i=0;i<n;i++){var a=r*(1-i/n*.75),b=r*(1-(i+1)/n*.75);bone(j,[0,0,0],[0,-len,0],a,b,c);ball(b*1.02,shade(c,1.12),0,-len,0,j);list.push(j);if(i<n-1)j=grp(0,-len,0,j);else spike(j,[0,-len,0],[0,-len*1.5,0],b,shade(c,.7));}
  rig.tents.push({j:list,ph:phase,rx:rx||0,rz:rz||0});return top;
}
function eye(p,r,x,y,z,c){ball(r,0xf4f0dc,x,y,z,p);ball(r*.62,c,x,y,z-r*.55,p,true);ball(r*.3,0x080808,x,y,z-r*1.02,p);}
function jaw(p,y,z,w,c,rig){box(w,.03,.05,0x1c060c,0,y,z,p);for(var i=-2;i<3;i++)spike(p,[i*w*.2,y+.03,z-.02],[i*w*.2,y-.07,z-.05],.022,0xf0e8d0);
  var j=grp(0,y-.03,z+.16,p);blob(j,.13,shade(c,.8),0,-.05,-.1,w*3.2,.5,1.1);for(i=-2;i<3;i++)spike(j,[i*w*.17,-.02,-.2],[i*w*.17,.08,-.22],.02,0xf0e8d0);rig.jaw=j;}

function mobModel(type){
  var d=MOBS[type],c=d.col,g=new THREE.Group(),b=grp(0,0,0,g),rig={g:g,b:b,legs:[],arms:[],crawl:[],tents:[],wings:[],h:2,lift:0},dk=shade(c,.62),li=shade(c,1.35),t,h,i;
  if(type==='skitter'){ /* little green dude: huge head, almond eyes, pot belly, skinny arms and legs. He grows, see growMob */
    [-1,1].forEach(function(s,k){leg(b,s*.13,.5,0,.5,.07,c,rig,k*Math.PI);});
    t=grp(0,.5,0,b);bone(t,[0,-.04,0],[0,.4,0],.17,.13,c);blob(t,.2,c,0,.06,-.02,1,.9,1);blob(t,.15,li,0,.08,-.09,.95,1,.75);cyl(.19,.2,.09,0x5a3a8a,0,-.05,0,t);box(.1,.08,.04,0xffd040,0,-.05,-.19,t,true);
    [-1,1].forEach(function(s){ball(.09,c,s*.17,.36,0,t);rig.arms.push(arm(t,s*.19,.36,0,.56,.055,c,s,.45,.8,.1));});
    bone(t,[0,.36,0],[0,.52,0],.06,.06,c);
    h=grp(0,.76,-.02,t);blob(h,.31,c,0,.06,.02,1.12,1,1.05);blob(h,.2,c,0,-.12,-.05,1,.75,1);
    [-1,1].forEach(function(s){var e=ball(.13,0x0a0a14,s*.15,.05,-.24,h);e.material=gloss(0x0a0a14);e.scale.set(.85,1.2,.6);e.rotation.z=s*.5;ball(.028,0xffffff,s*.15+.03,.11,-.33,h,true);ball(.03,0xff4030,s*.13,.02,-.325,h,true);
      box(.17,.035,.06,dk,s*.15,.2,-.27,h).rotation.z=s*.45;
      bone(h,[s*.14,.32,0],[s*.24,.58,-.03],.018,.012,dk);ball(.05,0xffe040,s*.24,.6,-.03,h,true);
      spike(h,[s*.3,.03,.02],[s*.54,.16,.1],.07,li);});
    jaw(h,-.15,-.17,.19,c,rig);[-.08,.06].forEach(function(x,k){ball(.035,li,x,.32-k*.03,-.12+k*.1,h);});rig.h=1.8;
  }else if(type==='gloop'||type==='mini'){ /* squat jelly goblin: thick legs, dripping arms, one big eye on a stalk */
    [-1,1].forEach(function(s,k){leg(b,s*.24,.62,0,.62,.14,c,rig,k*Math.PI);});
    t=grp(0,.62,0,b);bone(t,[0,-.08,0],[0,.55,0],.42,.3,c);blob(t,.42,c,0,.06,0,1,.6,1);blob(t,.3,c,0,.55,0,1.05,.7,1);
    [[.22,.2,-.3],[-.25,.32,-.2],[.1,.42,-.27],[-.08,.08,-.4],[.25,.4,.18],[-.2,.15,.32]].forEach(function(q,k){ball(.05+k%3*.018,li,q[0],q[1],q[2],t,true);});
    [-1,1].forEach(function(s){spike(t,[s*.3,-.05,.05],[s*.34,-.34,.05],.07,c);rig.arms.push(arm(t,s*.34,.5,0,.72,.1,c,s,.35,.6,.1));});
    bone(t,[0,.65,0],[0,.95,-.05],.1,.07,c);h=grp(0,1.02,-.08,t);eye(h,.2,0,.04,-.02,0xff7020);blob(h,.21,c,0,.12,.05,1.05,.75,1);
    [-1,1].forEach(function(s){bone(t,[s*.2,.66,0],[s*.3,.92,-.02],.04,.025,c);eye(t,.07,s*.3,.95,-.03,0xffd040);});
    var mo=grp(0,.42,-.28,t);jaw(mo,0,0,.34,c,rig);rig.h=1.95;if(type==='mini'){g.scale.setScalar(.58);rig.h=1.15;}
  }else if(type==='spitter'){ /* long-necked reptile on reversed legs, with frills and a lashing tail */
    [-1,1].forEach(function(s,k){leg(b,s*.2,.85,.05,.85,.12,c,rig,k*Math.PI,true);});
    t=grp(0,.9,0,b);t.rotation.x=-.28;blob(t,.3,c,0,.05,.05,1,1,1.2);bone(t,[0,.05,0],[0,.55,0],.27,.23,c);bone(t,[0,.1,-.12],[0,.55,-.12],.17,.15,li);
    [-1,1].forEach(function(s){rig.arms.push(arm(t,s*.27,.5,-.04,.6,.07,c,s,.6,1.1,.13));});
    bone(t,[0,.55,0],[0,.9,.05],.15,.11,c);bone(t,[0,.9,.05],[0,1.2,-.12],.11,.1,c);blob(t,.16,0x90ff40,0,.72,-.1,1,1.2,.9).material=mat(0x90ff40,true);
    h=grp(0,1.28,-.2,t);h.rotation.x=.28;blob(h,.19,c,0,.03,0,1,.85,1.15);bone(h,[0,0,-.12],[0,-.05,-.46],.13,.08,c);jaw(h,-.08,-.38,.16,c,rig);
    [-1,1].forEach(function(s){eye(h,.07,s*.14,.1,-.1,0x90ff40);for(var k=0;k<4;k++)spike(h,[s*.14,.02,.08],[s*(.42-k*.04),.32-k*.17,.22],.05,k%2?li:0xe06a50);});
    for(i=0;i<5;i++)spike(t,[0,.05+i*.2,.24-i*.03],[0,.16+i*.2,.44-i*.04],.05,0xe06a50);
    tentacle(t,0,.02,.3,5,.24,.13,c,rig,1,1.35);rig.h=2.5;
  }else if(type==='drifter'){ /* floating: a ribbed bell, a face beneath, two long arms and eight tentacles */
    t=grp(0,1.45,0,b);var bell=mesh(geo('bell',function(){return new THREE.SphereGeometry(.52,14,8,0,6.283,0,Math.PI*.55);}),c,0,.1,0,t);bell.scale.y=.95;
    for(i=0;i<8;i++){var a=i/8*6.283;ball(.07,i%2?0xd080ff:0xff90e0,Math.cos(a)*.5,.06,Math.sin(a)*.5,t,true);spike(t,[Math.cos(a)*.3,.48,Math.sin(a)*.3],[Math.cos(a)*.44,.76,Math.sin(a)*.44],.05,li);}
    glow(0xd080ff,1.8,0,.3,0,t,.4);h=grp(0,-.08,-.12,t);blob(h,.27,li,0,0,0,1,1,.95);[-1,1].forEach(function(s){eye(h,.085,s*.12,.06,-.2,0xff60e0);});eye(h,.06,0,.19,-.2,0xff60e0);jaw(h,-.13,-.2,.18,li,rig);
    [-1,1].forEach(function(s){rig.arms.push(arm(t,s*.34,-.1,0,.95,.065,li,s,.5,.9,.2));});
    for(i=0;i<8;i++){var a2=i/8*6.283+.2;tentacle(t,Math.cos(a2)*.33,-.02,Math.sin(a2)*.33,5,.19,.055,i%2?c:li,rig,i*1.3,Math.sin(a2)*-.3,Math.cos(a2)*.3);}
    rig.lift=.12;rig.h=2.5;
  }else if(type==='swooper'){ /* bat-winged hunter: beak, talons, hooked arms and a long tail */
    t=grp(0,1.35,0,b);t.rotation.x=-.75;blob(t,.26,c,0,.02,0,1,1,1);bone(t,[0,-.15,0],[0,.5,0],.2,.28,c);blob(t,.3,li,0,.4,-.06,.95,.8,.8);
    for(i=0;i<4;i++)spike(t,[0,-.1+i*.2,.2],[0,-.18+i*.2,.42],.06,0xd84a30);
    h=grp(0,.72,-.06,t);h.rotation.x=.7;blob(h,.2,c,0,0,0,1,.95,1.1);spike(h,[0,.03,-.14],[0,-.08,-.62],.11,0xf0d890);jaw(h,-.09,-.16,.16,c,rig);[-1,1].forEach(function(s){eye(h,.075,s*.13,.09,-.12,0xff3040);spike(h,[s*.12,.12,.06],[s*.3,.42,.32],.06,0xd84a30);});
    [-1,1].forEach(function(s){
      var w=grp(s*.24,.42,.08,t),j=[[0,0,0],[.75,.3,.1],[1.65,.05,.15],[1.25,-.6,.12],[.7,-.42,.08],[.25,-.62,.04]],v=[],k;
      for(k=1;k<j.length-1;k++)[j[0],j[k],j[k+1]].forEach(function(q){v.push(q[0]*s,q[1],q[2]);});
      var gm=geo('swing'+s,function(){var g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g2.computeVertexNormals();return g2;});
      w.add(new THREE.Mesh(gm,MATS.swing||(MATS.swing=new THREE.MeshPhongMaterial({color:0xd84a30,side:THREE.DoubleSide,flatShading:true}))));
      bone(w,j[0],[s*.75,.3,.1],.065,.05,c);bone(w,[s*.75,.3,.1],[s*1.65,.05,.15],.05,.015,c);spike(w,[s*.75,.3,.1],[s*.78,.56,0],.04,0xf0e8d0);[3,4,5].forEach(function(q){bone(w,[s*.75,.3,.1],[s*j[q][0],j[q][1],j[q][2]],.03,.01,c);});
      rig.wings.push({g:w,s:s});rig.arms.push(arm(t,s*.2,.34,-.16,.62,.055,c,s,.8,1.2,.18));});
    [-1,1].forEach(function(s,k){leg(t,s*.13,-.08,.02,.62,.07,c,rig,k*Math.PI,true);});
    tentacle(t,0,-.14,.1,6,.2,.08,c,rig,0,.25);rig.lift=.16;rig.h=2.4;
  }else if(type==='hulker'){ /* four-armed gorilla in rock-hard plates */
    [-1,1].forEach(function(s,k){leg(b,s*.32,.86,.06,.86,.2,c,rig,k*Math.PI);});
    t=grp(0,.9,0,b);t.rotation.x=-.3;blob(t,.38,c,0,.05,0,1.1,.8,1);bone(t,[0,0,0],[0,.62,0],.36,.52,c);blob(t,.52,c,0,.68,0,1.15,.7,.9);
    [-1,1].forEach(function(s){blob(t,.22,li,s*.2,.62,-.36,1,.85,.6);
      rig.arms.push(arm(t,s*.66,.78,0,1.15,.17,c,s,.35,.5,.2));
      var lo=arm(t,s*.44,.34,-.12,.7,.1,c,s,.7,.9,.14);lo.minor=true;rig.arms.push(lo);
      blob(t,.27,dk,s*.68,.88,0,1.1,.7,1.1);[0,1,2].forEach(function(k){spike(t,[s*(.6+k*.09),1,-.1+k*.1],[s*(.74+k*.11),1.3-k*.06,-.06+k*.12],.07,0xe8e0cc);});});
    for(i=0;i<4;i++)blob(t,.2-i*.02,dk,0,.98-i*.25,.36-i*.02,1.3,.7,.7);
    h=grp(0,1.02,-.42,t);h.rotation.x=.3;blob(h,.24,c,0,.02,0,1.05,1,1);box(.4,.08,.14,dk,0,.13,-.17,h);[-1,1].forEach(function(s){eye(h,.055,s*.12,.05,-.22,0xff4020);spike(h,[s*.16,-.16,-.18],[s*.2,.04,-.32],.04,0xf0e8d0);spike(h,[s*.18,.16,0],[s*.4,.36,-.1],.07,0xe8e0cc);});jaw(h,-.1,-.24,.24,c,rig);rig.h=2.4;
  }else if(type==='pod'){ /* rooted egg pod: petals, root legs and two grabbing arms */
    t=grp(0,0,0,b);for(i=0;i<7;i++){var a3=i/7*6.283;bone(t,[Math.cos(a3)*.3,.3,Math.sin(a3)*.3],[Math.cos(a3)*.75,.16,Math.sin(a3)*.75],.12,.08,dk);spike(t,[Math.cos(a3)*.75,.16,Math.sin(a3)*.75],[Math.cos(a3+.25)*1.15,.02,Math.sin(a3+.25)*1.15],.08,dk);}
    blob(t,.5,c,0,.72,0,1,1.3,1);for(i=0;i<6;i++){var a4=i/6*6.283+.3;var p=grp(Math.cos(a4)*.34,1.05,Math.sin(a4)*.34,t);p.rotation.y=-a4;spike(p,[0,0,0],[.34,.55,0],.16,li);ball(.06,0xffd040,Math.cos(a4+.5)*.47,.72+(i%2)*.2,Math.sin(a4+.5)*.47,t,true);}
    [[0,1.35,0],[.14,1.28,.1],[-.14,1.28,.06]].forEach(function(q){blob(t,.15,0xffe0a0,q[0],q[1],q[2],1,1.3,1).material=mat(0xffd890,true);});glow(0xffc060,1.8,0,1.4,0,t,.5);
    [-1,1].forEach(function(s){tentacle(t,s*.4,1,-.1,5,.26,.09,li,rig,s,-.5,s*2.3);});eye(t,.13,0,.85,-.47,0xff50a0);jaw(t,.5,-.47,.3,c,rig);rig.h=2.1;
  }else if(type==='mimic'){ /* supply crate that unfolds six legs and a jaw */
    t=grp(0,.12,0,b);t.userData.h=.2;crateBody(t,c);var lid=grp(0,.72,.42,t);box(1.15,.16,.86,shade(c,.85),0,.08,-.42,lid);rig.lid=lid;rig.hide2=grp(0,0,0,lid);
    rig.hide=grp(0,0,0,t);for(i=-3;i<4;i++){spike(rig.hide,[i*.15,.7,-.38],[i*.155,.95,-.4],.05,0xf0e8d0);spike(rig.hide2,[i*.15,0,-.8],[i*.155,-.2,-.8],.045,0xf0e8d0);}
    [-1,1].forEach(function(s){eye(rig.hide2,.1,s*.26,.24,-.7,0xff4020);var cr=grp(s*.42,.25,0,rig.hide);cr.userData.h=.38;[-.28,0,.28].forEach(function(z,k){crawl(cr,s,z,.8,.4,.07,0xb05040,rig,k*2.1+(s>0?Math.PI:0));});});
    tentacle(rig.hide,0,.68,-.3,4,.2,.1,0xd04060,rig,0,-1.9);rig.h=1.7;
  }else if(type==='queen'){ /* huge armoured insect: eight legs, scythe arms, crest and egg sac */
    t=grp(0,1.05,0,b);t.userData.h=1.05;blob(t,.4,c,0,0,0,1.05,.8,1.1);blob(t,.62,c,0,.12,.95,1,.9,1.35);for(i=0;i<5;i++){var rr=ring(.56-Math.abs(i-1.5)*.05,.05,dk,0,.12,.45+i*.26,t);rr.scale.y=.92;ball(.1,0xffa040,(i%2?.3:-.3),.5,.5+i*.22,t,true);}
    [-1,1].forEach(function(s){[-.3,-.05,.2,.45].forEach(function(z,k){crawl(t,s,z,1.7,.65,.1,c,rig,k*1.57+(s>0?Math.PI:0));});});
    var up=grp(0,.2,-.25,t);up.rotation.x=-.2;bone(up,[0,-.1,0],[0,.75,0],.28,.34,c);bone(up,[0,0,-.16],[0,.7,-.2],.17,.2,0xe88a60);
    [-1,1].forEach(function(s){var a=arm(up,s*.38,.68,0,1.1,.11,c,s,1,1,.2);spike(a.hand,[0,.1,0],[0,-.95,-.45],.11,0xf0e0c0);rig.arms.push(a);var l=arm(up,s*.26,.3,-.12,.6,.07,c,s,.8,1.1);l.minor=true;rig.arms.push(l);});
    h=grp(0,1.05,-.16,up);blob(h,.27,c,0,0,0,1,1,1.2);bone(h,[0,-.02,-.15],[0,-.08,-.48],.2,.12,c);jaw(h,-.12,-.42,.24,c,rig);[-1,1].forEach(function(s){eye(h,.08,s*.18,.08,-.2,0xffe040);eye(h,.05,s*.1,.2,-.2,0xffe040);spike(h,[s*.14,-.1,-.36],[s*.05,-.24,-.62],.05,0xf0e0c0);});
    for(i=-3;i<4;i++)spike(h,[i*.07,.16,.08],[i*.24,.95-Math.abs(i)*.13,.5],.1,i%2?c:0xe88a60);rig.h=3.5;
  }else if(type==='titan'){ /* cracked rock giant with lava underneath */
    var hot=0xff7a18;[-1,1].forEach(function(s,k){leg(b,s*.36,1,0,1,.23,c,rig,k*Math.PI);});
    t=grp(0,1.02,0,b);t.rotation.x=-.12;bone(t,[0,-.05,0],[0,.8,0],.4,.62,c);blob(t,.6,c,0,.85,0,1.15,.65,.85);ball(.2,0xffd040,0,.62,-.46,t,true);glow(hot,2.4,0,.62,-.6,t,.6);
    [[-.3,.75,-.47,.5],[.32,.8,-.46,-.5],[-.22,.35,-.44,-.3],[.22,.28,-.42,.4],[0,1,-.46,1.5]].forEach(function(q){box(.05,.36,.04,hot,q[0],q[1],q[2],t,true).rotation.z=q[3];});
    [-1,1].forEach(function(s){var a=arm(t,s*.78,.95,0,1.35,.2,c,s,.3,.45,.22);blob(a.hand,.3,dk,0,-.12,0,1,1,1);ring(.2,.05,hot,0,.05,0,a.hand,true).rotation.x=Math.PI/2;rig.arms.push(a);blob(t,.36,dk,s*.8,1.05,0,1.1,.8,1.1);[0,1,2].forEach(function(k){spike(t,[s*(.68+k*.12),1.2,.02],[s*(.74+k*.2),1.72-k*.14,.06],.12,c);});cone(.09,.4,hot,s*.82,1.4,-.1,t,6,true);});
    h=grp(0,1.24,-.26,t);box(.46,.42,.44,c,0,.06,0,h);box(.5,.12,.2,dk,0,.18,-.2,h);[-1,1].forEach(function(s){eye(h,.065,s*.13,.07,-.22,0xffd040);spike(h,[s*.2,.24,0],[s*.44,.62,-.08],.1,dk);});jaw(h,-.08,-.24,.3,c,rig);for(i=-1;i<2;i++)cone(.07,.34-Math.abs(i)*.08,i?hot:0xffd040,i*.12,.42,0,h,6,true);
    for(i=0;i<4;i++)spike(t,[0,.95-i*.25,.4],[0,1.25-i*.25,.82],.14,dk);rig.h=3;
  }else if(type==='kraken'){ /* swims upright: armoured head, two clawed arms, ten tentacles, fins */
    t=grp(0,1.9,0,b);blob(t,.55,c,0,.45,.1,1,1.35,1);spike(t,[0,1,.15],[0,1.75,.5],.3,dk);blob(t,.42,c,0,-.1,0,1.1,.8,1);
    [-1,1].forEach(function(s){eye(t,.15,s*.3,.35,-.38,0xffe060);spike(t,[s*.4,.8,.15],[s*1.05,1.35,.45],.2,li);spike(t,[s*.45,.5,.2],[s*1.1,.75,.5],.16,li);rig.arms.push(arm(t,s*.5,-.02,-.05,1.3,.12,c,s,.6,.8,.28));for(var k=0;k<4;k++)ball(.05,0x60e0ff,s*(.2+k*.08),.95-k*.13,-.42+k*.05,t,true);});
    jaw(t,.02,-.42,.4,c,rig);[-1,1].forEach(function(s){spike(t,[s*.16,-.02,-.45],[s*.06,-.26,-.7],.06,0xf0e0c0);});
    for(i=0;i<10;i++){var a5=i/10*6.283+.3;tentacle(t,Math.cos(a5)*.34,-.3,Math.sin(a5)*.34,6,.27,.12,i%2?c:li,rig,i*1.1,Math.sin(a5)*-.65,Math.cos(a5)*.65);}glow(0x60c0ff,4,0,.3,.4,t,.3);rig.lift=.18;rig.h=4;
  }else{ /* overmind: a brain in an armoured frame, with four arms and a skirt of tentacles */
    t=grp(0,1.8,0,b);[-1,1].forEach(function(s){blob(t,.5,c,s*.24,.95,.05,1,.95,1.25);for(var k=0;k<6;k++){var r2=ring(.2+k%3*.05,.05,shade(c,1.2),s*(.2+k%2*.28),.85+k*.09,-.45+k*.19,t);r2.rotation.set(k,s*k*.7,0);}});
    glow(0xff60ff,4.5,0,1,0,t,.4);for(i=0;i<7;i++){var a6=i/7*6.283;ball(.06,0xffb0ff,Math.cos(a6)*.6,1.2+Math.sin(i*3)*.18,Math.sin(a6)*.6,t,true);}
    bone(t,[0,-.3,0],[0,.6,0],.3,.42,0x3a3048);h=grp(0,.45,-.3,t);blob(h,.34,0x8a4078,0,0,0,1.1,1,.9);eye(h,.17,0,.1,-.24,0xff40ff);[-1,1].forEach(function(s){eye(h,.08,s*.24,.02,-.22,0xffe040);eye(h,.055,s*.2,.22,-.2,0xffe040);spike(h,[s*.25,-.15,-.15],[s*.12,-.4,-.35],.06,0xf0e0c0);});jaw(h,-.2,-.26,.32,0x8a4078,rig);
    [-1,1].forEach(function(s){rig.arms.push(arm(t,s*.48,.4,0,1.35,.12,0x8a4078,s,.7,.9,.3));var l=arm(t,s*.36,0,-.05,.9,.09,0x8a4078,s,.9,1,.2);l.minor=true;rig.arms.push(l);[0,1,2].forEach(function(k){spike(t,[s*.42,.55-k*.2,.1],[s*(.95-k*.1),.95-k*.35,.35],.1,0x3a3048);});});
    for(i=0;i<8;i++){var a7=i/8*6.283;tentacle(t,Math.cos(a7)*.26,-.25,Math.sin(a7)*.26,6,.24,.11,i%2?0x8a4078:c,rig,i*1.4,Math.sin(a7)*-.55,Math.cos(a7)*.55);}rig.lift=.2;rig.h=4;
  }
  bake(g,'mob-'+type);if(d.boss){g.scale.multiplyScalar(1.15);rig.h*=1.1;}
  return rig;
}
function crateBody(p,c){box(1.1,.7,.8,c,0,.36,0,p).material=gloss(c);[-.42,.42].forEach(function(x){box(.12,.74,.86,0x2c343f,x,.37,0,p);});box(.3,.2,.05,0xf0c040,0,.42,-.41,p);box(.7,.04,.03,0xffe080,0,.62,-.41,p,true);}
function chestModel(gold){var g=new THREE.Group();crateBody(g,gold?0xe0a828:0x4a7a9a);var lid=grp(0,.72,.42,g);box(1.15,.16,.86,gold?0xf0c040:0x3f6a88,0,.08,-.42,lid);g.userData.lid=lid;return g;}
function barrelModel(){var g=new THREE.Group();cyl(.42,.42,1.15,0xd04030,0,.6,0,g,14).material=gloss(0xd04030);[.2,.6,1].forEach(function(y){ring(.42,.04,0x2c343f,0,y,0,g).rotation.x=Math.PI/2;});cyl(.43,.43,.16,0xffd040,0,.8,0,g,14,true);glow(0xff8030,1.4,0,.9,0,g,.4);return g;}

/* walking, winding up, striking */
function animateMob(e,dt){
  var m=e.md,b=m.b,still=e.stun>0,moved=Math.hypot(e.x-e.px,e.z-e.pz)||0;e.px=e.x;e.pz=e.z;
  if(!still)e.ph+=dt;
  e.step=(e.step||0)+moved*(m.crawl.length?5:3.1);
  e.amp=(e.amp||0)+((moved>dt*.35?1:0)-(e.amp||0))*Math.min(1,dt*9);
  e.strike=Math.max(0,(e.strike||0)-dt);
  var wind=e.wind>0?clamp(1-e.wind/.6,0,1):0,hit=e.strike/.25,p=e.ph;
  m.legs.forEach(function(l){l.hip.rotation.x=Math.sin(e.step+l.ph)*.55*e.amp;l.knee.rotation.x=-Math.max(0,Math.cos(e.step+l.ph))*.7*e.amp;});
  m.crawl.forEach(function(l){l.hip.rotation.y=Math.sin(e.step+l.ph)*.36*e.amp;l.hip.rotation.z=l.s*Math.max(0,Math.cos(e.step+l.ph))*.3*e.amp;});
  m.arms.forEach(function(a,i){
    if(a.pin){a.sh.rotation.y=a.s*(-.2+Math.sin(p*3+i)*.18)+a.s*(-.5*wind+.7*hit);a.sh.rotation.x=wind*.5;return;}
    var x=a.rest+Math.sin(e.step+i*2.1)*.3*e.amp+Math.sin(p*1.6+i)*.06,el=a.bend;
    if(wind){x=a.rest+((a.minor?1.5:2.6)-a.rest)*wind;el=a.bend+.3*wind;}
    else if(hit){x=a.rest+(1.2-a.rest)*hit;el=a.bend*(1-hit*.8);}
    a.sh.rotation.x=x;a.el.rotation.x=el;
  });
  m.tents.forEach(function(t){t.j.forEach(function(j,k){var w=Math.sin(p*2.4+t.ph-k*.7)*(.09+k*.05);if(k===0)j.rotation.set(t.rx+w-e.amp*.25,0,t.rz+Math.cos(p*2+t.ph)*.07);else{j.rotation.x=w+(e.amp*.08);j.rotation.z=Math.cos(p*2+t.ph-k*.6)*.09;}});});
  m.wings.forEach(function(w){w.g.rotation.y=w.s*(Math.sin(p*(9+wind*8))*.6);w.g.rotation.z=w.s*Math.sin(p*9+1)*.12;});
  if(m.jaw)m.jaw.rotation.x=(e.aggro?.12+Math.max(0,Math.sin(p*5))*.12:0)+wind*.5;
  b.position.y=Math.abs(Math.cos(e.step))*.05*e.amp+(m.lift?m.lift+Math.sin(p*1.8)*m.lift:Math.sin(p*2)*.012);
  b.position.z=wind*.18-hit*.4;b.rotation.x=wind*.1-hit*.2-(m.lift?e.amp*.12:0);
  b.scale.setScalar(e.hit>0?1.07:e.t==='pod'?1+Math.sin(p*2.5)*.03+wind*.08:1);
  if(m.lid){m.lid.rotation.x=e.aggro?.5+Math.sin(p*11)*.35:0;m.hide.visible=e.aggro;m.b.position.y+=e.aggro?.18:0;m.hide2.visible=e.aggro;}
}

function textSprite(text){
  var c=document.createElement('canvas');c.width=512;c.height=96;var x=c.getContext('2d');x.font='700 44px "Avenir Next",Avenir,"Segoe UI",sans-serif';x.textAlign='center';x.textBaseline='middle';
  var w=Math.min(500,x.measureText(text).width+48);x.fillStyle='rgba(8,16,30,.85)';x.fillRect(256-w/2,14,w,68);x.fillStyle='#40e0ff';x.fillRect(256-w/2,78,w,4);x.fillStyle='#eaf6ff';x.fillText(text,256,48,480);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false,fog:false}));sp.scale.set(6.4,1.2,1);sp.renderOrder=8;sp.userData.tex=1;return sp;
}

/* ---------- ships and stations seen from outside, for flights ---------- */
function shuttleModel(c,v){
  var g=new THREE.Group();function o(m){m.material=gloss(m.material.color.getHex());return m;}
  var b=o(cyl(.75,1,3.6,0xd8e0ea,0,0,0,g,8));b.rotation.x=-Math.PI/2;b.scale.y=1;var n=o(cone(.75,1.5,c,0,0,-2.5,g,8));n.rotation.x=-Math.PI/2;
  var w=orb(.55,v,0,.5,-1.5,g);w.scale.set(1,.7,1.7);w.material=new THREE.MeshPhongMaterial({color:v,emissive:shade(v,.3),shininess:120});
  [-1,1].forEach(function(s){var wi=o(box(2.2,.14,1.6,c,s*1.6,-.15,.7,g));wi.rotation.y=s*-.35;o(cyl(.34,.42,2,0x5a6474,s*2.4,-.1,1,g,12)).rotation.x=Math.PI/2;var f=cone(.3,1.6,0x60c8ff,s*2.4,-.1,2.8,g,10,true);f.rotation.x=Math.PI/2;glow(0x60c0ff,2.6,s*2.4,-.1,2.3,g,.8);tube(.07,1.2,0x2c343f,s*1.1,-.35,-1.4,g);});
  var f2=o(box(.14,1.2,1,c,0,1.1,1.2,g));f2.rotation.x=-.4;var j=cone(.45,1.8,0x90e0ff,0,0,2.7,g,10,true);j.rotation.x=Math.PI/2;return g;
}
function targetModel(k,col){
  var g=new THREE.Group(),i;function o(m){m.material=gloss(m.material.color.getHex());return m;}
  if(k==='ship'){o(box(3,2.4,12,0x8a94a4,0,0,0,g));o(box(2.2,1.4,4,0x707a8a,0,1.8,2,g));var n=o(cone(1.9,4,0x8a94a4,0,0,-8,g,4));n.rotation.set(-Math.PI/2,Math.PI/4,0);[-1,1].forEach(function(s){o(box(1.2,1.4,6,0x5a6474,s*2.1,-.3,2,g));cyl(.6,.8,1.4,0x343c48,s*2.1,-.3,5.6,g).rotation.x=Math.PI/2;glow(col,4,s*2.1,-.3,6.6,g,.8);for(i=0;i<9;i++)box(.05,.22,.4,0xffe8a0,s*1.52,.5,-5+i*1.2,g,true);});}
  else{o(cyl(1.3,1.3,5,0x9aa6b8,0,0,0,g,14));orb(1.7,0xb8c4d4,0,2.6,0,g).scale.y=.6;var r=ring(5,.55,0x8a96a8,0,0,0,g);r.rotation.x=Math.PI/2;o(r);var r2=ring(5,.14,col,0,.5,0,g,true);r2.rotation.x=Math.PI/2;for(i=0;i<4;i++){var a=i*Math.PI/2;var sp=o(box(4.2,.4,.5,0x707c8e,Math.cos(a)*2.9,0,Math.sin(a)*2.9,g));sp.rotation.y=-a;}
    [-1,1].forEach(function(s){box(4,.08,1.8,0x2848a0,s*3.2,-3,0,g);box(1.4,.12,.12,0x9aa6b8,s*1,-3,0,g);});for(i=0;i<16;i++){var a2=i/16*6.283;box(.25,.25,.25,0xffe8a0,Math.cos(a2)*5.5,0,Math.sin(a2)*5.5,g,true);}if(k==='distress')glow(0xff3030,6,0,3.6,0,g,.8);}
  return g;
}

/* ---------- fewer draw calls: meshes that never move apart are welded into one ---------- */
var WELD={flat:new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:34,specular:0x3a4048}),gloss:new THREE.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x8a94a4}),glow:new THREE.MeshBasicMaterial({vertexColors:true})};
function weldKind(m){var a=m.material;if(!m.isMesh||m.isInstancedMesh||m.userData.keep||a.map||a.transparent||a.vertexColors||a.side!==THREE.FrontSide)return null;
  if(a.isMeshBasicMaterial)return 'glow';if(a.emissive&&a.emissive.getHex())return null;return a.flatShading?'flat':a.shininess===70?'gloss':null;}
function weld(list){ /* list of [mesh, matrix] */
  var n=0;list=list.map(function(q){var g=q[0].geometry,f=g.userData.flat||(g.userData.flat=g.index?g.toNonIndexed():g);n+=f.attributes.position.count;return [f,q[1],q[0].material.color];});
  var P3=new Float32Array(n*3),N3=new Float32Array(n*3),C3=new Float32Array(n*3),o=0,v=new THREE.Vector3(),nm=new THREE.Matrix3();
  list.forEach(function(q){var p=q[0].attributes.position,r=q[0].attributes.normal;nm.getNormalMatrix(q[1]);
    for(var i=0;i<p.count;i++,o+=3){v.fromBufferAttribute(p,i).applyMatrix4(q[1]);P3[o]=v.x;P3[o+1]=v.y;P3[o+2]=v.z;v.fromBufferAttribute(r,i).applyMatrix3(nm).normalize();N3[o]=v.x;N3[o+1]=v.y;N3[o+2]=v.z;C3[o]=q[2].r;C3[o+1]=q[2].g;C3[o+2]=q[2].b;}});
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P3,3));g.setAttribute('normal',new THREE.BufferAttribute(N3,3));g.setAttribute('color',new THREE.BufferAttribute(C3,3));return g;
}
/* joints stay separate groups. key lets every alien of a kind share one set of shapes */
function bake(root,key){
  var id=0;
  (function walk(g){
    var kinds={},me=id++;g.children.slice().forEach(function(m){var k=weldKind(m);if(k&&!m.children.length){m.updateMatrix();(kinds[k]=kinds[k]||[]).push(m);}});
    g.children.slice().forEach(function(c){if(c.isGroup)walk(c);});
    Object.keys(kinds).forEach(function(k){var l=kinds[k];function mk(){return weld(l.map(function(m){return [m,m.matrix];}));}
      var out=new THREE.Mesh(key?geo('w'+key+me+k,mk):mk(),WELD[k]);if(!key)out.userData.geoOwn=1;l.forEach(function(m){g.remove(m);});g.add(out);});
  })(root);return root;
}
/* scenery has no joints at all, so the whole thing becomes a mesh or two */
function bakeStatic(root){
  root.updateMatrixWorld(true);var inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),kinds={};
  root.traverse(function(m){var k=m.isMesh&&weldKind(m);if(k)(kinds[k]=kinds[k]||[]).push([m,new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld)]);});
  Object.keys(kinds).forEach(function(k){var out=new THREE.Mesh(weld(kinds[k]),WELD[k]);out.userData.geoOwn=1;kinds[k].forEach(function(q){q[0].parent.remove(q[0]);});root.add(out);});return root;
}
