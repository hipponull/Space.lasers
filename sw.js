/* Network first, so a new release shows up as soon as you're online. On a weak or missing
   connection the saved copy is used instead, after a short wait at most.
   Only ever touches caches named spacelasers-*: other games share this github.io origin. */
var C='spacelasers-2026.12.31-b',F=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'],WAIT=2500;
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F.map(function(u){return new Request(u,{cache:'reload'});}));}));self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.indexOf('spacelasers-')===0&&x!==C;}).map(function(x){return caches.delete(x);}));}));self.clients.claim();});
self.addEventListener('fetch',function(e){
  var req=e.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('version.json'))return;
  var saved=caches.open(C).then(function(c){return c.match(req,{ignoreSearch:true}).then(function(m){return m||(req.mode==='navigate'?c.match('index.html'):undefined);});});
  var net=fetch(req,{cache:'no-cache'}).then(function(r){
    if(r.ok&&!r.redirected){var cp=r.clone();return caches.open(C).then(function(c){return c.put(req,cp);}).catch(function(){}).then(function(){return r;});}
    return r;});
  e.waitUntil(net.catch(function(){}));
  e.respondWith(saved.then(function(m){
    if(!m)return net;
    var slow=new Promise(function(done){setTimeout(function(){done(m);},WAIT);});
    /* a sign-in page or server error is no better than no connection */
    return Promise.race([net.then(function(r){return r.ok&&!r.redirected?r:m;},function(){return m;}),slow]);
  }));
});
