/* ---------- data ---------- */
var VERSION='__VERSION__';
var SKEY='spacelasers-save-v1';
var T=4, WH=3.4;                       /* tile size, wall height */
var HOLE_AT=.75;                       /* boss health at which the black hole can take it */
var FINAL=12;                          /* sector of the last boss */

var SUITS=[
 {id:'trooper',n:'Trooper',e:'💣',d:'All-rounder with solid armour',hp:115,sh:50,spd:6.5,dmg:1.08,sp:'Grenade',spd2:'A big blast where your target stands',spcd:7},
 {id:'scout',n:'Scout',e:'💨',d:'Light, very fast suit',hp:90,sh:45,spd:7.7,dmg:1,sp:'Jet Dash',spd2:'Rocket through aliens and burn them',spcd:4},
 {id:'heavy',n:'Heavy',e:'💥',d:'Walking tank, a bit slow',hp:155,sh:60,spd:5.8,dmg:1.12,sp:'Ground Slam',spd2:'Shockwave that knocks everything back',spcd:7},
 {id:'engineer',n:'Engineer',e:'🤖',d:'Builds robot helpers',hp:100,sh:55,spd:6.5,dmg:1,sp:'Sentry Bot',spd2:'Drops a turret that shoots for you',spcd:14},
 {id:'medic',n:'Medic',e:'💚',d:'Strong shield and healing',hp:100,sh:75,spd:6.6,dmg:.97,sp:'Nano Pulse',spd2:'Heals you and zaps aliens close by',spcd:11}
];

/* lv = hero level that unlocks it. heat: added per shot, 1 = overheated */
var GUNS=[
 {id:'pistol',n:'Laser Pistol',lv:1,kind:'bolt',dmg:15,cool:.33,range:15,v:30,n2:1,spread:0,heat:0,col:0x40e0ff,d:'Never overheats'},
 {id:'ak',n:'AK-9 Pulse Rifle',lv:2,kind:'bolt',dmg:9,cool:.105,range:15,v:36,n2:1,spread:.05,heat:.034,col:0xffd040,d:'Hold the trigger and spray'},
 {id:'scatter',n:'Scatter Blaster',lv:4,kind:'bolt',dmg:10,cool:.62,range:8.5,v:30,n2:7,spread:.36,heat:.13,col:0xff8040,d:'Seven bolts at once, best up close'},
 {id:'flame',n:'Flamethrower',lv:6,kind:'flame',dmg:6,cool:.09,range:7,heat:.021,col:0xff7a20,d:'Roasts groups and keeps them burning'},
 {id:'beam',n:'Beam Laser',lv:8,kind:'beam',dmg:8,cool:.08,range:16,heat:.026,col:0xff3060,d:'One long beam that cuts through them all'},
 {id:'freeze',n:'Freeze Ray',lv:10,kind:'frost',dmg:6,cool:.09,range:8,heat:.02,col:0x90e8ff,d:'Slows aliens, then freezes them solid'},
 {id:'rocket',n:'Rocket Launcher',lv:12,kind:'rocket',dmg:75,cool:.85,range:18,v:18,n2:1,spread:0,heat:.2,col:0xffa030,d:'Huge explosion'},
 {id:'arc',n:'Lightning Gun',lv:14,kind:'arc',dmg:115,cool:.8,range:13,heat:.17,col:0x90a8ff,d:'Tags an alien, then a portal opens above and a giant bolt crashes down'},
 {id:'plasma',n:'Plasma Cannon',lv:17,kind:'bolt',dmg:58,cool:.42,range:17,v:17,n2:1,spread:0,heat:.1,col:0x60ff80,pierce:true,big:.42,d:'Big plasma balls that go through aliens'},
 {id:'star',n:'Star Cannon',lv:0,kind:'bolt',dmg:40,cool:.36,range:20,v:20,n2:5,spread:.9,heat:.09,col:0xfff0a0,home:true,big:.2,d:'Homing stars. Won from the Overmind'},
 {id:'hole',n:'Black Hole Gun',lv:3,kind:'hole',dmg:0,cool:1.6,range:20,heat:0,col:0xb050ff,d:'For big bosses only. Knock off a quarter of its health, then swallow it whole'}
];

var COLORS=[0xe8edf4,0xe0483c,0xf08a28,0xf0c030,0x3fb860,0x28a8c8,0x3f68e0,0x8a50e0,0xe85aa8,0x343a48];
var VISORS=[0x40e0ff,0xffb020,0xff4060,0x60ff80,0xc070ff,0xf4f8ff];

var HELMS=[
 {id:'std',n:'Standard Helmet',cost:0},
 {id:'slit',n:'Assault Helmet',cost:150},
 {id:'bubble',n:'Bubble Dome',cost:200},
 {id:'ant',n:'Comms Helmet',cost:260},
 {id:'fin',n:'Shark Fin Helmet',cost:350},
 {id:'horn',n:'Alien Horn Helmet',cost:500},
 {id:'gold',n:'Overmind Crown',cost:0,prize:true}
];
var PACKS=[
 {id:'jet',n:'Air Tanks',cost:0},
 {id:'wing',n:'Star Wings',cost:300},
 {id:'cape',n:'Hero Cape',cost:240},
 {id:'reactor',n:'Reactor Pack',cost:450}
];

/* music roots and scales travel with each place */
var THEMES=[
 {n:'Orbital Station',wall:0x8a98ac,wall2:0x7c8a9e,top:0x3a4658,floor:0x4c5668,floor2:0x444e60,fog:0x0c1422,far:40,light:.62,glow:0x40d0ff,deco:'screens',root:45,mode:[0,2,3,7,10]},
 {n:'Mining Rig',wall:0xa08058,wall2:0x90724e,top:0x4a3a28,floor:0x564a3c,floor2:0x4c4236,fog:0x1a120a,far:38,light:.58,glow:0xffa030,deco:'pipes',root:43,mode:[0,2,3,7,10]},
 {n:'Garden Ring',wall:0x7c9a86,wall2:0x6e8c78,top:0x2e4a3a,floor:0x44584c,floor2:0x3c5044,fog:0x0a1a14,far:38,light:.62,glow:0x70ff90,deco:'plants',root:48,mode:[0,2,4,7,9]},
 {n:'Cryo Lab',wall:0x9ab4c8,wall2:0x8aa6bc,top:0x40586c,floor:0x546678,floor2:0x4a5c6e,fog:0x101c28,far:38,light:.66,glow:0xa0e8ff,deco:'ice',root:50,mode:[0,2,3,7,9]},
 {n:'Reactor Core',wall:0x8c6470,wall2:0x7e5864,top:0x44303a,floor:0x503e48,floor2:0x463640,fog:0x1c0a10,far:38,light:.56,glow:0xff5060,deco:'cores',root:41,mode:[0,1,3,7,8]},
 {n:'Alien Hive',wall:0x74608c,wall2:0x66547e,top:0x32264a,floor:0x403652,floor2:0x382e48,fog:0x140a20,far:36,light:.54,glow:0xc060ff,deco:'slime',root:40,mode:[0,1,4,5,8]}
];
var HUB={n:'Your shuttle',root:52,mode:[0,2,4,7,9],spb:.36};
var FLY={n:'In flight',root:50,mode:[0,2,4,7,9,11],spb:.26};
var PRE=['Kepler','Orion','Halcyon','Vega','Meridian','Tycho','Cygnus','Atlas','Polaris','Juno','Argus','Solace'];
var SHIPS=['Marigold','Long Haul','Iron Heron','Wandering Star','Big Dipper','Night Whale','Red Comet','Silver Otter','Brave Kiwi','Lucky Seven'];

/* hp/dmg are sector-1 values. cute = drawn small and quick */
var MOBS={
 skitter:{n:'Little Green Dude',hp:34,dmg:6,spd:4.5,xp:9,coin:5,col:0x62cc3a,r:.5,grow:true,d:'Starts tiny. Leave him alone and he will not stay that way.'},
 gloop:{n:'Gloop',hp:46,dmg:8,spd:2.4,xp:11,coin:5,col:0x3c9ce0,r:.75,d:'Splits into two small gloops when popped.'},
 mini:{n:'Small Gloop',hp:14,dmg:4,spd:3.6,xp:3,coin:1,col:0x78c4f4,r:.45,d:''},
 spitter:{n:'Spitter',hp:36,dmg:8,spd:2.6,xp:13,coin:6,col:0x3a9a8a,r:.65,shoot:true,shot:0x90ff40,d:'Keeps its distance and spits acid.'},
 drifter:{n:'Drifter',hp:40,dmg:9,spd:2.9,xp:14,coin:7,col:0x8a5ad8,r:.7,shoot:true,shot:0xd080ff,fly:true,d:'A floating jellyfish full of electricity.'},
 swooper:{n:'Swooper',hp:34,dmg:8,spd:5,xp:15,coin:8,col:0xc8a030,r:.7,fly:true,d:'Winged hunter of the great halls. Dives at anything that flies.'},
 hulker:{n:'Hulker',hp:105,dmg:14,spd:2.7,xp:24,coin:12,col:0x5a6a9a,r:.95,d:'Big fists. Step back when it winds up.'},
 pod:{n:'Egg Pod',hp:70,dmg:0,spd:0,xp:20,coin:12,col:0xa04878,r:.9,still:true,d:'Hatches little green dudes until you destroy it.'},
 mimic:{n:'Crate Creeper',hp:75,dmg:12,spd:3.6,xp:26,coin:30,col:0x4a7a9a,r:.75,d:'That supply crate has teeth.'},
 queen:{n:'The Hive Queen',hp:420,dmg:14,spd:2.7,xp:110,coin:130,col:0x9a2848,r:1.4,boss:true,shoot:true,shot:0xff5080,brood:'skitter',d:'Mother of all little green dudes.'},
 titan:{n:'The Magma Titan',hp:560,dmg:18,spd:2.5,xp:140,coin:160,col:0x4a3a3c,r:1.4,boss:true,shoot:true,shot:0xff8a20,d:'A walking volcano.'},
 kraken:{n:'The Void Kraken',hp:560,dmg:15,spd:3,xp:160,coin:190,col:0x2a5aa8,r:1.4,boss:true,shoot:true,shot:0x60c0ff,fly:true,brood:'drifter',d:'It swims through empty space.'},
 overmind:{n:'The Overmind',hp:900,dmg:18,spd:2.4,xp:320,coin:600,col:0xc04898,r:1.5,boss:true,shoot:true,shot:0xff60ff,fly:true,brood:'spitter',d:'The brain behind the invasion.'}
};
function bossFor(s){return s%3?null:['queen','titan','kraken','overmind'][(s/3-1)%4];}

function clamp(v,a,b){return v<a?a:v>b?b:v;}
function byId(a,id){for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return a[0];}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hexs(n){return '#'+('000000'+n.toString(16)).slice(-6);}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function newSeed(){return 1+Math.floor(Math.random()*2e9);}

/* three places to fly to next: a station, a large ship, and a harder distress call */
function offers(sec,seed){
  var r=mulberry(seed+sec*101),th=[0,1,2,3,4,5],out=[];
  for(var i=5;i>0;i--){var j=Math.floor(r()*(i+1)),t=th[i];th[i]=th[j];th[j]=t;}
  ['station','ship','distress'].forEach(function(k,i){
    out.push({k:k,th:th[i],seed:1+Math.floor(r()*2e9),n:k==='ship'?'The '+SHIPS[Math.floor(r()*SHIPS.length)]:PRE[Math.floor(r()*PRE.length)]+' '+(2+Math.floor(r()*97))});
  });
  return out;
}
var KINDS={station:{n:'Space station',e:'🛰️',size:0,mobs:1,pay:1},ship:{n:'Large ship',e:'🚀',size:1,mobs:1.2,pay:1.25},distress:{n:'Distress call',e:'🆘',size:0,mobs:1.35,pay:1.8}};
