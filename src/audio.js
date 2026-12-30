/* ---------- sound: everything is synthesised, so it works offline ---------- */
var AC=null,master,musicBus,sfxBus,verb,musicTimer=0,nextT=0,step=0,mood={th:null,fight:false},noiseBuf;

function audio(){
  try{
    if(!AC){
      AC=new (window.AudioContext||window.webkitAudioContext)();
      master=AC.createDynamicsCompressor();master.connect(AC.destination);
      musicBus=AC.createGain();sfxBus=AC.createGain();musicBus.connect(master);sfxBus.connect(master);
      var len=Math.floor(AC.sampleRate*3.2),ir=AC.createBuffer(2,len,AC.sampleRate);
      for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.8);}
      verb=AC.createConvolver();verb.buffer=ir;var vg=AC.createGain();vg.gain.value=.55;verb.connect(vg);vg.connect(musicBus);
      noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);var n=noiseBuf.getChannelData(0);for(var j=0;j<n.length;j++)n[j]=Math.random()*2-1;
      applyVolumes();
    }
    if(AC.state!=='running'&&!document.hidden)AC.resume();
    if(!musicTimer){nextT=AC.currentTime+.1;musicTimer=setInterval(schedule,100);}
  }catch(e){}
  return AC;
}
function applyVolumes(){
  if(!AC)return;
  musicBus.gain.value=[0,.35,.7,1][SAVE.opt.music];
  sfxBus.gain.value=SAVE.opt.sfx?1:0;
}
function mtof(m){return 440*Math.pow(2,(m-69)/12);}
function voice(bus,f,t,dur,type,vol,att,wet,cut,det){
  var o=AC.createOscillator(),g=AC.createGain(),out=g;
  o.type=type;o.frequency.value=f;if(det)o.detune.value=det;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);
  if(cut){var lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cut;g.connect(lp);out=lp;}
  out.connect(bus);if(wet)out.connect(verb);
  o.start(t);o.stop(t+dur+.05);
  return o;
}
/* one "step" is an eighth note; a chord lasts 16 steps */
var PROG=[0,3,4,1,0,2,3,4];
function note(th,deg,oct){var m=th.mode,n=m.length,k=Math.floor(deg/n);return th.root+m[((deg%n)+n)%n]+12*(k+oct);}
function schedule(){
  if(!AC||AC.state!=='running')return;
  if(nextT<AC.currentTime)nextT=AC.currentTime+.05;
  while(nextT<AC.currentTime+.35){
    var th=mood.th||HUB,bar=step%16,chord=PROG[Math.floor(step/16)%PROG.length],t=nextT,spb=mood.fight?.2:(th.spb||.34);
    if(SAVE.opt.music){
      if(bar===0){
        [0,2,4,6].forEach(function(o,i){
          var f=mtof(note(th,chord+o,0));
          voice(musicBus,f,t,spb*19,'sawtooth',.018,1.6,true,700+i*120,-7);
          voice(musicBus,f,t,spb*19,'triangle',.032,2.0,true,1500,8);
        });
        voice(musicBus,mtof(note(th,chord,-1)),t,spb*16,'sine',.11,.8,false);
      }
      /* synth arpeggio over a pulsing bass */
      if(Math.random()<(mood.fight?.95:.7)){var d=chord+[0,4,2,6,8,4,7,2][bar%8];
        voice(musicBus,mtof(note(th,d,1)),t,.5,'square',.018,.006,true,1700);}
      if(bar%4===0||bar%8===6||mood.fight&&bar%2===0)voice(musicBus,mtof(note(th,chord,-1)),t,.3,'sawtooth',mood.fight?.075:.045,.01,false,420);
      /* flute phrases every other chord */
      if(Math.floor(step/16)%2===1&&(bar===0||bar===4||bar===6||bar===10)){
        var fl=voice(musicBus,mtof(note(th,chord+[4,5,6,7,8,9][Math.floor(Math.random()*6)],1)),t,spb*(bar===10?6:3),'sine',.075,.12,true);
        var lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=5.2;lg.gain.value=7;lfo.connect(lg);lg.connect(fl.detune);lfo.start(t);lfo.stop(t+spb*7);
      }
      /* chimes */
      if(Math.random()<.035)voice(musicBus,mtof(note(th,Math.floor(Math.random()*10),3)),t,2.2,'sine',.03,.01,true);
      if(mood.fight){
        if(bar%4===0){var k=voice(musicBus,110,t,.22,'sine',.22,.005,false);k.frequency.exponentialRampToValueAtTime(45,t+.18);}
        if(bar%4===2||bar===15)hiss(musicBus,t,.07,.05,3000);
      }
    }
    nextT+=spb;step++;
  }
}
function hiss(bus,t,dur,vol,freq){
  var s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();
  s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=freq;f.Q.value=.8;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(bus);s.start(t,Math.random()*.5);s.stop(t+dur+.02);
}
function beep(f,d,dur,type,vol,to){
  if(!AC||!SAVE.opt.sfx)return;
  var t=AC.currentTime+d,o=voice(sfxBus,f,t,dur,type||'sine',vol||.15,.01,false);
  if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
}
var limT={};function lim(k,s,f){var n=performance.now()/1000;if(n-(limT[k]||0)<s)return;limT[k]=n;f();}
/* a movie-stuntman yell: a buzzing voice through "aah" shaped filters. The pitch leaps up, cracks, then tumbles away.
   p scales the pitch (big aliens low, little ones high), len is seconds */
function yell(ac,out,t,p,len,vol){
  var o=ac.createOscillator(),o2=ac.createOscillator(),vib=ac.createOscillator(),vg=ac.createGain(),src=ac.createGain(),env=ac.createGain();
  o.type=o2.type='sawtooth';o2.detune.value=14;
  var pts=[[0,430],[.07,760],[.16,1010],[.3,930],[.4,1060],[.52,820],[.7,600],[.86,420],[1,270]];
  [o,o2].forEach(function(q){pts.forEach(function(v,i){q.frequency[i?'exponentialRampToValueAtTime':'setValueAtTime'](v[1]*p,t+v[0]*len);});q.connect(src);});
  vib.frequency.value=13;vg.gain.setValueAtTime(8*p,t);vg.gain.linearRampToValueAtTime(75*p,t+len*.6);vib.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);
  /* the mouth: opens from "uh" to "AAH" and closes to "oh" */
  var k=Math.pow(p,.45);
  [[620,980,560,6,1],[1080,1500,860,8,.75],[2500,2900,2300,9,.4],[3500,3800,3300,10,.18]].forEach(function(f){var b=ac.createBiquadFilter(),g=ac.createGain();b.type='bandpass';b.Q.value=f[3];
    b.frequency.setValueAtTime(f[0]*k,t);b.frequency.linearRampToValueAtTime(f[1]*k,t+len*.18);b.frequency.setValueAtTime(f[1]*k,t+len*.45);b.frequency.linearRampToValueAtTime(f[2]*k,t+len);g.gain.value=f[4]*2.6;src.connect(b);b.connect(g);g.connect(env);});
  env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(vol,t+.035);env.gain.setValueAtTime(vol,t+len*.5);env.gain.exponentialRampToValueAtTime(.0008,t+len);env.connect(out);
  [o,o2,vib].forEach(function(q){q.start(t);q.stop(t+len+.05);});
}
var SFX={
  scream:function(boss){if(!AC||!SAVE.opt.sfx)return;if(boss)yell(AC,sfxBus,AC.currentTime,.58,1.9,.5);else lim('scream',.18,function(){yell(AC,sfxBus,AC.currentTime,1+Math.random()*.45,.85+Math.random()*.25,.26);});},
  swing:function(){if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.12,.18,1500);},
  zap:function(){beep(1500,0,.16,'square',.05,280);beep(2100,0,.08,'sine',.05,500);},
  bonk:function(){beep(260,0,.14,'triangle',.25,90);},
  hurt:function(){beep(200,0,.25,'sawtooth',.1,80);},
  poof:function(){beep(500,0,.25,'triangle',.14,1100);beep(760,.07,.2,'sine',.1,1400);},
  coin:function(){beep(988,0,.09,'square',.05);beep(1319,.07,.22,'square',.05);},
  chest:function(){[523,659,784,1047,1319].forEach(function(f,i){beep(f,i*.08,.28,'triangle',.14);});},
  level:function(){[392,523,659,784,1047].forEach(function(f,i){beep(f,i*.1,.35,'square',.07);});},
  heal:function(){[660,880,1100].forEach(function(f,i){beep(f,i*.09,.3,'sine',.13);});},
  roar:function(){beep(140,0,.5,'sawtooth',.16,60);beep(95,.05,.5,'square',.08,45);},
  door:function(){beep(150,0,.1,'triangle',.18,90);beep(110,.11,.14,'triangle',.14,70);},
  hit:function(){lim('hit',.05,function(){beep(320,0,.08,'square',.05,120);});},
  rat:function(){beep(1300,0,.07,'square',.045,260);if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.05,.1,2400);},
  blast:function(){beep(420,0,.22,'sawtooth',.13,70);if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.2,.35,900);},
  plasma:function(){beep(180,0,.35,'sine',.22,620);beep(360,0,.25,'square',.03,90);},
  launch:function(){if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.5,.3,700);beep(120,0,.4,'sawtooth',.08,340);},
  flame:function(){if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.2,.16,600+Math.random()*300);},
  frost:function(){if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.16,.08,5200);beep(1800+Math.random()*500,0,.1,'sine',.025);},
  beam:function(){beep(640,0,.11,'sawtooth',.045,600);beep(1280,0,.1,'sine',.03);},
  arc:function(){beep(2200,0,.06,'square',.05,200);beep(900+Math.random()*900,.05,.08,'sawtooth',.05,120);},
  hole:function(){beep(90,.4,3.8,'sine',.34,34);beep(46,.5,3.7,'sawtooth',.09,150);if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime+.5,3.4,.22,420);},
  gulp:function(){beep(420,0,.28,'sine',.22,60);beep(90,.12,.3,'triangle',.18,40);},
  thunder:function(){if(AC&&SAVE.opt.sfx){var n=AC.currentTime;hiss(sfxBus,n,.09,.6,5000);hiss(sfxBus,n+.03,.35,.55,1100);hiss(sfxBus,n+.1,1.3,.5,160);}beep(1900,0,.12,'sawtooth',.09,90);beep(75,.02,1,'sine',.42,28);},
  boom:function(){lim('boom',.06,function(){beep(110,0,.6,'sine',.4,30);if(AC&&SAVE.opt.sfx){hiss(sfxBus,AC.currentTime,.55,.5,240);hiss(sfxBus,AC.currentTime,.2,.3,1200);}});},
  over:function(){beep(500,0,.4,'sawtooth',.08,120);if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime+.1,.6,.12,4000);},
  dry:function(){beep(160,0,.05,'square',.05);},
  swap:function(){beep(520,0,.05,'square',.06);beep(780,.06,.07,'square',.06);},
  shield:function(){beep(900,0,.2,'sine',.12,1500);beep(1350,0,.16,'triangle',.05,700);},
  jet:function(){if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.24,.13,480);},
  spit:function(){beep(700,0,.18,'triangle',.08,240);},
  hatch:function(){beep(240,0,.2,'sawtooth',.06,700);},
  slide:function(){if(AC&&SAVE.opt.sfx)hiss(sfxBus,AC.currentTime,.28,.1,1900);beep(140,0,.2,'triangle',.07,220);},
  special:function(){beep(220,0,.45,'sawtooth',.09,880);beep(440,.05,.4,'triangle',.12,1320);}
};
document.addEventListener('visibilitychange',function(){if(!AC)return;if(document.hidden)AC.suspend();else AC.resume();});
