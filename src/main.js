/* ---------- controls ---------- */
var keys={},mv={id:null,x:0,y:0},lk={id:null,x:0},tw={id:null,x:0,y:0,a:null},input={x:0,y:0},atkHeld=false,jetHeld=false;
var stick=$('#stick'),knob=stick.querySelector('i');
function releaseInput(){mv.id=lk.id=tw.id=null;tw.a=null;input.x=input.y=0;atkHeld=jetHeld=false;keys={};stick.classList.remove('active');stick.style.left=stick.style.top='';knob.style.transform='';}
canvas.addEventListener('pointerdown',function(e){
  if(paused||fly)return;audio();e.preventDefault();showRack(false);
  /* the walking stick lives low on the left; fingers anywhere else turn the view */
  if(e.pointerType!=='mouse'&&e.clientX<window.innerWidth*.45&&e.clientY>window.innerHeight*.55&&mv.id===null){
    mv.id=e.pointerId;mv.x=e.clientX;mv.y=e.clientY;stick.classList.add('active');stick.style.left=(e.clientX-66)+'px';stick.style.top=(e.clientY-66)+'px';
  }else if(lk.id===null){lk.id=e.pointerId;lk.x=e.clientX;lk.y=e.clientY;}
  else if(tw.id===null){tw.id=e.pointerId;tw.x=e.clientX;tw.y=e.clientY;tw.a=null;}
  try{canvas.setPointerCapture(e.pointerId);}catch(_){}
});
canvas.addEventListener('pointermove',function(e){
  if(e.pointerId===mv.id){var dx=e.clientX-mv.x,dy=e.clientY-mv.y,d=Math.hypot(dx,dy),m=55;if(d>m){dx*=m/d;dy*=m/d;}input.x=dx/m;input.y=dy/m;knob.style.transform='translate('+dx+'px,'+dy+'px)';}
  else if(e.pointerId===lk.id||e.pointerId===tw.id){
    var f=e.pointerId===lk.id?lk:tw;
    if(tw.id===null){P.yaw-=(e.clientX-lk.x)*.0065;lk.x=e.clientX;lk.y=e.clientY;}
    else{ /* two fingers: the field turns with the twist */
      f.x=e.clientX;f.y=e.clientY;var dx2=tw.x-lk.x,dy2=tw.y-lk.y;
      if(Math.hypot(dx2,dy2)>30){var a=Math.atan2(dy2,dx2);if(tw.a!==null)P.yaw+=angDiff(a,tw.a);tw.a=a;}
    }
    P.aimT=0;
  }
});
function up(e){
  if(e.pointerId===mv.id){mv.id=null;input.x=input.y=0;stick.classList.remove('active');stick.style.left=stick.style.top='';knob.style.transform='';}
  if(e.pointerId===tw.id){tw.id=null;tw.a=null;}
  else if(e.pointerId===lk.id){ /* the other finger carries on looking */
    lk.id=tw.id;lk.x=tw.x;lk.y=tw.y;tw.id=null;tw.a=null;}
}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
$('#atk').addEventListener('pointerdown',function(e){e.preventDefault();if(!paused){audio();atkHeld=true;attack();}});
['pointerup','pointercancel','pointerleave'].forEach(function(n){$('#atk').addEventListener(n,function(){atkHeld=false;});});
$('#spc').addEventListener('pointerdown',function(e){e.preventDefault();if(!paused){audio();special();}});
$('#jet').addEventListener('pointerdown',function(e){e.preventDefault();if(!paused){audio();jetHeld=true;}});
['pointerup','pointercancel','pointerleave'].forEach(function(n){$('#jet').addEventListener(n,function(){jetHeld=false;});});
$('#pot').addEventListener('click',function(){if(!paused){audio();drink();}});
$('#bUse').addEventListener('click',function(){if(!paused&&L.spot){audio();L.spot.fn();}});
$('#gunbox').addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();if(!paused){audio();showRack($('#rack').hidden);}});
$('#rack').addEventListener('pointerdown',function(e){var b=e.target.closest('[data-g]');if(!b||paused)return;e.preventDefault();audio();pickGun(b.dataset.g);showRack(false);});
$('#fly').addEventListener('click',function(){if(fly&&fly.t>.6)fly.t=fly.dur;});
$('#bMenu').addEventListener('click',function(){if(!paused&&L){audio();save();panelMenu();}});
$('#bMute').addEventListener('click',function(){toggleMusic();});
$('#bView').addEventListener('click',function(){if(!paused)setView(SAVE.opt.view==='first'?'third':'first');});
$('#map').addEventListener('click',tapMap);
$('#bMini').addEventListener('click',toggleAll);
$('#stat').addEventListener('click',function(e){if(!paused)tapStat();});
function setView(v){SAVE.opt.view=v;save();if(v==='first')P.yaw=P.face;else P.face=P.yaw;toast(v==='first'?'Through your visor':'Watching your hero');}
window.addEventListener('keydown',function(e){
  if(fly){if(fly.t>.6)fly.t=fly.dur;return;}
  if(paused){if(e.code==='Escape'&&H&&L&&/menu|guns|bench|locker|med|log|nav|gun/.test(panelKind))closePanel();return;}
  keys[e.code]=true;if(/Space|Arrow/.test(e.code))e.preventDefault();if(e.repeat)return;audio();
  if(e.code==='KeyE')special();else if(e.code==='KeyQ')drink();else if(e.code==='KeyH')toggleAll();else if(e.code==='KeyN')toggleMusic();else if(e.code==='KeyV')$('#bView').click();else if(e.code==='KeyM')$('#map').click();else if(e.code==='KeyF')$('#bUse').click();else if(/^Digit[0-9]$/.test(e.code)){var g=GUNS[(+e.code[5]+9)%10];if(g)pickGun(g.id);}else if(e.code==='KeyR'){var l=myGuns();pickGun(l[(l.indexOf(byId(GUNS,H.gun))+1)%l.length].id);}else if(e.code==='Escape')$('#bMenu').click();
});
window.addEventListener('keyup',function(e){keys[e.code]=false;});
window.addEventListener('blur',releaseInput);
document.addEventListener('touchmove',function(e){if(!e.target.closest('.card'))e.preventDefault();},{passive:false});
['gesturestart','gesturechange','dblclick','contextmenu'].forEach(function(n){document.addEventListener(n,function(e){e.preventDefault();});});

/* ---------- update ---------- */
/* flying: hold the button, or walk off an edge. Running dry over open space just costs a little health */
function updateJet(dt){
  var over=L.hall&&isVoid(P.x,P.z),want=H.jet&&P.fuel>0&&(over||jetHeld||keys.ShiftLeft||keys.ShiftRight);
  if(P.fall>0){P.fall-=dt;P.y-=dt*(6+(1-P.fall)*22);
    if(P.fall<=0){P.fall=0;P.y=0;P.fuel=1;P.x=P.safe?P.safe.x:L.start.x;P.z=P.safe?P.safe.z:L.start.z;P.inv=2;P.hp=Math.max(1,P.hp-maxHp()*.12);releaseInput();SFX.shield();toast('Out of fuel! A rescue beam puts you back. Land on platforms to refill.');}
    return false;}
  if(want){var top=(L.hall&&tileOf(P.x)>=L.hall.x0&&tileOf(P.x)<=L.hall.x1)?2.1:.95;P.y+=(top-P.y)*Math.min(1,dt*6);P.fuel=Math.max(0,P.fuel-dt/10);P.air=true;
    lim('jet',.13,SFX.jet);if(Math.random()<dt*30)puff(P.x+Math.sin(P.face)*.5+(Math.random()-.5)*.6,.5+P.y,P.z+Math.cos(P.face)*.5,0,-3,0,Math.random()<.5?0x60c8ff:0xffb040,.7,.3,.6);}
  else{P.air=false;if(over){P.fall=.9;SFX.hurt();return false;}P.y=Math.max(0,P.y-dt*5);if(P.y<=0)P.fuel=Math.min(1,P.fuel+dt*.75);}
  if(L.hall&&!over&&!isVoid(P.x-.9,P.z)&&!isVoid(P.x+.9,P.z)&&!isVoid(P.x,P.z-.9)&&!isVoid(P.x,P.z+.9))P.safe={x:P.x,z:P.z};
  return true;
}
function updatePlayer(dt){
  var C=byId(SUITS,H.suit);
  P.cool-=dt;P.spcd-=dt;P.inv-=dt;P.dash-=dt;P.slam-=dt;P.recoil=Math.max(0,P.recoil-dt*8);P.faceT-=dt;P.shT-=dt;
  if(P.shT<=0&&P.sh<maxSh())P.sh=Math.min(maxSh(),P.sh+maxSh()*.2*dt);
  Object.keys(P.heat).forEach(function(k){var h=P.heat[k];h.v=Math.max(0,h.v-dt*(k===H.gun&&atkHeld&&!h.lock?.12:.42));if(h.lock&&h.v<=.25)h.lock=false;});
  if(!updateJet(dt))return;
  if(L.type==='station'&&(atkHeld||keys.Space))attack();
  if(paused)return;
  if(keys.ArrowLeft)P.yaw+=2.6*dt;if(keys.ArrowRight)P.yaw-=2.6*dt;
  if(P.aimT>0){P.aimT-=dt;P.yaw+=angDiff(P.aim,P.yaw)*Math.min(1,dt*5);}
  var ix=input.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),iy=input.y+((keys.KeyS||keys.ArrowDown)?1:0)-((keys.KeyW||keys.ArrowUp)?1:0),len=Math.hypot(ix,iy);
  if(len>1){ix/=len;iy/=len;len=1;}
  P.moving=len>.08;
  if(P.moving){
    var fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw),sp=C.spd*(P.air?1.25:1);
    var dx=(rx*ix-fx*iy),dz=(rz*ix-fz*iy);moveBy(P,dx*sp*dt,dz*sp*dt,.55);P.walk+=dt*sp*1.65*len;
    if(!(P.faceT>0))P.face+=angDiff(Math.atan2(-dx,-dz),P.face)*Math.min(1,dt*12);
  }
  var near=null;L.spots.forEach(function(s){if(Math.hypot(s.x-P.x,s.z-P.z)<s.r)near=s;});
  L.spot=near;var ub=$('#bUse');ub.hidden=!near;if(near&&ub.textContent!==near.label)ub.textContent=near.label;
  if(L.type!=='station')return;
  L.chests.forEach(function(c){if(!c.open&&Math.hypot(c.x-P.x,c.z-P.z)<1.9)openChest(c);});
  var pd=Math.hypot(L.dock.x-P.x,L.dock.z-P.z);
  if(pd<1.7&&L.clear)boardShuttle();
  else if(pd<2.2&&!L.clear&&!L.told){L.told=true;toast('The dock is locked. '+left()+(left()===1?' alien':' aliens')+' left on board.');}
  else if(pd>5)L.told=false;
  if(pendingJet){pendingJet=false;panelJet();return;}
  if(pendingGun&&!mood.fight&&!L.done&&P.hp>0){var g=pendingGun;pendingGun=null;panelGun(g);}
}
function updateDoors(dt){
  L.doors.forEach(function(d){
    var near=Math.hypot(d.x-P.x,d.z-P.z)<4.2;
    if(!near)for(var i=0;i<ents.length&&!near;i++){var e=ents[i];if(!e.d.still&&(e.t!=='mimic'||e.aggro)&&Math.hypot(d.x-e.x,d.z-e.z)<(e.aggro?3:1.3)+e.r)near=true;}
    var was=d.open;d.open=clamp(d.open+(near?dt*4.5:-dt*2.5),0,1);
    if(was===0&&d.open>0&&Math.hypot(d.x-P.x,d.z-P.z)<14)SFX.slide();
    if(was!==d.open){d.l.position.x=-d.open*1.62;d.r.position.x=d.open*1.62;}
  });
}
function updateMobs(dt){
  if(L.type!=='station')return;
  L.fieldT-=dt;if(L.fieldT<=0||!L.field){L.fieldT=.35;L.field=flood(L.g,tileOf(P.x),tileOf(P.z));L.fieldA=L.hall?flood(L.g,tileOf(P.x),tileOf(P.z),true):L.field;}
  var fight=false;
  ents.slice().forEach(function(e){
    if(e.hp<=0)return;
    if(e.sucked){fight=true;return;}
    var d=e.d,m=e.md,dx=P.x-e.x,dz=P.z-e.z,dist=Math.hypot(dx,dz),vis=dist<17&&sees(e.x,e.z,P.x,P.z);
    e.cool-=dt;e.hit-=dt;e.chill=Math.max(0,e.chill-dt*.12);
    if(e.burn>0){e.burn-=dt;if(Math.random()<dt*14)puff(e.x+(Math.random()-.5)*e.r,.5+Math.random()*m.h*.5,e.z+(Math.random()-.5)*e.r,0,1.8,0,Math.random()<.5?0xff8a20:0xffd040,.8,.35,.6);hurtMob(e,e.burnD*dt,0,true);if(e.hp<=0)return;}
    var slow=1-.55*Math.min(1,e.chill);
    if(d.grow&&e.stun<=0)growMob(e,dt*slow);
    if(e.stun>0)e.stun-=dt;
    else{
      var mimic=e.t==='mimic'&&!e.aggro;
      if(vis&&dist<(mimic?3.4:d.still?14:12)&&!e.aggro){e.aggro=true;checkMimic(e);if(d.boss){SFX.roar();toast(d.n+'!');shake=.3;}}
      if(e.aggro&&dist>30&&!d.boss)e.aggro=false;
      var reach=e.r+1.2,shooter=d.shoot&&vis&&dist<13;
      if(e.aggro&&(vis||dist<14))fight=true;
      if((d.brood||e.t==='pod')&&e.aggro&&(vis||!d.still)){e.brood-=dt*slow;if(e.brood<=0&&e.kids<(d.boss?4:3)&&ents.length<34){e.brood=d.boss?7:5.5;e.kids++;var kid=spawn(d.brood||'skitter',e.x,e.z,-1);kid.mum=e;if(!kid.d.grow)kid.hp=kid.max*=.6;var ka=Math.atan2(dx,dz)+(Math.random()-.5);moveBy(kid,Math.sin(ka)*(e.r+.9),Math.cos(ka)*(e.r+.9),.5);burst(kid.x,.6,kid.z,0xffd890,12,4);SFX.hatch();}}
      if(e.wind>0){
        e.wind-=dt*slow;
        if(e.wind<=0){
          e.strike=.25;e.cool=d.boss?1.25:shooter&&dist>reach?1.6:1.2;
          if(d.boss&&dist<reach+.6){boom(e.x-Math.sin(e.yaw)*1.2,e.z-Math.cos(e.yaw)*1.2,2.2,d.shot);hurtHero(d.dmg*e.pow,d.n);}
          else if(shooter&&dist>reach)mobShoot(e);else if(!d.still&&dist<reach+.45&&(d.fly||P.y<1.3))hurtHero(d.dmg*(e.pow||1),d.n);
        }
      }else if(e.aggro&&!d.still){
        if(e.cool<=0&&(dist<reach||(shooter&&dist<11.5)))e.wind=d.boss?.65:.55;
        else if(dist>(shooter?(d.boss?4.5:6.5):reach-.35)||!vis){
          var tx=P.x,tz=P.z;
          if(!vis){ /* follow the shortest way through the corridors */
            var cx=tileOf(e.x),cz=tileOf(e.z),F=d.fly?L.fieldA:L.field,row=F[cz],best=row?row[cx]:0;
            [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(s){var v=F[cz+s[1]]&&F[cz+s[1]][cx+s[0]];if(v<best){best=v;tx=mid(cx+s[0]);tz=mid(cz+s[1]);}});}
          /* spread out instead of queueing in one spot */
          var px=0,pz=0;ents.forEach(function(o){if(o===e||o.d.still)return;var ox=e.x-o.x,oz=e.z-o.z,od=Math.hypot(ox,oz),want=e.r+o.r;if(od<want&&od>.01){px+=ox/od*(want-od);pz+=oz/od*(want-od);}});
          var mx=tx-e.x,mz=tz-e.z,md=Math.hypot(mx,mz)||1,sp=d.spd*(e.quick||1)*slow*dt,wob=e.t==='skitter'||e.t==='mini'?Math.sin(e.ph*5)*.5:0,r0=d.grow?.4:Math.min(e.r*.8,1);
          moveBy(e,(mx/md+mz/md*wob)*sp+px*dt*4,(mz/md-mx/md*wob)*sp+pz*dt*4,r0);e.yaw=Math.atan2(-mx,-mz);
        }else if(shooter&&!d.boss){var so=Math.sin(e.ph*.6+e.i)*d.spd*.5*dt;moveBy(e,dz/dist*so,-dx/dist*so,.6);}
        if(vis&&dist<14)e.yaw=Math.atan2(-dx,-dz);
      }else if(d.still){if(vis)e.yaw=Math.atan2(-dx,-dz);}
      else if(e.t!=='mimic'){ /* potter about near home */
        var wx=e.hx+Math.sin(e.ph*.3+e.i)*1.4,wz=e.hz+Math.cos(e.ph*.24+e.i*2)*1.4,ax=wx-e.x,az=wz-e.z,al=Math.hypot(ax,az);
        if(al>.25){moveBy(e,ax/al*.9*dt,az/al*.9*dt,.6);e.yaw=Math.atan2(-ax,-az);}
      }
    }
    /* far-off aliens aren't drawn at all, which keeps the iPad cool */
    var g=m.g,show=dist<30;g.visible=show;e.y=(e.y||0)+((d.fly&&e.aggro?P.y*.8:0)-(e.y||0))*Math.min(1,dt*3);g.position.set(e.x,e.y,e.z);if(!show)return;
    g.rotation.y+=angDiff(e.yaw,g.rotation.y)*Math.min(1,dt*9);
    e.bar.children[0].material.depthTest=false;var bs=(d.boss?1.6:1)/g.scale.x*(SAVE.opt.view==='first'?clamp(dist/8,.3,1):1);e.bar.scale.setScalar(bs);
    animateMob(e,dt);
    if(e.stun>0&&Math.random()<dt*5)puff(e.x+(Math.random()-.5),m.h*Math.random(),e.z+(Math.random()-.5),0,.3,0,0xa0ecff,.6,.4,.7);
  });
  mood.fight=fight;
}
function mobShoot(e){
  var a=Math.atan2(-(P.x-e.x),-(P.z-e.z)),fan=[0],i,v=e.d.boss?8.5:9;
  if(e.d.boss){e.pat++;if((e.t==='kraken'||e.t==='overmind')&&e.pat%2===0){fan=[];for(i=0;i<12;i++)fan.push(i/12*6.283);v=6.5;}else fan=e.t==='overmind'?[-.44,-.22,0,.22,.44]:[-.28,0,.28];}
  SFX.spit();
  fan.forEach(function(s){
    var g=new THREE.Group(),c=e.d.shot,big=e.d.boss?.28:.2;ball(big,c,0,0,0,g,true);ball(big*.6,0xffffff,0,0,-.05,g,true);glow(c,big*6.5,0,0,0,g);g.position.set(e.x,1.2,e.z);world.add(g);
    shots.push({g:g,x:e.x,z:e.z,ox:0,oz:0,y:1.2+(e.y||0),ty:1.2+P.y,age:0,dir:a+s,v:v,life:1.9,dmg:e.d.dmg*(e.d.boss?.75:1)*e.pow,mine:false,from:e.d.n,col:c});});
}
function updateShots(dt){
  for(var i=shots.length-1;i>=0;i--){
    var s=shots[i],gone=false;s.life-=dt;s.age+=dt;
    if(s.lob){var k=Math.min(1,s.age/.5);s.g.position.set(s.sx+(s.tx-s.sx)*k,1.2+Math.sin(k*Math.PI)*1.6-k*1,s.sz+(s.tz-s.sz)*k);s.g.rotation.x+=dt*12;if(k>=1){world.remove(s.g);shots.splice(i,1);explode(s.tx,s.tz,4.4,s.dmg,0xff9030,true);}continue;}
    if(s.home&&s.age>.08){var bt=null,bd=9;ents.forEach(function(e){if(s.hits.indexOf(e)>=0||(e.t==='mimic'&&!e.aggro))return;var d=Math.hypot(e.x-s.x,e.z-s.z);if(d<bd){bd=d;bt=e;}});if(bt)s.dir+=clamp(angDiff(Math.atan2(-(bt.x-s.x),-(bt.z-s.z)),s.dir),-dt*8,dt*8);}
    var n=Math.max(1,Math.ceil(s.v*dt/.3)),vx=-Math.sin(s.dir)*s.v*dt/n,vz=-Math.cos(s.dir)*s.v*dt/n;
    for(var q=0;q<n&&!gone;q++){
      s.x+=vx;s.z+=vz;
      if(isWall(s.x,s.z)){gone=true;s.x-=vx;s.z-=vz;break;}
      if(s.mine){
        for(var j=0;j<ents.length;j++){var e=ents[j];if(e.t==='mimic'&&!e.aggro&&s.age<.05)continue;if(Math.hypot(e.x-s.x,e.z-s.z)<e.r+.25+(s.rad||0)&&(!s.hits||s.hits.indexOf(e)<0)){
          if(s.rocket){gone=true;break;}
          hurtMob(e,s.dmg,.22);if(s.pierce)s.hits.push(e);else gone=true;break;}}
        if(!gone)for(j=0;j<L.barrels.length;j++){var b=L.barrels[j];if(Math.hypot(b.x-s.x,b.z-s.z)<.65){if(!s.rocket)hitBarrel(b,s.dmg);gone=true;break;}}
      }else if(Math.hypot(P.x-s.x,P.z-s.z)<.75){hurtHero(s.dmg,s.from);gone=true;}
    }
    if(gone||s.life<=0){world.remove(s.g);shots.splice(i,1);
      if(s.rocket)explode(s.x,s.z,3.8,s.dmg,0xff9030,true);else if(gone){puff(s.x,s.y||1.2,s.z,0,.5,0,s.col,1.1,.16,.8);burst(s.x,s.y||1.2,s.z,s.col,2,3);}}
    else{var f=Math.max(0,1-s.age*6);s.g.position.set(s.x+s.ox*f,s.y+((s.ty||1.15)-s.y)*(1-(s.mine?f:Math.max(0,1-s.age*1.6))),s.z+s.oz*f);s.g.rotation.y=s.dir;if(s.rocket&&Math.random()<.7)puff(s.x,1.15,s.z,0,.4,0,0xffa040,.8,.3,.5);if(s.home)s.g.rotation.z+=dt*14;}
  }
}
function updateBots(dt){
  for(var i=L.bots.length-1;i>=0;i--){var b=L.bots[i];b.t-=dt;b.cool-=dt;
    if(b.t<=0){world.remove(b.g);burst(b.x,.8,b.z,0x60d0ff,14,4);L.bots.splice(i,1);continue;}
    var best=null,bd=12;ents.forEach(function(e){if(e.t==='mimic'&&!e.aggro)return;var d=Math.hypot(e.x-b.x,e.z-b.z);if(d<bd&&sees(b.x,b.z,e.x,e.z)){bd=d;best=e;}});
    var h=b.g.userData.head;if(!best){h.rotation.y+=dt;continue;}
    var dir=Math.atan2(-(best.x-b.x),-(best.z-b.z));h.rotation.y+=angDiff(dir,h.rotation.y)*Math.min(1,dt*14);
    if(b.cool<=0){b.cool=.2;var ox=P.x,oz=P.z;P.x=b.x;P.z=b.z;shoot(GUNS[0],dir,power()*7,[b.x,.95,b.z]);P.x=ox;P.z=oz;SFX.rat();}}
}
function updateFx(dt,t){
  for(var i=parts.length-1;i>=0;i--){var p=parts[i];p.t-=dt;p.vy-=11*dt;p.m.position.x+=p.vx*dt;p.m.position.y=Math.max(.08,p.m.position.y+p.vy*dt);p.m.position.z+=p.vz*dt;p.m.rotation.x+=dt*7;p.m.rotation.y+=dt*5;p.m.scale.setScalar(Math.max(.01,Math.min(1,p.t*2)));
    if(p.t<=0){world.remove(p.m);parts.splice(i,1);}}
  for(i=puffs.length-1;i>=0;i--){var u=puffs[i];u.t-=dt;if(u.t<=0){world.remove(u.s);puffs.splice(i,1);continue;}var k=u.t/u.life,o=u.s.position;o.x+=u.vx*dt;o.y=Math.max(.15,o.y+u.vy*dt);o.z+=u.vz*dt;u.s.scale.setScalar(u.size*(.35+Math.sin(k*Math.PI)*.8));}
  for(i=segs.length-1;i>=0;i--){var s=segs[i];s.t-=dt;if(s.t<=0){world.remove(s.m);segs.splice(i,1);}else{var w=s.w*(.3+.7*s.t/s.life);s.m.scale.x=s.m.scale.z=w;}}
  flash.intensity=Math.max(0,flash.intensity-dt*16);
  for(var j=coinsFx.length-1;j>=0;j--){var c=coinsFx[j],m=c.m;c.t+=dt;m.rotation.y+=dt*9;
    if(c.t<.6){c.vy-=14*dt;m.position.x+=c.vx*dt*.5;m.position.z+=c.vz*dt*.5;m.position.y=Math.max(.2,m.position.y+c.vy*dt);}
    else{var q=Math.min(1,dt*10);m.position.x+=(P.x-m.position.x)*q;m.position.y+=(1-m.position.y)*q;m.position.z+=(P.z-m.position.z)*q;
      if(c.t>1.1||Math.hypot(P.x-m.position.x,P.z-m.position.z)<.4){world.remove(m);coinsFx.splice(j,1);}}}
  if(L.holo){L.holo.rotation.y=t*.5;L.holo.position.y=1.75+Math.sin(t*1.5)*.08;}
  L.labels.forEach(function(s){s.visible=Math.hypot(s.position.x-P.x,s.position.z-P.z)<14;});
  if(L.dock)L.dock.pad.scale.setScalar(L.clear?1+Math.sin(t*4)*.08:1);
}

/* ---------- camera & hero animation ---------- */
function updateCamera(dt,t){
  var first=SAVE.opt.view==='first',m=P.model,fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),mv2=P.moving&&!paused;
  m.g.visible=!first;m.g.position.set(P.x,P.y+(P.slam>0?Math.sin(P.slam/.4*Math.PI)*.9:0),P.z);
  var tilt=P.dash>0?-.5:0;m.g.rotation.y=P.face;
  /* legs follow the walking direction even while the gun points elsewhere */
  P.amp=(P.amp||0)+((mv2?1:0)-(P.amp||0))*Math.min(1,dt*10);var s=Math.sin(P.walk)*.62*P.amp,c=Math.cos(P.walk);
  m.legs[0].rotation.x=s;m.legs[1].rotation.x=-s;m.legs[0].userData.knee.rotation.x=-Math.max(0,c)*.75*P.amp;m.legs[1].userData.knee.rotation.x=-Math.max(0,-c)*.75*P.amp;
  m.arms[1].rotation.set(.85,0,-.2);m.arms[1].userData.el.rotation.x=.75-P.recoil*.1;
  m.arms[0].rotation.set(1.12,0,.62);m.arms[0].userData.el.rotation.x=.55;
  m.hold.position.z=-.42+P.recoil*.09;m.hold.rotation.x=P.recoil*.07;
  m.body.position.y=Math.abs(c)*.07*P.amp+Math.sin(t*2)*.012;m.body.rotation.x=tilt-.07*P.amp;
  m.jets.forEach(function(j,i){j.visible=P.air||P.dash>0;j.scale.set(1,(P.dash>0?1.8:1)+Math.sin(t*40+i)*.2,1);});
  shake=Math.max(0,shake-dt*1.1);var sx=(Math.random()-.5)*shake,sy=(Math.random()-.5)*shake;
  if(first){var bob=Math.sin(P.walk*2)*.045*P.amp;
    camera.position.set(P.x+sx,1.72+bob+sy+P.y,P.z);camera.lookAt(P.x+fx*5+sx,1.5+sy+P.y*.8,P.z+fz*5);
  }else{var hub=L.type==='ship',back=hub?6:4.6,hi=hub?9:7.9;
    camera.position.set(P.x-fx*back+sx,hi+sy+Math.max(0,P.y)*.7,P.z-fz*back+sx);camera.lookAt(P.x+fx*1.6+sx,.8,P.z+fz*1.6);}
  cutWalls(first?null:{x:fx,z:fz});
  lamp.position.set(P.x,3.1+Math.max(0,P.y),P.z);
  if(vm){vm.visible=first;var w=vm;w.position.set(.36+Math.sin(P.walk)*.012*P.amp,-.4+Math.abs(c)*.014*P.amp-(P.cool>.5?.03:0),-.85+P.recoil*.09);w.rotation.set(P.recoil*.06,.05,0);w.scale.setScalar(.92);}
}

/* ---------- HUD ---------- */
var mapC=$('#map'),mapX=mapC.getContext('2d');
function drawMap(){
  var W=L.W,HT=L.HT,px=tileOf(P.x),pz=tileOf(P.z),x,y,rad=3;
  for(y=Math.max(0,pz-rad);y<=Math.min(HT-1,pz+rad);y++)for(x=Math.max(0,px-rad);x<=Math.min(W-1,px+rad);x++)L.seen[y*W+x]=1;
  var s=mapC.width/Math.max(W,HT),ox=(mapC.width-W*s)/2,oy=(mapC.height-HT*s)/2,n=left();mapX.clearRect(0,0,mapC.width,mapC.height);mapX.save();mapX.translate(ox,oy);
  for(y=0;y<HT;y++)for(x=0;x<W;x++){if(!L.seen[y*W+x])continue;mapX.fillStyle=['#4a86b0','#1c3450','#080c22'][L.g[y][x]];mapX.fillRect(x*s,y*s,s+.6,s+.6);}
  function dot(wx,wz,c,r,all){if(!all&&!L.seen[tileOf(wz)*W+tileOf(wx)])return;mapX.fillStyle=c;mapX.beginPath();mapX.arc(wx/T*s,wz/T*s,r*s,0,7);mapX.fill();}
  L.doors.forEach(function(d){if(L.seen[tileOf(d.z)*W+tileOf(d.x)]){mapX.fillStyle='#ffc040';mapX.fillRect((d.x/T-(d.ns?.12:.5))*s,(d.z/T-(d.ns?.5:.12))*s,(d.ns?.24:1)*s,(d.ns?1:.24)*s);}});
  L.chests.forEach(function(c){if(!c.open)dot(c.x,c.z,c.gold||c.jet?'#ffd040':'#60f0d8',c.gold||c.jet?.7:.42);});
  if(L.dock)dot(L.dock.x,L.dock.z,L.clear?'#50ff90':'#c0d0e0',.8,L.clear);
  ents.forEach(function(e){if(e.t!=='mimic'||e.aggro)dot(e.x,e.z,'#ff4a5a',e.d.boss?.9:.42,n<=4);});
  mapX.translate(P.x/T*s,P.z/T*s);mapX.rotate(-(SAVE.opt.view==='first'?P.yaw:P.face));
  mapX.fillStyle='#fff';mapX.strokeStyle='#0a2038';mapX.lineWidth=2;mapX.beginPath();mapX.moveTo(0,-s*1.1);mapX.lineTo(s*.75,s*.75);mapX.lineTo(-s*.75,s*.75);mapX.closePath();mapX.fill();mapX.stroke();mapX.restore();
}
function updateHud(){
  if(!H||!L)return;var C=byId(SUITS,H.suit),mh=maxHp(),ms=maxSh(),st=L.type==='station';
  $('#hname').textContent=H.name;$('#hlvl').textContent='Lv '+H.level;
  $('#hpf').style.width=clamp(P.hp/mh*100,0,100)+'%';$('#hpt').textContent=Math.ceil(Math.max(0,P.hp))+' / '+mh;
  $('#shf').style.width=clamp(P.sh/ms*100,0,100)+'%';$('#xpf').style.width=clamp(H.xp/xpNeed()*100,0,100)+'%';
  $('#coins').textContent=H.coins;$('#zone').textContent=L.name;$('#floor').textContent=st?'Sector '+H.sector+', '+L.theme.n:'';
  /* the arrow points at the dock once clear, or at the last few aliens */
  var n=st?left():0,to=null;if(st){if(L.clear)to=L.dock;else if(n<=4){var bd=1e9;ents.forEach(function(e){if(e.t==='mimic'&&!e.aggro)return;var d=Math.hypot(e.x-P.x,e.z-P.z);if(d<bd){bd=d;to=e;}});}}
  $('#goalt').textContent=!st?'':L.clear?'Get to the shuttle':L.boss?'Defeat '+L.boss.d.n:'Aliens left: '+n;
  var bb=$('#bossbar'),bo=st&&L.boss&&L.boss.aggro?L.boss:null;bb.hidden=!bo;if(bo){$('#bossf').style.width=clamp(bo.hp/bo.max*100,0,100)+'%';bb.classList.toggle('ready',holeReady());}
  var ar=$('#arrow');ar.style.display=to?'':'none';if(to)ar.style.transform='rotate('+(-angDiff(yawTo(to.x,to.z),P.yaw))+'rad)';
  $('#potn').textContent=H.meds;$('#spcI').textContent=C.e;
  $('#spc').style.setProperty('--cd',P.spcd>0?Math.round(P.spcd/P.spcdMax*360)+'deg':'0deg');
  $('#jet').style.setProperty('--fu',Math.round(P.fuel*360)+'deg');$('#jet').classList.toggle('low',P.fuel<.3);
  var ht=gunHeat();$('#heatf').style.width=ht.v*100+'%';$('#gunbox').classList.toggle('hot',ht.lock);$('#gunbox').classList.toggle('ready',st&&holeReady());$('#rack').classList.toggle('ready',st&&holeReady());
}
var fv=new THREE.Vector3();
function updateFloats(dt){
  var w=window.innerWidth,h=window.innerHeight;
  for(var i=floats.length-1;i>=0;i--){var f=floats[i];f.t-=dt;f.p.y+=dt*1.3;
    if(f.t<=0){f.d.remove();floats.splice(i,1);continue;}
    fv.copy(f.p).project(camera);f.d.style.display=fv.z<1?'':'none';f.d.style.transform='translate('+((fv.x+1)/2*w)+'px,'+((1-fv.y)/2*h)+'px) translate(-50%,-50%)';f.d.style.opacity=Math.min(1,f.t*2);}
}

/* ---------- loop ---------- */
var last=performance.now(),Tm=0,hudT=0,saveT=0;
function frame(now){requestAnimationFrame(frame);var dt=Math.min(.05,(now-last)/1000);last=now;step3d(dt);}
function step3d(dt){
  Tm+=dt;
  if(fly){stepFlight(dt);return;}
  if(preview){preview.a+=dt;var m=preview.m;m.g.rotation.y=Math.sin(preview.a*.6)*.9;m.arms[1].rotation.set(.85,0,-.2);m.arms[1].userData.el.rotation.x=.75;m.arms[0].rotation.set(1.12,0,.62);m.arms[0].userData.el.rotation.x=.55;m.body.position.y=Math.sin(preview.a*2.4)*.02;
    renderer.clear();renderer.render(preview.scene,preview.cam);return;}
  if(!L||!H){if(panelKind==='title')stepTitle(dt);else renderer.clear();return;}
  if(!paused){
    updatePlayer(dt);
    if(!paused&&L&&!L.done){updateDoors(dt);updateMobs(dt);if(!paused){updateShots(dt);updateBots(dt);updateStrikes(dt);updateHole(dt);}}
    saveT+=dt;if(saveT>5){saveT=0;save();}
  }else mood.fight=false;
  if(!L)return;
  updateFx(dt,Tm);updateCamera(dt,Tm);updateFloats(dt);
  hudT-=dt;if(hudT<=0){hudT=.1;updateHud();showMute();drawMap();}
  renderer.clear();renderer.render(scene,camera);
  if(SAVE.opt.view==='first'){renderer.clearDepth();renderer.render(vmScene,vmCam);}
}
window.addEventListener('pagehide',function(){if(H&&L)save();});
document.addEventListener('visibilitychange',function(){if(document.hidden){releaseInput();if(H&&L)save();}else checkUpdate();});
setInterval(checkUpdate,300000);

resize();showMute();showBoxes();panelTitle();$('#loading').hidden=true;checkUpdate();
if(/^\?v=/.test(location.search)&&history.replaceState)history.replaceState(null,'',location.pathname); /* tidy up after an update */
requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(r){return r.update();}).catch(function(){});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
/* for automated tests */
if(/[?&]test\b/.test(location.search))window.__sl={step:step3d,get H(){return H;},get L(){return L;},get P(){return P;},get ents(){return ents;},get shots(){return shots;},get fly(){return fly;},get paused(){return paused;},SAVE:function(){return SAVE;},mid:mid,tileOf:tileOf,flood:flood,sees:sees,hurtMob:hurtMob,genStation:genStation,offers:offers,acts:acts,GUNS:GUNS,MOBS:MOBS,HELMS:HELMS,PACKS:PACKS,SUITS:SUITS,THEMES:THEMES,cleanSave:cleanSave,maxHp:maxHp,special:special,drink:drink,pickGun:pickGun,buildLevel:buildLevel,hold:function(v){atkHeld=v;},input:input,thumb:thumb,mobModel:mobModel,animateMob:animateMob,yell:yell,heroModel:heroModel,left:left,saveNow:save,info:function(){return renderer.info.render;},renderer:renderer};
})();
