/* ---------- UI ---------- */
function $(s){return document.querySelector(s);}
var overlay=$('#overlay'),card=$('#card'),paused=true,preview=null,draft=null,panelKind='',pending=null;
function openPanel(kind,html){
  panelKind=kind;card.innerHTML=html;card.scrollTop=0;overlay.hidden=false;paused=true;releaseInput();showRack(false);
  overlay.className=kind==='create'?'side':kind==='title'?'title':'';document.body.classList.toggle('menu',kind==='title'||kind==='create');
}
function closePanel(){overlay.hidden=true;paused=false;panelKind='';document.body.classList.remove('menu');}
function btn(act,label,cls,extra){return '<button class="'+(cls||'chip')+'" data-act="'+act+'" '+(extra||'')+'>'+label+'</button>';}
function xbtn(act){return btn(act,'✕','x','aria-label="Close"');}
function pic(kind,id){return '<img class="pic '+kind+'" alt="" src="'+thumb(kind,id)+'">';}

var toastEl=$('#toast'),toastTimer=0;
function toast(m){toastEl.textContent=m;toastEl.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(function(){toastEl.hidden=true;},3800);}
var floats=[];
function floatText(x,y,z,txt,color){
  if(floats.length>22)return;var d=document.createElement('div');d.className='float';d.textContent=txt;d.style.color=color;$('#floats').appendChild(d);
  floats.push({d:d,p:new THREE.Vector3(x,y,z),t:.9});
}

function heroLine(h){return (h.won?'Galaxy hero · ':'')+'Level '+h.level+' '+byId(SUITS,h.suit).n+' · sector '+h.sector;}
function dot(h){return '<div class="face"><i class="hel" style="background:'+hexs(h.color)+'"><i style="background:'+hexs(h.visor)+'"></i></i></div>';}
/* deleting always asks first */
function panelDelete(id){
  var h=SAVE.heroes.filter(function(x){return x.id===id;})[0];if(!h){panelTitle();return;}
  openPanel('delete','<h2 class="h">Are you sure?</h2><div class="trow">'+dot(h)+'<div class="grow"><b>'+esc(h.name)+'</b><span>'+heroLine(h)+'</span></div></div><p>'+esc(h.name)+' and everything they have earned will be gone for good.</p>'+
    '<div class="actions">'+btn('delyes','Yes, delete','chip','data-id="'+h.id+'"')+btn('title','No, keep '+esc(h.name),'go')+'</div>');
}
function panelTitle(){
  stopPreview();
  var list=SAVE.heroes.slice().sort(function(a,b){return b.played-a.played;}).map(function(h){
    return '<div class="trow">'+dot(h)+'<div class="grow"><b>'+esc(h.name)+'</b><span>'+heroLine(h)+'</span></div>'+
      btn('del','🗑','chip','data-id="'+h.id+'" aria-label="Delete '+esc(h.name)+'"')+btn('play','Play','go sm','data-id="'+h.id+'"')+'</div>';}).join('');
  openPanel('title','<h1>Space Lasers</h1><p>Aliens have taken over the stations. Suit up and take them back.</p>'+list+
    '<div class="actions center">'+btn('new',SAVE.heroes.length?'+ New hero':'Make your hero','go')+'</div>'+
    '<div class="actions center">'+(SAVE.heroes.length?btn('export','💾 Save to file'):'')+btn('import','📂 Load from file')+btn('update','🔄 Check for updates')+btn('mute',SAVE.opt.music?'🎵 Music on':'🔇 Music off')+'</div>'+
    '<p class="ver">Version '+VERSION+'</p><p class="ver" id="offl">'+offlineNote+'</p>');
  checkOffline();
}
/* say plainly whether the game is saved on this device, and put it back if it has been cleared */
var offlineNote='';
function checkOffline(){
  if(!('serviceWorker' in navigator)||!window.caches||location.protocol.indexOf('http')!==0)return;
  function say(t){offlineNote=t;var el=$('#offl');if(el)el.textContent=t;}
  if(!offlineNote)say('Saving for offline play...');
  navigator.serviceWorker.ready.then(function(){return caches.open('spacelasers-app');}).then(function(c){
    return Promise.all(['index.html'].map(function(f){return c.match(f).then(function(m){return m||c.add(f);});}));
  }).then(function(){say('✓ Ready to play offline');}).catch(function(){say('Not saved for offline yet. Open once with a connection.');});
}
var NAMES=['Ace','Blaze','Comet','Dash','Echo','Flint','Gemma','Hawk','Indigo','Jett','Kai','Luna','Milo','Nova','Orbit','Piper','Quinn','Rocket','Skye','Turbo','Vega','Zara'];
var SUR=['Starfire','Moonwalker','Steel','Nebula','Thunder','Skylark','Photon','Quasar','Bolt','Cosmos','Ryder','Solar'];
function randomName(){return (pick(NAMES)+' '+pick(SUR)).slice(0,18);}
function sw(act,list,cur,name){return '<div class="chips">'+list.map(function(c,i){return btn(act,'','sw','data-v="'+c+'" aria-label="'+name+' '+(i+1)+'" aria-pressed="'+(c===cur)+'" style="background:'+hexs(c)+'"');}).join('')+'</div>';}
function panelCreate(){
  var C=byId(SUITS,draft.suit),keep=card.scrollTop,was=panelKind==='create';
  openPanel('create',xbtn('title')+'<h2 class="h">New hero</h2>'+
    '<div class="namerow"><input id="nm" maxlength="18" autocomplete="off" aria-label="Hero name" value="'+esc(draft.name)+'">'+btn('rname','🎲 Name')+btn('rand','Surprise me')+'</div>'+
    '<h3>Suit</h3><div class="chips">'+SUITS.map(function(c){return btn('suit',c.e+' '+c.n,'chip','data-v="'+c.id+'" aria-pressed="'+(c.id===draft.suit)+'"');}).join('')+'</div>'+
    '<p class="note">'+C.d+'. Health '+C.hp+', shield '+C.sh+'. Power: '+C.sp+', '+C.spd2.charAt(0).toLowerCase()+C.spd2.slice(1)+'.</p>'+
    '<h3>Suit colour</h3>'+sw('color',COLORS,draft.color,'Colour')+'<h3>Visor and lights</h3>'+sw('visor',VISORS,draft.visor,'Visor')+
    '<div class="actions center">'+btn('create','Start mission','go')+'</div>');
  if(was)card.scrollTop=keep;
  showPreview();
}
function showPreview(){
  if(!preview){preview={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(40,1,.1,50),m:null,a:0};
    preview.scene.background=new THREE.Color(0x060c1a);preview.scene.add(new THREE.HemisphereLight(0xe0ecff,0x2a3450,.85));var d=new THREE.DirectionalLight(0xffffff,.7);d.position.set(-3,5,-4);preview.scene.add(d);
    cyl(1,1.15,.24,0x343c48,0,-.13,0,preview.scene,24);ring(1.05,.04,0x40e0ff,0,0,0,preview.scene,true).rotation.x=Math.PI/2;glow(0x40a0ff,6,0,1,2,preview.scene,.4);
    for(var i=0;i<90;i++)ball(.02,0xffffff,(Math.random()-.5)*12,Math.random()*8-3,2+Math.random()*4,preview.scene,true);}
  if(preview.m)preview.scene.remove(preview.m.g);
  preview.m=heroModel(draft,'ak');preview.scene.add(preview.m.g);framePreview();
}
/* shift the camera so the hero sits in the space the card leaves free */
function framePreview(){
  var w=window.innerWidth,h=window.innerHeight,c=preview.cam;c.aspect=w/h;c.position.set(0,1.7,-5.6);c.lookAt(0,1.05,0);
  if(w>h){c.fov=38;c.setViewOffset(w,h,w*.28,0,w,h);}else{c.fov=66;c.setViewOffset(w,h,0,h*.33,w,h);}
  c.updateProjectionMatrix();
}
function stopPreview(){if(preview){if(preview.m)preview.scene.remove(preview.m.g);preview=null;}}

function arrive(){
  if(L.type==='station')toast(L.clear?L.name+' is clear. The shuttle is at the dock.':L.name+', '+L.theme.n+'. '+(L.boss?'Something enormous is in here.':'Clear out every alien.'));
  else toast(H.run?'Your mission on '+H.dest.n+' is still going.':'Pick your next mission at the star map.');
}
function enter(to){save();if(to==='station'&&H.run)P.hp=Math.max(P.hp,1);H.place=to;releaseInput();SFX.door();
  if(to==='station'&&H.run)H.run.hp=Math.round(P.hp);buildLevel();save();updateHud();arrive();}
function startHero(h){H=h;SAVE.cur=h.id;audio();stopPreview();P.hp=0;buildLevel();closePanel();updateHud();save();arrive();}
function panelMenu(){
  var o=SAVE.opt,C=byId(SUITS,H.suit);
  openPanel('menu',xbtn('resume')+'<h2 class="h">'+esc(H.name)+'</h2><p>'+heroLine(H)+'</p>'+
    '<div class="stat"><div><b>'+maxHp()+'</b><span>Health</span></div><div><b>'+maxSh()+'</b><span>Shield</span></div><div><b>'+H.xp+'/'+xpNeed()+'</b><span>XP</span></div><div><b>'+H.kills+'</b><span>Aliens</span></div></div>'+
    '<p class="note">'+C.e+' '+C.sp+': '+C.spd2.charAt(0).toLowerCase()+C.spd2.slice(1)+'.</p>'+
    '<div class="row"><span>View</span><span class="chips">'+[['third','See my hero'],['first','Through my visor']].map(function(v){return btn('view',v[1],'chip','data-v="'+v[0]+'" aria-pressed="'+(o.view===v[0])+'"');}).join('')+'</span></div>'+
    '<div class="row"><span>Music</span><span class="chips">'+['Off','Soft','Medium','Loud'].map(function(n,i){return btn('music',n,'chip','data-v="'+i+'" aria-pressed="'+(o.music===i)+'"');}).join('')+'</span></div>'+
    '<div class="row"><span>Sound effects</span>'+btn('sfx',o.sfx?'On':'Off','chip','aria-pressed="'+o.sfx+'"')+'</div>'+
    '<div class="actions center">'+btn('guns','🔫 Weapons')+btn('log','👾 Alien log')+(L.type==='station'?btn('toship','🚀 Back to the shuttle'):'')+'</div>'+
    '<div class="actions center">'+btn('export','💾 Save to file')+btn('import','📂 Load from file')+btn('update','🔄 Check for updates')+'</div>'+
    '<p class="note">Walk with your left thumb, low on the screen. Drag elsewhere to look around, or twist two fingers to turn. Hold the red button to fire; tap the weapon box to switch. Keys: WASD move, arrows or drag turn, Space fire, 1 to 9 weapons, E power, Shift jetpack, Q med kit, V view.</p>'+
    '<div class="actions">'+btn('quit','Change hero','link')+btn('resume','Resume','go')+'</div><p class="ver">Version '+VERSION+'</p>');
}
function faceRow(e,name,sub,right){return '<div class="trow"><div class="face">'+e+'</div><div class="grow"><b>'+name+'</b><span>'+sub+'</span></div>'+right+'</div>';}
function gunNote(g){return g.id==='star'?'Beat the Overmind in sector '+FINAL:'Unlocks at level '+g.lv;}
function panelGuns(){
  openPanel('guns',xbtn('menu')+'<h2 class="h">Weapons</h2>'+GUNS.map(function(g){var own=ownsGun(g,H);
    return faceRow(own?pic('gun',g.id):'🔒',g.n,own?g.d+(H.up[g.id]?'. Power +'+H.up[g.id]:''):gunNote(g),own?(H.gun===g.id?'<span class="tagx">In hand</span>':btn('hold','Use','go sm','data-v="'+g.id+'"')):'');}).join('')+'<p class="note">Upgrade them at the bench in your shuttle.</p>');
}
function upCost(g){return Math.round((60+g.lv*14)*Math.pow(1.42,H.up[g.id]||0));}
function panelBench(){
  openPanel('bench',xbtn('resume')+'<h2 class="h">Weapon bench</h2><p>You have <b>'+H.coins+'</b> credits. Each upgrade adds 15% power.</p>'+GUNS.map(function(g){
    var own=ownsGun(g,H),n=H.up[g.id]||0,c=upCost(g);
    return faceRow(own?pic('gun',g.id):'🔒',g.n,own?g.id==='hole'?'Already as strong as physics allows':'<i class="pips">'+'●'.repeat(n)+'○'.repeat(10-n)+'</i>':gunNote(g),!own||g.id==='hole'?'':n>=10?'<span class="tagx">Maxed</span>':btn('upgun',c+' 💠','go sm','data-v="'+g.id+'"'+(H.coins<c?' disabled':'')));}).join(''));
}
function lookRows(list,kind,cur){
  return list.filter(function(t){return !t.prize||H.own.indexOf(t.id)>=0;}).map(function(t){var own=!t.cost&&!t.prize||H.own.indexOf(t.id)>=0;
    return faceRow(pic(kind,t.id),t.n,own?'Yours':t.cost+' credits',cur===t.id?'<span class="tagx">Wearing</span>':btn(own?'wear':'buylook',own?'Wear':t.cost+' 💠','go sm','data-k="'+kind+'" data-v="'+t.id+'"'+(!own&&H.coins<t.cost?' disabled':'')));}).join('');
}
function panelLocker(){
  openPanel('locker',xbtn('resume')+'<h2 class="h">Suit locker</h2><p>You have <b>'+H.coins+'</b> credits.</p><h3>Suit colour</h3>'+sw('recolor',COLORS,H.color,'Colour')+'<h3>Visor and lights</h3>'+sw('revisor',VISORS,H.visor,'Visor')+
    '<h3>Helmets</h3>'+lookRows(HELMS,'helm',H.helm)+'<h3>Backpacks</h3>'+lookRows(PACKS,'pack',H.pack));
}
function shopCost(k){return k==='meds'?30:k==='arm'?Math.round(110*Math.pow(1.75,H.arm)):Math.round(90*Math.pow(1.7,H.shd));}
function panelMed(){
  function row(k,e,n,d,max){var c=shopCost(k);return faceRow(e,n,d,max?'<span class="tagx">Maxed</span>':btn('buy',c+' 💠','go sm','data-v="'+k+'"'+(H.coins<c?' disabled':'')));}
  openPanel('med',xbtn('resume')+'<h2 class="h">Med bay</h2><p>All patched up. You have <b>'+H.coins+'</b> credits.</p>'+
    row('meds','💊','Med kit','You have '+H.meds,H.meds>=99)+row('arm','🦾','Armour plates','Level '+H.arm+' of 8, aliens hurt 7% less each',H.arm>=8)+row('shd','🛡️','Shield generator','Level '+H.shd+' of 8, +14 shield each',H.shd>=8));
}
function panelLog(){
  var ids=Object.keys(MOBS).filter(function(k){return k!=='mini';}),n=ids.filter(function(k){return H.seen[k];}).length;
  openPanel('log',xbtn('resume')+'<h2 class="h">Alien log: '+n+' of '+ids.length+'</h2><div class="grid">'+ids.map(function(k){var d=MOBS[k];
    return H.seen[k]?'<div class="acard">'+pic('mob',k)+'<div class="n">'+d.n+' ×'+H.seen[k]+'</div><div class="s">'+d.d+'</div></div>':'<div class="acard lock"><div class="e">?</div><div class="n">'+(d.boss?'Unknown boss':'Not met yet')+'</div></div>';}).join('')+'</div>');
}
function panelNav(){
  var o=offers(H.sector,H.nav),b=bossFor(H.sector),chips='';
  for(var f=1;f<=H.deep;f++)chips+=btn('sector',(bossFor(f)?'👾 ':'')+f,'chip','data-v="'+f+'" aria-pressed="'+(f===H.sector)+'"');
  openPanel('nav',xbtn('resume')+'<h2 class="h">Star map: sector '+H.sector+'</h2>'+
    (H.run&&H.dest?faceRow(KINDS[H.dest.k].e,esc(H.dest.n),'Mission under way',btn('cont','Go back in','go sm'))+'<p class="note">Flying somewhere else abandons this one.</p>':'')+
    (b?'<p class="note warnp">⚠️ Huge life signs in this sector: '+MOBS[b].n+'.</p>':'')+
    o.map(function(d,i){var k=KINDS[d.k];return faceRow(k.e,esc(d.n),k.n+', '+THEMES[d.th].n+(H.jet&&!b?'. Great hall':'')+(d.k==='distress'?'. More aliens, best pay':d.k==='ship'?'. Longer, better pay':''),btn('flyto','Fly','go sm','data-v="'+i+'"'));}).join('')+
    (H.deep>1?'<h3>Sector</h3><div class="chips">'+chips+'</div>':''));
}
function redraw(fn){var s=card.scrollTop;save();updateHud();fn();card.scrollTop=s;}
function panelNap(from){
  openPanel('nap','<div class="animal">🛟</div><p class="big">Suit shut down</p><p class="mid2">'+esc(from||'Something')+' got the better of you. A rescue drone pulls you back to the airlock. You keep everything, beaten aliens stay beaten, and bosses stay hurt.</p><div class="actions center">'+btn('wake','Get back up','go')+'</div>');
}
function panelJet(){openPanel('jet','<p class="kicker">Golden crate</p><div class="mid2">'+pic('jet','x').replace('class="pic','class="pic huge')+'</div><p class="big">Jetpack!</p><p class="mid2">Hold the 🔥 button to fly. It also lights by itself when you step off an edge. Fuel refills when you land. Look out for the great halls: the only way across is through the air.</p><div class="actions center">'+btn('resume','Let\'s fly','go')+'</div>');}
function panelGun(g){SFX.level();openPanel('gun','<p class="kicker">Level '+H.level+'. New weapon!</p><div class="mid2">'+pic('gun',g.id).replace('class="pic','class="pic huge')+'</div><p class="big">'+g.n+'</p><p class="mid2">'+g.d+'.</p><div class="actions center">'+btn('resume','Let me at them','go')+'</div>');}

/* aboard the shuttle: the station counts as cleared */
function boardShuttle(){
  if(L.done)return;L.done=true;SFX.level();var bonus=addCoins((45+H.sector*18)*KINDS[H.dest.k].pay),was=H.dest,win=H.sector===FINAL&&!H.won;
  /* move the save on straight away, so closing the app here loses nothing */
  if(H.sector===H.deep){H.deep++;}H.sector=Math.min(H.deep,H.sector+1);H.nav=newSeed();H.dest=null;H.run=null;H.place='ship';
  if(win){H.won=true;if(H.own.indexOf('gold')<0)H.own.push('gold');H.helm='gold';H.gun='star';bonus+=addCoins(2500);}
  save();
  openPanel(win?'victory':'cleared',win?'<div class="animal">🏆</div><p class="kicker">The invasion is over</p><p class="big">'+esc(H.name)+', hero of the galaxy</p><p class="mid2">The Overmind is gone. You win its crown, '+bonus+' credits and the <b>Star Cannon</b>. Tougher sectors are still out there if you want them.</p><div class="actions center">'+btn('aboard','Back to the shuttle','go')+'</div>'
    :'<div class="animal">🚀</div><p class="big">'+esc(was.n)+' is safe!</p><p class="mid2">Bonus: '+bonus+' credits. Next stop: sector '+H.sector+'.</p><div class="actions center">'+btn('aboard','Board the shuttle','go')+'</div>');
}

/* ---------- files ---------- */
function exportSave(b){
  save();var txt=JSON.stringify({spacelasers:1,saved:new Date().toISOString(),heroes:SAVE.heroes,opt:SAVE.opt},null,1),name='SpaceLasers-save.json';
  var file=null;try{file=new File([txt],name,{type:'application/json'});}catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:'Space Lasers save'}).catch(function(e){if(e&&e.name!=='AbortError')download(txt,name,b);});return;}
  download(txt,name,b);
}
function download(txt,name,b){
  try{var u=URL.createObjectURL(new Blob([txt],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},4000);b.textContent='Saved';}
  catch(e){b.textContent='Not supported here';}
}
function importSave(b){
  var i=document.createElement('input');i.type='file';i.accept='.json,application/json,text/plain';i.id='filein';i.style.cssText='position:fixed;left:-9999px;opacity:0';
  var old=$('#filein');if(old)old.remove();document.body.appendChild(i);
  i.onchange=function(){var f=i.files&&i.files[0];if(!f)return;
    if(f.size>2e6){b.textContent='That file is too big';return;}
    var r=new FileReader();
    r.onload=function(){try{var o=JSON.parse(r.result);if(!o||o.spacelasers!==1||!Array.isArray(o.heroes))throw 0;
        pending=cleanSave(o).heroes;if(!pending.length)throw 0;panelImport();
      }catch(e){b.textContent='Not a Space Lasers save';}};
    r.onerror=function(){b.textContent='Could not read the file';};
    r.readAsText(f);};
  i.click();
}
function panelImport(){
  openPanel('import','<h2 class="h">Load these heroes?</h2>'+pending.map(function(h){
    var cur=SAVE.heroes.filter(function(x){return x.id===h.id;})[0];
    return '<div class="trow">'+dot(h)+'<div class="grow"><b>'+esc(h.name)+'</b><span>'+heroLine(h)+', '+h.coins+' credits</span>'+(cur?'<span class="warn">Replaces the one here: '+heroLine(cur)+', '+cur.coins+' credits</span>':'')+'</div></div>';}).join('')+
    '<div class="actions">'+btn('title','Cancel','link')+btn('doimport','Load','go')+'</div>');
}

/* one tap silences the music; the next brings back the level you had */
function toggleMusic(){var o=SAVE.opt;if(o.music){o.mprev=o.music;o.music=0;}else o.music=o.mprev||2;audio();applyVolumes();save();showMute();}
function showMute(){var b=$('#bMute'),off=!SAVE.opt.music;b.textContent=off?'🔇':'🎵';b.setAttribute('aria-pressed',off);b.setAttribute('aria-label',off?'Unmute music':'Mute music');}
/* boxes shrink one at a time (tap the hero box or the map) or all at once (the arrows button) */
function showBoxes(){
  var o=SAVE.opt,c=document.body.classList,size=o.map==null?1:o.map;
  c.toggle('mini',!!o.mini);c.toggle('ministat',!!(o.mini||o.ministat));
  var m=$('#map');m.classList.toggle('small',o.mini?size!==2:size===0);m.classList.toggle('big',size===2);
  var b=$('#bMini');b.textContent=o.mini?'⤢':'⤡';b.setAttribute('aria-label',o.mini?'Expand all boxes':'Shrink all boxes');
}
function toggleAll(){var o=SAVE.opt;o.mini=!o.mini;if(!o.mini){o.ministat=false;if(o.map===0)o.map=1;}else if(o.map===2)o.map=1;save();showBoxes();}
function tapStat(){var o=SAVE.opt;if(o.mini){toggleAll();return;}o.ministat=!o.ministat;save();showBoxes();}
function tapMap(){var o=SAVE.opt,size=o.map==null?1:o.map;o.map=o.mini?(size===2?1:2):[1,2,0][size];save();showBoxes();}

/* the weapon box shows what you hold; tap it for the rack, which doesn't pause the action */
function showGun(){if(!H)return;var g=byId(GUNS,H.gun);$('#gunp').src=thumb('gun',g.id);$('#gunn').textContent=g.n;if(!$('#rack').hidden)showRack(true);}
function showRack(on){var r=$('#rack');r.hidden=!on;if(on)r.innerHTML=myGuns().map(function(g){return '<button data-g="'+g.id+'" aria-label="'+g.n+'" aria-pressed="'+(g.id===H.gun)+'"><img alt="" src="'+thumb('gun',g.id)+'"></button>';}).join('');}

/* ---------- panel buttons ---------- */
function relook(){scene.remove(P.model.g);setupHero();}
var acts={
  play:function(b){var h=SAVE.heroes.filter(function(x){return x.id===b.dataset.id;})[0];if(h)startHero(h);},
  del:function(b){panelDelete(b.dataset.id);},
  delyes:function(b){SAVE.heroes=SAVE.heroes.filter(function(x){return x.id!==b.dataset.id;});if(SAVE.cur===b.dataset.id)SAVE.cur=null;H=null;L=null;save();panelTitle();},
  'new':function(){audio();draft={id:newId(),name:randomName(),suit:'trooper',color:COLORS[0],visor:VISORS[0],helm:'std',pack:'jet'};panelCreate();},
  title:function(){H=null;L=null;panelTitle();},
  quit:function(){save();H=null;L=null;panelTitle();},
  rname:function(){draft.name=randomName();$('#nm').value=draft.name;},
  rand:function(){draft.name=randomName();draft.suit=pick(SUITS).id;draft.color=pick(COLORS);draft.visor=pick(VISORS);panelCreate();},
  suit:function(b){draft.suit=b.dataset.v;panelCreate();},
  color:function(b){draft.color=+b.dataset.v;panelCreate();},
  visor:function(b){draft.visor=+b.dataset.v;panelCreate();},
  create:function(){
    if(SAVE.heroes.length>=200){toast('That is a lot of heroes! Delete one first.');return;}
    var h=cleanHero({id:draft.id,name:draft.name.trim()||randomName(),suit:draft.suit,color:draft.color,visor:draft.visor,meds:2,sector:1,nav:newSeed()});
    /* straight into the action: the first flight starts by itself */
    SAVE.heroes.push(h);h.dest=offers(1,h.nav)[0];H=h;SAVE.cur=h.id;audio();stopPreview();P.hp=0;closePanel();save();startFlight();
  },
  resume:function(){P.inv=Math.max(P.inv,1);closePanel();},
  menu:function(){panelMenu();},
  view:function(b){setView(b.dataset.v);panelMenu();},
  mute:function(b){toggleMusic();b.textContent=SAVE.opt.music?'🎵 Music on':'🔇 Music off';},
  music:function(b){SAVE.opt.music=+b.dataset.v;audio();applyVolumes();save();showMute();panelMenu();},
  sfx:function(){SAVE.opt.sfx=!SAVE.opt.sfx;audio();applyVolumes();save();SFX.coin();panelMenu();},
  guns:function(){panelGuns();},
  log:function(){panelLog();},
  hold:function(b){pickGun(b.dataset.v);redraw(panelGuns);},
  upgun:function(b){var g=byId(GUNS,b.dataset.v),c=upCost(g),n=H.up[g.id]||0;if(!ownsGun(g,H)||g.id==='hole'||H.coins<c||n>=10)return;H.coins-=c;H.up[g.id]=n+1;SFX.chest();redraw(panelBench);},
  buy:function(b){var k=b.dataset.v,c=shopCost(k);if(H.coins<c||H[k]>=(k==='meds'?99:8))return;H.coins-=c;H[k]++;P.sh=maxSh();SFX.coin();redraw(panelMed);},
  recolor:function(b){H.color=+b.dataset.v;relook();redraw(panelLocker);},
  revisor:function(b){H.visor=+b.dataset.v;relook();redraw(panelLocker);},
  wear:function(b){H[b.dataset.k]=b.dataset.v;relook();redraw(panelLocker);},
  buylook:function(b){var t=byId(b.dataset.k==='helm'?HELMS:PACKS,b.dataset.v);if(H.coins<t.cost||H.own.indexOf(t.id)>=0)return;H.coins-=t.cost;H.own.push(t.id);SFX.coin();acts.wear(b);},
  wake:function(){P.hp=maxHp();H.run={killed:L.killed,opened:L.opened,boom:L.boom,x:L.start.x,z:L.start.z,yaw:-Math.PI*.75,hp:maxHp(),bh:bossLeft(),seen:packSeen()};H.place='station';buildLevel();closePanel();save();},
  sector:function(b){var f=Math.floor(+b.dataset.v);if(!(f>=1&&f<=H.deep)||f===H.sector)return;H.sector=f;H.nav=newSeed();H.dest=null;H.run=null;redraw(panelNav);},
  flyto:function(b){var d=offers(H.sector,H.nav)[+b.dataset.v];if(!d)return;d.big=H.jet&&!bossFor(H.sector);d.jp=!H.jet&&H.sector>1;H.dest=d;H.run=null;save();L.done=true;closePanel();startFlight();},
  cont:function(){if(!H.dest)return;closePanel();enter('station');},
  toship:function(){closePanel();enter('ship');},
  aboard:function(){buildLevel();closePanel();save();updateHud();SFX.door();arrive();},
  'export':function(b){exportSave(b);},
  'import':function(b){importSave(b);},
  doimport:function(){
    pending.forEach(function(h){var i=SAVE.heroes.findIndex(function(x){return x.id===h.id;});if(i>=0)SAVE.heroes[i]=h;else SAVE.heroes.push(h);});
    SAVE.heroes=SAVE.heroes.slice(0,200);var n=pending.length;pending=null;H=null;L=null;save();panelTitle();toast('Loaded '+n+(n>1?' heroes':' hero'));
  },
  update:function(b){b.textContent='Checking...';checkUpdate(function(r){b.textContent=r==='new'?'New version found':r==='same'?'You are up to date':r==='wait'?'Nearly ready, try in a few minutes':'Offline, try later';});},
  updatenow:function(){save();if(updV)location.replace(location.pathname+'?v='+encodeURIComponent(updV));else location.reload();}
};
card.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b||b.disabled)return;var f=acts[b.dataset.act];if(f){audio();f(b);}});
card.addEventListener('input',function(e){if(e.target.id==='nm'&&draft)draft.name=e.target.value;});

/* ---------- updates: compare with version.json on GitHub Pages ---------- */
/* GitHub can go on serving the old page for some minutes after a release, though version.json is already new.
   So fetch the new page first, make sure it really is the new one and keep it. Only then offer it. */
var updV='';
function checkUpdate(cb){
  function say(r){if(cb)cb(r);}
  if(location.protocol.indexOf('http')!==0){say('off');return;}
  fetch('version.json?'+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
    var v=j&&String(j.v||'');
    if(!v||v<=VERSION){$('#upd').hidden=true;say('same');return;}
    if(v===updV){$('#upd').hidden=false;say('new');return;}
    return fetch('index.html?v='+encodeURIComponent(v),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(t){
      if(t.indexOf("var VERSION='"+v+"'")<0){say('wait');return;}
      function ready(){updV=v;$('#upd').hidden=false;say('new');}
      if(!window.caches||!navigator.serviceWorker||!navigator.serviceWorker.controller){ready();return;}
      return caches.open('spacelasers-app').then(function(c){return c.put('index.html',new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}}));}).then(ready);
    });
  }).catch(function(){say('off');});
}
$('#upd').addEventListener('click',acts.updatenow);
